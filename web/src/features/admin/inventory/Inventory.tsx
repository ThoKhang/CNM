import { useQuery } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { ApiError } from '../../../lib/http'
import { Heading } from '../Layout'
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
  const { data, error, isFetching, isPaused, refetch } = useQuery(inventoryQuery())
  const status = error instanceof ApiError ? error.status : undefined
  const retry = ![401, 403, 419, 422].includes(status ?? -1)

  return <>
    <Heading action={data && !error && <button className="secondary" disabled={isFetching || isPaused}
      onClick={() => refetch()}><RefreshCw size={16} aria-hidden /> Làm mới</button>}>
      Tồn kho theo SKU
    </Heading>
    {isPaused ? <p className="panel" role="status">Đang ngoại tuyến. Dữ liệu sẽ tải khi có kết nối.</p> :
      error ? <div className="panel actions" role="alert">
        <span>{errorMessage(status ?? 500)}</span>
        {retry && <button className="secondary" disabled={isFetching} onClick={() => refetch()}>Thử lại</button>}
      </div> :
      !data ? <p className="panel" role="status">Đang tải tồn kho…</p> :
      <section className="admin-table inventory" aria-label="Danh sách tồn kho" aria-busy={isFetching}>
        <div className="row inventory-summary" role="status">
          <strong>Hiển thị {data.data.length} / {data.meta.total} SKU</strong>
          {isFetching ? <span>Đang làm mới…</span> : data.meta.total > 0 &&
            <span>Trang {data.meta.page} / {data.meta.last_page}</span>}
        </div>
        {data.data.length ? <InventoryTable items={data.data} /> : <p>Chưa có SKU trong kho.</p>}
      </section>}
  </>
}

export function InventoryHistoryPending() {
  return <>
    <Heading>Lịch sử biến động kho</Heading>
    <div className="panel stack">
      <p>Chức năng xem lịch sử biến động kho chưa khả dụng.</p>
      <Link className="link" to="/admin/kho">Quay lại kho</Link>
    </div>
  </>
}
