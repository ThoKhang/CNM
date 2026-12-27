import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Trash2,
  CreditCard,
  Clock3,
  CircleCheck,
  CircleX,
  TimerOff,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { addressLine, orderTotal, useDemo, type Order } from '../../demo'
import { Crumb, Empty, Field, Quantity, Status } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { AddressForm } from '../account/Account'
import { fetchAddresses, isUnauthenticatedOrOffline } from '../account/addressApi'
import { resolveDefaultAddress } from '../account/addressModel'
import { BikeImage } from '../catalog/ShopPanels'
import {
  type BagItem,
  itemCount,
  formatPrice,
  setQuantity,
  skuInfo,
  subtotal,
  variants,
  spec,
  shipping,
} from '../catalog/sample'
import './orders.css'

export function ItemRow({ item }: { item: BagItem }) {
  const v = skuInfo(item.sku)
  return (
    <div className="row item">
      <Link className="list-item" to={'/san-pham/' + v.bike.id}>
        <BikeImage bike={v.bike} />
        <span>
          <strong>{v.bike.name}</strong>
          {spec(v.bike, v.size)}　× {item.quantity}
        </span>
      </Link>
      <strong>{formatPrice(v.price * item.quantity)}</strong>
    </div>
  )
}
function Summary({
  items,
  checkout = false,
  next,
  blocked,
}: {
  items: BagItem[]
  checkout?: boolean
  next: () => void
  blocked?: boolean
}) {
  const total = subtotal(items)
  return (
    <aside className="panel summary">
      <h2>Tóm tắt đơn hàng</h2>
      <div className="row">
        Tiền hàng ({itemCount(items)})<strong>{formatPrice(total)}</strong>
      </div>
      <div className="row">
        Vận chuyển<span>{checkout ? formatPrice(shipping) : 'Tính khi đặt hàng'}</span>
      </div>
      <hr />
      <div className="row summary-total" aria-live="polite" aria-atomic="true">
        <strong>{checkout ? 'Tổng cộng' : 'Tạm tính'}</strong>
        <strong className="price">{formatPrice(total + (checkout ? shipping : 0))}</strong>
      </div>
      <button className="primary" disabled={!items.length || blocked} onClick={next}>
        {checkout ? 'Đặt hàng & mở Stripe' : 'Tiếp tục thanh toán'}
        <ArrowRight size={19} />
      </button>
      <small>
        {checkout
          ? 'Mô phỏng thanh toán, không trừ tiền thật.'
          : items.length
            ? 'Chỉ tính những sản phẩm bạn đã chọn.'
            : 'Chọn ít nhất một sản phẩm để tiếp tục.'}
      </small>
    </aside>
  )
}
export function Cart() {
  const { bag, setBag } = useDemo()
  const [remove, ask] = useState('')
  const [params, set] = useSearchParams()
  const navigate = useNavigate(),
    checked = bag.filter((l) => l.checked)
  return (
    <main className="container page shopping-page">
      <Crumb>Giỏ hàng</Crumb>
      <div className="bag-heading">
        <h1 className="display">
          Giỏ hàng <span>({itemCount(bag)})</span>
        </h1>
        {bag.length > 0 && (
          <Link className="text-link" to="/xe-dap">
            <ArrowLeft size={17} /> Tiếp tục mua sắm
          </Link>
        )}
      </div>
      {!bag.length ? (
        <section className="empty-cart">
          <ShoppingBag size={34} />
          <h2>Giỏ hàng đang trống</h2>
          <p>Khám phá các dòng xe và phụ kiện cho chuyến đi tiếp theo.</p>
          <Link className="cta" to="/xe-dap">
            Khám phá xe <ArrowRight size={18} />
          </Link>
        </section>
      ) : (
        <div className="shopping-grid">
          <section className="cart-items" aria-label="Sản phẩm trong giỏ">
            <div className="row">
              <label className="actions">
                <input
                  type="checkbox"
                  ref={(input) => {
                    if (input) input.indeterminate = checked.length > 0 && checked.length < bag.length
                  }}
                  checked={checked.length === bag.length}
                  onChange={(e) => setBag(bag.map((l) => ({ ...l, checked: e.target.checked })))}
                />
                Chọn tất cả
              </label>
              <button className="danger" onClick={() => ask('all')}>
                Xóa tất cả
              </button>
            </div>
            {bag.map((l) => {
              const v = skuInfo(l.sku)
              return (
                <article key={l.sku} className="bag-line">
                  <input
                    type="checkbox"
                    aria-label={'Chọn ' + v.bike.name}
                    checked={l.checked}
                    onChange={() =>
                      setBag(bag.map((row) => (row === l ? { ...row, checked: !l.checked } : row)))
                    }
                  />
                  <Link className="bag-photo" to={'/san-pham/' + v.bike.id} tabIndex={-1}>
                    <BikeImage bike={v.bike} />
                  </Link>
                  <div className="stack">
                    <Link to={'/san-pham/' + v.bike.id}>
                      <h3>{v.bike.name}</h3>
                    </Link>
                    <small>{spec(v.bike, v.size)}</small>
                    <Quantity
                      qty={l.quantity}
                      max={v.stock}
                      set={(n) => setBag(setQuantity(bag, l.sku, n))}
                    />
                  </div>
                  <div className="stack">
                    <strong>{formatPrice(v.price * l.quantity)}</strong>
                    <button
                      className="icon-button"
                      aria-label={'Xóa ' + v.bike.name}
                      onClick={() => ask(l.sku)}
                    >
                      <Trash2 size={19} />
                    </button>
                  </div>
                </article>
              )
            })}
          </section>
          <Summary items={checked} next={() => navigate('/thanh-toan')} />
        </div>
      )}
      {remove && (
        <Modal
          title={remove === 'all' ? 'Xóa toàn bộ giỏ hàng?' : 'Xóa ' + skuInfo(remove).bike.name + '?'}
          onClose={() => ask('')}
        >
          <div className="row">
            <button className="secondary" onClick={() => ask('')}>
              Hủy
            </button>
            <button
              className="primary"
              onClick={() => {
                setBag(remove === 'all' ? [] : setQuantity(bag, remove, 0))
                ask('')
              }}
            >
              Xác nhận xóa
            </button>
          </div>
        </Modal>
      )}
      {params.has('doi-gia') && (
        <Modal title="Giá sản phẩm đã thay đổi" onClose={() => set({})}>
          <div className="stack">
            <p>Đi Học 01　·　Đen / M / 27.5″</p>
            <h3>6.250.000 ₫ → 6.400.000 ₫</h3>
            <p>Kiểm tra tổng mới trước khi tiếp tục.</p>
            <div className="row">
              <button
                className="secondary"
                onClick={() => {
                  setBag(bag.filter((l) => l.sku !== 'DH01-DEN-M-275'))
                  set({})
                }}
              >
                Bỏ dòng này
              </button>
              <button className="primary" onClick={() => set({})}>
                Chấp nhận giá mới
              </button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  )
}

export function Checkout() {
  const [params] = useSearchParams()
  const { bag, setBag, addresses, setAddresses, orders, setOrders } = useDemo()
  const [manualId, pick] = useState<string | null>(null)
  const [choosing, choose] = useState(false)
  const [adding, add] = useState(false)
  const [note, setNote] = useState('')
  const nav = useNavigate()
  useEffect(() => {
    let active = true
    fetchAddresses()
      .then((list) => {
        if (active) setAddresses(list)
      })
      .catch((error) => {
        if (!active || isUnauthenticatedOrOffline(error)) return
      })
    return () => {
      active = false
    }
  }, [setAddresses])
  const address =
    (manualId ? addresses.find((a) => a.id === manualId) : undefined) ??
    resolveDefaultAddress(addresses)
  const id = address?.id
  const direct = variants.find((v) => v.sku === params.get('sku') && v.stock)
  const items = params.has('sku')
    ? direct
      ? [
          {
            sku: direct.sku,
            checked: true,
            quantity: Math.min(direct.stock, Math.max(1, parseInt(params.get('sl') || '1', 10) || 1)),
          },
        ]
      : []
    : bag.filter((l) => l.checked)
  function place() {
    if (!address || !items.length) return
    const order: Order = {
      id: 'XD-DEMO-' + (orders.length + 1),
      date: new Date().toLocaleDateString('vi-VN'),
      status: 0,
      items,
      address,
      note,
      payment: 'Chờ thu',
    }
    setOrders([order, ...orders])
    if (!direct) setBag(bag.filter((x) => !x.checked))
    nav('/ket-qua?tt=cho&don=' + order.id, { replace: true })
  }
  return (
    <main className="container page shopping-page">
      <Crumb>Xác nhận đơn hàng</Crumb>
      <h1 className="display">Xác nhận đơn hàng</h1>
      {!items.length ? (
        <Empty>
          Chưa có sản phẩm được chọn.
          <Link className="link" to="/gio-hang">
            Về giỏ hàng
          </Link>
        </Empty>
      ) : (
        <div className="shopping-grid">
          <section className="stack">
            <div className="panel">
              <div className="row">
                <h3>Địa chỉ nhận hàng</h3>
                {addresses.length > 0 && (
                  <button className="link" onClick={() => choose(!choosing)}>
                    Đổi địa chỉ
                  </button>
                )}
              </div>
              {choosing
                ? addresses.map((a) => (
                    <label className="actions" key={a.id}>
                      <input
                        type="radio"
                        checked={id === a.id}
                        onChange={() => {
                          pick(a.id)
                          choose(false)
                        }}
                      />
                      {addressLine(a)}
                    </label>
                  ))
                : address ? (
                    <>
                      <strong>
                        {address.name}　/　{address.phone}
                      </strong>
                      <p>{addressLine(address)}</p>
                    </>
                  ) : (
                    <p className="muted">
                      Chưa có địa chỉ giao hàng. Vui lòng thêm địa chỉ mới để tiếp tục đặt hàng.
                    </p>
                  )}
              <button className="link" onClick={() => add(true)}>
                ＋ Thêm địa chỉ mới
              </button>
            </div>
            <div className="panel">
              <h3>Sản phẩm đã chọn</h3>
              {items.map((l) => (
                <ItemRow item={l} key={l.sku} />
              ))}
            </div>
            <div className="panel">
              <h3>Giao hàng & thanh toán</h3>
              <Field title="Ghi chú cho cửa hàng">
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Gọi trước khi giao."
                />
              </Field>
              <div className="actions">
                <CreditCard color="var(--accent)" />
                Thanh toán trực tuyến qua Stripe Checkout
              </div>
            </div>
          </section>
          <Summary checkout items={items} blocked={!address} next={place} />
        </div>
      )}
      {adding && (
        <AddressForm
          finish={(a) => {
            if (a) pick(a.id)
            add(false)
            choose(false)
          }}
        />
      )}
    </main>
  )
}

const results: Record<string, [string, string, string, string, LucideIcon]> = {
  ok: [
    'Thanh toán thành công',
    'Đã thu',
    'Cửa hàng đã nhận thanh toán. Đơn đang chờ xác nhận.',
    'Xem đơn hàng',
    CircleCheck,
  ],
  cho: [
    'Đang kiểm tra thanh toán',
    'Đang xử lý',
    'Vui lòng đợi kết quả. Đừng thanh toán lại khi giao dịch đang xử lý.',
    'Kiểm tra lại',
    Clock3,
  ],
  loi: [
    'Thanh toán thất bại',
    'Thất bại',
    'Đơn vẫn còn hiệu lực. Bạn có thể mở lại Stripe cho cùng đơn hàng.',
    'Thanh toán lại',
    CircleX,
  ],
  het: [
    'Phiên thanh toán đã hết hạn',
    'Hết hạn',
    'Kiểm tra trạng thái đơn trước khi tiếp tục.',
    'Kiểm tra đơn',
    TimerOff,
  ],
  hoan: [
    'Hoàn tiền cho đơn hàng',
    'Đang hoàn',
    'Đã gửi yêu cầu hoàn toàn bộ giao dịch. Chúng tôi sẽ gửi email khi có kết quả.',
    'Xem giao dịch',
    RefreshCw,
  ],
  xong: [
    'Hoàn tiền thành công',
    'Đã hoàn',
    'Giao dịch hoàn đã được xác nhận. Bạn có thể xem biên nhận trong email.',
    'Xem email',
    CircleCheck,
  ],
}
export function Payment() {
  const [params, set] = useSearchParams()
  const { orders, setOrders } = useDemo()
  const nav = useNavigate()
  const order = orders.find((o) => o.id === params.get('don')) || orders[0]
  const requested = params.get('tt') || 'ok'
  const state = Object.hasOwn(results, requested) ? requested : 'ok'
  const [title, label, text, cta, Icon] = results[state]
  function next() {
    const target: Record<string, string> = { cho: 'ok', loi: 'cho', hoan: 'xong' }
    if (target[state]) {
      const payment = state === 'hoan' ? 'Đã hoàn' : state === 'cho' ? 'Đã thu' : 'Chờ thu'
      setOrders(orders.map((o) => (o === order ? { ...o, payment } : o)))
      set({ tt: target[state], don: order.id }, { replace: true })
    } else nav(state === 'xong' ? '/email/hoan-tien' : '/don-hang/' + order.id)
  }
  return (
    <main className="container page">
      <section className="panel result">
        <div
          className={
            'result-icon ' +
            (['ok', 'xong'].includes(state) ? 'good' : ['loi', 'het'].includes(state) ? 'warn' : '')
          }
        >
          <Icon size={42} />
        </div>
        <h1>{title}</h1>
        <p className="muted">{text}</p>
        <div className="stack">
          <div className="row">
            Mã đơn<strong>{order.id}</strong>
          </div>
          <div className="row">
            Giao dịch Stripe <Status>{label}</Status>
          </div>
          <div className="row">
            Số tiền<h3>{formatPrice(orderTotal(order))}</h3>
          </div>
        </div>
        <button className="primary" onClick={next}>
          {cta}
        </button>
        <Link to="/don-hang">Về danh sách đơn</Link>
        <small>Giao dịch mô phỏng</small>
      </section>
    </main>
  )
}
