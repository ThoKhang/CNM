import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { Lock } from 'lucide-react'
import { mockServer } from './api.ts'
import { formatMoney, formatTime } from './status.ts'
import { Notice } from './ui.tsx'

/**
 * Thay trang Stripe Checkout khi chạy mô phỏng. Không có ô nhập thẻ: chỉ chọn kết quả.
 * Sau khi chọn, quay về success_url hoặc cancel_url giống Stripe. Trạng thái tại "Laravel"
 * chỉ đổi khi sự kiện webhook mô phỏng tới sau vài giây.
 */
export function MockStripePage() {
  const { session = '' } = useParams()
  const [params] = useSearchParams()
  const [sent, setSent] = useState(false)
  const info = mockServer?.getHostedSession(session) ?? null
  const code = info?.orderCode ?? params.get('ma') ?? ''
  const back = (suffix: string) => `/orders/${encodeURIComponent(code)}/payment-result?${suffix}`

  if (!mockServer) {
    return <main className="mock-stripe"><Notice tone="danger" title="Trang này chỉ dùng khi chạy mô phỏng." /></main>
  }

  function finish(outcome: 'paid' | 'async_success' | 'async_fail') {
    if (sent) return
    setSent(true)
    mockServer!.completeHostedSession(session, outcome)
    window.location.assign(back(`session_id=${encodeURIComponent(session)}`))
  }

  return (
    <main className="mock-stripe">
      <div className="mock-card">
        <p className="mock-brand"><Lock size={16} /> Stripe Checkout · môi trường thử (mô phỏng)</p>
        {!info && <Notice tone="danger" title="Không tìm thấy phiên thanh toán." />}
        {info && (
          <>
            <h1>Đơn hàng {info.orderCode}</h1>
            <p className="mock-amount">{formatMoney(info.amount)}</p>
            <p className="muted small">Phiên đóng lúc {formatTime(info.expiresAt)}</p>
            {info.status !== 'open'
              ? <Notice tone="warning" title="Phiên này đã đóng.">Quay lại cửa hàng để xem trạng thái đơn.</Notice>
              : (
                <div className="mock-actions">
                  <button className="primary" disabled={sent} onClick={() => finish('paid')}>Thanh toán thành công</button>
                  <button className="secondary" disabled={sent} onClick={() => finish('async_success')}>Thanh toán chậm, sau đó thành công</button>
                  <button className="secondary" disabled={sent} onClick={() => finish('async_fail')}>Thanh toán chậm, sau đó thất bại</button>
                </div>
              )}
          </>
        )}
        <button className="link-button" disabled={sent} onClick={() => window.location.assign(back('cancelled=1'))}>
          ← Quay lại cửa hàng (hủy)
        </button>
        <p className="muted small">Không nhập dữ liệu thẻ thật ở bất kỳ đâu trong bản mô phỏng.</p>
      </div>
    </main>
  )
}
