import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../../components/Modal'
import { useDemo } from '../../../demo'
import { API_ORIGIN, ApiError } from '../../../lib/http'
import { Loading } from '../products/ProductPicker'
import { productKeys } from '../products/queries'
import type { ProductVariant } from '../products/types'
import { imagePatch, imageUrl, parseImageOrder, variantLabel, type CoverChoice } from './imageSupport'
import { editImage, ImageConflict, imageDetail } from './queries'

export type EditTarget = { id: string; primary: boolean }

type Props = {
  productId: string
  name: string
  target: EditTarget
  variants: Map<string, ProductVariant>
  close: () => void
}

function message(error: Error) {
  if (!(error instanceof ApiError)) return error.message
  if (error.status === 404) return 'Không tìm thấy ảnh hoặc sản phẩm. Hãy tải lại danh sách.'
  if (error.status === 409) return 'Xung đột ảnh chính. Hãy tải lại ảnh và kiểm tra phạm vi trước khi lưu.'
  if (error.status === 422) return Object.values(error.errors).flat().join(' ') || error.message
  if (!error.status) return 'Mất kết nối. Hãy kiểm tra lại thông tin ảnh trước khi lưu lại.'
  return error.message
}

export function ImageEditor({ productId, name, target, variants, close }: Props) {
  const client = useQueryClient()
  const { notify } = useDemo()
  const detail = useQuery(imageDetail(productId, target.id))
  const update = useMutation(editImage(client, productId, target.id))
  const [orderText, setOrderText] = useState<string>()
  const [sku, setSku] = useState<string>()
  const [cover, setCover] = useState<CoverChoice>(target.primary ? 'primary' : 'auto')
  const [failed, setFailed] = useState(false)
  const lock = useRef(false)
  const image = detail.data
  const src = imageUrl(image?.duong_dan_anh ?? null, API_ORIGIN)
  const selected = sku ?? image?.ma_bien_the ?? ''
  const invalid = !!selected && !variants.has(selected)
  const value = orderText ?? String(image?.thu_tu_hien_thi ?? '')
  const order = parseImageOrder(value)
  const patch = image && order !== null ? imagePatch(image, selected, cover, order) : undefined
  const error = update.error ?? detail.error
  const fields = error instanceof ApiError && error.status === 422 ? error.errors : {}
  const orderError = order === null ? 'Nhập số nguyên từ 0 đến 2147483647.' : fields.thu_tu_hien_thi?.join(' ')
  const onlyOrderError = fields.thu_tu_hien_thi && Object.keys(fields).length === 1
  const conflict = error instanceof ImageConflict || (error instanceof ApiError && [404, 409].includes(error.status))
  const busy = update.isPending
  const canSave = image && patch && Object.keys(patch).length > 0 &&
    !busy && !detail.isFetching && !invalid && !orderError && !conflict && !detail.error

  function scope(id: string | null) {
    if (!id) return 'Ảnh chung'
    const variant = variants.get(id)
    return variant ? variantLabel(variant) : 'Biến thể #' + id
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current || !canSave || !image || !patch) return
    lock.current = true
    update.mutate({ original: image, patch }, {
      onSuccess: saved => {
        notify('Đã lưu ảnh #' + saved.ma_hinh_anh + ' · ' + scope(saved.ma_bien_the) +
          (saved.la_anh_chinh ? ' · Ảnh chính' : ' · Ảnh phụ'))
        close()
      },
      onSettled: () => { lock.current = false },
    })
  }

  function refreshList() {
    void client.invalidateQueries({ queryKey: [...productKeys.detail(productId), 'images', 'list'] })
  }

  function cancel() {
    if (lock.current) return
    if (conflict || error instanceof ApiError && !error.status) refreshList()
    close()
  }

  function reload() {
    refreshList()
    update.reset()
    setOrderText(undefined)
    setSku(undefined)
    setCover('auto')
    setFailed(false)
    void detail.refetch()
  }

  return <Modal title={'Chỉnh sửa ảnh #' + target.id} onClose={cancel} busy={busy} className="image-editor">
    <form className="stack" onSubmit={submit}>
      <strong>{name}</strong>
      {!image && !error && <Loading offline={detail.isPaused} />}
      {image && <>
        {src && !failed ? <img src={src} alt={name} onError={() => setFailed(true)} /> :
          <div className="image-unavailable">Ảnh không khả dụng</div>}
        <p>Hiện tại · {scope(image.ma_bien_the)} · {image.la_anh_chinh ? 'Ảnh chính' : 'Ảnh phụ'}</p>
        <label className="field">Phạm vi mới
          <select value={selected} disabled={busy || detail.isFetching} onChange={event => {
            setSku(event.target.value)
            if (!conflict) update.reset()
          }}>
            <option value="">Ảnh chung của sản phẩm</option>
            {invalid && <option disabled value={selected}>Biến thể không còn khả dụng</option>}
            {Array.from(variants.values(), item =>
              <option key={item.ma_bien_the} value={item.ma_bien_the}>{variantLabel(item)}
                {item.trang_thai_ban === false ? ' · Ngừng bán' : ''}</option>)}
          </select>
        </label>
        <label className="field">Ảnh chính trong phạm vi đã chọn
          <select value={cover} disabled={busy || detail.isFetching} onChange={event => {
            setCover(event.target.value as CoverChoice)
            if (!conflict) update.reset()
          }}>
            <option value="auto">Không yêu cầu thay đổi</option>
            <option value="primary">Đặt làm ảnh chính</option>
            <option value="secondary">Đặt làm ảnh phụ</option>
          </select>
        </label>
        {cover === 'primary' && <small>Ảnh này sẽ thay ảnh chính hiện có trong phạm vi đã chọn.</small>}
        {cover === 'auto' && image.la_anh_chinh && patch?.ma_bien_the !== undefined &&
          <small>Ảnh sẽ trở thành ảnh phụ nếu phạm vi mới đã có ảnh chính.</small>}
        <label className="field">Thứ tự hiển thị
          <input inputMode="numeric" value={value} disabled={busy || detail.isFetching}
            aria-invalid={!!orderError} aria-describedby="image-order-note" onChange={event => {
              setOrderText(event.target.value)
              if (!conflict) update.reset()
            }} />
        </label>
        <small id="image-order-note" className={orderError ? 'danger' : undefined} role={orderError ? 'alert' : undefined}>
          {orderError || 'Ảnh chính đứng trước. Nếu trùng thứ tự, ảnh có mã nhỏ hơn đứng trước.'}
        </small>
      </>}
      {invalid && <p role="alert">Hãy chọn biến thể thuộc sản phẩm này.</p>}
      {error && !onlyOrderError && <div role="alert" className="notice warn">
        {message(error)}
        {(conflict || detail.error) && <button type="button" className="link" disabled={detail.isFetching}
          onClick={reload}>Tải lại ảnh</button>}
      </div>}
      <div className="actions">
        <button type="button" className="secondary" disabled={busy} onClick={cancel}>Hủy</button>
        <button className="primary" disabled={!canSave}>{busy ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
      </div>
    </form>
  </Modal>
}
