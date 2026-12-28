import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { ArrowLeft, Lock } from 'lucide-react'
import { mockServer } from './api.ts'
import { formatMoney, formatTime } from './status.ts'
import { Notice } from './ui.tsx'
import { LinePhoto } from './OrderItems.tsx'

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
      <div className="mock-sheet">
        <section className="mock-summary" aria-label="Tóm tắt đơn">
          <div className="mock-top">
            <button type="button" className="mock-back" disabled={sent} aria-label="Quay lại cửa hàng" onClick={() => window.location.assign(back('cancelled=1'))}>
              <ArrowLeft size={18} />
            </button>
            <span className="mock-shop"><img src="/favicon.svg" alt="" /> VELO7</span>
            <span className="mock-test">Chế độ thử</span>
          </div>
          {!info && <Notice tone="danger" title="Không tìm thấy phiên thanh toán." />}
          {info && (
            <>
              <p className="mock-name">{info.name}</p>
              <p className="mock-amount">{formatMoney(info.amount)}</p>
              {info.description && <p className="mock-desc">{info.description}</p>}
              {info.lines.length > 0 && (
                <ul className="mock-lines">
                  {info.lines.map(l => (
                    <li key={l.ma_chi_tiet_don_hang}>
                      <LinePhoto line={l} size="sm" />
                      <span><b>{l.ten_san_pham_luc_mua}</b><small>{l.thong_tin_bien_the_luc_mua} · SL {l.so_luong}</small></span>
                      <strong>{formatMoney(l.thanh_tien)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </section>

        <section className="mock-pay" aria-label="Thanh toán">
          {info && (
            <>
              <label className="mock-field">
                <span>Email</span>
                <input value={info.email} readOnly />
              </label>
              <p className="mock-note"><Lock size={15} /> Bản mô phỏng không có ô nhập thẻ. Chọn kết quả để thử luồng của cửa hàng.</p>
              {info.status !== 'open'
                ? <Notice tone="warning" title="Phiên này đã đóng.">Quay lại cửa hàng để xem trạng thái đơn.</Notice>
                : (
                  <div className="mock-actions">
                    <p className="mock-message">{info.message}</p>
                    <button className="primary" disabled={sent} onClick={() => finish('paid')}>Trả {formatMoney(info.amount)}</button>
                    <button className="secondary" disabled={sent} onClick={() => finish('async_success')}>Thanh toán chậm, sau đó thành công</button>
                    <button className="secondary" disabled={sent} onClick={() => finish('async_fail')}>Thanh toán chậm, sau đó thất bại</button>
                  </div>
                )}
              <p className="mock-foot">Phiên đóng lúc {formatTime(info.expiresAt)} · Mô phỏng Stripe Checkout, không có giao dịch thật</p>
            </>
          )}
          <button className="link-button" disabled={sent} onClick={() => window.location.assign(back('cancelled=1'))}>
            Hủy và quay lại cửa hàng
          </button>
        </section>
      </div>
    </main>
  )
}
