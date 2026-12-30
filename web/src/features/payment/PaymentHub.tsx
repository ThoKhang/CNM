import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Clock3, CreditCard, FlaskConical, LockKeyhole, Package, RefreshCw, ScanSearch, ShieldCheck } from 'lucide-react'
import { mockServer, paymentApi } from './api.ts'
import { useCrossTabSync, useNow, useOrderDetail } from './hooks.ts'
import { formatMoney, formatRemaining, formatTime, orderPaymentPath, orderStatusLabel, paymentStatusLabel } from './status.ts'
import type { OrderLink } from './types.ts'
import { OrderThumbs } from './OrderItems.tsx'
import { itemCount, orderTitle, variantText } from './orderItems.ts'
import { Badge, ErrorNotice, Notice, PaymentLayout, StatusPill, UpdatedAt } from './ui.tsx'

/** Một đơn chờ trả: ảnh, tên xe và số lượng (đọc chi tiết đơn), hạn còn lại và số tiền. */
function PendingOrder({ order, now }: { order: OrderLink; now: number }) {
  const detail = useOrderDetail(order.code)
  const lines = detail.data?.dong ?? []
  const title = orderTitle(lines)
  const first = lines[0]
  const due = order.due ? Date.parse(order.due) : null
  const left = due ? due - now : null
  const status = order.paymentStatus ? paymentStatusLabel[order.paymentStatus] : null
  return (
    <article className="pay-order">
      {lines.length > 0 ? <OrderThumbs lines={lines} /> : <div className="pay-thumbs"><span className="pay-photo pay-photo-sm is-empty" aria-hidden="true"><Package size={24} /></span></div>}
      <div className="pay-order-main">
        <div className="row pay-order-head">
          <Link to={orderPaymentPath(order.code)} className="pay-order-name">
            <h3>{title ?? order.code}</h3>
          </Link>
          <StatusPill tone={status?.tone ?? 'warning'}>{status?.label ?? 'Chưa thanh toán'}</StatusPill>
        </div>
        {first && (
          <p className="pay-order-spec">
            {lines.length === 1 && variantText(first.thong_tin_bien_the_luc_mua) && <>{variantText(first.thong_tin_bien_the_luc_mua)} · </>}
            Số lượng: <b>{itemCount(lines)}</b>
          </p>
        )}
        <p className="pay-order-due">
          {title && <span className="pay-order-code">Mã <code>{order.code}</code></span>}
          {due && (
            <span>
              <Clock3 size={15} /> Hạn {formatTime(order.due)}
              {left != null && <b className={left < 10 * 60_000 ? 'danger' : undefined}> · còn {formatRemaining(left)}</b>}
            </span>
          )}
        </p>
      </div>
      <div className="pay-order-end">
        <span className="pay-order-total">{formatMoney(order.total)}</span>
        <Link className="primary" to={orderPaymentPath(order.code)}>Thanh toán <ArrowRight size={18} /></Link>
      </div>
    </article>
  )
}

/**
 * Trang vào: nhập mã đơn hoặc chọn đơn đang chờ trả của tài khoản (FE-DQ-2). Đóng tab hay mất mạng
 * rồi quay lại vẫn mở được đúng đơn vì danh sách đọc từ BE. Mô phỏng có thêm công cụ tạo tình huống.
 */
export function PaymentHub() {
  useCrossTabSync()
  const navigate = useNavigate()
  const client = useQueryClient()
  const now = useNow()
  const [code, setCode] = useState('')
  const [demoMessage, setDemoMessage] = useState<string | null>(null)
  const [, force] = useState(0)
  const mine = useQuery({
    queryKey: ['payments', 'my-orders'],
    queryFn: () => paymentApi.listMyOrders(),
    retry: false,
    refetchOnWindowFocus: 'always',
  })
  const allMock = mockServer?.listOrders() ?? []
  const count = mine.data?.length

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = code.trim().toUpperCase()
    if (value) navigate(orderPaymentPath(value))
  }

  function demo(action: Parameters<NonNullable<typeof mockServer>['demo']>[0], order?: string) {
    if (!mockServer) return
    setDemoMessage(mockServer.demo(action, order))
    void client.invalidateQueries({ queryKey: ['payments'] })
    force(n => n + 1)
  }

  return (
    <PaymentLayout crumbs={<><Link to="/don-hang">Đơn hàng</Link><span>/</span>Thanh toán</>}>
      <div className="pay-heading">
        <h1 className="display">Thanh toán đơn hàng{count ? <span> ({count})</span> : null}</h1>
        <p className="muted">Chọn đơn đang chờ hoặc nhập mã đơn để tiếp tục thanh toán an toàn qua Stripe.</p>
      </div>

      <div className="pay-grid">
        <section className="panel pay-list" aria-labelledby="don-cho">
          <div className="row pay-list-head">
            <h2 id="don-cho">Đơn đang chờ thanh toán</h2>
            <div className="pay-refresh">
              <UpdatedAt at={mine.dataUpdatedAt} fetching={mine.isFetching} />
              <button className="secondary" onClick={() => mine.refetch()} disabled={mine.isFetching}>
                <RefreshCw size={16} className={mine.isFetching ? 'spin' : undefined} /> Làm mới
              </button>
            </div>
          </div>
          {mine.isError && <ErrorNotice error={mine.error} />}
          {mine.isPending && <p className="pay-empty" role="status">Đang tải đơn của bạn…</p>}
          {mine.data?.map(o => <PendingOrder key={o.code} order={o} now={now} />)}
          {mine.data?.length === 0 && (
            <div className="pay-empty">
              <CreditCard size={30} />
              <strong>Không có đơn nào đang chờ thanh toán</strong>
              <span>Đơn đã thanh toán xem ở trang Đơn hàng của tôi.</span>
              <Link className="secondary" to="/don-hang">Xem đơn hàng</Link>
            </div>
          )}
        </section>

        <aside className="panel summary pay-aside" aria-labelledby="tra-cuu">
          <h2 id="tra-cuu">Tra cứu đơn hàng</h2>
          <form className="pay-lookup" onSubmit={submit}>
            <label htmlFor="ma-don">Mã đơn hàng</label>
            <div className="pay-lookup-field">
              <ScanSearch size={19} />
              <input id="ma-don" value={code} onChange={e => setCode(e.target.value)} placeholder="XD-20261226-0001" autoComplete="off" />
            </div>
            <button className="primary" type="submit" disabled={!code.trim()}>Mở đơn <ArrowRight size={18} /></button>
          </form>
          <ul className="pay-trust">
            <li><ShieldCheck size={20} /><span><strong>Thanh toán bảo mật</strong>Bạn nhập thẻ trên trang của Stripe.</span></li>
            <li><LockKeyhole size={20} /><span><strong>Không lưu thông tin thẻ</strong>VELO7 không nhận hay lưu dữ liệu thẻ.</span></li>
            <li><RefreshCw size={20} /><span><strong>Mở lại bất cứ lúc nào</strong>Trạng thái luôn đọc từ máy chủ, kể cả sau khi đóng tab.</span></li>
          </ul>
        </aside>
      </div>

      {mockServer && (
        <div className="pay-demo">
          <section className="panel" aria-labelledby="don-mau">
            <h2 id="don-mau">Mọi đơn mẫu (mô phỏng)</h2>
            <div className="pay-table">
              <table>
                <thead><tr><th>Mã đơn</th><th>Trạng thái đơn</th><th>Tổng</th><th>Hạn thanh toán</th><th /></tr></thead>
                <tbody>
                  {allMock.map(o => (
                    <tr key={o.code}>
                      <td><code>{o.code}</code></td>
                      <td>{orderStatusLabel[o.status] ?? o.status}</td>
                      <td>{formatMoney(o.total)}</td>
                      <td>{formatTime(o.due)}</td>
                      <td><Link className="link" to={orderPaymentPath(o.code)}>Mở <ArrowRight size={14} /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="cong-cu" className="panel">
            <h2 id="cong-cu" className="pay-title-icon"><FlaskConical size={20} /> Tạo tình huống kiểm thử</h2>
            <p className="muted">Chỉ có ở chế độ mô phỏng. Dữ liệu lưu trong trình duyệt nên dùng chung giữa các tab.</p>
            <div className="actions">
              <button className="secondary" onClick={() => demo('fail_next_checkout')}>Mất phản hồi ở lần tạo phiên tới</button>
              <button className="secondary" onClick={() => demo('stripe_not_ready')}>Bật/tắt Stripe chưa sẵn sàng (503)</button>
              <button className="secondary" onClick={() => demo('expire_open_sessions')}>Cho phiên đang mở hết hạn ngay</button>
              <button className="secondary" onClick={() => demo('late_payment', 'XD-20261226-0003')}>Tiền đến muộn cho đơn 0003</button>
              <button className="secondary" onClick={() => demo('stripe_unreachable')}>Bật/tắt Stripe không trả lời</button>
              <button className="secondary danger" onClick={() => { mockServer?.reset(); setDemoMessage('Đã khôi phục dữ liệu mẫu.'); void client.invalidateQueries(); force(n => n + 1) }}>
                Khôi phục dữ liệu mẫu
              </button>
            </div>
            {demoMessage && <Notice tone="info" live>{demoMessage}</Notice>}
            <ul className="scenario-list">
              <li><Badge>T1</Badge> Mở <Link to="/orders/XD-20261226-0001/payment-result?session_id=cs_test_gia">trang thành công khi chưa trả</Link>: màn hình vẫn báo chưa thanh toán.</li>
              <li><Badge>T2</Badge> Trả đơn 0001, đóng tab rồi mở lại đơn: thấy đã thanh toán, nút trả bị ẩn và BE trả 409 nếu cố gửi.</li>
              <li><Badge>T3</Badge> Ở <Link to="/admin/payments">Giao dịch</Link>, hoàn đơn 0002 và bấm nhanh hai lần: chỉ một yêu cầu.</li>
              <li><Badge>T4</Badge> Mở chi tiết giao dịch đơn 0002 ở hai tab, hoàn ở tab A, quay lại tab B: nút hoàn bị khóa, có lịch sử.</li>
            </ul>
          </section>
        </div>
      )}
    </PaymentLayout>
  )
}
