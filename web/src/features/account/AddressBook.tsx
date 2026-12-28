import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { Field, Status, Empty } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { useDemo, type Address, addressLine } from '../../demo'
import { Account } from './Account'
import {
  AddressApiError,
  createAddress,
  deleteAddress,
  fetchAddresses,
  isUnauthenticatedOrOffline,
  setDefaultAddress,
  updateAddress,
} from './addressApi'
import {
  type AddressFieldErrors,
  type AddressFieldKey,
  type AddressInput,
  applyDefaultAddress,
  removeAddressFromList,
  upsertAddressList,
  validateAddressInput,
} from './addressModel'

const ADDRESS_FIELDS: Array<{
  key: Exclude<AddressFieldKey, 'isDefault'>
  label: string
  placeholder?: string
}> = [
  { key: 'name', label: 'Người nhận', placeholder: 'Nguyễn Văn A' },
  { key: 'phone', label: 'Số điện thoại', placeholder: '0901234567' },
  { key: 'city', label: 'Tỉnh / thành phố', placeholder: 'TP. Hồ Chí Minh' },
  { key: 'area', label: 'Phường / xã', placeholder: 'Phường Bến Nghé' },
  { key: 'street', label: 'Số nhà, tên đường', placeholder: '12 Lê Lợi' },
]

export function AddressForm({
  address,
  finish,
  allowPreview = true,
}: {
  address?: Address
  finish: (a?: Address) => void
  allowPreview?: boolean
}) {
  const { addresses, setAddresses, notify } = useDemo()
  const isEditingDefault = Boolean(address?.isDefault || addresses[0]?.id === address?.id)
  const [values, setValues] = useState<AddressInput>({
    name: address?.name ?? '',
    phone: address?.phone ?? '',
    city: address?.city ?? '',
    district: address?.district ?? '',
    area: address?.area ?? '',
    street: address?.street ?? '',
    isDefault: !addresses.length || Boolean(address?.isDefault),
  })
  const [fieldErrors, setFieldErrors] = useState<AddressFieldErrors>({})
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  function updateField(key: Exclude<AddressFieldKey, 'isDefault'>, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
    }
    if (formError) setFormError('')
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const clientErrors = validateAddressInput(values)
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setFormError('Vui lòng kiểm tra lại các trường thông tin địa chỉ.')
      return
    }

    setSaving(true)
    setFormError('')

    try {
      const saved = address
        ? await updateAddress(address.id, values)
        : await createAddress(values)
      setAddresses(upsertAddressList(addresses, saved))
      notify(address ? 'Đã cập nhật địa chỉ giao hàng.' : 'Đã thêm địa chỉ giao hàng mới.')
      finish(saved)
    } catch (error) {
      if (allowPreview && isUnauthenticatedOrOffline(error)) {
        const localSaved: Address = {
          id: address?.id ?? String(Date.now()),
          name: values.name.trim(),
          phone: values.phone.trim(),
          city: values.city.trim(),
          district: values.district.trim(),
          area: values.area.trim(),
          street: values.street.trim(),
          isDefault: !addresses.length || values.isDefault,
        }
        setAddresses(upsertAddressList(addresses, localSaved))
        notify(
          address
            ? 'Đã cập nhật địa chỉ (chế độ xem trước).'
            : 'Đã thêm địa chỉ mới (chế độ xem trước).',
        )
        finish(localSaved)
        return
      }

      if (error instanceof AddressApiError) {
        setFieldErrors(error.fieldErrors)
        setFormError(error.fieldErrors.isDefault || error.message)
      } else {
        setFormError('Không thể lưu địa chỉ. Vui lòng thử lại.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={address ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ giao hàng'} onClose={() => finish()}>
      <form className="stack" noValidate onSubmit={handleSubmit}>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        <div className="pair">
          {ADDRESS_FIELDS.map(({ key, label, placeholder }) => (
            <Field key={key} title={label}>
              <input
                name={key}
                value={values[key]}
                placeholder={placeholder}
                aria-invalid={Boolean(fieldErrors[key])}
                onChange={(e) => updateField(key, e.target.value)}
              />
              {fieldErrors[key] && (
                <small className="field-error" role="alert">
                  {fieldErrors[key]}
                </small>
              )}
            </Field>
          ))}
        </div>
        <label className="actions">
          <input
            type="checkbox"
            checked={values.isDefault}
            onChange={() =>
              setValues((prev) => ({ ...prev, isDefault: !prev.isDefault }))
            }
            disabled={!addresses.length || isEditingDefault}
          />
          Dùng làm địa chỉ mặc định
        </label>
        <div className="row">
          <button type="button" className="secondary" disabled={saving} onClick={() => finish()}>
            Hủy
          </button>
          <button className="primary" disabled={saving}>
            {saving ? 'Đang lưu…' : 'Lưu địa chỉ'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function Addresses() {
  const { addresses, setAddresses, notify } = useDemo()
  const [params] = useSearchParams()
  const [edit, setEdit] = useState<Address | 'new' | null>(params.has('them') ? 'new' : null)
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [pageError, setPageError] = useState('')

  useEffect(() => {
    let active = true
    fetchAddresses()
      .then((list) => {
        if (!active) return
        setAddresses(list)
        setPageError('')
      })
      .catch((error) => {
        if (!active || isUnauthenticatedOrOffline(error)) return
        setPageError(error instanceof Error ? error.message : 'Không thể tải sổ địa chỉ.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [setAddresses])

  async function handleSetDefault(address: Address) {
    setBusyId(address.id)
    setPageError('')
    try {
      await setDefaultAddress(address.id)
      setAddresses(applyDefaultAddress(addresses, address.id))
      notify('Đã đặt làm địa chỉ mặc định.')
    } catch (error) {
      if (isUnauthenticatedOrOffline(error)) {
        setAddresses(applyDefaultAddress(addresses, address.id))
        notify('Đã đặt làm địa chỉ mặc định (chế độ xem trước).')
      } else {
        setPageError(error instanceof Error ? error.message : 'Không thể đổi địa chỉ mặc định.')
      }
    } finally {
      setBusyId(null)
    }
  }

  async function handleDelete(address: Address) {
    setBusyId(address.id)
    setPageError('')
    try {
      await deleteAddress(address.id)
      setAddresses(removeAddressFromList(addresses, address.id))
      notify('Đã xóa địa chỉ giao hàng.')
    } catch (error) {
      if (isUnauthenticatedOrOffline(error)) {
        setAddresses(removeAddressFromList(addresses, address.id))
        notify('Đã xóa địa chỉ (chế độ xem trước).')
      } else {
        setPageError(error instanceof Error ? error.message : 'Không thể xóa địa chỉ.')
      }
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Account
      title="Địa chỉ giao hàng"
      action={
        <button className="primary" onClick={() => setEdit('new')}>
          <Plus size={18} />
          Thêm địa chỉ
        </button>
      }
    >
      {pageError && (
        <p className="form-error" role="alert">
          {pageError}
        </p>
      )}
      {loading && !addresses.length && (
        <p className="muted" role="status">
          Đang tải danh sách địa chỉ…
        </p>
      )}
      {addresses.map((a, i) => {
        const isDefault = a.isDefault ?? i === 0
        const disabled = busyId === a.id
        return (
          <article key={a.id} className="panel">
            <div className="row">
              <div className="actions">
                <h3>{a.name}</h3>
                {isDefault && <Status>Mặc định</Status>}
              </div>
              <div className="actions">
                <button className="link" disabled={disabled} onClick={() => setEdit(a)}>
                  Chỉnh sửa
                </button>
                <button className="danger" disabled={disabled} onClick={() => handleDelete(a)}>
                  Xóa
                </button>
              </div>
            </div>
            <strong>{a.phone}</strong>
            <p>{addressLine(a)}</p>
            {!isDefault && (
              <button className="link" disabled={disabled} onClick={() => handleSetDefault(a)}>
                Đặt làm mặc định
              </button>
            )}
          </article>
        )
      })}
      {!loading && !addresses.length && (
        <Empty>
          Chưa có địa chỉ giao hàng.
          <button type="button" className="primary" onClick={() => setEdit('new')}>
            Thêm địa chỉ đầu tiên
          </button>
        </Empty>
      )}
      {edit && (
        <AddressForm
          address={edit === 'new' ? undefined : edit}
          finish={() => setEdit(null)}
        />
      )}
    </Account>
  )
}
