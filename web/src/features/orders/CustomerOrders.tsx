import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, Package } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { Empty, Status } from '../../components/UI'
import { Account } from '../account/Account'
import { formatPrice } from '../catalog/sample'
import { OrderApiError, orderApi, orderDate, orderDetailKey, orderListKey, orderPath, type OrderSummary } from './orderApi'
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

function OrderState({ order }: { order: OrderSummary }) {
  return <Status>{orderStatuses[order.trang_thai_don_hang] ?? order.trang_thai_don_hang}</Status>
}

function OrderLoadError({ error, retry }: { error: Error; retry: () => void }) {
  const status = error instanceof OrderApiError ? error.status : undefined
  return (
    <Empty>
      <p role="alert">{error.message}</p>
      {status === 401 ? <Link className="primary" to="/dang-nhap">Đăng nhập</Link>
        : status === 404 ? <Link className="secondary" to="/don-hang">Về danh sách đơn</Link>
          : <button className="secondary" onClick={retry}>Thử lại</button>}
    </Empty>
  )
}

export function CustomerOrders() {
  const [page, setPage] = useState(1)
  const orders = useQuery({
    queryKey: [...orderListKey, page],
    queryFn: ({ signal }) => orderApi.list(page, signal),
    retry: false,
    gcTime: 0,
  })
  return (
    <Account title="Đơn hàng của tôi" showProfile={false}>
      {orders.isPending && <p className="panel" role="status">Đang tải đơn hàng…</p>}
      {orders.isError && <OrderLoadError error={orders.error} retry={() => void orders.refetch()} />}
      {!orders.isError && orders.data && (
        <>
          {!orders.data.data.length && <Empty><Package size={32} /><p>Bạn chưa có đơn hàng.</p><Link to="/xe-dap" className="primary">Khám phá xe đạp</Link></Empty>}
          {orders.data.data.map((order) => (
            <article className="panel" key={order.ma_hien_thi_don_hang}>
              <div className="row checkout-actions">
                <Link className="link" to={orderPath(order.ma_hien_thi_don_hang)}><strong>{order.ma_hien_thi_don_hang}</strong></Link>
                <OrderState order={order} />
              </div>
              <div className="row checkout-actions">
                <span>{orderDate(order.ngay_dat)}</span>
                <strong>{formatPrice(order.tong_tien)}</strong>
              </div>
            </article>
          ))}
          {orders.data.last_page > 1 && (
            <nav className="actions checkout-actions" aria-label="Trang đơn hàng">
              <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}><ArrowLeft size={16} /> Trang trước</button>
              <span>Trang {page} / {orders.data.last_page}</span>
              <button className="secondary" disabled={page >= orders.data.last_page} onClick={() => setPage(page + 1)}>Trang sau <ArrowRight size={16} /></button>
            </nav>
          )}
        </>
      )}
    </Account>
  )
}

export function CustomerOrderDetail() {
  const { id = '' } = useParams()
  const { state } = useLocation()
  const result = useQuery({
    queryKey: orderDetailKey(id),
    queryFn: ({ signal }) => orderApi.detail(id, signal),
    retry: false,
    gcTime: 0,
  })
  const order = result.isError ? undefined : result.data
  const canPay = order?.trang_thai_don_hang === 'cho_thanh_toan' && import.meta.env.VITE_PAYMENT_MODE === 'api'
  return (
    <Account title="Chi tiết đơn hàng" showProfile={false} action={<Link className="link" to="/don-hang">← Tất cả đơn hàng</Link>}>
      {result.isPending && <p className="panel" role="status">Đang tải chi tiết đơn hàng…</p>}
      {result.isError && <OrderLoadError error={result.error} retry={() => void result.refetch()} />}
      {order && (
        <>
          {state?.placed && <p className="notice checkout-confirmation" role="status"><CheckCircle2 size={20} /> Đặt hàng thành công.</p>}
          <section className="panel">
            <div className="row checkout-actions">
              <h2>{order.ma_hien_thi_don_hang}</h2>
              <OrderState order={order} />
            </div>
            <div className="row checkout-actions">
              <span>{orderDate(order.ngay_dat)}</span>
              <Status>{paymentStatuses[order.trang_thai_thanh_toan] ?? order.trang_thai_thanh_toan}</Status>
            </div>
            {order.trang_thai_don_hang === 'cho_thanh_toan' && <p>Hạn thanh toán {orderDate(order.han_thanh_toan)}</p>}
            {canPay && <div><Link className="primary" to={`/orders/${encodeURIComponent(order.ma_hien_thi_don_hang)}/payment`}><CreditCard size={18} /> Đi đến thanh toán</Link></div>}
          </section>
          <section className="panel cart-summary order-detail-totals">
            <h2>Sản phẩm</h2>
            {order.dong.map((line) => (
              <div className="row checkout-actions order-detail-line" key={line.ma_chi_tiet_don_hang}>
                <div>
                  <strong>{line.ten_san_pham_luc_mua}</strong>
                  <p className="muted">{line.ma_sku_luc_mua} · {line.thong_tin_bien_the_luc_mua} · SL {line.so_luong}</p>
                </div>
                <strong>{formatPrice(line.thanh_tien)}</strong>
              </div>
            ))}
            <OrderTotalsDisplay totals={order} />
          </section>
          <section className="panel">
            <h2>Giao hàng</h2>
            <p><strong>{order.ten_nguoi_nhan}</strong> · {order.so_dien_thoai_nhan}</p>
            <p>{order.dia_chi_giao_hang}</p>
            {order.ghi_chu && <p className="order-note">Ghi chú giao hàng · {order.ghi_chu}</p>}
          </section>
        </>
      )}
    </Account>
  )
}
