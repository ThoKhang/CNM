import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, CreditCard, Package } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { Empty } from '../../components/UI'
import { getSessionEpoch } from '../../lib/http'
import { Account } from '../account/Account'
import { useAuth } from '../auth/useAuth'
import { formatPrice } from '../catalog/sample'
import { useRefreshCart } from '../cart/queries'
import { paymentMode } from '../payment/mode'
import { OrderApiError, orderApi, orderDate, orderDetailKey, orderListKey, orderPath, type OrderFilters } from './orderApi'
import { CancelOrderDialog, OrderDelivery, OrderFilterForm, OrderHistory, OrderItems, OrderPagination, OrderState, PaymentState } from './OrderViews'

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
  const [filters, setFilters] = useState<OrderFilters>({})
  const orders = useQuery({
    queryKey: [...orderListKey, page, filters],
    queryFn: ({ signal }) => orderApi.list(page, filters, signal),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
  })
  return (
    <Account title="Đơn hàng của tôi" showProfile={false}>
      <OrderFilterForm apply={(next) => { setFilters(next); setPage(1) }} />
      {orders.isPending && <p className="panel" role="status">Đang tải đơn hàng…</p>}
      {orders.isError && <OrderLoadError error={orders.error} retry={() => void orders.refetch()} />}
      {!orders.isError && orders.data && (
        <>
          {!orders.data.data.length && <Empty><Package size={32} /><p>Không tìm thấy đơn hàng.</p><Link to="/xe-dap" className="primary">Khám phá xe đạp</Link></Empty>}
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
          <OrderPagination page={page} lastPage={orders.data.last_page} change={setPage} />
        </>
      )}
    </Account>
  )
}

export function CustomerOrderDetail() {
  const { id = '' } = useParams()
  return <OrderDetails key={id} id={id} />
}

function OrderDetails({ id }: { id: string }) {
  const { user, isUser } = useAuth()
  const { state } = useLocation()
  const client = useQueryClient()
  const navigate = useNavigate()
  const refreshCart = useRefreshCart()
  const [showCancel, setShowCancel] = useState(false)
  const result = useQuery({
    queryKey: orderDetailKey(id),
    queryFn: ({ signal }) => orderApi.detail(id, signal),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: 'always',
    refetchInterval: 15_000,
  })
  const cancel = useMutation({
    mutationFn: (reason: string) => orderApi.cancel(id, reason),
    onMutate: () => getSessionEpoch(),
    onSuccess: async (_, _reason, epoch) => {
      if (epoch !== getSessionEpoch()) return
      setShowCancel(false)
      await Promise.all([client.invalidateQueries({ queryKey: orderListKey }), result.refetch(), refreshCart()])
    },
    onError: async (_, _reason, epoch) => {
      if (epoch === getSessionEpoch()) await Promise.all([client.invalidateQueries({ queryKey: orderListKey }), result.refetch()])
    },
  })
  const reorder = useMutation({
    mutationFn: () => orderApi.reorder(id),
    onMutate: () => getSessionEpoch(),
    onSuccess: async (_, _input, epoch) => {
      if (epoch === getSessionEpoch()) await refreshCart()
    },
  })
  const order = result.isError ? undefined : result.data
  const canPay = order?.trang_thai_don_hang === 'cho_thanh_toan' && paymentMode === 'api'
  const canCancel = order?.trang_thai_don_hang === 'cho_thanh_toan' || order?.trang_thai_don_hang === 'cho_xac_nhan'
  const canReview = isUser && order?.trang_thai_don_hang === 'da_giao' && order.ma_nguoi_dung === user?.ma_nguoi_dung
  const unclearPayment = cancel.error instanceof OrderApiError && cancel.error.code === 'THANH_TOAN_CHUA_RO'
  const paymentCheckLink = order && unclearPayment && paymentMode === 'api' ? (
    <p className="muted">
      Trạng thái đơn được giữ theo máy chủ.{' '}
      <Link className="link" to={`/orders/${encodeURIComponent(order.ma_hien_thi_don_hang)}/payment`}>Kiểm tra trạng thái thanh toán</Link>
    </p>
  ) : null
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
              <PaymentState order={order} />
            </div>
            {order.trang_thai_don_hang === 'cho_thanh_toan' && <p>Hạn thanh toán {orderDate(order.han_thanh_toan)}</p>}
            <div className="actions checkout-actions">
              {canPay && <Link className="primary" to={`/orders/${encodeURIComponent(order.ma_hien_thi_don_hang)}/payment`}><CreditCard size={18} /> Đi đến thanh toán</Link>}
              {canCancel && <button className="secondary" disabled={cancel.isPending || reorder.isPending} onClick={() => { cancel.reset(); setShowCancel(true) }}>Hủy đơn</button>}
              <button className="secondary" disabled={reorder.isPending || cancel.isPending} onClick={() => reorder.mutate(undefined, { onSuccess: () => navigate('/gio-hang') })}>
                {reorder.isPending ? 'Đang thêm vào giỏ…' : 'Mua lại'}
              </button>
            </div>
            {reorder.error && <p className="danger" role="alert">{reorder.error.message}</p>}
            {!canCancel && cancel.error && <p className="danger" role="alert">{cancel.error.message}</p>}
          </section>
          <OrderHistory order={order} />
          <OrderItems order={order} lineAction={canReview ? (line) => line.da_danh_gia === false && (
            <Link className="secondary" to={`/danh-gia/${encodeURIComponent(id)}?item=${encodeURIComponent(line.ma_chi_tiet_don_hang)}`}>
              Đánh giá
            </Link>
          ) : undefined} />
          <OrderDelivery order={order} />
          {showCancel && (canCancel || cancel.isPending) && <CancelOrderDialog code={id} busy={cancel.isPending}
            error={cancel.error?.message} action={paymentCheckLink} close={() => setShowCancel(false)} confirm={(reason) => cancel.mutate(reason)} />}
        </>
      )}
    </Account>
  )
}
