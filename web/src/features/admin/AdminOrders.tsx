import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { formatPrice } from '../catalog/sample'
import { getSessionEpoch } from '../../lib/http'
import { OrderApiError, orderApi, orderDate, type OrderFilters, type OrderTransition } from '../orders/orderApi'
import { CancelOrderDialog, OrderDelivery, OrderFilterForm, OrderHistory, OrderItems, OrderPagination, OrderState, PaymentState } from '../orders/OrderViews'
import { Heading, Table } from './Layout'

const ordersPath = '/admin/don-hang'
const listKey = ['admin-orders'] as const
const transitions = {
  cho_xac_nhan: { target: 'da_xac_nhan', label: 'Xác nhận đơn' },
  da_xac_nhan: { target: 'dang_giao', label: 'Bắt đầu giao' },
  dang_giao: { target: 'da_giao', label: 'Xác nhận đã giao' },
} as const

export function AdminOrders() {
  const { id } = useParams()
  return id ? <AdminOrderDetail key={id} id={id} /> : <AdminOrderList />
}

function AdminOrderList() {
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<OrderFilters>({})
  const orders = useQuery({
    queryKey: [...listKey, page, filters],
    queryFn: ({ signal }) => orderApi.adminList(page, filters, signal),
    retry: false,
    refetchOnWindowFocus: 'always',
  })
  return (
    <>
      <Heading>Đơn hàng</Heading>
      <OrderFilterForm admin apply={(next) => { setFilters(next); setPage(1) }} />
      {orders.isPending && <p role="status">Đang tải đơn hàng…</p>}
      {orders.isError && <OrderError error={orders.error} retry={() => void orders.refetch()} />}
      {!orders.isError && orders.data && <>
        <Table
          columns={['Mã đơn', 'Người nhận', 'Ngày đặt', 'Tổng tiền', 'Đơn hàng', 'Thanh toán']}
          rows={orders.data.data.map((order) => ({
            cells: [order.ma_hien_thi_don_hang, order.ten_nguoi_nhan ?? order.ma_nguoi_dung,
              orderDate(order.ngay_dat), formatPrice(order.tong_tien),
              <OrderState key="order" order={order} />, <PaymentState key="payment" order={order} />],
            url: `${ordersPath}/${encodeURIComponent(order.ma_hien_thi_don_hang)}`,
          }))}
          pageSize={orders.data.data.length}
        />
        <OrderPagination page={page} lastPage={orders.data.last_page} change={setPage} />
      </>}
    </>
  )
}

function OrderError({ error, retry }: { error: Error; retry: () => void }) {
  return <div className="panel"><p className="danger" role="alert">{error.message}</p>
    {!(error instanceof OrderApiError && error.status === 404) && <button className="secondary" onClick={retry}>Thử lại</button>}
  </div>
}

function AdminOrderDetail({ id }: { id: string }) {
  const client = useQueryClient()
  const [showCancel, setShowCancel] = useState(false)
  const orderResult = useQuery({
    queryKey: ['admin-order', id],
    queryFn: ({ signal }) => orderApi.adminDetail(id, signal),
    retry: false,
    refetchOnWindowFocus: 'always',
    refetchInterval: 15_000,
  })
  const change = useMutation({
    mutationFn: (input: OrderTransition) => orderApi.transition(id, input),
    onMutate: () => getSessionEpoch(),
    onSuccess: async (_, _input, epoch) => {
      if (epoch !== getSessionEpoch()) return
      setShowCancel(false)
      await Promise.all([client.invalidateQueries({ queryKey: listKey }), orderResult.refetch()])
    },
    onError: async (_, _input, epoch) => {
      if (epoch === getSessionEpoch()) await Promise.all([client.invalidateQueries({ queryKey: listKey }), orderResult.refetch()])
    },
  })
  const order = orderResult.isError ? undefined : orderResult.data
  const status = order?.trang_thai_don_hang ?? ''
  const next = transitions[status as keyof typeof transitions]
  const canCancel = ['cho_thanh_toan', 'cho_xac_nhan', 'da_xac_nhan', 'dang_giao'].includes(status)
  return (
    <>
      <Heading action={<Link className="secondary" to={ordersPath}>Danh sách đơn</Link>}>{id}</Heading>
      {orderResult.isPending && <p role="status">Đang tải đơn hàng…</p>}
      {orderResult.isError && <OrderError error={orderResult.error} retry={() => void orderResult.refetch()} />}
      {order && <>
        <section className="panel">
          <div className="row checkout-actions"><OrderState order={order} /><PaymentState order={order} /><time>{orderDate(order.ngay_dat)}</time></div>
          <div className="actions checkout-actions">
            {next && <button className="primary" disabled={change.isPending} onClick={() => change.mutate({ trang_thai_don_hang: next.target })}>{next.label}</button>}
            {canCancel && <button className="secondary" disabled={change.isPending} onClick={() => { change.reset(); setShowCancel(true) }}>Hủy đơn</button>}
            <Link className="link" to={`/admin/payments?q=${encodeURIComponent(id)}`}>Giao dịch Stripe</Link>
          </div>
          {change.error && (!showCancel || !canCancel) && <p className="danger" role="alert">{change.error.message}</p>}
        </section>
        <div className="admin-split">
          <OrderItems order={order} />
          <OrderDelivery order={order} />
          <OrderHistory order={order} admin />
        </div>
        {showCancel && (canCancel || change.isPending) && <CancelOrderDialog code={id} busy={change.isPending}
          error={change.error?.message} requireReturn={status === 'dang_giao'} close={() => setShowCancel(false)}
          confirm={(reason, returned) => change.mutate({ trang_thai_don_hang: 'da_huy', ly_do_huy: reason, da_nhan_lai_hang: returned })} />}
      </>}
    </>
  )
}
