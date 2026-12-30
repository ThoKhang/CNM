import { useState, type ReactNode } from 'react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { Field, Status } from '../../components/UI'
import { formatPrice } from '../catalog/sample'
import { orderDate, type OrderDetail, type OrderFilters, type OrderSummary } from './orderApi'
import { OrderTotalsDisplay } from './OrderTotals'

const orderStatuses: Record<string, string> = {
  cho_thanh_toan: 'Chờ thanh toán',
  cho_xac_nhan: 'Chờ xác nhận',
  da_xac_nhan: 'Đã xác nhận',
  dang_giao: 'Đang giao',
  da_giao: 'Đã giao',
  da_huy: 'Đã hủy',
}

const paymentStatuses: Record<string, string> = {
  chua_thanh_toan: 'Chưa thanh toán',
  dang_xu_ly: 'Đang xử lý',
  da_thanh_toan: 'Đã thanh toán',
  that_bai: 'Thanh toán thất bại',
  het_han: 'Hết hạn thanh toán',
  hoan_tien: 'Đã hoàn tiền',
}

export function OrderState({ order }: { order: OrderSummary }) {
  return <Status>{orderStatuses[order.trang_thai_don_hang] ?? order.trang_thai_don_hang}</Status>
}

export function PaymentState({ order }: { order: OrderSummary }) {
  return <Status>{paymentStatuses[order.trang_thai_thanh_toan] ?? order.trang_thai_thanh_toan}</Status>
}

function statusOptions(statuses: Record<string, string>) {
  return Object.entries(statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)
}

export function OrderFilterForm({ admin = false, apply }: { admin?: boolean; apply: (filters: OrderFilters) => void }) {
  return (
    <form className="panel" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const value = (name: string) => String(data.get(name) ?? '').trim() || undefined
      apply({
        q: value('q'), trang_thai_don_hang: value('trang_thai_don_hang'),
        trang_thai_thanh_toan: value('trang_thai_thanh_toan'), tu_ngay: value('tu_ngay'), den_ngay: value('den_ngay'),
      })
    }} onReset={() => apply({})}>
      <div className="order-filters">
        <Field title="Mã đơn hàng"><input name="q" maxLength={40} /></Field>
        <Field title="Trạng thái đơn">
          <select name="trang_thai_don_hang"><option value="">Tất cả</option>{statusOptions(orderStatuses)}</select>
        </Field>
        {admin && <>
          <Field title="Trạng thái thanh toán">
            <select name="trang_thai_thanh_toan"><option value="">Tất cả</option>{statusOptions(paymentStatuses)}</select>
          </Field>
          <Field title="Đặt từ ngày"><input name="tu_ngay" type="date" /></Field>
          <Field title="Đặt đến ngày"><input name="den_ngay" type="date" /></Field>
        </>}
      </div>
      <div className="actions checkout-actions">
        <button className="primary">Tìm đơn hàng</button>
        <button className="secondary" type="reset">Xóa bộ lọc</button>
      </div>
    </form>
  )
}

export function OrderPagination({ page, lastPage, change }: { page: number; lastPage: number; change: (page: number) => void }) {
  if (page <= 1 && lastPage <= 1) return null
  return (
    <nav className="actions checkout-actions" aria-label="Trang đơn hàng">
      <button className="secondary" disabled={page <= 1} onClick={() => change(page - 1)}><ArrowLeft size={16} /> Trang trước</button>
      <span>Trang {page} / {lastPage}</span>
      <button className="secondary" disabled={page >= lastPage} onClick={() => change(page + 1)}>Trang sau <ArrowRight size={16} /></button>
    </nav>
  )
}

export function OrderItems({ order }: { order: OrderDetail }) {
  const delivered = order.trang_thai_don_hang === 'da_giao'
  return (
    <section className="panel cart-summary order-detail-totals">
      <h2>Sản phẩm</h2>
      {order.dong.map((line) => (
        <div className="row checkout-actions order-detail-line" key={line.ma_chi_tiet_don_hang}>
          <div>
            <strong>{line.ten_san_pham_luc_mua}</strong>
            <p className="muted">{line.ma_sku_luc_mua} · {line.thong_tin_bien_the_luc_mua} · SL {line.so_luong}</p>
          </div>
          <div className="actions">
            <strong>{formatPrice(line.thanh_tien)}</strong>
            {delivered && (
              <Link
                className="secondary"
                to={`/danh-gia/${encodeURIComponent(order.ma_hien_thi_don_hang)}?item=${encodeURIComponent(line.ma_chi_tiet_don_hang)}`}
              >
                Đánh giá
              </Link>
            )}
          </div>
        </div>
      ))}
      <OrderTotalsDisplay totals={order} />
    </section>
  )
}

export function OrderDelivery({ order }: { order: OrderDetail }) {
  return (
    <section className="panel">
      <h2>Giao hàng</h2>
      <p><strong>{order.ten_nguoi_nhan}</strong> · {order.so_dien_thoai_nhan}</p>
      <p>{order.dia_chi_giao_hang}</p>
      {order.ghi_chu && <p className="order-note">Ghi chú giao hàng · {order.ghi_chu}</p>}
    </section>
  )
}

export function OrderHistory({ order, admin = false }: { order: OrderDetail; admin?: boolean }) {
  return (
    <section className="panel">
      <h2>{admin ? 'Lịch sử đơn hàng' : 'Tiến trình đơn hàng'}</h2>
      <ol className="order-history">
        {order.lich_su.map((entry, index) => (
          <li key={index}>
            <strong>{orderStatuses[entry.trang_thai_moi] ?? entry.trang_thai_moi}</strong>
            <time dateTime={entry.ngay_tao}>{orderDate(entry.ngay_tao)}</time>
            {admin && entry.ghi_chu && <p className="order-note">{entry.ghi_chu}</p>}
          </li>
        ))}
      </ol>
      {order.ly_do_huy && <p className="order-note">Lý do hủy · {order.ly_do_huy}</p>}
    </section>
  )
}

export function CancelOrderDialog({ code, busy, error, action, requireReturn = false, close, confirm }: {
  code: string; busy: boolean; error?: string; action?: ReactNode; requireReturn?: boolean
  close: () => void; confirm: (reason: string, returned: boolean) => void
}) {
  const [reason, setReason] = useState('')
  const [returned, setReturned] = useState(false)
  return (
    <Modal title={`Hủy đơn ${code}`} onClose={close} busy={busy}>
      <form className="stack" onSubmit={(event) => {
        event.preventDefault()
        if (reason.trim() && (!requireReturn || returned) && !busy) confirm(reason.trim(), returned)
      }}>
        <Field title="Lý do hủy">
          <textarea required maxLength={255} rows={3} value={reason} disabled={busy} onChange={(event) => setReason(event.target.value)} />
        </Field>
        {requireReturn && <label><input type="checkbox" checked={returned} disabled={busy} onChange={(event) => setReturned(event.target.checked)} /> Đã nhận lại hàng</label>}
        {error && <p className="danger" role="alert">{error}</p>}
        {action}
        <div className="actions checkout-actions">
          <button type="button" className="secondary" disabled={busy} onClick={close}>Quay lại</button>
          <button className="primary" disabled={busy || !reason.trim() || (requireReturn && !returned)}>Xác nhận hủy</button>
        </div>
      </form>
    </Modal>
  )
}
