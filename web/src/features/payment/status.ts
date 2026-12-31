// Logic thuần (không phụ thuộc React hay trình duyệt) để test bằng node --test.
import type {
  AdminPayment, AdminPaymentDetail, CheckoutResult, OrderPayments, Payment, PaymentStatus,
  ReconcileResult, ReconcileStatus, Refund, RefundStatus, WebhookEvent, WebhookStatus,
} from './types.ts'

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export const paymentStatusLabel: Record<PaymentStatus, { label: string; tone: Tone }> = {
  chua_thanh_toan: { label: 'Chưa thanh toán', tone: 'neutral' },
  dang_xu_ly: { label: 'Đang xử lý', tone: 'info' },
  da_thanh_toan: { label: 'Đã thanh toán', tone: 'success' },
  that_bai: { label: 'Thất bại', tone: 'danger' },
  het_han: { label: 'Hết hạn', tone: 'warning' },
  hoan_tien: { label: 'Đã hoàn tiền', tone: 'info' },
}

export const reconcileLabel: Record<ReconcileStatus, { label: string; tone: Tone }> = {
  chua_doi_soat: { label: 'Chưa đối soát', tone: 'neutral' },
  khop: { label: 'Khớp Stripe', tone: 'success' },
  lech: { label: 'Lệch', tone: 'danger' },
  chua_ro: { label: 'Chưa rõ', tone: 'warning' },
}

export const refundStatusLabel: Record<RefundStatus, { label: string; tone: Tone }> = {
  cho_gui: { label: 'Chờ gửi Stripe', tone: 'info' },
  dang_xu_ly: { label: 'Stripe đang xử lý', tone: 'info' },
  can_kiem_tra: { label: 'Cần kiểm tra', tone: 'warning' },
  thanh_cong: { label: 'Hoàn thành công', tone: 'success' },
  that_bai: { label: 'Hoàn thất bại', tone: 'danger' },
}

export const webhookStatusLabel: Record<WebhookStatus, { label: string; tone: Tone }> = {
  cho_xu_ly: { label: 'Chờ xử lý', tone: 'warning' },
  da_xu_ly: { label: 'Đã xử lý', tone: 'success' },
  that_bai: { label: 'Xử lý lỗi', tone: 'danger' },
}

export const orderStatusLabel: Record<string, string> = {
  cho_thanh_toan: 'Chờ thanh toán',
  cho_xac_nhan: 'Chờ xác nhận',
  dang_giao: 'Đang giao',
  da_giao: 'Đã giao',
  da_huy: 'Đã hủy',
}

export const alertLabel: Record<string, string> = {
  tien_den_muon: 'Tiền đến muộn',
  thu_trung: 'Thu trùng',
  lech_so_tien: 'Lệch số tiền',
  lech_tien_te: 'Lệch tiền tệ',
  lech_don_hang: 'Lệch đơn hàng',
  hoan_that_bai: 'Hoàn thất bại',
  hoan_ngoai_he_thong: 'Hoàn ngoài hệ thống',
  khong_tim_thay_thanh_toan: 'Không tìm thấy lần thử',
}

export const ACTIVE_REFUND: RefundStatus[] = ['cho_gui', 'dang_xu_ly', 'can_kiem_tra']
const REFUND_HOLDS_SLOT: RefundStatus[] = [...ACTIVE_REFUND, 'thanh_cong']

const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 })
export const formatMoney = (value: number | null | undefined, currency = 'VND') =>
  value == null ? '—' : currency.toUpperCase() === 'VND' ? money.format(value) : `${value} ${currency.toUpperCase()}`

const dateTime = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit',
  timeZone: 'Asia/Ho_Chi_Minh',
})
export const formatTime = (iso: string | null | undefined) => iso ? dateTime.format(new Date(iso)) : '—'

/** Rút gọn mã Stripe trong giao diện và bằng chứng: cs_test_a1b2c3d4e5f6 → cs_test_a1b2…e5f6. */
export function shortId(id: string | null | undefined) {
  if (!id) return '—'
  const match = /^([a-z]+_(?:test_|live_)?)(.+)$/.exec(id)
  const prefix = match?.[1] ?? ''
  const body = match?.[2] ?? id
  return body.length <= 10 ? id : `${prefix}${body.slice(0, 4)}…${body.slice(-4)}`
}

export function formatRemaining(ms: number) {
  if (ms <= 0) return 'đã hết hạn'
  const total = Math.floor(ms / 1000)
  const h = Math.floor(total / 3600)
  const m = Math.floor(total % 3600 / 60)
  const s = total % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h} giờ ${pad(m)} phút` : `${pad(m)}:${pad(s)}`
}

/** Khóa chống lặp hợp lệ theo BE: 8–100 ký tự A-Za-z0-9._:- */
export function newRequestKey(prefix: 'tra' | 'hoan') {
  const uuid = globalThis.crypto?.randomUUID?.()
    ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  return `${prefix}-${uuid}`
}

/** Chỉ mở URL Checkout do BE trả, và chỉ khi đúng miền Stripe (hoặc trang mô phỏng nội bộ). */
export function isTrustedCheckoutUrl(url: string | null | undefined, allowMock: boolean, origin = 'http://localhost') {
  if (!url) return false
  try {
    const parsed = new URL(url, origin)
    if (parsed.protocol === 'https:' && parsed.hostname === 'checkout.stripe.com') return true
    return allowMock && parsed.origin === new URL(origin).origin && parsed.pathname.startsWith('/mock-stripe/')
  } catch {
    return false
  }
}

// ---------------------------------------------------------------------------
// Phía khách: suy ra màn hình từ dữ liệu BE (không bao giờ từ query URL).

export type CustomerState =
  | 'unpaid'        // chưa có lần thử nào
  | 'open'          // có phiên Stripe đang mở, tiếp tục được
  | 'creating'      // BE chưa nhận phản hồi Stripe, đang tạo phiên
  | 'processing'    // thanh toán bất đồng bộ đang chờ
  | 'paid'          // đã thu và chốt
  | 'refunding'     // đã thu, có yêu cầu hoàn đang xử lý
  | 'refunded'      // đã hoàn
  | 'late'          // Stripe đã thu nhưng không chốt được cho đơn (tiền đến muộn, lệch tiền)
  | 'failed'        // lần gần nhất thất bại
  | 'expired'       // phiên gần nhất hết hạn
  | 'order_expired' // đơn quá hạn giữ hàng
  | 'cancelled'     // đơn đã hủy

export type CustomerView = {
  state: CustomerState
  title: string
  description: string
  tone: Tone
  /** Polling dừng khi true. */
  final: boolean
  /** Có được bấm tạo/tiếp tục thanh toán không. */
  canPay: boolean
  /** Lần thử quyết định trạng thái hiển thị. */
  current: Payment | null
  settled: Payment | null
}

const VIEW_TEXT: Record<CustomerState, Omit<CustomerView, 'state' | 'current' | 'settled' | 'canPay'>> = {
  unpaid: { title: 'Chưa thanh toán', description: 'Đơn đang chờ bạn thanh toán qua Stripe.', tone: 'neutral', final: false },
  open: { title: 'Đang chờ thanh toán', description: 'Phiên Stripe còn mở. Hệ thống chưa nhận xác nhận thu tiền từ Stripe.', tone: 'info', final: false },
  creating: { title: 'Đang tạo phiên thanh toán', description: 'Hệ thống đang chờ phản hồi từ Stripe. Bấm tiếp tục sẽ dùng lại đúng yêu cầu này, không tạo phiên thứ hai.', tone: 'info', final: false },
  processing: { title: 'Thanh toán đang được xử lý', description: 'Stripe đang xác nhận khoản thanh toán. Không tạo thêm phiên mới.', tone: 'info', final: false },
  paid: { title: 'Thanh toán thành công', description: 'Laravel đã nhận xác nhận đã ký từ Stripe và ghi nhận khoản thu.', tone: 'success', final: true },
  refunding: { title: 'Đang hoàn tiền', description: 'Yêu cầu hoàn đã gửi Stripe. Trạng thái sẽ cập nhật khi Stripe báo kết quả.', tone: 'info', final: true },
  refunded: { title: 'Đã hoàn tiền', description: 'Stripe đã xác nhận hoàn toàn bộ số tiền.', tone: 'info', final: true },
  late: { title: 'Đã nhận tiền, đang chờ cửa hàng xử lý', description: 'Khoản tiền tới khi đơn không còn nhận thanh toán hoặc chưa khớp với đơn, nên đơn không được xác nhận. Cửa hàng sẽ kiểm tra và hoàn tiền. Vui lòng không thanh toán lại.', tone: 'warning', final: true },
  failed: { title: 'Thanh toán thất bại', description: 'Lần thanh toán gần nhất không thành công. Bạn có thể thử lại khi đơn còn hạn.', tone: 'danger', final: true },
  expired: { title: 'Phiên thanh toán đã hết hạn', description: 'Phiên Stripe đã đóng mà chưa thu tiền. Bạn có thể mở phiên mới khi đơn còn hạn.', tone: 'warning', final: true },
  order_expired: { title: 'Đơn đã quá hạn thanh toán', description: 'Thời gian giữ hàng đã hết. Vui lòng đặt lại đơn.', tone: 'warning', final: true },
  cancelled: { title: 'Đơn đã hủy', description: 'Đơn không còn nhận thanh toán.', tone: 'neutral', final: true },
}

export function deriveCustomerView(result: OrderPayments, now = Date.now()): CustomerView {
  const { data, don_hang } = result
  // BE trả mới nhất trước; sắp lại để không phụ thuộc thứ tự.
  const attempts = [...data].sort((a, b) => Number(b.ma_thanh_toan) - Number(a.ma_thanh_toan))
  const settled = attempts.find(p => p.la_giao_dich_chot && (p.trang_thai_thanh_toan === 'da_thanh_toan' || p.trang_thai_thanh_toan === 'hoan_tien')) ?? null
  // Tiền đã về nhưng không phải lần chốt: phải báo cho khách và chặn trả thêm (FE-DQ-3).
  const unsettled = attempts.find(p => !p.la_giao_dich_chot && p.trang_thai_thanh_toan === 'da_thanh_toan') ?? null
  const latest = attempts[0] ?? null
  const orderOpen = don_hang.trang_thai_don_hang === 'cho_thanh_toan'
  const orderExpired = !!don_hang.han_thanh_toan && Date.parse(don_hang.han_thanh_toan) <= now

  let state: CustomerState
  let current = latest
  if (settled) {
    current = settled
    const refunds = settled.hoan_tien ?? []
    if (settled.trang_thai_thanh_toan === 'hoan_tien') state = 'refunded'
    else if (refunds.some(r => ACTIVE_REFUND.includes(r.trang_thai_hoan))) state = 'refunding'
    else state = 'paid'
  } else if (unsettled) {
    current = unsettled
    state = (unsettled.hoan_tien ?? []).some(r => ACTIVE_REFUND.includes(r.trang_thai_hoan)) ? 'refunding' : 'late'
  } else if (latest?.trang_thai_thanh_toan === 'hoan_tien' && (!orderOpen || orderExpired)) {
    // Khoản không chốt đã hoàn xong. Đơn còn mở thì rơi xuống nhánh dưới để khách trả lại được.
    state = 'refunded'
  } else if (latest?.trang_thai_thanh_toan === 'dang_xu_ly') {
    state = 'processing'
  } else if (don_hang.trang_thai_don_hang === 'da_huy') {
    state = 'cancelled'
  } else if (latest?.trang_thai_thanh_toan === 'chua_thanh_toan') {
    const sessionLive = !!latest.het_han_phien && Date.parse(latest.het_han_phien) > now
    state = latest.url && sessionLive ? 'open' : sessionLive || !latest.het_han_phien ? 'creating' : 'expired'
    if (orderExpired && state !== 'creating') state = 'order_expired'
  } else if (orderOpen && orderExpired) {
    state = 'order_expired'
  } else if (latest?.trang_thai_thanh_toan === 'that_bai') {
    state = 'failed'
  } else if (latest?.trang_thai_thanh_toan === 'het_han') {
    state = 'expired'
  } else if (!orderOpen) {
    // Đơn đã sang bước khác (ví dụ chờ xác nhận) nhưng chưa thấy lần thu chốt: chờ dữ liệu mới.
    state = 'processing'
  } else {
    state = 'unpaid'
  }

  const canPay = orderOpen && !orderExpired && !settled
    // `creating`: BE gửi lại cùng khóa chống lặp cho lần thử chưa có phiên nên bấm tiếp là an toàn.
    && ['unpaid', 'open', 'creating', 'failed', 'expired'].includes(state)

  const view = { state, ...VIEW_TEXT[state], canPay, current, settled }
  // Stripe có thể báo hoàn thất bại sau khi đã báo thành công: khách từng thấy "Đã hoàn tiền" cần lời giải thích.
  const refund = newestRefund(current?.hoan_tien)?.trang_thai_hoan
  if (state === 'paid' && refund === 'that_bai') {
    view.description = 'Khoản thu vẫn được ghi nhận. Lần hoàn tiền gần nhất không thành công, cửa hàng sẽ kiểm tra và xử lý lại.'
  } else if (state === 'late' && refund === 'that_bai') {
    view.description = 'Lần hoàn tiền gần nhất không thành công nên tiền chưa về phương thức thanh toán của bạn. Cửa hàng sẽ kiểm tra và hoàn lại. Vui lòng không thanh toán lại.'
  } else if (state === 'refunding' && refund === 'can_kiem_tra') {
    view.description = 'Cửa hàng đang đối chiếu kết quả hoàn tiền với Stripe. Trạng thái sẽ cập nhật khi có kết quả.'
  }
  return view
}

const newestRefund = (refunds: Refund[] | null | undefined) =>
  [...(refunds ?? [])].sort((a, b) => Number(b.ma_yeu_cau_hoan) - Number(a.ma_yeu_cau_hoan))[0]

/** Stripe đã thu tiền, kể cả khoản không chốt hoặc đã hoàn. */
export const isMoneyReceived = (state: CustomerState) => ['paid', 'refunding', 'refunded', 'late'].includes(state)

export type ReturnMode = 'order' | 'return-success' | 'return-cancel'

/**
 * Lời nhắn khi khách vừa rời Stripe. URL chỉ cho biết khách đi từ đâu về, còn lời nhắn phụ thuộc trạng thái
 * BE: đã có kết quả thì không nhắc chờ hay "chưa hoàn tất" nữa (webhook có thể tới trước khi trang mở).
 */
export function returnNotice(mode: ReturnMode, view: Pick<CustomerView, 'state' | 'canPay'>): { tone: Tone; title: string; text: string } | null {
  if (mode === 'return-success' && ['unpaid', 'open', 'creating', 'processing'].includes(view.state)) {
    return {
      tone: 'info', title: 'Bạn vừa quay lại từ Stripe',
      text: 'Cửa hàng chưa nhận được xác nhận thu tiền. Kết quả bên dưới đọc từ máy chủ và tự cập nhật khi Stripe báo về. Nếu bạn đã trả tiền, vui lòng chờ, không thanh toán lại.',
    }
  }
  if (mode === 'return-cancel' && view.canPay) {
    return {
      tone: 'warning', title: 'Bạn đã rời trang Stripe khi chưa hoàn tất',
      text: view.state === 'open'
        ? 'Đơn chưa bị hủy. Phiên thanh toán còn mở, bạn có thể tiếp tục trước khi hết hạn.'
        : 'Đơn chưa bị hủy. Bạn có thể thanh toán lại khi đơn còn hạn.',
    }
  }
  return null
}

/** Lời báo khi vừa đặt hàng xong. Tải lại trang sau khi đã mở phiên hoặc đơn đã đóng thì không hiện nữa. */
export function placedNotice(placed: boolean, view: Pick<CustomerView, 'state'>, due: string | null) {
  if (!placed || view.state !== 'unpaid') return null
  return {
    tone: 'success' as Tone, title: 'Đặt hàng thành công',
    text: due ? `Vui lòng thanh toán trước ${formatTime(due)} để cửa hàng giữ đơn cho bạn.` : 'Vui lòng thanh toán để cửa hàng xác nhận đơn.',
  }
}

/** Nhãn nút thanh toán theo trạng thái. */
export function payButtonLabel(state: CustomerState) {
  if (state === 'open') return 'Tiếp tục thanh toán trên Stripe'
  if (state === 'creating') return 'Tiếp tục mở trang thanh toán'
  if (state === 'failed' || state === 'expired') return 'Thử thanh toán lại'
  return 'Thanh toán qua Stripe'
}

// ---------------------------------------------------------------------------
// Polling có giới hạn.

/** Trang khách có tự hỏi lại BE không. `watch`: khách vừa rời Stripe hoặc vừa bấm trả, cần chờ tới kết quả cuối. */
export const shouldAutoCheck = (view: Pick<CustomerView, 'state' | 'final'>, watch: boolean) =>
  ['creating', 'processing', 'refunding'].includes(view.state) || watch && !view.final

export const RESEND_DELAYS = [1500, 3000, 5000]

/**
 * BE trả 202 `dang_tao` khi tab khác đang giữ khóa chống lặp trên Stripe hoặc Stripe chưa trả lời.
 * Gửi lại đúng yêu cầu đó vài lần sẽ nhận được phiên của tab kia. Hết lượt thì trả 202 cho nơi gọi.
 */
export async function sendUntilReady(
  send: () => Promise<CheckoutResult>,
  options: { wait: (ms: number) => Promise<unknown>; alive?: () => boolean; delays?: number[] },
): Promise<CheckoutResult> {
  let result = await send()
  for (const delay of options.delays ?? RESEND_DELAYS) {
    if (result.http !== 202 || result.data.trang_thai_phien !== 'dang_tao') break
    await options.wait(delay)
    if (options.alive && !options.alive()) break
    result = await send()
  }
  return result
}

/** Dấu vết trạng thái đơn theo BE, dùng để biết khi nào cần báo tab khác đọc lại. */
export const orderFingerprint = ({ data, don_hang }: OrderPayments) => [
  don_hang.trang_thai_don_hang,
  ...data.map(p => [p.ma_thanh_toan, p.trang_thai_thanh_toan, p.la_giao_dich_chot, !!p.url,
    ...(p.hoan_tien ?? []).map(r => `${r.ma_yeu_cau_hoan}:${r.trang_thai_hoan}`)].join(',')),
].join('|')

export const POLL_LIMIT = { attempts: 12, maxMs: 2 * 60_000 }

/** Lùi dần 2s → 3s → 5s → 8s, tối đa 10s. Trả false khi phải dừng. */
export function nextPollDelay(attempt: number, startedAt: number, now = Date.now()): number | false {
  if (attempt >= POLL_LIMIT.attempts || now - startedAt >= POLL_LIMIT.maxMs) return false
  const steps = [2000, 3000, 5000, 8000]
  return steps[attempt] ?? 10_000
}

// ---------------------------------------------------------------------------
// Phía quản trị.

export type RefundCheck = { allowed: true } | { allowed: false; reason: string }

/** Kiểm tra trên dữ liệu vừa đọc lại từ BE. BE vẫn là nơi chặn cuối cùng. */
export function canRefund(payment: Pick<AdminPayment, 'trang_thai_thanh_toan' | 'ma_payment_intent_stripe' | 'hoan_tien'>): RefundCheck {
  const holding = (payment.hoan_tien ?? []).find(r => REFUND_HOLDS_SLOT.includes(r.trang_thai_hoan))
  if (holding) {
    return {
      allowed: false,
      reason: holding.trang_thai_hoan === 'thanh_cong'
        ? 'Giao dịch đã được hoàn tiền.'
        : holding.trang_thai_hoan === 'can_kiem_tra'
          ? `Chưa rõ kết quả yêu cầu hoàn #${holding.ma_yeu_cau_hoan}, cần đối soát trước.`
          : `Đã có yêu cầu hoàn #${holding.ma_yeu_cau_hoan} đang xử lý.`,
    }
  }
  if (payment.trang_thai_thanh_toan !== 'da_thanh_toan') {
    return { allowed: false, reason: 'Chỉ hoàn được giao dịch đã thu tiền.' }
  }
  if (!payment.ma_payment_intent_stripe) {
    return { allowed: false, reason: 'Giao dịch chưa có mã payment intent Stripe.' }
  }
  return { allowed: true }
}

export type RefundFollowUp = { kind: 'waiting' | 'unclear' | 'failed'; id: string }

/**
 * Việc còn phải theo dõi của lần hoàn gần nhất.
 * - `unclear`: BE ghi `can_kiem_tra` khi mất phản hồi hoặc Stripe từ chối tra lại yêu cầu đã gửi. Tiền có thể đã hoàn.
 * - `failed`: gồm cả khoản Stripe từng báo thành công rồi đảo sang thất bại. Tiền vẫn ở cửa hàng.
 */
export function refundFollowUp(refunds: Refund[] | null | undefined): RefundFollowUp | null {
  const last = newestRefund(refunds)
  if (!last || last.trang_thai_hoan === 'thanh_cong') return null
  const kind = last.trang_thai_hoan === 'that_bai' ? 'failed' : last.trang_thai_hoan === 'can_kiem_tra' ? 'unclear' : 'waiting'
  return { kind, id: last.ma_yeu_cau_hoan }
}

/** Chỉ cho xử lý lại sự kiện chưa xử lý xong (BE trả 409 DA_XU_LY cho sự kiện đã xong). */
export const canRetryWebhook = (event: Pick<WebhookEvent, 'trang_thai_xu_ly'>) => event.trang_thai_xu_ly !== 'da_xu_ly'

export type ReconcileBucket = 'pending' | 'mismatch' | 'resolved' | 'unchecked'

export const bucketLabel: Record<ReconcileBucket, { label: string; tone: Tone; hint: string }> = {
  pending: { label: 'Đang chờ', tone: 'warning', hint: 'Stripe chưa có kết quả cuối hoặc chưa trả lời. Kiểm tra lại sau.' },
  mismatch: { label: 'Lệch', tone: 'danger', hint: 'Dữ liệu cục bộ khác Stripe hoặc còn cảnh báo chưa xử lý. Cần quản trị quyết định.' },
  resolved: { label: 'Đã xử lý', tone: 'success', hint: 'Dữ liệu cục bộ khớp Stripe, không còn cảnh báo mở.' },
  unchecked: { label: 'Chưa đối soát', tone: 'neutral', hint: 'Chưa đối chiếu với Stripe.' },
}

/** Phân biệt đang chờ, lệch và đã xử lý (FE-DQ-6). */
export function reconcileBucket(detail: Pick<AdminPaymentDetail, 'trang_thai_doi_soat' | 'trang_thai_thanh_toan' | 'hoan_tien' | 'canh_bao'>): ReconcileBucket {
  const openAlerts = detail.canh_bao.some(c => !c.da_xu_ly)
  if (detail.trang_thai_doi_soat === 'lech' || openAlerts) return 'mismatch'
  const refundPending = (detail.hoan_tien ?? []).some((r: Refund) => ACTIVE_REFUND.includes(r.trang_thai_hoan))
  if (detail.trang_thai_doi_soat === 'chua_ro' || detail.trang_thai_thanh_toan === 'dang_xu_ly' || refundPending) return 'pending'
  if (detail.trang_thai_doi_soat === 'khop') return 'resolved'
  return 'unchecked'
}

/**
 * Kết quả Stripe của lần đối soát gần nhất, lưu theo tab để tải lại vẫn thấy (FE-DQ-6).
 * `ngay_doi_soat` là giá trị BE ghi ngay sau lần đối soát đó: BE cập nhật cột này mỗi lần đối soát
 * hoặc xử lý webhook thu, nên khi giá trị hiện tại khác thì bản đã lưu đã cũ (tab khác, lệnh quét, webhook).
 * Hoàn tiền không đổi cột này, vì vậy so thêm trạng thái và số khoản hoàn đã có mã Stripe.
 */
export type SavedReconcile = { result: ReconcileResult; ngay_doi_soat: string | null; at: number }

export function savedReconcileState(saved: SavedReconcile | null, detail: Pick<AdminPaymentDetail, 'ngay_doi_soat' | 'trang_thai_thanh_toan' | 'trang_thai_doi_soat' | 'hoan_tien'>): 'none' | 'fresh' | 'stale' {
  if (!saved) return 'none'
  const { sau, stripe } = saved.result
  const refunds = (detail.hoan_tien ?? []).filter(r => r.ma_hoan_stripe).length
  const same = saved.ngay_doi_soat === detail.ngay_doi_soat
    && sau.trang_thai_thanh_toan === detail.trang_thai_thanh_toan
    && sau.trang_thai_doi_soat === detail.trang_thai_doi_soat
    && (!stripe || refunds <= stripe.so_khoan_hoan)
  return same ? 'fresh' : 'stale'
}

// ---------------------------------------------------------------------------
// Đường dẫn dùng chung.

/** Trang trả tiền của một đơn. */
export const orderPaymentPath = (orderCode: string) => `/orders/${encodeURIComponent(orderCode)}/payment`

/** Chi tiết đơn của khách, nơi theo dõi xác nhận và giao hàng. */
export const orderDetailPath = (orderCode: string) => `/don-hang/${encodeURIComponent(orderCode)}`

/**
 * Đặt hàng xong có tới thẳng trang trả tiền không. Đơn khôi phục mà đã trả hoặc đã hủy,
 * hoặc đang chạy thanh toán mô phỏng (không có đơn thật), thì về chi tiết đơn.
 */
export const shouldPayNow = (order: { trang_thai_don_hang: string }, mode: 'api' | 'mock') =>
  mode === 'api' && order.trang_thai_don_hang === 'cho_thanh_toan'

/**
 * `/admin/thanh-toan/:ma` cũ dùng mã đơn mẫu, còn `/admin/payments/:id` dùng mã lần thử.
 * Chuyển sang bảng giao dịch thật đã lọc theo mã để không mở nhầm nguồn dữ liệu.
 */
export function legacyAdminPaymentPath(code?: string) {
  const value = code?.trim()
  return value ? `/admin/payments?q=${encodeURIComponent(value)}` : '/admin/payments'
}

/** So tiền và tiền tệ cục bộ với bản tóm tắt Stripe. */
export function amountMismatch(local: { so_tien: number; don_vi_tien_te: string }, stripe: ReconcileResult['stripe']) {
  if (!stripe || stripe.amount_total == null) return null
  const currencyDiffers = !!stripe.currency && stripe.currency.toUpperCase() !== local.don_vi_tien_te.toUpperCase()
  const amountDiffers = stripe.amount_total !== local.so_tien
  if (!currencyDiffers && !amountDiffers) return null
  return { local: local.so_tien, stripe: stripe.amount_total, diff: stripe.amount_total - local.so_tien, currencyDiffers }
}
