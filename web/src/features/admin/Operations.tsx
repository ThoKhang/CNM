import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, Check, History, Mail, RefreshCw } from 'lucide-react'
import { states, addressLine, orderTotal, useDemo } from '../../demo'
import { Status, Field, Stars } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { Heading, SummaryCard, Table } from './Layout'
import { formatPrice, bikes, skuInfo } from '../catalog/sample'
import { ItemRow } from '../orders/Shopping'
import { Progress } from '../orders/Orders'
import { BikeImage } from '../catalog/ShopPanels'
import { emails } from '../support/mailData'

const payments = '/admin/thanh-toan'
const adminOrders = '/admin/don-hang'
const paymentCode = (id: string) => 'pi_demo_' + id.slice(-7, -5) + id.slice(-2)
export function Sales() {
  const { orders, setOrders } = useDemo()
  const { id } = useParams()
  const [params, set] = useSearchParams()
  const [cancel, toggle] = useState(params.has('huy'))
  const nav = useNavigate()
  const order = orders.find((o) => o.id === id)
  if (!order)
    return (
      <>
        <Heading>Đơn hàng</Heading>
        <Table
          columns={['Mã đơn', 'Khách hàng', 'Ngày đặt', 'Tổng tiền', 'Đơn hàng', 'Thanh toán']}
          placeholder="Mã đơn hoặc khách hàng"
          filters={['Ngày đặt', 'Trạng thái đơn', 'Thanh toán']}
          rows={orders.map((o) => ({
            cells: [
              o.id,
              o.address.name,
              o.date,
              formatPrice(orderTotal(o)),
              <Status key="status">{states[o.status]}</Status>,
              <Status key="payment">{o.payment}</Status>,
            ],
            tags: [o.date, states[o.status], o.payment],
            url: adminOrders + '/' + o.id,
          }))}
        />
      </>
    )
  const stage = Number(params.get('buoc') ?? order.status)
  const status = Number.isInteger(stage) && states[stage] ? stage : order.status
  const paid = order.payment === 'Đã thu'
  function change(step: number) {
    if (!order) return
    if (step === 4 && paid) nav(payments + '/' + order.id + '?tt=huy')
    else set({}, { replace: true })
    setOrders(
      orders.map((o) =>
        o === order
          ? { ...o, status: step, payment: step === 4 ? (paid ? 'Đang hoàn' : 'Đã hủy') : o.payment }
          : o,
      ),
    )
    toggle(false)
  }
  return (
    <>
      <Heading
        action={
          status < 3 ? (
            <button className="primary" disabled={!paid} onClick={() => change(status + 1)}>
              <Check size={17} />
              {['Xác nhận đơn', 'Bắt đầu giao', 'Xác nhận đã giao'][status]}
            </button>
          ) : (
            <Link className="primary" to={adminOrders}>
              Danh sách đơn
            </Link>
          )
        }
      >
        {order.id}
      </Heading>
      <section className="panel">
        <Progress status={status} />
      </section>
      <div className="admin-split">
        <section className="panel">
          <h3>Sản phẩm</h3>
          {order.items.map((l) => (
            <ItemRow item={l} key={l.sku} />
          ))}
          <hr />
          <div className="row">
            Phí giao hàng　30.000 ₫<h3>{formatPrice(orderTotal(order))}</h3>
          </div>
        </section>
        <SummaryCard
          title="Thanh toán"
          action={
            <Link className="link" to={payments + '/' + order.id}>
              Chi tiết
            </Link>
          }
          lines={[
            ['Phương thức', 'Stripe'],
            ['Trạng thái', order.payment],
            ['Giao dịch', paymentCode(order.id)],
            ['Tổng tiền', formatPrice(orderTotal(order))],
          ]}
        />
        <section className="panel">
          <h3>Lịch sử đơn hàng</h3>
          <span>{order.date}　·　Đặt đơn trên website</span>
          {(status === 4 ? [states[4]] : states.slice(0, status + 1)).map((s) => (
            <strong key={s}>{s}</strong>
          ))}
        </section>
        <section className="panel">
          <h3>Giao hàng</h3>
          <strong>
            {order.address.name}　/　{order.address.phone}
          </strong>
          {addressLine(order.address)}
          <hr />
          {order.note || 'Không có ghi chú.'}
        </section>
      </div>
      <div className="row">
        <Link className="link" to={adminOrders}>
          ← Danh sách đơn
        </Link>
        {status === 0 && (
          <button className="secondary" onClick={() => toggle(true)}>
            Hủy đơn hàng
          </button>
        )}
      </div>
      {cancel && status === 0 && (
        <Modal title={'Hủy đơn / ' + order.id} onClose={() => toggle(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              change(4)
            }}
          >
            <Field title="Lý do hủy">
              <input required placeholder="Nhập lý do hủy đơn" />
            </Field>
            <p className="notice warn">
              Trả sản phẩm về kho{paid ? ' và theo dõi hoàn tiền ' + formatPrice(orderTotal(order)) : ''}.
            </p>
            <div className="row">
              <button type="button" className="secondary" onClick={() => toggle(false)}>
                Quay lại
              </button>
              <button className="primary">Xác nhận hủy</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
export function Transactions() {
  const { orders, setOrders, notify } = useDemo()
  const { id } = useParams()
  const [params, set] = useSearchParams()
  const order = orders.find((o) => o.id === id)
  if (!order)
    return (
      <>
        <Heading
          action={
            <Link className="primary" to={payments + '/webhook'}>
              <History size={18} />
              Lịch sử webhook
            </Link>
          }
        >
          Giao dịch Stripe
        </Heading>
        <Table
          placeholder="Tìm mã giao dịch Stripe hoặc mã đơn"
          filters={['Trạng thái giao dịch', 'Mọi kết quả đối soát']}
          columns={['Giao dịch', 'Đơn hàng', 'Giá trị', 'Trạng thái', 'Đối soát', 'Thời điểm']}
          rows={[
            ...orders.map((o) => ({
              cells: [
                paymentCode(o.id),
                o.id,
                formatPrice(orderTotal(o)),
                <Status key="payment">{o.payment}</Status>,
                'Khớp',
                o.date,
              ],
              tags: [o.payment, 'Khớp'],
              url: payments + '/' + o.id,
            })),
            {
              cells: [
                'pi_demo_2602',
                'XD-20261226-0002',
                '6.520.000 ₫',
                <Status key="status">Chờ thu</Status>,
                <Status key="check">Bất thường</Status>,
                '26/12/2026',
              ],
              tags: ['Chờ thu', 'Bất thường'],
              url: payments + '/' + orders[0].id + '?tt=lech',
            },
          ]}
        />
      </>
    )
  const mode =
    params.get('tt') || (order.payment === 'Đã hoàn' ? 'xong' : order.payment === 'Đang hoàn' ? 'dang' : '')
  const anomaly = mode === 'lech'
  const code = anomaly ? 'pi_demo_2602' : paymentCode(order.id)
  const total = anomaly ? '6.520.000 ₫' : formatPrice(orderTotal(order))
  const status = anomaly
    ? 'Chờ thu'
    : mode === 'xong'
      ? 'Đã hoàn'
      : mode === 'dang'
        ? 'Đang hoàn'
        : order.payment
  const number = anomaly ? 'XD-20261226-0002' : order.id
  function step() {
    if (!order) return
    const end = mode === 'dang'
    setOrders(
      orders.map((o) => (o === order ? { ...o, status: 4, payment: end ? 'Đã hoàn' : 'Đang hoàn' } : o)),
    )
    set({ tt: end ? 'xong' : 'dang' })
  }
  return (
    <>
      <Heading
        action={
          <button
            className="primary"
            onClick={() =>
              notify(anomaly ? 'Phát hiện chênh lệch trạng thái.' : 'Kết quả đối soát mẫu khớp.')
            }
          >
            <RefreshCw size={16} />
            Đối soát với Stripe
          </button>
        }
      >
        {anomaly ? 'Giao dịch bất thường' : mode ? 'Hoàn tiền / ' + number : 'Chi tiết giao dịch'}
      </Heading>
      <div className="pair">
        <SummaryCard
          title="Giao dịch"
          action={
            <Link to={payments} className="link">
              Danh sách
            </Link>
          }
          lines={[
            ['Mã Stripe', code],
            ['Đơn hàng', number],
            ['Giá trị', total],
            ['Trạng thái', status],
          ]}
        />
        <SummaryCard
          title="Đối soát"
          action={
            <Link to={payments + '/webhook'} className="link">
              Webhook
            </Link>
          }
          lines={[
            ['Stripe', total],
            ['Hệ thống', anomaly ? 'Chưa ghi nhận' : total],
            ['Kết quả', anomaly ? 'Chênh lệch trạng thái' : 'Khớp'],
            ['Phương thức', 'Stripe Checkout'],
          ]}
        />
      </div>
      <Table
        title="Lịch sử thanh toán"
        columns={['Lần thử', 'Mã giao dịch', 'Thời điểm', 'Số tiền', 'Trạng thái']}
        rows={[
          {
            cells: [
              '01',
              code,
              order.date,
              total,
              <Status key="status">{anomaly ? 'Chờ thu' : 'Đã thu'}</Status>,
            ],
          },
        ]}
      />
      <p className="notice">
        {anomaly
          ? 'Hệ thống chưa ghi nhận thanh toán. Kiểm tra webhook.'
          : mode === 'huy'
            ? 'Đã hủy đơn. Có thể hoàn toàn bộ khoản đã thu.'
            : mode === 'dang'
              ? 'Đang chờ kết quả hoàn tiền từ Stripe.'
              : mode === 'xong'
                ? 'Đã hoàn toàn bộ giao dịch.'
                : 'Kiểm tra trạng thái đơn trước khi hoàn tiền.'}
      </p>
      <div className="row">
        <Link to={payments} className="secondary">
          Quay lại
        </Link>
        {mode === 'huy' || mode === 'dang' ? (
          <button className="primary" onClick={step}>
            {mode === 'huy' ? 'Hoàn toàn phần' : 'Kiểm tra kết quả'}
          </button>
        ) : (
          <Link
            className="primary"
            to={
              anomaly
                ? payments + '/webhook'
                : mode === 'xong'
                  ? '/email/hoan-tien'
                  : adminOrders + '/' + order.id
            }
          >
            {anomaly ? 'Kiểm tra webhook' : mode === 'xong' ? 'Xem biên nhận' : 'Xem đơn hàng'}
          </Link>
        )}
      </div>
    </>
  )
}
export function Webhooks() {
  const [i, select] = useState(0)
  const [retried, retry] = useState(false)
  const data = [
    'checkout.session.completed',
    'payment_intent.succeeded',
    'payment_intent.payment_failed',
  ].map((name, j) => ({ name, id: 'evt_demo_0' + (2 - j), status: j || retried ? 'Đã xử lý' : 'Thất bại' }))
  const current = data[i]
  return (
    <>
      <Heading
        action={
          <Link className="primary" to={payments}>
            <ArrowLeft size={18} />
            Giao dịch
          </Link>
        }
      >
        Webhook Stripe
      </Heading>
      <Table
        columns={['Mã sự kiện', 'Sự kiện', 'Nhận lúc', 'Số lần', 'Trạng thái']}
        placeholder="Tìm theo mã sự kiện"
        filters={['Tất cả sự kiện', 'Trạng thái']}
        onSelect={select}
        selected={i}
        rows={data.map((v, j) => ({
          cells: [
            v.id,
            v.name,
            '26/12　10:' + ['34', '03', '02'][j],
            j ? 1 : retried ? 3 : 2,
            <Status key="status">{v.status}</Status>,
          ],
          tags: [v.name, v.status],
        }))}
      />
      <div className="panel">
        <h3>Chi tiết　/　{current.id}</h3>
        <p>{current.name}</p>
        {current.status === 'Thất bại' ? (
          <>
            <p className="notice warn">
              Ghi nhận thanh toán quá thời gian chờ. Kiểm tra giao dịch trước khi thử lại.
            </p>
            <button className="secondary end" onClick={() => retry(true)}>
              <RefreshCw size={18} />
              Xử lý lại
            </button>
          </>
        ) : (
          <p className="notice good">Đã xử lý</p>
        )}
      </div>
    </>
  )
}
export function Ratings() {
  const [i, select] = useState(0)
  const { reviews } = useDemo()
  const rows = [
    ...reviews.map((r) => ({ ...r, name: 'Minh An' })),
    {
      sku: 'DH01-DEN-M-275',
      name: 'Minh An',
      stars: 5,
      text: 'Xe đúng màu, cỡ khung vừa với mình.',
      date: '18/12/2026',
    },
    { sku: 'AERO-R1-54', name: 'Đức Lâm', stars: 4, text: 'Khung nhẹ, sang số êm.', date: '15/12/2026' },
  ]
  const item = rows[i] || rows[0]
  const product = skuInfo(item.sku).bike
  return (
    <>
      <Heading>Đánh giá sản phẩm</Heading>
      <Table
        placeholder="Tìm nội dung hoặc người đánh giá"
        columns={['Sản phẩm', 'Người viết', 'Số sao', 'Nội dung', 'Ngày gửi']}
        selected={i}
        onSelect={select}
        filters={['Sản phẩm', 'Số sao', 'Ngày gửi']}
        rows={rows.map((r) => {
          const b = bikes.find((x) => x.variants.some((v) => v.sku === r.sku))!
          return {
            cells: [
              <span key="product" className="product-cell">
                <BikeImage bike={b} />
                {b.name}
              </span>,
              r.name,
              <Stars key="rating" value={r.stars} />,
              r.text,
              r.date,
            ],
            tags: [b.name, r.stars + ' sao', r.date],
          }
        })}
      />
      <div className="panel">
        <div className="row">
          <h3>Nội dung đánh giá</h3>
          <Link className="link" to={'/san-pham/' + product.id}>
            Xem xe →
          </Link>
        </div>
        <div className="actions">
          <strong>{item.name}</strong>
          <Stars value={item.stars} />
          {item.sku}
        </div>
        <p>{item.text}</p>
      </div>
    </>
  )
}
export function MailLog() {
  const [i, select] = useState(0)
  const [retried, retry] = useState(false)
  const list = [emails[1], emails[2], emails[0], ...emails.slice(3)]
  const item = list[i]
  return (
    <>
      <Heading
        action={
          <Link className="primary" to="/email/xac-thuc">
            <Mail size={18} />
            Xem mẫu email
          </Link>
        }
      >
        Lịch sử gửi email
      </Heading>
      <Table
        columns={['Loại thư', 'Người nhận', 'Thời điểm', 'Số lần thử', 'Kết quả']}
        placeholder="Mã đơn hoặc email"
        filters={['Tất cả loại thư', 'Trạng thái gửi']}
        selected={i}
        onSelect={select}
        rows={list.map((m, j) => {
          const state = j || retried ? 'Đã gửi' : 'Thất bại'
          return {
            cells: [
              m.title,
              'm***@example.com',
              '26/12　10:0' + j,
              j ? 1 : retried ? 3 : 2,
              <Status key="status">{state}</Status>,
            ],
            query: j ? 'XD-20261226-0001' : '',
            tags: [m.title, state],
          }
        })}
      />
      <div className="panel">
        <div className="row">
          <h3>Chi tiết　/　{item.title}</h3>
          <Link className="link" to={'/email/' + item.slug}>
            Xem mẫu
          </Link>
        </div>
        {i === 0 && !retried ? (
          <>
            <p className="notice warn">Máy chủ gửi thư không phản hồi. Hệ thống đã thử 2 lần.</p>
            <button className="secondary end" onClick={() => retry(true)}>
              <RefreshCw size={17} />
              Thử gửi lại
            </button>
          </>
        ) : (
          <p className="notice good">Đã gửi · Dữ liệu mẫu</p>
        )}
      </div>
    </>
  )
}
