import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { validId } from './form'
import { ProductError } from './productUI'
import { productQueries } from './queries'

export function Paging({ page, last_page, total }: { page: number; last_page: number; total: number }) {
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

export function PickProduct({ legacy, page, path, title }: { legacy: string | null; page: number; path: string; title: string }) {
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
      <h3>{title}</h3>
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

export function Loading({ offline }: { offline: boolean }) {
  return <p role="status">{offline ? 'Đang ngoại tuyến. Dữ liệu sẽ tải khi kết nối lại.' : 'Đang tải…'}</p>
}
