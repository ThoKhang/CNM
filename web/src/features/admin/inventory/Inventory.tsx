import { HistoryLink } from './HistoryLink'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, RefreshCw, RotateCcw, X } from 'lucide-react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { SearchBox } from '../../../components/UI'
import { filterParams, readFilters, validKeyword, type InventoryFilters } from './filters'
import { InventoryPaging } from './InventoryPaging'
import { stockStates } from './types'
import { ApiError } from '../../../lib/http'
import { Heading } from '../Layout'
import { MovementModal, type MovementTarget } from './MovementModal'
import type { Movement } from './movement'
import { InventoryTable } from './InventoryTable'
import { inventoryQuery } from './queries'
import './inventory.css'

function errorMessage(status: number) {
  switch (status) {
    case 0: return 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối.'
    case 401:
    case 419: return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    case 403: return 'Bạn không có quyền xem tồn kho.'
    case 422: return 'Tham số truy vấn tồn kho không hợp lệ.'
    case 503: return 'Dịch vụ kho tạm thời không khả dụng.'
    default: return 'Không tải được dữ liệu tồn kho. Vui lòng thử lại sau.'
  }
}

export function Inventory() {
  const opener = useRef<HTMLButtonElement | null>(null)
  const [target, setTarget] = useState<MovementTarget>()
  const [receipt, setReceipt] = useState<Movement>()
  const [params, setParams] = useSearchParams()
  const { key } = useLocation()
  const filters = useMemo(() => readFilters(params), [params])
  const [draft, setDraft] = useState({ key, value: filters.q })
  if (draft.key !== key) setDraft({ key, value: filters.q })
  const q = draft.value.trim()
  const invalid = !validKeyword(q)
  const changed = q !== filters.q
  const filtered = !!filters.q || filters.trang_thai_ton !== 'tat_ca'
  const { data, error, isFetching, isPaused, refetch } = useQuery(inventoryQuery(filters))
  const status = error instanceof ApiError ? error.status : undefined
  const retry = ![401, 403, 419, 422].includes(status ?? -1)

  useEffect(() => {
    if (target || !opener.current) return
    opener.current.focus()
    opener.current = null
  }, [target])

  function apply(change: Partial<InventoryFilters>) {
    const next = { ...filters, q, page: 1, ...change }
    if (!validKeyword(next.q)) return
    const target = filterParams(next)
    if (target.toString() !== filterParams(filters).toString()) setParams(target)
    else setDraft({ key, value: next.q })
  }

  useEffect(() => {
    if (!changed || invalid) return
    const timer = setTimeout(() => setParams(filterParams({ ...filters, q, page: 1 })), 350)
    return () => clearTimeout(timer)
  }, [changed, invalid, filters, q, setParams])

  const meta = data?.meta
  if (!target && !changed && meta && !error && !isFetching && !isPaused && meta.page > meta.last_page) {
    return <Navigate replace to={{ search: filterParams({ ...filters, page: meta.last_page }).toString() }} />
  }
  const start = meta ? (meta.page - 1) * meta.per_page + 1 : 1

  return <>
    <Heading action={!error && <button className="secondary" disabled={!data || isFetching || isPaused || changed || invalid}
      onClick={() => refetch()}><RefreshCw size={16} aria-hidden /> Làm mới</button>}>
      Tồn kho theo SKU
    </Heading>
    <form className="table-controls inventory-controls" role="search" onSubmit={event => {
      event.preventDefault()
      if (changed) apply({ q })
    }}>
      <div className="inventory-search">
        <SearchBox placeholder="Tìm SKU hoặc tên sản phẩm" value={draft.value}
          onChange={value => setDraft({ key, value })} />
        {draft.value && <button className="icon-button" type="button" aria-label="Xóa từ khóa"
          onClick={() => apply({ q: '' })}><X size={16} /></button>}
      </div>
      <label className="select">
        <select aria-label="Trạng thái tồn kho" disabled={invalid} value={filters.trang_thai_ton}
          onChange={e => apply({ trang_thai_ton: e.target.value as InventoryFilters['trang_thai_ton'] })}>
          <option value="tat_ca">Tất cả</option>
          {Object.entries(stockStates).map(([value, state]) =>
            <option key={value} value={value}>{state.label}</option>)}
        </select>
        <ChevronDown size={16} />
      </label>
      <button className="secondary" type="button" onClick={() => {
        setDraft({ key, value: '' })
        setParams({})
      }}><RotateCcw size={16} /> Xóa bộ lọc</button>
    </form>
    {receipt && <div className="panel row movement-receipt" role="status">
      <div>
        <strong>Đã {receipt.loai_bien_dong === 'nhap_hang' ? 'nhập hàng' : 'điều chỉnh tồn'} cho {receipt.ma_sku} · {receipt.so_luong_truoc} → {receipt.so_luong_sau}</strong>
        <HistoryLink item={receipt} />
        <div>Mã biến động #{receipt.ma_lich_su_ton_kho}</div>
        {(error || isPaused) && <p>Giao dịch đã được ghi nhận. Chỉ tải lại danh sách, không gửi lại giao dịch.</p>}
      </div>
      <button className="icon-button" aria-label="Đóng thông báo" onClick={() => setReceipt(undefined)}><X size={16} /></button>
    </div>}
    {target && <MovementModal {...target} close={() => setTarget(undefined)} saved={result => {
      setReceipt(result)
      setTarget(undefined)
    }} />}
    {invalid ? <p className="panel danger" role="alert">Từ khóa tối đa 280 ký tự.</p> :
      changed ? <p className="panel" role="status">Đang tìm kiếm…</p> :
      isPaused ? <p className="panel" role="status">Đang ngoại tuyến. Dữ liệu sẽ tải khi có kết nối.</p> :
      error ? <div className="panel actions" role="alert">
        <span>{errorMessage(status ?? 500)}</span>
        {retry && <button className="secondary" disabled={isFetching} onClick={() => refetch()}>Thử lại</button>}
      </div> :
      !data || !meta || meta.page > meta.last_page ? <p className="panel" role="status">Đang tải tồn kho…</p> :
      <section className="admin-table inventory" aria-label="Danh sách tồn kho" aria-busy={isFetching}>
        <div className="row inventory-summary" role="status">
          <strong>{meta.total ? 'Hiển thị ' + start + '–' + (start + data.data.length - 1) + ' trong ' + meta.total : '0'} SKU</strong>
          {isFetching ? <span>Đang làm mới…</span> : meta.total > 0 &&
            <span>Trang {meta.page} / {meta.last_page}</span>}
        </div>
        {data.data.length ? <InventoryTable refreshing={isFetching} items={data.data} open={(action, button) => {
          opener.current = button
          setReceipt(undefined)
          setTarget(action)
        }} /> :
          <p role="status">{filters.q ? 'Không tìm thấy SKU phù hợp.' : filtered ?
            'Không có sản phẩm thuộc trạng thái đã chọn.' : 'Chưa có SKU trong kho.'}</p>}
        {meta.total > 0 && <InventoryPaging meta={meta}
          go={page => apply({ page })} resize={per_page => apply({ per_page })} />}
      </section>}
  </>
}
