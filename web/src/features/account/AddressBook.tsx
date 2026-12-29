import { useEffect, useId, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { Field, Status, Empty } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { useDemo, type Address, addressLine } from '../../demo'
import { Account } from './Account'
import { CheckoutAddressRegion } from './CheckoutAddressRegion'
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
  formatAddressLine,
  removeAddressFromList,
  upsertAddressList,
  validateAddressInput,
} from './addressModel'
import './checkout-address.css'

type TextField = {
  key: Exclude<AddressFieldKey, 'isDefault'>
  label: string
  placeholder?: string
  type?: 'tel'
  autoComplete?: string
  maxLength?: number
}

const addressFields = {
  name: { key: 'name', label: 'Người nhận', placeholder: 'Họ và tên người nhận', autoComplete: 'shipping name', maxLength: 150 },
  phone: { key: 'phone', label: 'Số điện thoại', placeholder: 'Ví dụ 0901234567', type: 'tel', autoComplete: 'shipping tel', maxLength: 16 },
  street: { key: 'street', label: 'Số nhà, tên đường', placeholder: 'Ví dụ 12 Lê Lợi, căn hộ A12', autoComplete: 'shipping address-line1', maxLength: 255 },
} satisfies Record<string, TextField>

const basicFields: TextField[] = [
  addressFields.name,
  addressFields.phone,
  { key: 'city', label: 'Tỉnh / thành phố', placeholder: 'TP. Hồ Chí Minh' },
  { key: 'area', label: 'Phường / xã', placeholder: 'Phường Bến Nghé' },
  addressFields.street,
]

export function AddressForm({
  address,
  finish,
  allowPreview = true,
  checkout,
}: {
  address?: Address
  finish: (a?: Address) => void
  allowPreview?: boolean
  checkout?: { name?: string | null; phone?: string | null; hasSavedAddresses: boolean }
}) {
  const { addresses, setAddresses, notify } = useDemo()
  const fieldId = useId()
  const hasAddresses = checkout?.hasSavedAddresses ?? addresses.length > 0
  const isEditingDefault = Boolean(address && (address.isDefault || addresses[0]?.id === address.id))
  const [values, setValues] = useState<AddressInput>({
    name: address?.name ?? checkout?.name?.trim() ?? '',
    phone: address?.phone ?? checkout?.phone?.trim() ?? '',
    city: address?.city ?? '',
    district: address?.district ?? '',
    area: address?.area ?? '',
    street: address?.street ?? '',
    isDefault: !hasAddresses || Boolean(address?.isDefault),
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

  function updateRegion(city: string, area: string) {
    setValues((prev) => ({ ...prev, city, area, district: '' }))
    setFieldErrors((prev) => ({ ...prev, city: undefined, area: undefined, district: undefined }))
    setFormError('')
  }

  function renderField({ key, label, placeholder, type, autoComplete, maxLength }: TextField) {
    const errorId = `${fieldId}-${key}-error`
    return (
      <Field key={key} title={label}>
        <input name={key} type={type} value={values[key]} placeholder={placeholder} autoComplete={autoComplete}
          maxLength={maxLength} disabled={saving} aria-invalid={Boolean(fieldErrors[key])}
          aria-describedby={fieldErrors[key] ? errorId : undefined} onChange={(event) => updateField(key, event.target.value)} />
        {fieldErrors[key] && <small className="field-error" role="alert" id={errorId}>{fieldErrors[key]}</small>}
      </Field>
    )
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (saving) return
    const clientErrors = validateAddressInput(values)
    if (checkout && !values.city) clientErrors.city = 'Vui lòng chọn tỉnh/thành phố.'
    if (checkout && !values.area) clientErrors.area = 'Vui lòng chọn phường, xã hoặc đặc khu.'
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setFormError('Vui lòng kiểm tra lại các trường thông tin địa chỉ.')
      if (checkout) e.currentTarget.querySelector<HTMLElement>(`[name="${Object.keys(clientErrors)[0]}"]`)?.focus()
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

  const deliveryAddress = values.street.trim() && values.city && values.area
    ? formatAddressLine({ ...values, street: values.street.trim() }) : ''

  return (
    <Modal title={address ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ giao hàng'} onClose={() => finish()}
      busy={saving} className={checkout ? 'checkout-address-dialog' : undefined}>
      <form className={checkout ? 'checkout-address-form' : 'stack'} noValidate onSubmit={handleSubmit}>
        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}
        {checkout ? <>
          <fieldset className="checkout-address-group">
            <legend>Thông tin người nhận</legend>
            <div className="checkout-address-fields">{renderField(addressFields.name)}{renderField(addressFields.phone)}</div>
          </fieldset>
          <fieldset className="checkout-address-group">
            <legend>Địa chỉ giao hàng</legend>
            <CheckoutAddressRegion change={updateRegion} errors={fieldErrors} disabled={saving} />
            {renderField(addressFields.street)}
            {deliveryAddress && <p className="checkout-address-preview">{deliveryAddress}</p>}
          </fieldset>
        </> : <div className="pair">{basicFields.map(renderField)}</div>}
        <label className={checkout ? 'checkout-address-default' : 'actions'}>
          <input
            type="checkbox"
            checked={values.isDefault}
            onChange={() =>
              setValues((prev) => ({ ...prev, isDefault: !prev.isDefault }))
            }
            disabled={!hasAddresses || isEditingDefault || saving}
          />
          {checkout ? <span>Dùng làm địa chỉ mặc định{!hasAddresses && <small>Địa chỉ đầu tiên được đặt mặc định.</small>}</span>
            : 'Dùng làm địa chỉ mặc định'}
        </label>
        <div className={checkout ? 'checkout-address-footer' : 'row'}>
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
