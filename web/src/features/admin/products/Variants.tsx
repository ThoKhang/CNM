import { useState } from 'react'
import { VariantEditor, type VariantAction } from './VariantEditor'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight, Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { Modal } from '../../../components/Modal'
import { Status } from '../../../components/UI'
import { ApiError } from '../../../lib/http'
import { formatPrice } from '../../catalog/sample'
import { Heading } from '../Layout'
import { validId } from './form'
import { ProductError } from './productUI'
import { productQueries } from './queries'
import type { ProductVariant } from './types'
import './variants.css'

const path = '/admin/bien-the'
const size = (value: string) => value === 'khong_ap_dung' ? 'Không áp dụng' : value

function Paging({ page, last_page, total }: { page: number; last_page: number; total: number }) {
  const [params, setParams] = useSearchParams()
  function go(next: number) {
    const query = new URLSearchParams(params)
    query.set('page', String(next))
    query.delete('bien_the')
    setParams(query)
  }
  return (
    <div className="row pagination">
      <small>Tổng cộng {total}</small>
      <div className="actions">
        <button className="chip" aria-label="Trang trước" disabled={page <= 1} onClick={() => go(page - 1)}>
          <ChevronLeft size={16} />
        </button>
        <span>Trang {page} / {last_page}</span>
        <button className="chip" aria-label="Trang sau" disabled={page >= last_page} onClick={() => go(page + 1)}>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

function PickProduct({ legacy, page }: { legacy: string | null; page: number }) {
  const [params, setParams] = useSearchParams()
  const slug = legacy && legacy.length <= 280 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(legacy) && /[a-z]/.test(legacy)
    ? legacy : undefined
  const q = slug ?? params.get('q')?.trim().slice(0, 280)
  const { data, error, refetch, isPaused, isFetching } = useQuery(productQueries.list({
    q: q || undefined, page, per_page: slug ? 50 : 12, sort: 'moi_nhat',
  }))
  // Tìm kiếm A06 khớp cả một phần tên. Chỉ chuyển tự động khi slug khớp hoàn toàn.
  const match = slug && data?.data.find(item => item.duong_dan_tinh === slug)
  if (match && validId(match.ma_san_pham) && !isFetching && !error) {
    return <Navigate replace to={path + '?xe=' + match.ma_san_pham} />
  }
  return (
    <section className="stack variant-picker">
      <h3>Chọn sản phẩm để xem biến thể</h3>
      {legacy !== null && !isFetching && !error &&
        <p className="notice warn">Không xác định được sản phẩm từ liên kết này. Hãy tìm và chọn sản phẩm.</p>}
      <form className="actions" onSubmit={event => {
        event.preventDefault()
        const term = String(new FormData(event.currentTarget).get('q')).trim()
        setParams(term ? { q: term } : {})
      }}>
        <input key={q} name="q" type="search" maxLength={280} defaultValue={q} aria-label="Tìm sản phẩm"
          placeholder="Tên sản phẩm hoặc đường dẫn" />
        <button className="primary"><Search size={16} /> Tìm</button>
      </form>
      {error ? <ProductError error={error} retry={() => refetch()} /> :
        !data ? <Loading offline={isPaused} /> :
          <div className="admin-table">
            {data.data.length === 0 && <p role="status">Không tìm thấy sản phẩm.</p>}
            {data.data.map(item => (
              <Link key={item.ma_san_pham} className="row" to={path + '?xe=' + item.ma_san_pham}>
                <span>{item.ten_san_pham} · #{item.ma_san_pham}</span>
                <small>{item.so_bien_the} biến thể <ChevronRight size={15} /></small>
              </Link>
            ))}
            {data.meta.last_page > 1 && <Paging {...data.meta} />}
          </div>}
    </section>
  )
}

function Loading({ offline }: { offline: boolean }) {
  return <p role="status">{offline ? 'Đang ngoại tuyến. Dữ liệu sẽ tải khi kết nối lại.' : 'Đang tải…'}</p>
}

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
      {id ? <SelectedProduct key={id} id={id} page={page} /> : <PickProduct legacy={raw} page={page} />}
    </>
  )
}
