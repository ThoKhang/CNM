import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, useParams, useNavigate, useSearchParams } from 'react-router'
import { Check, MessageCircle } from 'lucide-react'
import { Account } from '../account/Account'
import { useAuth } from '../auth/useAuth'
import { orderApi } from './orderApi'
import { createReview, fetchMyReviews, resolveReviewOrderLine, ReviewApiError } from './reviewApi'
import { ItemRow } from './Shopping'
import { initialAddresses, orderTotal, useDemo, addressLine, states } from '../../demo'
import { SearchBox, Select, Stars, Status, Empty, Field } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { formatPrice, shipping, skuInfo, setQuantity } from '../catalog/sample'
import { BikeImage } from '../catalog/ShopPanels'

export function Progress({ status }: { status: number }) {
  if (status === 4) return <p className="notice">Đơn hàng đã hủy</p>
  return (
    <div className="progress">
      {states.slice(0, 4).map((s, i) => (
        <div key={s} className={i <= status ? 'done' : ''}>
          <b>{i <= status ? <Check size={16} /> : i + 1}</b>
          {s}
        </div>
      ))}
    </div>
  )
}
export function Orders() {
  const { orders, reviews, bag, setBag } = useDemo()
  const [q, query] = useState('')
  const [status, set] = useState('Tất cả trạng thái')
  const nav = useNavigate()
  const matches = orders.filter(
    (o) =>
      o.id.toLowerCase().includes(q.toLowerCase()) &&
      (!states.includes(status) || states[o.status] === status),
  )
  return (
    <Account title="Đơn hàng của tôi">
      <div className="pair">
        <SearchBox value={q} placeholder="Tìm theo mã đơn hàng" onChange={query} />
        <Select value={status} onChange={set} options={['Tất cả trạng thái', ...states]} />
      </div>
      {matches.map((o) => (
        <div key={o.id} className="panel">
          <div className="row">
            <Link to={'/don-hang/' + o.id}>
              <strong>{o.id}</strong>
            </Link>
            <small>{o.date}</small>
            <Status>{states[o.status]}</Status>
          </div>
          <hr />
          {o.items.map((l) => (
            <ItemRow key={l.sku} item={l} />
          ))}
          <div className="row">
            <small>Tổng gồm phí giao hàng　{formatPrice(orderTotal(o))}</small>
            <div className="actions">
              <Link to={'/don-hang/' + o.id} className="secondary">
                Chi tiết
              </Link>
              {o.status === 3 && !reviews.some((r) => r.id === o.id) && (
                <Link className="primary" to={'/danh-gia/' + o.id}>
                  Viết đánh giá
                </Link>
              )}
              {o.status >= 3 && (
                <button
                  className="secondary"
                  onClick={() => {
                    const added = o.items.reduce((next, l) => setQuantity(next, l.sku, l.quantity), bag)
                    setBag(added.map((l) => ({ ...l, checked: o.items.some((i) => i.sku === l.sku) })))
                    nav('/gio-hang')
                  }}
                >
                  Mua lại
                </button>
              )}
            </div>
          </div>
        </div>
      ))}
      {!matches.length && <Empty>Không có đơn phù hợp.</Empty>}
    </Account>
  )
}
export function OrderDetail() {
  const { id } = useParams(),
    { orders, setOrders } = useDemo()
  const order = orders.find((o) => o.id === id)
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [cancel, setCancel] = useState(params.has('huy'))
  if (!order) return <Navigate to="/don-hang" replace />
  const a = order.address || initialAddresses[0]
  function confirm() {
    if (!order) return
    const paid = order.payment === 'Đã thu'
    setOrders(
      orders.map((o) => (o === order ? { ...o, status: 4, payment: paid ? 'Đang hoàn' : 'Đã hủy' } : o)),
    )
    nav(paid ? '/ket-qua?tt=hoan&don=' + order.id : '/don-hang')
  }
  return (
    <Account
      title="Chi tiết đơn hàng"
      action={
        <Link to="/don-hang" className="link">
          ← Tất cả đơn hàng
        </Link>
      }
    >
      <div className="panel">
        <div className="row">
          <h3>{order.id}</h3>
          <Status>{order.payment}</Status>
        </div>
        <Progress status={order.status} />
      </div>
      <div className="panel">
        <h3>Sản phẩm</h3>
        {order.items.map((l) => (
          <ItemRow key={l.sku} item={l} />
        ))}
        <hr />
        <div className="row">
          Vận chuyển　{formatPrice(shipping)}
          <h3>Tổng cộng　{formatPrice(orderTotal(order))}</h3>
        </div>
      </div>
      <div className="pair">
        <div className="panel">
          <h3>Người nhận</h3>
          <p>
            {a.name}　/　{a.phone}
          </p>
          {addressLine(a)}
        </div>
        <div className="panel">
          <h3>Lịch sử đơn hàng</h3>
          <p>
            {states[order.status]}　·　{order.payment}
          </p>
          Đặt đơn ngày {order.date}
        </div>
      </div>
      <div className="row">
        {order.status === 0 && (
          <button className="secondary" onClick={() => setCancel(true)}>
            Hủy đơn hàng
          </button>
        )}
        {order.payment === 'Chờ thu' && (
          <Link to={'/ket-qua?tt=cho&don=' + order.id} className="link">
            Kiểm tra thanh toán
          </Link>
        )}
        <Link to="/tu-van" className="primary">
          <MessageCircle size={19} />
          Liên hệ hỗ trợ
        </Link>
      </div>
      {cancel && (
        <Modal title="Hủy đơn hàng này?" onClose={() => setCancel(false)}>
          <div className="stack">
            <p>
              {order.payment === 'Đã thu'
                ? 'Sau khi hủy, cửa hàng sẽ gửi yêu cầu hoàn tiền qua Stripe.'
                : 'Đơn chưa thanh toán sẽ được hủy.'}
            </p>
            <div className="row">
              <button className="secondary" onClick={() => setCancel(false)}>
                Giữ đơn
              </button>
              <button className="primary" onClick={confirm}>
                Xác nhận hủy
              </button>
            </div>
          </div>
        </Modal>
      )}
    </Account>
  )
}
export function Reviews() {
  const { user } = useAuth()
  const { reviews, setReviews, orders, notify } = useDemo()
  const { id } = useParams()
  const [score, rate] = useState(5)
  const [params] = useSearchParams()
  const [text, write] = useState('')
  const [selectedLineId, setSelectedLineId] = useState('')
  const nav = useNavigate()
  const queryClient = useQueryClient()
  const itemIdParam = params.get('item')

  const orderQuery = useQuery({
    queryKey: ['order-detail-for-review', id ?? ''],
    queryFn: ({ signal }) => orderApi.detail(id!, signal),
    enabled: Boolean(user && id),
  })

  const myReviewsQuery = useQuery({
    queryKey: ['my-reviews', user?.ma_nguoi_dung ?? 'guest'],
    queryFn: () => fetchMyReviews(),
    enabled: Boolean(user && !id),
  })

  const submitReview = useMutation({
    mutationFn: createReview,
    onSuccess: async (created) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-reviews'] }),
        queryClient.invalidateQueries({ queryKey: ['order-detail-for-review', id ?? ''] }),
        queryClient.invalidateQueries({ queryKey: ['product-reviews', created.duong_dan_tinh] }),
      ])
      notify('Đã gửi đánh giá sản phẩm.')
      nav('/tai-khoan/danh-gia')
    },
    onError: async (error) => {
      if (error instanceof ReviewApiError && error.status === 422) {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ['my-reviews'] }),
          queryClient.invalidateQueries({ queryKey: ['order-detail-for-review', id ?? ''] }),
        ])
      }
    },
  })

  if (user && id) {
    const apiOrder = orderQuery.data
    const lines = apiOrder?.dong ?? []
    const { line: apiLine, error: lineError } = resolveReviewOrderLine(
      lines,
      itemIdParam,
      selectedLineId,
    )
    const needsLineChoice = Boolean(
      apiOrder &&
        apiOrder.trang_thai_don_hang === 'da_giao' &&
        !lineError &&
        !apiLine &&
        lines.length > 1,
    )
    return (
      <Account title="Viết đánh giá">
        {orderQuery.isPending && <p className="panel" role="status">Đang tải thông tin đơn hàng…</p>}
        {orderQuery.isError && <p className="notice" role="alert">Không thể tải đơn hàng để đánh giá.</p>}
        {apiOrder && apiOrder.trang_thai_don_hang !== 'da_giao' && (
          <p className="notice">Chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã giao.</p>
        )}
        {apiOrder && apiOrder.trang_thai_don_hang === 'da_giao' && lineError && (
          <div className="panel">
            <p className="danger" role="alert">{lineError}</p>
            <Link to={`/don-hang/${encodeURIComponent(apiOrder.ma_hien_thi_don_hang)}`}>
              Quay lại đơn hàng
            </Link>
          </div>
        )}
        {needsLineChoice && (
          <div className="panel">
            <Field title="Chọn sản phẩm cần đánh giá trong đơn">
              <select
                value={selectedLineId}
                onChange={(e) => setSelectedLineId(e.target.value)}
              >
                <option value="">-- Chọn dòng sản phẩm --</option>
                {lines.map((line) => (
                  <option key={line.ma_chi_tiet_don_hang} value={line.ma_chi_tiet_don_hang}>
                    {line.ten_san_pham_luc_mua} ({line.ma_sku_luc_mua})
                  </option>
                ))}
              </select>
            </Field>
          </div>
        )}
        {apiOrder && apiOrder.trang_thai_don_hang === 'da_giao' && !lineError && apiLine && (
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault()
              if (submitReview.isPending) return
              if (!apiOrder.dong.some((d) => d.ma_chi_tiet_don_hang === apiLine.ma_chi_tiet_don_hang)) {
                return
              }
              submitReview.mutate({
                ma_chi_tiet_don_hang: apiLine.ma_chi_tiet_don_hang,
                so_sao: score,
                noi_dung_danh_gia: text.trim() || null,
              })
            }}
          >
            <div>
              <strong>{apiLine.ten_san_pham_luc_mua}</strong>
              <p className="muted">{apiLine.ma_sku_luc_mua} · {apiLine.thong_tin_bien_the_luc_mua}</p>
            </div>
            <hr />
            <h3>Bạn thấy sản phẩm thế nào?</h3>
            <div className="actions">
              <Stars value={score} change={rate} />
              {['', 'Rất tệ', 'Chưa hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'][score]}
            </div>
            <Field title="Nhận xét của bạn">
              <textarea
                value={text}
                maxLength={2000}
                disabled={submitReview.isPending}
                onChange={(e) => write(e.target.value)}
                placeholder="Chia sẻ trải nghiệm thực tế về chiếc xe..."
              />
            </Field>
            {submitReview.isError && (
              <p className="danger" role="alert">{submitReview.error.message}</p>
            )}
            <div className="row">
              <Link to={`/don-hang/${encodeURIComponent(apiOrder.ma_hien_thi_don_hang)}`}>Quay lại</Link>
              <button className="primary" disabled={submitReview.isPending}>
                {submitReview.isPending ? 'Đang gửi…' : 'Gửi đánh giá'}
              </button>
            </div>
          </form>
        )}
      </Account>
    )
  }

  if (user) {
    const apiReviews = myReviewsQuery.data?.data ?? []
    return (
      <Account title="Đánh giá của tôi">
        {myReviewsQuery.isPending && <p className="panel" role="status">Đang tải đánh giá của bạn…</p>}
        {myReviewsQuery.isError && (
          <p className="notice" role="alert">Không thể tải danh sách đánh giá.</p>
        )}
        {!myReviewsQuery.isPending && !myReviewsQuery.isError && !apiReviews.length && (
          <Empty>
            Bạn chưa viết đánh giá nào.
            <Link to="/don-hang" className="link">Xem đơn hàng đã giao →</Link>
          </Empty>
        )}
        {apiReviews.map((r) => (
          <div className="panel" key={r.ma_danh_gia}>
            <div className="row">
              <div>
                <strong>{r.ten_san_pham}</strong>
                {r.thong_tin_bien_the && <p className="muted">{r.thong_tin_bien_the}</p>}
                <Stars value={r.so_sao} />
              </div>
              <small className="muted">{new Date(r.ngay_tao).toLocaleDateString('vi-VN')}</small>
            </div>
            {r.noi_dung_danh_gia && <p>{r.noi_dung_danh_gia}</p>}
            <Link className="link" to={'/san-pham/' + r.duong_dan_tinh}>
              Xem sản phẩm →
            </Link>
          </div>
        ))}
      </Account>
    )
  }

  const order = orders.find((o) => o.id === id && o.status === 3)
  const item = order?.items.find((l) => l.sku === params.get('sku')) || order?.items[0]
  if (order && item && !reviews.some((r) => r.id === order.id && r.sku === item.sku))
    return (
      <Account title="Viết đánh giá">
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault()
            if (!text.trim()) return
            setReviews([
              {
                id: order.id,
                sku: item.sku,
                stars: score,
                text,
                date: new Date().toLocaleDateString('vi-VN'),
              },
              ...reviews,
            ])
            nav('/tai-khoan/danh-gia')
          }}
        >
          <ItemRow item={item} />
          <hr />
          <h3>Bạn thấy sản phẩm thế nào?</h3>
          <div className="actions">
            <Stars value={score} change={rate} />
            {['', 'Rất tệ', 'Chưa hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'][score]}
          </div>
          <Field title="Nhận xét của bạn">
            <textarea required value={text} onChange={(e) => write(e.target.value)} />
          </Field>
          <div className="row">
            <Link to="/don-hang">Quay lại</Link>
            <button className="primary" disabled={!text.trim()}>
              Gửi đánh giá
            </button>
          </div>
        </form>
      </Account>
    )
  return (
    <Account title="Đánh giá của tôi">
      {reviews.map((r) => {
        const b = skuInfo(r.sku).bike
        return (
          <div className="panel" key={r.id + r.sku}>
            <div className="list-item">
              <BikeImage bike={b} />
              <span>
                <strong>{b.name}</strong>
                <Stars value={r.stars} />
              </span>
              <small>{r.date}</small>
            </div>
            <p>{r.text}</p>
            <Link className="link" to={'/san-pham/' + b.id}>
              Xem sản phẩm →
            </Link>
          </div>
        )
      })}
    </Account>
  )
}
