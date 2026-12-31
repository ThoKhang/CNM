import { useQuery } from '@tanstack/react-query'
import { Bike, Package, ShoppingBag, Users, Wallet } from 'lucide-react'
import { useId, useState } from 'react'
import { Status } from '../../components/UI'
import { ApiError, http } from '../../lib/http'
import { formatPrice } from '../catalog/sample'
import { Heading, Table } from './Layout'

const orderLabels = {
  cho_thanh_toan: 'Chờ thanh toán',
  cho_xac_nhan: 'Chờ xác nhận',
  da_xac_nhan: 'Đã xác nhận',
  dang_giao: 'Đang giao',
  da_giao: 'Đã giao',
  da_huy: 'Đã hủy',
}
type OrderStatus = keyof typeof orderLabels
const orderColors = ['#667085', '#9a5800', '#1754dc', '#00758f', '#00764f', '#ad3546']
const zone = 'Asia/Ho_Chi_Minh'
const orderDate = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short', timeStyle: 'short', timeZone: zone,
})
const number = new Intl.NumberFormat('vi-VN')
type Period = { tu_ngay: string; den_ngay: string }
type RevenueDay = { ngay: string; thuc_thu: number; tong_thu: number; tong_hoan: number }
type DashboardData = Period & {
  tong: {
    tong_thu: number; tong_hoan: number; thuc_thu: number
    don_hang: number; don_can_xu_ly: number; khach_hang: number; san_pham: number; da_ban: number
    sap_het: number; het_hang: number
  }
  doanh_thu_theo_ngay: RevenueDay[]
  don_theo_trang_thai: Record<OrderStatus, number>
  ban_chay: { ma_san_pham: string; ten_san_pham: string; so_luong: number }[]
  canh_bao_ton: { ma_sku: string; ten_san_pham: string; so_luong_ton: number }[]
  don_can_xu_ly: {
    ma_hien_thi_don_hang: string; ten_nguoi_nhan: string; ngay_dat: string
    tong_tien: number; trang_thai_don_hang: OrderStatus
  }[]
}

function initialPeriod(): Period {
  const parts = new Intl.DateTimeFormat('vi-VN', {
    timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts()
  const den_ngay = ['year', 'month', 'day'].map((type) => parts.find((part) => part.type === type)?.value).join('-')
  const start = new Date(den_ngay)
  start.setUTCDate(start.getUTCDate() - 6)
  return { tu_ngay: start.toISOString().slice(0, 10), den_ngay }
}

export function Dashboard() {
  const dateId = useId()
  const [period, setPeriod] = useState(initialPeriod)
  const [draft, setDraft] = useState(period)
  const { data, error, isPending, isFetching, refetch } = useQuery({
    queryKey: ['admin-dashboard', period],
    queryFn: async ({ signal }) => (await http.get<{ data: DashboardData }>('/api/v1/admin/dashboard', {
      params: period, signal,
    })).data.data,
    retry: false,
  })
  const isAppliedPeriod = draft.tu_ngay === period.tu_ngay && draft.den_ngay === period.den_ngay
  const dateErrors = error instanceof ApiError && error.status === 422 ? error.errors : undefined
  const startError = isAppliedPeriod ? dateErrors?.tu_ngay?.join(' ') : undefined
  const endError = isAppliedPeriod ? dateErrors?.den_ngay?.join(' ') : undefined
  const hasDateErrors = dateErrors?.tu_ngay?.length || dateErrors?.den_ngay?.length
  const message = error instanceof ApiError
    ? Object.values(error.errors).flat()[0] ?? error.message
    : 'Không tải được thống kê. Vui lòng thử lại.'

  return (
    <>
      <Heading>Tổng quan</Heading>
      <form className="panel dashboard-period" onSubmit={(event) => {
        event.preventDefault()
        if (isAppliedPeriod) void refetch()
        else setPeriod(draft)
      }}>
        <div className="field">
          <label htmlFor={dateId + '-start'}>Từ ngày</label>
          <input id={dateId + '-start'} type="date" required value={draft.tu_ngay} max={draft.den_ngay}
            aria-invalid={!!startError} aria-describedby={startError ? dateId + '-start-error' : undefined}
            onChange={(e) => setDraft({ ...draft, tu_ngay: e.target.value })} />
          {startError && <span id={dateId + '-start-error'} className="field-error" role="alert">{startError}</span>}
        </div>
        <div className="field">
          <label htmlFor={dateId + '-end'}>Đến ngày</label>
          <input id={dateId + '-end'} type="date" required value={draft.den_ngay} min={draft.tu_ngay}
            aria-invalid={!!endError} aria-describedby={endError ? dateId + '-end-error' : undefined}
            onChange={(e) => setDraft({ ...draft, den_ngay: e.target.value })} />
          {endError && <span id={dateId + '-end-error'} className="field-error" role="alert">{endError}</span>}
        </div>
        <button className="primary" disabled={isFetching}>Áp dụng</button>
        <small>Giờ Việt Nam (UTC+7)</small>
      </form>
      {isPending && <p role="status">Đang tải thống kê…</p>}
      {error && !hasDateErrors && <p className="panel" role="alert">{message}</p>}
      {data && !error && <DashboardResults data={data} />}
    </>
  )
}

function DashboardResults({ data }: { data: DashboardData }) {
  const total = data.tong
  const statuses = (Object.keys(orderLabels) as OrderStatus[]).map((status, index) => ({
    status, count: data.don_theo_trang_thai[status], color: orderColors[index],
  }))
  const pending = total.don_can_xu_ly
  const metrics = [
    ['Doanh thu ròng', formatPrice(total.thuc_thu), 'Trong kỳ', Wallet],
    ['Đơn hàng', number.format(total.don_hang), `${number.format(pending)} đơn cần xử lý`, Package],
    ['Khách hàng', number.format(total.khach_hang), 'Tại thời điểm xem', Users],
    ['Sản phẩm', number.format(total.san_pham), 'Tại thời điểm xem', Bike],
    ['Đã bán', number.format(total.da_ban), 'Số lượng giao thành công trong kỳ', ShoppingBag],
  ] as const

  return (
    <>
      <section className="metrics" aria-label="Số liệu tổng quan">
        {metrics.map(([label, value, description, Icon]) => (
          <article key={label} className="panel">
            <div className="row">{label}<Icon size={20} aria-hidden="true" /></div>
            <strong>{value}</strong>
            <small>{description}</small>
          </article>
        ))}
      </section>
      <section className="graphs">
        <div className="panel">
          <h3>Doanh thu ròng theo ngày</h3>
          <p><small>Đã thu {formatPrice(total.tong_thu)} · Đã hoàn {formatPrice(total.tong_hoan)}</small></p>
          <RevenueChart days={data.doanh_thu_theo_ngay} />
        </div>
        <div className="panel">
          <h3>Đơn theo trạng thái</h3>
          <div className="breakdown" aria-hidden="true">
            {statuses.filter(({ count }) => count > 0).map(({ status, count, color }) => (
              <i key={status} style={{ background: color, flex: count }} />
            ))}
          </div>
          {statuses.map(({ status, count, color }) => (
            <div className="row" key={status}>
              <span className="actions"><i className="dot" style={{ background: color }} />{orderLabels[status]}</span>
              <b>{number.format(count)}</b>
            </div>
          ))}
        </div>
      </section>
      <section className="pair">
        <Table title="Bán chạy trong kỳ" columns={['Sản phẩm', 'Đã bán']}
          rows={data.ban_chay.map((item) => ({
            url: '/admin/san-pham/' + item.ma_san_pham,
            cells: [item.ten_san_pham, number.format(item.so_luong)],
          }))} />
        <div className="stack">
          <div className="panel">
            <h3>Tồn kho tại thời điểm xem</h3>
            <p>{number.format(total.sap_het)} SKU sắp hết (còn 1–3) · {number.format(total.het_hang)} SKU hết hàng</p>
          </div>
          <Table title="Cảnh báo tồn kho" columns={['SKU', 'Sản phẩm', 'Còn', 'Trạng thái']}
            rows={data.canh_bao_ton.map((item) => ({
              cells: [item.ma_sku, item.ten_san_pham, item.so_luong_ton,
                <Status key="status">{item.so_luong_ton === 0 ? 'Hết hàng' : 'Sắp hết'}</Status>],
            }))} />
        </div>
      </section>
      <Table title="Đơn cần xử lý trong kỳ" columns={['Mã đơn', 'Người nhận', 'Đặt lúc', 'Tổng tiền', 'Trạng thái']}
        rows={data.don_can_xu_ly.map((order) => ({
          cells: [order.ma_hien_thi_don_hang, order.ten_nguoi_nhan, orderDate.format(new Date(order.ngay_dat)),
            formatPrice(order.tong_tien), <Status key="status">{orderLabels[order.trang_thai_don_hang]}</Status>],
        }))} />
      {pending > data.don_can_xu_ly.length && <small>Đang hiển thị {data.don_can_xu_ly.length} đơn cần xử lý đặt sớm nhất.</small>}
    </>
  )
}

function RevenueChart({ days }: { days: RevenueDay[] }) {
  const values = days.map((day) => day.thuc_thu)
  const min = Math.min(0, ...values)
  const max = Math.max(0, ...values)
  const range = max - min || 1
  const zero = -min / range * 100
  return (
    <ul className="dashboard-revenue" tabIndex={0} aria-label="Doanh thu ròng từng ngày">
      {days.map(({ ngay, thuc_thu }) => (
        <li key={ngay}>
          <time dateTime={ngay}>{ngay.split('-').reverse().join('/')}</time>
          <div className="dashboard-track" aria-hidden="true">
            <i className="dashboard-zero" style={{ left: zero + '%' }} />
            <b className={thuc_thu < 0 ? 'negative' : ''} style={{
              left: ((Math.min(thuc_thu, 0) - min) / range * 100) + '%',
              width: (Math.abs(thuc_thu) / range * 100) + '%',
            }} />
          </div>
          <strong>{formatPrice(thuc_thu)}</strong>
        </li>
      ))}
    </ul>
  )
}
