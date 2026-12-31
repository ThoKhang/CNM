import { useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../../components/Modal'
import { useDemo } from '../../../demo'
import { ApiError, API_ORIGIN } from '../../../lib/http'
import { imageUrl } from './imageSupport'
import { deleteImage, imageQuery, needsRefresh, uploadFilter, type ProductImage } from './queries'

function deleteMessage(error: Error) {
  if (error instanceof ApiError) {
    if (error.status === 404) return 'Không tìm thấy ảnh. Ảnh có thể đã được xóa từ nơi khác.'
    if (error.status === 409) return 'Dữ liệu ảnh đang có xung đột. Hãy kiểm tra lại danh sách.'
    if (error.status === 422) return Object.values(error.errors).flat().join(' ') || error.message
    if (error.status >= 500) return 'Lỗi máy chủ. Hãy kiểm tra lại danh sách trước khi thử xóa lần nữa.'
    if (error.status) return error.message
  }
  return 'Chưa xác nhận được kết quả xóa. Hãy kiểm tra danh sách trước khi thử lại.'
}

type Props = {
  image: ProductImage
  name: string
  scope: string
  close: () => void
}

export function DeleteImage({ image, name, scope, close }: Props) {
  const client = useQueryClient()
  const { notify } = useDemo()
  const lock = useRef(false)
  const [failed, setFailed] = useState(false)
  const src = imageUrl(image.duong_dan_anh, API_ORIGIN)
  const { ma_san_pham: product, ma_hinh_anh: id } = image
  const remove = useMutation(deleteImage(client, product, id))
  const busy = remove.isPending
  const error = remove.error
  const check = useQuery({
    ...imageQuery(product, 1, uploadFilter(image.ma_bien_the ?? '')),
    queryKey: ['admin', 'image-delete-check', product, id],
    gcTime: 0,
    enabled: !busy && !error,
    refetchOnMount: 'always',
  })
  const last = check.isSuccess && !check.isFetching && check.data.meta.total === 1 &&
    check.data.data[0]?.ma_hinh_anh === id
  const review = error && (needsRefresh(error) || error instanceof ApiError && error.status === 409)

  function confirm() {
    if (lock.current || review) return
    lock.current = true
    remove.mutate(undefined, {
      onSuccess: () => {
        notify('Đã xóa ảnh #' + id + ' · ' + scope)
        close()
      },
      onError: () => { lock.current = false },
    })
  }

  return <Modal title={'Xóa ảnh #' + id + '?'} onClose={close} busy={busy} className="image-editor">
    <div className="stack">
      <strong>{name}</strong>
      {src && !failed ? <img src={src} alt={name} onError={() => setFailed(true)} /> :
        <div className="image-unavailable">Ảnh không khả dụng</div>}
      <p>{scope} · {image.la_anh_chinh ? 'Ảnh chính' : 'Ảnh phụ'}</p>
      {image.la_anh_chinh && <p className="notice warn">Hệ thống sẽ không tự chọn ảnh chính thay thế.</p>}
      {last && <p className="notice warn">Đây là ảnh cuối cùng trong phạm vi này.</p>}
      <p>Chỉ xóa liên kết ảnh này. Các SKU khác dùng chung tệp vẫn giữ ảnh. Thao tác không thể hoàn tác.</p>
      {error && <p role="alert" className="notice warn">{deleteMessage(error)}</p>}
      <div className="actions">
        <button className="secondary" disabled={busy} onClick={close}>{review ? 'Đóng' : 'Hủy'}</button>
        {!review && <button className="primary image-delete" disabled={busy} onClick={confirm}>
          {busy ? 'Đang xóa…' : 'Xác nhận xóa'}
        </button>}
      </div>
    </div>
  </Modal>
}
