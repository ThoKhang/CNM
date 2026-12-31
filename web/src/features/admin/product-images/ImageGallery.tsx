import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ImageOff, Star, ZoomIn } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Modal } from '../../../components/Modal'
import { API_ORIGIN, ApiError } from '../../../lib/http'
import { Loading, Paging } from '../products/ProductPicker'
import { ProductError } from '../products/productUI'
import type { ProductVariant } from '../products/types'
import type { EditTarget } from './ImageEditor'
import { imageQuery, type ProductImage } from './queries'
import { imageUrl, variantLabel, type ImageFilter } from './imageSupport'

function Preview({ image, title }: { image: ProductImage; title: string }) {
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const src = imageUrl(image.duong_dan_anh, API_ORIGIN)
  if (!src || failed) return (
    <div className="image-unavailable"><ImageOff size={24} />Ảnh không khả dụng</div>
  )
  return <>
    <button className="image-preview" aria-label={'Phóng to ảnh #' + image.ma_hinh_anh} onClick={() => setOpen(true)}>
      <img src={src} alt={title} onError={() => setFailed(true)} />
      <ZoomIn size={18} />
    </button>
    {open && <Modal className="image-dialog" title={title} onClose={() => setOpen(false)}>
      <img src={src} alt={title} onError={() => setFailed(true)} />
    </Modal>}
  </>
}

type Props = {
  productId: string
  name: string
  variants: Map<string, ProductVariant>
  filter: ImageFilter
  remove: (target: { image: ProductImage; scope: string }) => void
  edit: (target: EditTarget) => void
  page: number
}

export function ImageGallery({ productId, name, variants, filter, page, edit, remove }: Props) {
  const [params] = useSearchParams()
  const { data, error, refetch, isPaused, isFetching } = useQuery(imageQuery(productId, page, filter))
  if (error instanceof ApiError && error.status === 422) return <p className="panel" role="alert">
    Tham số lọc hoặc phân trang không hợp lệ. <Link className="link" to={'?xe=' + productId}>Xem tất cả ảnh</Link>
  </p>
  if (error) return <ProductError error={error} retry={() => refetch()} />
  if (!data) return <Loading offline={isPaused} />
  if (page > Math.max(1, data.meta.last_page) && !isFetching) {
    const next = new URLSearchParams(params)
    next.set('page', String(Math.max(1, data.meta.last_page)))
    return <Navigate replace to={'?' + next} />
  }
  if (data.data.some(image => image.ma_san_pham !== productId))
    return <p role="alert">Danh sách ảnh không khớp với sản phẩm đã chọn.</p>
  if (!data.data.length) return <p className="panel" role="status">
    {filter.pham_vi || filter.ma_bien_the ? 'Không có ảnh phù hợp với bộ lọc.' : 'Sản phẩm chưa có ảnh.'}
  </p>

  return <section aria-label="Danh sách hình ảnh" aria-busy={isFetching}>
    <div className="image-grid">
      {data.data.map(image => {
        const id = image.ma_bien_the
        const variant = id && variants.get(id)
        const label = id === null ? 'Ảnh chung' : variant ? variantLabel(variant) : 'Biến thể #' + id
        return <article key={image.ma_hinh_anh}>
          <Preview key={image.duong_dan_anh} image={image} title={name + ' · ' + label} />
          <div className="image-info">
            <div className="row">
              <small>#{image.ma_hinh_anh} · Thứ tự {image.thu_tu_hien_thi}</small>
              {image.la_anh_chinh && <span><Star size={13} fill="currentColor" /> Ảnh chính</span>}
            </div>
            <strong>{id !== null && 'SKU · '}{label}</strong>
            <div className="actions">
              <button className="link" onClick={() => edit({ id: image.ma_hinh_anh, primary: false })}>Chỉnh sửa</button>
              {!image.la_anh_chinh && <button className="link" onClick={() => edit({ id: image.ma_hinh_anh, primary: true })}>
                <Star size={15} /> Đặt làm ảnh chính
              </button>}
              <button className="link image-remove" onClick={() => remove({ image, scope: label })}>Xóa</button>
            </div>
          </div>
        </article>
      })}
    </div>
    <Paging {...data.meta} />
  </section>
}
