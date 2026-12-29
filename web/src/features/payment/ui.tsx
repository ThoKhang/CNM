import { useState, type ReactNode } from 'react'
import { Crumb } from '../../components/UI'
import { AlertTriangle, Check, CheckCircle2, ChevronLeft, ChevronRight, Copy, Info, XCircle } from 'lucide-react'
import { ApiError, type Payment } from './types.ts'
import { errorHint } from './errors.ts'
import { formatMoney, formatTime, isMoneyReceived, paymentStatusLabel, refundStatusLabel, shortId, type CustomerState, type Tone } from './status.ts'
import { paymentMode } from './api.ts'
import './payment.css'

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

const noticeIcon: Record<Tone, ReactNode> = {
  neutral: <Info size={20} />,
  info: <Info size={20} />,
  success: <CheckCircle2 size={20} />,
  warning: <AlertTriangle size={20} />,
  danger: <XCircle size={20} />,
}

export function Notice({ tone = 'info', title, children, live = false }: { tone?: Tone; title?: ReactNode; children?: ReactNode; live?: boolean }) {
  return (
    <div className={`notice notice-${tone}`} role={live ? (tone === 'danger' ? 'alert' : 'status') : undefined}>
      {noticeIcon[tone]}
      <div>
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
    </div>
  )
}

export function ErrorNotice({ error, children }: { error: unknown; children?: ReactNode }) {
  const { title, hint } = errorHint(error)
  const code = error instanceof ApiError ? error.code : null
  return (
    <Notice tone="danger" title={title} live>
      {hint && <p>{hint}</p>}
      {code && <small className="muted">Mã: {code}</small>}
      {children}
    </Notice>
  )
}

/** Mã Stripe rút gọn khi hiển thị; nút chép lấy mã đầy đủ để tra cứu. */
export function StripeId({ value }: { value: string | null | undefined }) {
  const [copied, setCopied] = useState(false)
  if (!value) return <span className="muted">—</span>
  return (
    <span className="stripe-id">
      <code title={value}>{shortId(value)}</code>
      <button type="button" className="icon-mini" aria-label={`Chép mã ${shortId(value)}`} onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          setTimeout(() => setCopied(false), 1200)
        } catch { /* trình duyệt chặn clipboard */ }
      }}>
        {copied ? <CheckCircle2 size={14} /> : <Copy size={14} />}
      </button>
    </span>
  )
}

export function PaymentBadge({ status }: { status: Payment['trang_thai_thanh_toan'] }) {
  const s = paymentStatusLabel[status] ?? { label: status, tone: 'neutral' as Tone }
  return <Badge tone={s.tone}>{s.label}</Badge>
}

export function UpdatedAt({ at, fetching }: { at: number; fetching?: boolean }) {
  return (
    <span className="updated-at" aria-live="polite">
      {fetching ? 'Đang đọc trạng thái mới…' : at ? `Cập nhật lúc ${formatTime(new Date(at).toISOString())}` : 'Chưa tải'}
    </span>
  )
}

/** Lịch sử từng lần trả và theo dõi hoàn (FE-DQ-3). */
export function AttemptHistory({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) return <p className="muted">Chưa có lần thanh toán nào.</p>
  return (
    <ol className="timeline">
      {payments.map(p => (
        <li key={p.ma_thanh_toan} className={`tone-${paymentStatusLabel[p.trang_thai_thanh_toan]?.tone ?? 'neutral'}${p.la_giao_dich_chot ? ' is-settled' : ''}`}>
          <div className="row">
            <strong>Lần thử #{p.ma_thanh_toan}</strong>
            <StatusPill tone={paymentStatusLabel[p.trang_thai_thanh_toan]?.tone}>
              {paymentStatusLabel[p.trang_thai_thanh_toan]?.label ?? p.trang_thai_thanh_toan}
            </StatusPill>
          </div>
          <dl className="facts">
            <div><dt>Số tiền</dt><dd>{formatMoney(p.so_tien, p.don_vi_tien_te)}</dd></div>
            <div><dt>Tạo lúc</dt><dd>{formatTime(p.ngay_tao)}</dd></div>
            {p.thoi_gian_thanh_toan
              ? <div><dt>Thanh toán lúc</dt><dd>{formatTime(p.thoi_gian_thanh_toan)}</dd></div>
              : <div><dt>Phiên hết hạn</dt><dd>{formatTime(p.het_han_phien)}</dd></div>}
            {p.la_giao_dich_chot && <div><dt>Ghi nhận</dt><dd>Lần thu được chốt cho đơn</dd></div>}
            {!p.la_giao_dich_chot && p.trang_thai_thanh_toan === 'da_thanh_toan' && <div><dt>Ghi nhận</dt><dd>Không tính cho đơn, chờ cửa hàng hoàn</dd></div>}
          </dl>
          {(p.hoan_tien ?? []).length > 0 && (
            <ul className="refund-list">
              {p.hoan_tien!.map(r => (
                <li key={r.ma_yeu_cau_hoan}>
                  <StatusPill tone={refundStatusLabel[r.trang_thai_hoan].tone}>{refundStatusLabel[r.trang_thai_hoan].label}</StatusPill>
                  <span>Hoàn {formatMoney(r.so_tien, r.don_vi_tien_te)} · yêu cầu {formatTime(r.ngay_tao)}
                    {r.ngay_hoan_tat && ` · kết thúc ${formatTime(r.ngay_hoan_tat)}`}</span>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ol>
  )
}

/** Giờ và ngày trên hai dòng để bảng quản trị không tràn ngang. */
export function TimeCell({ iso }: { iso: string | null | undefined }) {
  if (!iso) return <span className="muted">—</span>
  const [time, ...date] = formatTime(iso).split(/,?\s+/)
  return <span className="cell-time">{time}<small>{date.join(' ')}</small></span>
}

/** Nhãn trạng thái dùng kiểu `.status` của khung quản trị. */
const statusTone: Record<Tone, string> = { neutral: 'muted-tone', info: 'info', success: 'good', warning: 'warn', danger: 'danger' }
export function StatusPill({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`status ${statusTone[tone]}`}>{children}</span>
}

export function ModeBadge() {
  return paymentMode === 'mock'
    ? <Badge tone="warning">Mô phỏng · dữ liệu trong trình duyệt</Badge>
    : <Badge tone="success">API Laravel</Badge>
}

/**
 * Khung cho A11 khi nằm trong AdminLayout (FE-DQ-4, FE-DQ-5): một lối vào duy nhất `/admin/payments`
 * và `/admin/webhooks`, luôn hiện nguồn dữ liệu để người thử không nhầm mô phỏng với Laravel.
 */
export function AdminPaymentShell({ children }: { children: ReactNode }) {
  return (
    <div className="pay-shell in-admin">
      <div className="pay-main">
        {paymentMode === 'mock' && (
          <Notice tone="warning">
            Đang xem dữ liệu mô phỏng, không phải giao dịch Stripe thật. Đặt <code>VITE_PAYMENT_MODE=api</code> (mặc định) để đọc Laravel.
          </Notice>
        )}
        {children}
      </div>
    </div>
  )
}

/**
 * Khung trang thanh toán của khách. Nằm trong ShopLayout nên dùng chung đầu trang, đường dẫn
 * và kiểu panel với Giỏ hàng, Đơn hàng. Chỉ hiện nhãn nguồn dữ liệu khi chạy mô phỏng.
 */
export function PaymentLayout({ crumbs, children }: { crumbs: ReactNode; children: ReactNode }) {
  return (
    <main className="container page pay-page">
      <div className="pay-crumb-row">
        <Crumb>{crumbs}</Crumb>
        {paymentMode === 'mock' && <ModeBadge />}
      </div>
      {children}
    </main>
  )
}

/** Ba bước của một lần thanh toán, đọc từ trạng thái BE (không từ URL quay về). */
export function PaymentSteps({ state }: { state: CustomerState }) {
  const received = isMoneyReceived(state)
  const recorded = received && state !== 'late'
  const paying = ['open', 'creating', 'processing'].includes(state)
  const stopped = ['failed', 'expired', 'order_expired', 'cancelled', 'late'].includes(state)
  const steps = [
    { label: 'Đặt hàng', done: true },
    { label: 'Thanh toán qua Stripe', done: received, current: !received },
    { label: 'Cửa hàng ghi nhận', done: recorded, current: received && !recorded },
  ]
  return (
    <ol className={'pay-steps' + (stopped ? ' is-stopped' : paying ? ' is-paying' : '')} aria-label="Tiến trình thanh toán">
      {steps.map((s, i) => (
        <li key={s.label} className={s.done ? 'done' : s.current ? 'current' : undefined} aria-current={s.current ? 'step' : undefined}>
          <b>{s.done ? <Check size={15} /> : i + 1}</b>
          <span>{s.label}</span>
        </li>
      ))}
    </ol>
  )
}

/** Phân trang giống trang Sản phẩm: tổng số dòng, nút trước/sau và số trang dạng chip. */
export function AdminPager({ meta, unit, onPage }: {
  meta: { page: number; last_page: number; total: number }
  unit: string
  onPage: (page: number) => void
}) {
  const { page, last_page: last, total } = meta
  const pages = [...new Set([1, page - 1, page, page + 1, last])].filter(n => n >= 1 && n <= last)
  return (
    <div className="row pagination">
      <small>{total.toLocaleString('vi-VN')} {unit}</small>
      {last > 1 && (
        <div className="actions">
          <button className="chip" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></button>
          {pages.map((n, i) => (
            <span key={n}>
              {n - pages[i - 1] > 1 && '… '}
              <button className="chip" aria-pressed={n === page} aria-label={'Trang ' + n} onClick={() => onPage(n)}>{n}</button>
            </span>
          ))}
          <button className="chip" aria-label="Trang sau" disabled={page >= last} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></button>
        </div>
      )}
    </div>
  )
}
