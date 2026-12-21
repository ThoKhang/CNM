import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, FlaskConical } from 'lucide-react'
import { mockServer, paymentMode } from './api.ts'
import { formatMoney, formatTime, orderStatusLabel } from './status.ts'
import { Badge, Notice, PaymentLayout } from './ui.tsx'

/** Trang vào: nhập mã đơn; ở chế độ mô phỏng có danh sách đơn mẫu và công cụ tạo tình huống. */
export function PaymentHub() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const [code, setCode] = useState('')
  const [demoMessage, setDemoMessage] = useState<string | null>(null)
  const [, force] = useState(0)
  const orders = mockServer?.listOrders() ?? []

  function submit(event: FormEvent) {
    event.preventDefault()
    const value = code.trim().toUpperCase()
    if (value) navigate(`/orders/${encodeURIComponent(value)}/payment`)
  }

  function demo(action: Parameters<NonNullable<typeof mockServer>['demo']>[0], order?: string) {
    if (!mockServer) return
    setDemoMessage(mockServer.demo(action, order))
    void client.invalidateQueries({ queryKey: ['payments'] })
    force(n => n + 1)
  }

  return (
    <PaymentLayout>
      <h1 className="page-title">Thanh toán đơn hàng</h1>
      <form className="lookup" onSubmit={submit}>
        <label htmlFor="ma-don">Mã đơn hàng</label>
        <div className="row">
          <input id="ma-don" value={code} onChange={e => setCode(e.target.value)} placeholder="XD-20261226-0001" autoComplete="off" />
          <button className="primary" type="submit">Mở đơn <ArrowRight size={18} /></button>
        </div>
        <p className="muted small">Mở lại đơn bất cứ lúc nào, kể cả sau khi mất mạng hoặc đóng tab. Trạng thái luôn đọc từ máy chủ.</p>
      </form>

      {paymentMode === 'api' && (
        <Notice tone="info">
          Đang dùng API Laravel tại <code>/api/v1</code>. Cần đăng nhập (cookie Sanctum) và đơn của chính tài khoản để xem.
        </Notice>
      )}

      {mockServer && (
        <>
          <section aria-labelledby="don-mau">
            <h2 id="don-mau" className="section-title">Đơn mẫu (mô phỏng)</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Mã đơn</th><th>Trạng thái đơn</th><th>Tổng</th><th>Hạn thanh toán</th><th /></tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.code}>
                      <td><code>{o.code}</code></td>
                      <td>{orderStatusLabel[o.status] ?? o.status}</td>
                      <td>{formatMoney(o.total)}</td>
                      <td>{formatTime(o.due)}</td>
                      <td><Link to={`/orders/${o.code}/payment`}>Mở <ArrowRight size={14} /></Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="cong-cu" className="demo-tools">
            <h2 id="cong-cu" className="section-title"><FlaskConical size={20} /> Tạo tình huống kiểm thử</h2>
            <p className="muted small">Chỉ có ở chế độ mô phỏng. Dữ liệu lưu trong trình duyệt nên dùng chung giữa các tab.</p>
            <div className="tool-grid">
              <button className="secondary" onClick={() => demo('fail_next_checkout')}>Mất phản hồi ở lần tạo phiên tới</button>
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
        </>
      )}
    </PaymentLayout>
  )
}
