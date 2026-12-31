import { useState } from 'react'
import { VariantEditor, type VariantAction } from './VariantEditor'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react'
import { Modal } from '../../../components/Modal'
import { Status } from '../../../components/UI'
import { ApiError } from '../../../lib/http'
import { formatPrice } from '../../catalog/sample'
import { Heading } from '../Layout'
import { validId } from './form'
import { Loading, Paging, PickProduct } from './ProductPicker'
import { ProductError } from './productUI'
import { productQueries } from './queries'
import type { ProductVariant } from './types'
import './variants.css'

const path = '/admin/bien-the'
const size = (value: string) => value === 'khong_ap_dung' ? 'Không áp dụng' : value

function Sale({ item }: { item: ProductVariant }) {
  return <Status>{!item.trang_thai_ban ? 'Ngừng bán' : item.so_luong_ton === 0 ? 'Hết hàng' : 'Đang bán'}</Status>
}

function VariantDetail({ productId, id }: { productId: string; id: string }) {
  const { data, error, refetch, isPaused } = useQuery(productQueries.variant(productId, id))
  if (error instanceof ApiError && error.status === 404)
    return <p role="alert">Không tìm thấy biến thể hoặc biến thể không thuộc sản phẩm này.</p>
  if (error) return <ProductError error={error} retry={() => refetch()} />
  if (!data) return <Loading offline={isPaused} />
  if (data.ma_san_pham !== productId || data.ma_bien_the !== id)
    return <p role="alert">Biến thể không khớp với sản phẩm đã chọn.</p>
  return (
    <dl className="variant-detail">
      <dt>Mã sản phẩm</dt><dd>#{productId}</dd>
      <dt>Mã biến thể</dt><dd>#{id}</dd>
      <dt>Mã SKU</dt><dd>{data.ma_sku}</dd>
      <dt>Màu sắc</dt><dd>{data.mau_sac}</dd>
      <dt>Khung</dt><dd>{size(data.kich_thuoc_khung)}</dd>
      <dt>Bánh xe</dt><dd>{size(data.kich_thuoc_banh)}</dd>
      <dt>Giá bán</dt><dd>{formatPrice(data.gia_ban)}</dd>
      <dt>Tồn kho</dt><dd>{data.so_luong_ton}</dd>
      <dt>Trạng thái</dt><dd><Sale item={data} /></dd>
    </dl>
  )
}

function VariantList({ productId, page }: { productId: string; page: number }) {
  const [params, setParams] = useSearchParams()
  const selected = params.get('bien_the')
  const [action, setAction] = useState<VariantAction | null>(null)
  const { data, error, refetch, isPaused, isFetching } = useQuery(productQueries.variants(productId, { page, per_page: 12 }))
  if (error) return <ProductError error={error} retry={() => refetch()} />
  if (!data) return <Loading offline={isPaused} />
  if (page > data.meta.last_page && !isFetching)
    return <Navigate replace to={path + '?xe=' + productId + '&page=' + Math.max(1, data.meta.last_page)} />
  if (data.data.some(item => item.ma_san_pham !== productId))
    return <p role="alert">Danh sách biến thể không khớp với sản phẩm đã chọn.</p>

  function select(id?: string) {
    const next = new URLSearchParams(params)
    if (id) next.set('bien_the', id)
    else next.delete('bien_the')
    setParams(next, { replace: true })
  }

  return (
    <section className="table-wrap product-list variant-list" aria-label="Danh sách biến thể">
      <div className="actions">
        <button className="primary" onClick={() => setAction({ mode: 'create' })}>
          <Plus size={16} /> Thêm biến thể
        </button>
      </div>
      <div className="admin-table" aria-busy={isFetching}>
        {!data.data.length ? <p role="status">Sản phẩm chưa có biến thể.</p> : <>
          <div className="table-scroll">
            <table>
              <thead><tr>
                <th>Mã SKU</th><th>Màu sắc</th><th>Khung</th><th>Bánh xe</th>
                <th>Giá bán</th><th>Tồn kho</th><th>Trạng thái</th><th>Thao tác</th>
              </tr></thead>
              <tbody>{data.data.map(item => (
                <tr key={item.ma_bien_the}>
                  <td><span className="product-cell">{item.ma_sku}</span></td>
                  <td data-label="Màu sắc">{item.mau_sac}</td>
                  <td data-label="Khung">{size(item.kich_thuoc_khung)}</td>
                  <td data-label="Bánh xe">{size(item.kich_thuoc_banh)}</td>
                  <td data-label="Giá bán">{formatPrice(item.gia_ban)}</td>
                  <td data-label="Tồn kho">{item.so_luong_ton}</td>
                  <td data-label="Trạng thái"><Sale item={item} /></td>
                  <td><div className="actions">
                    <button className="icon-button" aria-label={'Xem chi tiết ' + item.ma_sku}
                      onClick={() => select(item.ma_bien_the)}><Eye size={18} /></button>
                    <button className="icon-button" aria-label={'Sửa ' + item.ma_sku}
                      onClick={() => setAction({ mode: 'edit', item })}><Pencil size={17} /></button>
                    <button className="icon-button product-warning" aria-label={'Xóa ' + item.ma_sku}
                      onClick={() => setAction({ mode: 'delete', item })}><Trash2 size={17} /></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <Paging {...data.meta} />
        </>}
      </div>
      {action && <VariantEditor action={action} productId={productId} close={() => setAction(null)} />}
      {selected !== null && <Modal title="Chi tiết biến thể" onClose={() => select()}>
        {validId(selected) ? <VariantDetail productId={productId} id={selected} /> :
          <p role="alert">Mã biến thể không hợp lệ.</p>}
      </Modal>}
    </section>
  )
}

function SelectedProduct({ id, page }: { id: string; page: number }) {
  const { data, error, refetch, isPaused } = useQuery(productQueries.detail(id))
  if (error) return <ProductError error={error} retry={() => refetch()} />
  if (!data) return <Loading offline={isPaused} />
  if (data.ma_san_pham !== id) return <p role="alert">Mã sản phẩm không khớp.</p>
  return (
    <>
      <Link className="actions link variant-parent" to={'/admin/san-pham/' + id}>
        {data.ten_san_pham} · #{id}
      </Link>
      <VariantList productId={id} page={page} />
    </>
  )
}

export function Variants() {
  const [params] = useSearchParams()
  const raw = params.get('xe')
  const id = validId(raw)
  const value = Number(params.get('page'))
  const page = Number.isInteger(value) && value > 0 && value <= 2147483647 ? value : 1
  return (
    <>
      <Heading action={id && <Link className="secondary" to={path}>Đổi sản phẩm</Link>}>Biến thể</Heading>
      {id ? <SelectedProduct key={id} id={id} page={page} /> : <PickProduct path={path} title="Chọn sản phẩm để xem biến thể" legacy={raw} page={page} />}
    </>
  )
}
