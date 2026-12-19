import { useState } from 'react'
import { Link, Navigate, useParams, useNavigate, useSearchParams } from 'react-router'
import { Check, MessageCircle } from 'lucide-react'
import { Account } from '../account/Account'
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
  const { reviews, setReviews, orders } = useDemo(),
    { id } = useParams()
  const [score, rate] = useState(5)
  const [params] = useSearchParams()
  const [text, write] = useState('')
  const nav = useNavigate()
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
