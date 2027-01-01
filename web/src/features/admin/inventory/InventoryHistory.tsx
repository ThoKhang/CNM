import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { ApiError } from '../../../lib/http'
import { Heading } from '../Layout'
import { readFilters, validKeyword } from './filters'
import { filterError, labels, movementTime, validVariant, type HistoryFilters } from './history'
import { InventoryPaging } from './InventoryPaging'
import { InventoryProduct } from './InventoryTable'
import type { Movement } from './movement'
import { currentSku, inventoryQuery, recentMovements } from './queries'
import './inventory.css'

function Failure({ error, retry }: { error: Error; retry: () => void }) {
  const status = error instanceof ApiError ? error.status : 500
  const messages: Record<number, string> = {
    0: 'Không thể kết nối máy chủ.', 401: 'Phiên đăng nhập đã hết hạn.',
    403: 'Bạn không có quyền xem lịch sử kho.', 404: 'SKU không tồn tại.',
    419: 'Vui lòng đăng nhập lại.', 422: 'Bộ lọc không hợp lệ. Hãy kiểm tra lại.',
  }
  return <div role="alert" className="panel actions">
    {messages[status] ?? 'Không tải được dữ liệu kho.'}
    {(!status || status >= 500) && <button className="secondary" onClick={retry}>Thử lại</button>}
  </div>
}

function Picker() {
  const { state } = useLocation()
  const [draft, setDraft] = useState('')
  const [filters, setFilters] = useState(readFilters(new URLSearchParams()))
  const { data, error, isPaused, refetch } = useQuery(inventoryQuery(filters))
  return <section className="panel stack inventory">
    <h2>Chọn SKU để xem lịch sử</h2>
    <form className="actions" onSubmit={e => {
      e.preventDefault()
      if (validKeyword(draft)) setFilters({ ...filters, q: draft.trim(), page: 1 })
    }}>
      <input type="search" placeholder="Tìm SKU hoặc tên sản phẩm" aria-label="Tìm SKU hoặc tên sản phẩm"
        value={draft} onChange={e => setDraft(e.target.value)} />
      <button className="secondary">Tìm SKU</button>
    </form>
    {!validKeyword(draft) && <p role="alert">Từ khóa tối đa 280 ký tự.</p>}
    {isPaused ? <p>Đang ngoại tuyến.</p> : error ? <Failure error={error} retry={refetch} /> :
      !data ? <p role="status">Đang tải danh sách SKU…</p> : !data.data.length ?
        <p role="status">Không tìm thấy SKU phù hợp.</p> : <>
          {data.data.map(item => <Link key={item.ma_bien_the} className="row history-choice"
            state={{ stockSearch: state?.stockSearch, sku: item.ma_sku }}
            to={'?ma_bien_the=' + encodeURIComponent(item.ma_bien_the)}>
            <InventoryProduct item={item} details /><span className="link">Xem lịch sử</span>
          </Link>)}
          <InventoryPaging meta={data.meta} go={page => setFilters({ ...filters, page })}
            resize={per_page => setFilters({ ...filters, per_page, page: 1 })} />
        </>}
  </section>
}

function HistoryTable({ rows }: { rows: Movement[] }) {
  return <table aria-label="Lịch sử biến động kho">
    <thead><tr>{['Thời gian (VN)', 'Biến động', 'Trước', 'Thay đổi', 'Sau', 'Đơn hàng', 'Người thực hiện', 'Ghi chú']
      .map(title => <th key={title} scope="col">{title}</th>)}</tr></thead>
    <tbody>{rows.map(row => {
      const delta = row.so_luong_thay_doi
      return <tr key={row.ma_lich_su_ton_kho}>
        <td><time dateTime={row.ngay_tao}>{movementTime(row.ngay_tao)}</time><small>#{row.ma_lich_su_ton_kho}</small></td>
        <td><span className={'history-badge ' + row.loai_bien_dong}>{labels[row.loai_bien_dong]}</span></td>
        <td data-label="Trước">{row.so_luong_truoc}</td>
        <td data-label="Thay đổi"><strong className={delta > 0 ? 'positive' : 'negative'}>{delta > 0 && '+'}{delta}</strong></td>
        <td data-label="Sau">{row.so_luong_sau}</td>
        <td data-label="Đơn hàng">{row.ma_hien_thi_don_hang ?? '—'}
          {row.trang_thai_don_hang === 'da_huy' && <small>Đã hủy</small>}</td>
        <td data-label="Người thực hiện">{row.ten_nguoi_thuc_hien ?? '—'}</td>
        <td data-label="Ghi chú"><div className="history-note">{row.ghi_chu ?? '—'}</div></td>
      </tr>
    })}</tbody>
  </table>
}

function Ledger({ id }: { id: string }) {
  const [params, setParams] = useSearchParams()
  const { state } = useLocation()
  const { page, per_page, q } = readFilters(params)
  const applied: HistoryFilters = {
    q, loai_bien_dong: params.get('loai_bien_dong') ?? '',
    tu_ngay: params.get('tu_ngay') ?? '', den_ngay: params.get('den_ngay') ?? '',
  }
  const [draft, setDraft] = useState(applied)
  const issue = filterError(draft)
  const edited = draft.q.trim() !== q || (['loai_bien_dong', 'tu_ngay', 'den_ngay'] as const)
    .some(key => draft[key] !== (params.get(key) ?? ''))
  const ledger = useQuery({ ...recentMovements(id, page, per_page, applied), enabled: !issue && !edited })
  const { data, error, isPaused, isFetching } = ledger
  const sku = useQuery({ ...currentSku(id, state?.sku || ''), enabled: !error })
  const item = sku.data
  const meta = data?.meta
  const filtered = Object.values(draft).some(Boolean)

  function url(nextPage = 1, size = per_page) {
    const target = new URLSearchParams({ ma_bien_the: id, page: String(nextPage), per_page: String(size) })
    for (const [key, value] of Object.entries(draft)) if (value.trim()) target.set(key, value.trim())
    return target
  }
  if (!issue && !edited && !error && !isFetching && meta && page > meta.last_page) {
    return <Navigate replace state={state} to={'?' + url(meta.last_page)} />
  }
  return <>
    <section className="panel inventory row history-choice">
      {error ? <p>Biến thể #{id}</p> : sku.isPaused ? <p>Đang ngoại tuyến.</p> : sku.error ? <Failure error={sku.error} retry={sku.refetch} /> :
        sku.isFetching ? <p role="status">Đang tải SKU…</p> : item ? <><InventoryProduct item={item} details />
          <strong>Tồn hiện tại: {item.so_luong_ton}</strong></> :
          <p>{sku.isPending ? 'Đang tải SKU…' : 'Không tìm thấy thông tin kho cho biến thể #' + id}</p>}
      <Link className="secondary" to="/admin/kho/lich-su" state={state}>Chọn SKU khác</Link>
    </section>
    <form className="panel history-filters" onSubmit={e => {
      e.preventDefault()
      if (!issue) setParams(url(), { state })
    }}>
      <label>Loại biến động<select value={draft.loai_bien_dong}
        onChange={e => setDraft({ ...draft, loai_bien_dong: e.target.value })}>
        <option value="">Tất cả loại biến động</option>
        {Object.entries(labels).map(([key, name]) => <option value={key} key={key}>{name}</option>)}
      </select></label>
      <label>Mã đơn hàng<input type="search" value={draft.q} placeholder="Tìm theo mã đơn"
        onChange={e => setDraft({ ...draft, q: e.target.value })} /></label>
      <label>Từ ngày<input type="date" value={draft.tu_ngay}
        onChange={e => setDraft({ ...draft, tu_ngay: e.target.value })} /></label>
      <label>Đến ngày<input type="date" value={draft.den_ngay}
        onChange={e => setDraft({ ...draft, den_ngay: e.target.value })} /></label>
      <button className="primary" disabled={!!issue}>Áp dụng</button>
      <button type="button" className="secondary" onClick={() => setParams({ ma_bien_the: id }, { state })}>Xóa bộ lọc</button>
    </form>
    {issue ? <p role="alert" className="panel danger">{issue}</p> :
      edited ? <p className="panel">Nhấn Áp dụng để xem kết quả.</p> :
      isPaused ? <p role="status">Đang ngoại tuyến.</p> :
      error ? <Failure error={error} retry={ledger.refetch} /> :
      isFetching || !data || !meta || page > meta.last_page ? <p role="status">Đang tải lịch sử…</p> :
      !data.data.length ? <p className="panel" role="status">{filtered ? 'Không tìm thấy giao dịch theo bộ lọc.' :
        'SKU chưa có biến động.'}</p> :
      <section className="admin-table history-table" aria-busy={isFetching}>
        <div className="row inventory-summary"><strong>{meta.total} biến động</strong>
          Trang {page} / {meta.last_page}</div>
        <HistoryTable rows={data.data} />
        <InventoryPaging history meta={meta} go={n => setParams(url(n), { state })}
          resize={size => setParams(url(1, size), { state })} />
      </section>}
  </>
}

export function InventoryHistory() {
  const { state, key } = useLocation()
  const [params] = useSearchParams()
  const id = params.get('ma_bien_the')
  return <>
    <Heading action={<Link className="secondary" to={{ pathname: '/admin/kho', search: state?.stockSearch ?? '' }}>
      Quay lại kho</Link>}>Lịch sử biến động kho</Heading>
    {!id || !validVariant(id) ? <>
      {id && <p role="alert">Mã biến thể không hợp lệ.</p>}
      <Picker />
    </> : <Ledger key={key} id={id} />}
  </>
}
