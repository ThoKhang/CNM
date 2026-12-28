import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../../components/Modal'
import { Field } from '../../../components/UI'
import { useDemo } from '../../../demo'
import { ApiError } from '../../../lib/http'
import { productKeys, productMutations } from './queries'
import { productMessage } from './productSupport'
import { prepareVariant, variantDraft, type VariantErrors } from './variantForm'
import type { ProductVariant } from './types'

export type VariantAction = { mode: 'create' } | { mode: 'edit' | 'delete'; item: ProductVariant }
type Props = { action: VariantAction; productId: string; close: () => void }

const labels = {
  ma_sku: 'Mã SKU *', mau_sac: 'Màu sắc *', kich_thuoc_khung: 'Cỡ khung',
  kich_thuoc_banh: 'Cỡ bánh xe', gia_ban: 'Giá bán (VND) *',
}

export function VariantEditor({ action, productId, close }: Props) {
  const item = action.mode === 'create' ? undefined : action.item
  const deleting = action.mode === 'delete'
  const [draft, setDraft] = useState(() => variantDraft(item))
  const [errors, setErrors] = useState<VariantErrors>({})
  const [message, setMessage] = useState('')
  const [blocked, setBlocked] = useState('')
  const [missing, setMissing] = useState(false)
  const { notify } = useDemo()
  const client = useQueryClient()
  const mutations = productMutations(client)
  const create = useMutation({ ...mutations.createVariant, networkMode: 'always' })
  const update = useMutation({ ...mutations.updateVariant, networkMode: 'always' })
  const remove = useMutation({ ...mutations.deleteVariant, networkMode: 'always' })
  const busy = create.isPending || update.isPending || remove.isPending
  const lock = useRef(false)

  function cancel() {
    if (lock.current) return
    if (missing) void client.invalidateQueries({ queryKey: productKeys.detail(productId) })
    close()
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (lock.current || missing || (blocked && !item?.trang_thai_ban)) return
    const { body, patch, errors } = prepareVariant(draft, item)
    setMessage('')
    if (!deleting) {
      setErrors(errors)
      if (Object.keys(errors).length) return
      if (item && !Object.keys(patch).length) return setMessage('Chưa có thay đổi để lưu.')
    }
    lock.current = true
    try {
      if (!item) {
        const saved = await create.mutateAsync({ productId, body })
        notify('Đã thêm biến thể ' + saved.ma_sku + '.')
      } else if (deleting && !blocked) {
        await remove.mutateAsync({ productId, id: item.ma_bien_the })
        notify('Đã xóa biến thể ' + item.ma_sku + '.')
      } else {
        const saved = await update.mutateAsync({
          productId, id: item.ma_bien_the, body: blocked ? { trang_thai_ban: false } : patch,
        })
        notify((blocked ? 'Đã ngừng bán ' : 'Đã cập nhật ') + saved.ma_sku + '.')
      }
      close()
    } catch (error) {
      lock.current = false
      const status = error instanceof ApiError ? error.status : 0
      if (error instanceof ApiError && status === 409 && deleting && !blocked) {
        setBlocked(error.code === 'BIEN_THE_DANG_SU_DUNG' ? error.message :
          'Không thể xóa biến thể còn tồn kho hoặc có dữ liệu liên quan.')
      } else if (status === 404) {
        setMissing(true)
        setMessage('Không tìm thấy sản phẩm hoặc biến thể thuộc sản phẩm này.')
      } else if (!deleting && error instanceof ApiError && status === 422) {
        setErrors(Object.fromEntries(Object.entries(error.errors).map(([key, messages]) => [key, messages[0]])))
        setMessage(error.errors.body?.[0] ?? 'Vui lòng kiểm tra lại thông tin biến thể.')
      } else setMessage(productMessage(error))
    }
  }

  function field(key: keyof typeof labels) {
    const dimension = key === 'kich_thuoc_khung' || key === 'kich_thuoc_banh'
    return (
      <Field title={labels[key]}>
        <input name={key} required={!dimension} value={draft[key]} aria-invalid={!!errors[key]}
          inputMode={key === 'gia_ban' ? 'numeric' : 'text'} placeholder={dimension ? 'Không áp dụng' : undefined}
          onChange={event => {
            setDraft({ ...draft, [key]: event.target.value })
            setErrors({ ...errors, [key]: undefined, ...(dimension && { mau_sac: undefined }) })
            if (!missing) setMessage('')
          }} />
        {errors[key] && <span role="alert" className="product-warning">{errors[key]}</span>}
      </Field>
    )
  }

  const title = deleting ? blocked ? 'Không thể xóa biến thể' : 'Xóa biến thể?' :
    item ? 'Chỉnh sửa biến thể' : 'Thêm biến thể'
  const button = deleting ? blocked ? 'Xác nhận ngừng bán' : 'Xác nhận xóa' : 'Lưu biến thể'
  return (
    <Modal title={title} onClose={cancel} busy={busy}>
      <form className="variant-editor stack" onSubmit={submit} noValidate>
        {deleting ? <>
          <strong>{item?.ma_sku} · {item?.mau_sac}</strong>
          {blocked ? <>
            <p className="notice warn" role="alert">{blocked}</p>
            <p>{item?.trang_thai_ban ? 'Bạn có muốn ngừng bán biến thể này?' : 'Biến thể đã ngừng bán.'}</p>
          </> : <p>Thao tác xóa không thể hoàn tác.</p>}
        </> : <fieldset disabled={busy || missing}>
          {field('ma_sku')}
          {field('mau_sac')}
          <div className="pair">{field('kich_thuoc_khung')}{field('kich_thuoc_banh')}</div>
          <small className="muted">Để trống kích thước nếu không áp dụng.</small>
          {field('gia_ban')}
          <label className="actions">
            <input name="trang_thai_ban" type="checkbox" checked={draft.trang_thai_ban}
              onChange={e => setDraft({ ...draft, trang_thai_ban: e.target.checked })} />
            Đang bán
          </label>
          {errors.trang_thai_ban && <span role="alert" className="product-warning">{errors.trang_thai_ban}</span>}
        </fieldset>}
        {message && <p role="alert" className="notice warn">{message}</p>}
        <div className="actions">
          <button type="button" className="secondary" disabled={busy} onClick={cancel}>Hủy</button>
          {!missing && (!blocked || item?.trang_thai_ban) &&
            <button type="submit" className="primary" disabled={busy}>
              {busy ? 'Đang xử lý…' : button}
            </button>}
        </div>
      </form>
    </Modal>
  )
}
