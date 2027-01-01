// Mô phỏng Laravel + Stripe cho demo khi chưa có đăng nhập (MH) và đơn thật (CH).
// Bám theo các luật trong CNM-be: PhienThanhToanService, XuLyKetQuaThanhToan, HoanTienService,
// DoiSoatService, QuanTriWebhookController. Trạng thái lưu trong storage dùng chung giữa các tab
// nên kiểm được kịch bản đóng tab, tải lại và hai tab cùng thao tác.
import { STRIPE_NOT_READY_MESSAGE } from './errors.ts'
import { stripeProduct, stripeSubmitMessage, type OrderDetail } from './orderItems.ts'
import {
  ApiError, type AdminPayment, type AdminPaymentDetail, type CheckoutResult, type OrderLink, type OrderPayments, type Page,
  type Payment, type PaymentApi, type PaymentFilters, type PaymentStatus, type ReconcileResult, type ReconcileStatus,
  type Refund, type RefundResult, type RefundStatus, type WebhookEvent, type WebhookFilters, type WebhookStatus,
} from './types.ts'

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

type StripeTruth = {
  status: 'open' | 'complete' | 'expired'
  payment_status: 'unpaid' | 'paid' | 'no_payment_required'
  amount_total: number
  currency: string
  unreachable?: boolean
  failed?: boolean
}

/** Dòng sản phẩm chụp lúc mua, cùng dạng chi_tiet_don_hang của Laravel. */
type MLine = { name: string; spec: string; qty: number; price: number }
type MOrder = { id: number; code: string; status: string; total: number; due: string; userId: number; placedAt?: string; shipping?: number; lines?: MLine[] }
type MPayment = {
  id: number; orderId: number; amount: number; status: PaymentStatus; settled: boolean
  session: string | null; intent: string | null; charge: string | null; key: string
  sessionExpires: string; url: string | null; paidAt: string | null; createdAt: string; updatedAt: string
  reconcile: ReconcileStatus; reconciledAt: string | null; error: string | null
  stripe: StripeTruth | null
}
type MRefund = {
  id: number; paymentId: number; key: string; amount: number; status: RefundStatus; stripeId: string | null
  reason: string; source: string; userId: number | null; sends: number; error: string | null
  createdAt: string; doneAt: string | null
}
type MEvent = {
  id: number; stripeId: string; type: string; objectId: string | null; paymentId: number | null
  status: WebhookStatus; result: string | null; runs: number; retries: number; retryBy: number | null
  error: string | null; stripeCreated: string; receivedAt: string; processedAt: string | null
  object: Record<string, unknown>
  /** Lần xử lý tự động sẽ lỗi (mô phỏng Stripe API chậm). Xử lý lại thủ công thì thành công. */
  stuck?: boolean
}
type MAlert = { id: number; type: string; key: string; paymentId: number | null; text: string; data: Record<string, unknown> | null; resolved: boolean; createdAt: string }

type State = {
  version: 2
  seq: Record<'order' | 'payment' | 'refund' | 'event' | 'alert', number>
  orders: MOrder[]; payments: MPayment[]; refunds: MRefund[]; events: MEvent[]; alerts: MAlert[]
  failNextCheckout: boolean
  /** BE thiếu khóa Stripe. Không có trong dữ liệu mẫu đã lưu từ trước. */
  stripeNotReady?: boolean
}

const STORAGE_KEY = 'cnm.mock.thanh-toan.v1'
export const MOCK_USER_ID = 7
const MOCK_EMAIL = 'khach.mau@velo7.test'
const SESSION_MIN_MS = 30 * 60_000
const CLOCK_SKEW_MS = 120_000
const WEBHOOK_DELAY_MS = 2500
const REFUND_DELAY_MS = 4000

const REFUND_RANK: Record<RefundStatus, number> = { cho_gui: 0, can_kiem_tra: 1, dang_xu_ly: 1, thanh_cong: 2, that_bai: 3 }
const OPEN: PaymentStatus[] = ['chua_thanh_toan', 'dang_xu_ly']
const TRANSITIONS: Record<PaymentStatus, PaymentStatus[]> = {
  chua_thanh_toan: ['dang_xu_ly', 'da_thanh_toan', 'that_bai', 'het_han'],
  dang_xu_ly: ['da_thanh_toan', 'that_bai', 'het_han'],
  that_bai: ['da_thanh_toan'],
  het_han: ['da_thanh_toan'],
  da_thanh_toan: ['hoan_tien'],
  hoan_tien: ['da_thanh_toan'],
}

/** CanhBaoDoiSoat::THU_LECH: tiền đã về nhưng không chốt được cho đơn. */
const UNSETTLED_ALERTS = ['tien_den_muon', 'thu_trung', 'lech_so_tien', 'lech_tien_te', 'lech_don_hang']

const rand = (n = 14) => Array.from({ length: n }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('')
const iso = (ms: number) => new Date(ms).toISOString()

export type MockOptions = { storage: KeyValueStorage; latencyMs?: number; now?: () => number; origin?: string }

export class MockPaymentServer implements PaymentApi {
  readonly mode = 'mock' as const
  private storage: KeyValueStorage
  private latency: number
  private now: () => number
  private origin: string

  constructor(options: MockOptions) {
    this.storage = options.storage
    this.latency = options.latencyMs ?? 350
    this.now = options.now ?? Date.now
    this.origin = options.origin ?? ''
  }

  // ---------------------------------------------------------------- lưu trữ

  private load(): State {
    const raw = this.storage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as State
        if (parsed.version === 2) return parsed
      } catch { /* dữ liệu hỏng: tạo lại */ }
    }
    const seeded = this.seed()
    this.save(seeded)
    return seeded
  }

  private save(state: State) {
    this.storage.setItem(STORAGE_KEY, JSON.stringify(state))
  }

  reset() {
    this.storage.removeItem(STORAGE_KEY)
    this.load()
  }

  /** Đọc trạng thái, áp các sự kiện đã đến hạn giao, chạy thao tác và lưu lại trong một lượt. */
  private async run<T>(fn: (s: State) => T): Promise<T> {
    if (this.latency > 0) await new Promise(r => setTimeout(r, this.latency * (0.7 + Math.random() * 0.6)))
    const state = this.load()
    this.tick(state)
    try {
      return fn(state)
    } finally {
      this.save(state)
    }
  }

  private next(state: State, kind: keyof State['seq']) {
    state.seq[kind] += 1
    return state.seq[kind]
  }

  // ---------------------------------------------------------------- dữ liệu mẫu

  private seed(): State {
    const now = this.now()
    const s: State = {
      version: 2,
      seq: { order: 0, payment: 14, refund: 0, event: 100, alert: 0 },
      orders: [], payments: [], refunds: [], events: [], alerts: [], failNextCheckout: false,
    }
    // Mỗi đơn mẫu có dòng sản phẩm khớp tổng tiền (tạm tính + 30.000 ₫ vận chuyển).
    const SHIP = 30_000
    const itemsOf: Record<string, MLine[]> = {
      'XD-20261226-0001': [{ name: 'Đi Học 01', spec: 'Đen / M / 27.5″', qty: 1, price: 6_400_000 }],
      'XD-20261226-0002': [{ name: 'Terra G2 Gravel', spec: 'Bạc / L / 700C', qty: 1, price: 12_480_000 }, { name: 'Mũ bảo hiểm V1', spec: 'Đen', qty: 1, price: 390_000 }],
      'XD-20261226-0003': [{ name: 'City S1 Classic', spec: 'Xanh nhạt / S / 26″', qty: 1, price: 2_440_000 }, { name: 'Mũ bảo hiểm V1', spec: 'Đen', qty: 2, price: 390_000 }],
      'XD-20261226-0004': [{ name: 'Ridge X3 Trail', spec: 'Xanh rêu / M / 29″', qty: 1, price: 8_770_000 }],
      'XD-20261226-0005': [{ name: 'City S1 Classic', spec: 'Xanh nhạt / S / 26″', qty: 1, price: 4_120_000 }],
      'XD-20261226-0006': [{ name: 'Đi Học 01', spec: 'Đen / L / 27.5″', qty: 1, price: 5_570_000 }],
      'XD-20261226-0007': [{ name: 'Aero R1 Carbon', spec: 'Đỏ / 54 / 700C', qty: 1, price: 2_360_000 }],
    }
    const order = (code: string, status: string, total: number, dueInMin: number) => {
      const o: MOrder = {
        id: this.next(s, 'order') + 40, code, status, total, due: iso(now + dueInMin * 60_000), userId: MOCK_USER_ID,
        placedAt: iso(now - 2 * 60 * 60_000), shipping: SHIP, lines: itemsOf[code] ?? [],
      }
      s.orders.push(o)
      return o
    }
    const payment = (o: MOrder, status: PaymentStatus, minutesAgo: number, extra: Partial<MPayment> = {}) => {
      const created = now - minutesAgo * 60_000
      const id = this.next(s, 'payment')
      const paid = status === 'da_thanh_toan' || status === 'hoan_tien'
      const p: MPayment = {
        id, orderId: o.id, amount: o.total, status, settled: false,
        session: `cs_test_${rand(24)}`, intent: paid ? `pi_${rand(24)}` : null, charge: paid ? `ch_${rand(24)}` : null,
        key: `tra-${rand(20)}`, sessionExpires: iso(created + 45 * 60_000), url: null,
        paidAt: paid ? iso(created + 3 * 60_000) : null, createdAt: iso(created), updatedAt: iso(created + 3 * 60_000),
        reconcile: 'chua_doi_soat', reconciledAt: null, error: null,
        stripe: {
          status: paid ? 'complete' : status === 'het_han' ? 'expired' : status === 'that_bai' ? 'complete' : 'open',
          payment_status: paid ? 'paid' : 'unpaid', amount_total: o.total, currency: 'vnd', failed: status === 'that_bai',
        },
        ...extra,
      }
      s.payments.push(p)
      return p
    }
    const event = (p: MPayment | null, type: string, minutesAgo: number, status: WebhookStatus, result: string | null, extra: Partial<MEvent> = {}) => {
      const at = now - minutesAgo * 60_000
      const e: MEvent = {
        id: this.next(s, 'event'), stripeId: `evt_${rand(24)}`, type, objectId: p?.session ?? null, paymentId: p?.id ?? null,
        status, result, runs: status === 'cho_xu_ly' ? 0 : 1, retries: 0, retryBy: null, error: null,
        stripeCreated: iso(at - 800), receivedAt: iso(at), processedAt: status === 'cho_xu_ly' ? null : iso(at + 400),
        object: p ? this.sessionObject(s, p) : {}, ...extra,
      }
      s.events.push(e)
      return e
    }

    // 1. Đơn mới chờ thanh toán: dùng để thử nút Stripe Checkout.
    order('XD-20261226-0001', 'cho_thanh_toan', 6_430_000, 75)

    // 2. Đã thu và chốt: dùng để thử hoàn tiền (FE-DQ-T3, T4).
    const o2 = order('XD-20261226-0002', 'cho_xac_nhan', 12_900_000, 20)
    const p2 = payment(o2, 'da_thanh_toan', 40, { settled: true, reconcile: 'khop', reconciledAt: iso(now - 30 * 60_000) })
    event(p2, 'checkout.session.completed', 37, 'da_xu_ly', 'da_thu')

    // 3. Lần đầu thất bại, đơn còn hạn: thử lại hợp lệ.
    const o3 = order('XD-20261226-0003', 'cho_thanh_toan', 3_250_000, 50)
    const p3 = payment(o3, 'that_bai', 12)
    event(p3, 'checkout.session.async_payment_failed', 9, 'da_xu_ly', 'that_bai')

    // 4. Đơn đã hủy nhưng tiền đến muộn: vào đối soát, không mở lại đơn.
    const o4 = order('XD-20261226-0004', 'da_huy', 8_800_000, -30)
    const p4 = payment(o4, 'da_thanh_toan', 90, { settled: false, reconcile: 'lech', reconciledAt: iso(now - 50 * 60_000) })
    const e4 = event(p4, 'checkout.session.completed', 55, 'da_xu_ly', 'tien_den_muon')
    this.alert(s, 'tien_den_muon', String(p4.id), p4.id, 'Khoản thu đến sau khi đơn đã hủy. Không mở lại đơn, quản trị quyết định hoàn.', { ma_su_kien: String(e4.id), so_tien: p4.amount })

    // 5. Đơn quá hạn giữ hàng, phiên đã hết hạn.
    const o5 = order('XD-20261226-0005', 'cho_thanh_toan', 4_150_000, -10)
    const p5 = payment(o5, 'het_han', 70)
    event(p5, 'checkout.session.expired', 25, 'da_xu_ly', 'het_han')

    // 6. Đã hoàn tiền xong, còn một sự kiện charge.refunded xử lý lỗi để thử "Xử lý lại".
    const o6 = order('XD-20261226-0006', 'cho_xac_nhan', 5_600_000, 10)
    const p6 = payment(o6, 'hoan_tien', 180, { settled: true, reconcile: 'khop', reconciledAt: iso(now - 100 * 60_000) })
    event(p6, 'checkout.session.completed', 176, 'da_xu_ly', 'da_thu')
    const r6: MRefund = {
      id: this.next(s, 'refund'), paymentId: p6.id, key: `hoan-${rand(20)}`, amount: p6.amount, status: 'thanh_cong',
      stripeId: `re_${rand(24)}`, reason: 'Khách đổi ý trong 24 giờ', source: 'quan_tri', userId: MOCK_USER_ID, sends: 1,
      error: null, createdAt: iso(now - 120 * 60_000), doneAt: iso(now - 118 * 60_000),
    }
    s.refunds.push(r6)
    event(p6, 'refund.updated', 118, 'da_xu_ly', 'hoan_thanh_cong', { objectId: r6.stripeId, object: this.refundObject(s, r6) })
    event(p6, 'charge.refunded', 117, 'that_bai', null, {
      objectId: p6.charge, stuck: false, runs: 3,
      error: 'Không đọc được danh sách hoàn từ Stripe (hết thời gian chờ).',
      object: { id: p6.charge, object: 'charge', amount: p6.amount, currency: 'vnd', payment_intent: p6.intent, status: 'succeeded' },
    })

    // 7. Mất phản hồi Stripe khi tạo phiên: đang tạo, đối soát sẽ lấy lại phiên.
    const o7 = order('XD-20261226-0007', 'cho_thanh_toan', 2_390_000, 55)
    payment(o7, 'chua_thanh_toan', 2, {
      session: null, stripe: null, reconcile: 'chua_ro', sessionExpires: iso(now + 50 * 60_000),
      error: 'Chưa nhận phản hồi Stripe, sẽ đối soát lại.',
    })

    // Sự kiện loại không dùng: lưu nhưng bỏ qua.
    event(null, 'payment_intent.created', 175, 'da_xu_ly', 'bo_qua_loai_khong_dung', { objectId: `pi_${rand(24)}`, object: { object: 'payment_intent', status: 'requires_payment_method' } })
    return s
  }

  // ---------------------------------------------------------------- hàm dựng đối tượng

  private sessionObject(s: State, p: MPayment): Record<string, unknown> {
    const o = s.orders.find(x => x.id === p.orderId)
    return {
      id: p.session, object: 'checkout.session', status: p.stripe?.status ?? null, payment_status: p.stripe?.payment_status ?? null,
      amount_total: p.stripe?.amount_total ?? p.amount, currency: p.stripe?.currency ?? 'vnd', payment_intent: p.intent,
      client_reference_id: String(p.orderId),
      metadata: { ma_don_hang: String(p.orderId), ma_thanh_toan: String(p.id), ma_hien_thi_don_hang: o?.code },
    }
  }

  private refundObject(_s: State, r: MRefund): Record<string, unknown> {
    const map: Record<RefundStatus, string> = { cho_gui: 'pending', dang_xu_ly: 'pending', can_kiem_tra: 'pending', thanh_cong: 'succeeded', that_bai: 'failed' }
    return { id: r.stripeId, object: 'refund', amount: r.amount, currency: 'vnd', status: map[r.status], metadata: { ma_yeu_cau_hoan: String(r.id), ma_thanh_toan: String(r.paymentId) } }
  }

  private alert(s: State, type: string, key: string, paymentId: number | null, text: string, data: Record<string, unknown> | null = null) {
    const fullKey = `${type}:${key}`
    if (s.alerts.some(a => a.key === fullKey)) return // giống insertOrIgnore theo khóa cảnh báo
    s.alerts.push({ id: this.next(s, 'alert'), type, key: fullKey, paymentId, text, data, resolved: false, createdAt: iso(this.now()) })
  }

  private enqueue(s: State, p: MPayment | null, type: string, object: Record<string, unknown>, delay = WEBHOOK_DELAY_MS) {
    const at = this.now() + delay
    s.events.push({
      id: this.next(s, 'event'), stripeId: `evt_${rand(24)}`, type, objectId: (object.id as string) ?? null,
      paymentId: p?.id ?? null, status: 'cho_xu_ly', result: null, runs: 0, retries: 0, retryBy: null, error: null,
      stripeCreated: iso(at - 300), receivedAt: iso(at), processedAt: null, object,
    })
  }

  // ---------------------------------------------------------------- xử lý sự kiện

  /** Áp các sự kiện đã "giao" tới Laravel và cho phiên Stripe quá hạn tự hết hạn. */
  private tick(s: State) {
    const now = this.now()
    for (const p of s.payments) {
      if (p.stripe?.status === 'open' && Date.parse(p.sessionExpires) <= now) {
        p.stripe.status = 'expired'
        this.enqueue(s, p, 'checkout.session.expired', this.sessionObject(s, p), 0)
      }
    }
    for (const e of [...s.events].sort((a, b) => Date.parse(a.receivedAt) - Date.parse(b.receivedAt) || a.id - b.id)) {
      if (e.status === 'cho_xu_ly' && Date.parse(e.receivedAt) <= now) this.process(s, e, false)
    }
  }

  private process(s: State, e: MEvent, manual: boolean): string {
    e.runs += 1
    e.processedAt = iso(this.now())
    if (e.stuck && !manual) {
      e.status = 'that_bai'
      e.error = 'Hết thời gian chờ khi đọc lại đối tượng từ Stripe.'
      return 'loi'
    }
    const p = e.paymentId ? s.payments.find(x => x.id === e.paymentId) ?? null : null
    let result: string
    switch (e.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        if (p?.stripe && e.type.endsWith('succeeded')) p.stripe.payment_status = 'paid'
        result = p ? this.applyPaid(s, p, e) : 'khong_tim_thay'
        break
      case 'checkout.session.async_payment_failed':
        if (p?.stripe) p.stripe.failed = true
        result = p && this.move(p, 'that_bai') ? 'that_bai' : 'khong_doi'
        break
      case 'checkout.session.expired':
        result = p && this.move(p, 'het_han') ? 'het_han' : 'khong_doi'
        break
      case 'refund.created':
      case 'refund.updated':
      case 'refund.failed':
      case 'charge.refunded': {
        const r = s.refunds.find(x => x.stripeId === e.object.id || String(x.id) === (e.object.metadata as Record<string, string> | undefined)?.ma_yeu_cau_hoan)
          ?? (e.type === 'charge.refunded' ? s.refunds.find(x => x.paymentId === e.paymentId) : undefined)
        result = r ? this.applyRefund(s, r, e.type === 'charge.refunded' ? 'thanh_cong' : this.refundFromStripe(String(e.object.status))) : 'khong_tim_thay'
        if (e.type === 'charge.refunded') result = 'dong_bo_hoan'
        break
      }
      default:
        result = 'bo_qua_loai_khong_dung'
    }
    e.status = 'da_xu_ly'
    e.result = result
    e.error = null
    e.stuck = false
    return result
  }

  private refundFromStripe(status: string): RefundStatus {
    return status === 'succeeded' ? 'thanh_cong' : status === 'failed' || status === 'canceled' ? 'that_bai' : 'dang_xu_ly'
  }

  private move(p: MPayment, to: PaymentStatus) {
    if (!TRANSITIONS[p.status].includes(to)) return false
    p.status = to
    p.updatedAt = iso(this.now())
    if (!OPEN.includes(to)) p.url = null
    return true
  }

  /** Giống XuLyKetQuaThanhToan: khớp tiền và tiền tệ, chốt một lần, tiền muộn vào đối soát. */
  private applyPaid(s: State, p: MPayment, e: MEvent | null): string {
    const truth = p.stripe
    if (!truth) return 'khong_doi'
    // Sự kiện mang trạng thái tại thời điểm Stripe gửi; đối soát (e = null) đọc trạng thái hiện tại.
    const paid = e ? e.object.payment_status === 'paid' : truth.payment_status === 'paid'
    if (truth.failed) return this.move(p, 'that_bai') ? 'that_bai' : 'khong_doi'
    if (!paid) {
      return this.move(p, 'dang_xu_ly') ? 'dang_xu_ly' : 'khong_doi'
    }
    if (p.status === 'da_thanh_toan' || p.status === 'hoan_tien') return 'khong_doi'
    if (truth.amount_total !== p.amount || truth.currency.toLowerCase() !== 'vnd') {
      p.reconcile = 'lech'
      this.alert(s, truth.amount_total !== p.amount ? 'lech_so_tien' : 'lech_tien_te', String(p.id), p.id,
        'Số tiền Stripe báo khác số tiền của lần thử. Không chốt đơn.', { mong_doi: p.amount, stripe: truth.amount_total, ma_su_kien: e ? String(e.id) : null })
      return 'lech_so_tien'
    }
    if (!this.move(p, 'da_thanh_toan')) return 'khong_doi'
    p.intent ??= `pi_${rand(24)}`
    p.charge ??= `ch_${rand(24)}`
    p.paidAt = iso(this.now())
    const order = s.orders.find(o => o.id === p.orderId)!
    const other = s.payments.find(x => x.orderId === p.orderId && x.settled && x.id !== p.id)
    if (order.status === 'cho_thanh_toan' && !other) {
      p.settled = true
      order.status = 'cho_xac_nhan'
      return 'da_thu'
    }
    p.reconcile = 'lech'
    const type = other ? 'thu_trung' : 'tien_den_muon'
    this.alert(s, type, String(p.id), p.id, other
      ? 'Đơn đã chốt bằng lần thu khác. Khoản này cần quản trị hoàn.'
      : 'Khoản thu đến sau khi đơn không còn chờ thanh toán. Không mở lại đơn.', { ma_su_kien: e ? String(e.id) : null, so_tien: p.amount })
    return type
  }

  /** Thứ bậc hoàn chỉ tăng nên sự kiện lặp hoặc đảo thứ tự cho cùng kết quả. */
  private applyRefund(s: State, r: MRefund, to: RefundStatus): string {
    if (to === r.status || REFUND_RANK[to] < REFUND_RANK[r.status]) return to === r.status ? 'khong_doi' : 'bo_qua_khong_lui'
    r.status = to
    const p = s.payments.find(x => x.id === r.paymentId)!
    if (to === 'thanh_cong' || to === 'that_bai') r.doneAt = iso(this.now())
    if (to === 'thanh_cong' && p.status === 'da_thanh_toan' && r.amount >= p.amount) {
      this.move(p, 'hoan_tien')
      // Hoàn đủ: khoản thu lệch khép lại và rời danh sách bất thường, giống CanhBaoDoiSoat::dongSauHoan.
      p.reconcile = 'khop'
      for (const a of s.alerts) if (a.paymentId === p.id && [...UNSETTLED_ALERTS, 'hoan_that_bai'].includes(a.type)) a.resolved = true
    }
    if (to === 'that_bai') {
      r.error = 'Stripe báo hoàn thất bại.'
      if (p.status === 'hoan_tien') {
        this.move(p, 'da_thanh_toan')
        if (!p.settled) {
          p.reconcile = 'lech'
          for (const a of s.alerts) if (a.paymentId === p.id && UNSETTLED_ALERTS.includes(a.type)) a.resolved = false
        }
      }
      this.alert(s, 'hoan_that_bai', String(r.id), p.id, 'Hoàn tiền thất bại, cần xử lý lại.')
    }
    return `hoan_${to}`
  }

  // ---------------------------------------------------------------- trình bày như TrinhBay.php

  private viewRefund(r: MRefund, admin: boolean): Refund {
    const base: Refund = {
      ma_yeu_cau_hoan: String(r.id), ma_thanh_toan: String(r.paymentId), so_tien: r.amount, don_vi_tien_te: 'VND',
      trang_thai_hoan: r.status, ngay_tao: r.createdAt, ngay_hoan_tat: r.doneAt,
    }
    return admin ? {
      ...base, ma_hoan_stripe: r.stripeId, ly_do: r.reason, nguon_yeu_cau: r.source,
      ma_nguoi_yeu_cau: r.userId == null ? null : String(r.userId), so_lan_gui: r.sends, thong_bao_loi: r.error,
    } : base
  }

  private viewPayment(s: State, p: MPayment, withRefunds: boolean): Payment {
    const live = OPEN.includes(p.status) && Date.parse(p.sessionExpires) > this.now()
    return {
      ma_thanh_toan: String(p.id), ma_don_hang: String(p.orderId), so_tien: p.amount, don_vi_tien_te: 'VND',
      trang_thai_thanh_toan: p.status, la_giao_dich_chot: p.settled, url: live ? p.url : null,
      het_han_phien: p.sessionExpires, thoi_gian_thanh_toan: p.paidAt, ngay_tao: p.createdAt,
      hoan_tien: withRefunds ? s.refunds.filter(r => r.paymentId === p.id).sort((a, b) => a.id - b.id).map(r => this.viewRefund(r, false)) : null,
    }
  }

  private viewAdmin(s: State, p: MPayment): AdminPayment {
    const o = s.orders.find(x => x.id === p.orderId)
    return {
      ...this.viewPayment(s, p, true),
      hoan_tien: s.refunds.filter(r => r.paymentId === p.id).sort((a, b) => a.id - b.id).map(r => this.viewRefund(r, true)),
      ma_hien_thi_don_hang: o?.code ?? null, trang_thai_don_hang: o?.status ?? null,
      ma_phien_stripe: p.session, ma_payment_intent_stripe: p.intent, ma_charge_stripe: p.charge, khoa_yeu_cau: p.key,
      trang_thai_doi_soat: p.reconcile, ngay_doi_soat: p.reconciledAt, thong_bao_loi: p.error,
      so_canh_bao_mo: s.alerts.filter(a => a.paymentId === p.id && !a.resolved).length, ngay_cap_nhat: p.updatedAt,
    }
  }

  private viewEvent(e: MEvent, withObject: boolean): WebhookEvent {
    const view: WebhookEvent = {
      ma_su_kien: String(e.id), ma_su_kien_stripe: e.stripeId, loai_su_kien: e.type, ma_doi_tuong_stripe: e.objectId,
      ma_thanh_toan: e.paymentId == null ? null : String(e.paymentId), trang_thai_xu_ly: e.status, ket_qua_xu_ly: e.result,
      so_lan_xu_ly: e.runs, so_lan_yeu_cau_xu_ly_lai: e.retries, ma_nguoi_yeu_cau_xu_ly_lai: e.retryBy == null ? null : String(e.retryBy),
      thong_bao_loi: e.error, thoi_gian_tao_stripe: e.stripeCreated, ngay_nhan: e.receivedAt, ngay_xu_ly: e.processedAt,
    }
    if (withObject) {
      const allowed = ['id', 'object', 'status', 'payment_status', 'amount_total', 'amount', 'currency', 'payment_intent', 'client_reference_id', 'metadata', 'failure_reason']
      view.tom_tat_doi_tuong = Object.fromEntries(Object.entries(e.object).filter(([k]) => allowed.includes(k)))
    }
    return view
  }

  private snapshot(p: MPayment) {
    return {
      trang_thai_thanh_toan: p.status, la_giao_dich_chot: p.settled, trang_thai_doi_soat: p.reconcile,
      ma_phien_stripe: p.session, ma_payment_intent_stripe: p.intent, ma_charge_stripe: p.charge,
    }
  }

  private page<T>(items: T[], page = 1, perPage = 12): Page<T> {
    const per = Math.min(Math.max(perPage, 1), 50)
    const last = Math.max(1, Math.ceil(items.length / per))
    const current = Math.min(Math.max(page, 1), last)
    return { data: items.slice((current - 1) * per, current * per), meta: { page: current, per_page: per, total: items.length, last_page: last } }
  }

  private visible(e: MEvent) {
    return Date.parse(e.receivedAt) <= this.now()
  }

  // ---------------------------------------------------------------- API phía khách

  private openStripeSession(p: MPayment, order: MOrder) {
    p.session = `cs_test_${rand(24)}`
    p.url = `${this.origin}/mock-stripe/${p.session}?ma=${encodeURIComponent(order.code)}`
    p.stripe = { status: 'open', payment_status: 'unpaid', amount_total: p.amount, currency: 'vnd' }
    p.error = null
    if (p.reconcile === 'chua_ro') p.reconcile = 'chua_doi_soat'
  }

  createCheckoutSession(orderCode: string, requestKey: string): Promise<CheckoutResult> {
    if (!/^[A-Za-z0-9._:-]{8,100}$/.test(requestKey)) {
      return Promise.reject(new ApiError(422, 'VALIDATION', 'Khóa yêu cầu không hợp lệ.'))
    }
    return this.run(s => {
      const order = s.orders.find(o => o.code === orderCode && o.userId === MOCK_USER_ID)
      if (!order) throw new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy đơn hàng.')
      const now = this.now()

      const byKey = s.payments.find(p => p.key === requestKey)
      let target: MPayment | undefined
      let created = false
      if (byKey) {
        if (byKey.orderId !== order.id) throw new ApiError(409, 'KHOA_TRUNG_NOI_DUNG_KHAC', 'Khóa yêu cầu đã dùng cho đơn khác.')
        target = byKey
      } else {
        if (order.status !== 'cho_thanh_toan') {
          throw new ApiError(409, 'SAI_TRANG_THAI', 'Đơn không còn chờ thanh toán.', { trang_thai_don_hang: order.status })
        }
        target = s.payments.find(p => p.orderId === order.id && OPEN.includes(p.status))
        if (target && target.session && Date.parse(target.sessionExpires) <= now + 60_000) {
          // Phiên cũ quá hạn: đối soát với Stripe trước khi mở lần mới.
          target.stripe!.status = 'expired'
          this.move(target, 'het_han')
          target = undefined
        }
        if (!target) {
          const due = Date.parse(order.due)
          if (due <= now) throw new ApiError(409, 'DON_HET_HAN', 'Đơn đã quá hạn thanh toán.')
          const expires = Math.min(due - CLOCK_SKEW_MS, now + 24 * 3600_000)
          if (expires < now + SESSION_MIN_MS + CLOCK_SKEW_MS) {
            throw new ApiError(409, 'HAN_QUA_GAN', 'Thời gian giữ hàng còn quá ngắn để mở phiên Stripe mới. Hãy hủy đơn và đặt lại.')
          }
          if (s.stripeNotReady) throw new ApiError(503, 'STRIPE_CHUA_SAN_SANG', STRIPE_NOT_READY_MESSAGE)
          target = {
            id: this.next(s, 'payment'), orderId: order.id, amount: order.total, status: 'chua_thanh_toan', settled: false,
            session: null, intent: null, charge: null, key: requestKey, sessionExpires: iso(Math.floor(expires / 1000) * 1000),
            url: null, paidAt: null, createdAt: iso(now), updatedAt: iso(now), reconcile: 'chua_doi_soat', reconciledAt: null,
            error: null, stripe: null,
          }
          s.payments.push(target)
          created = true
        }
      }

      if (target.status === 'chua_thanh_toan' && !target.session) {
        this.openStripeSession(target, order)
        if (s.failNextCheckout) {
          // Stripe đã tạo phiên nhưng phản hồi không về tới trình duyệt.
          s.failNextCheckout = false
          throw new ApiError(0, 'MAT_KET_NOI', 'Mất kết nối trước khi nhận phản hồi.')
        }
        return { http: created ? 201 : 200, data: this.viewPayment(s, target, false) }
      }
      if (target.status === 'dang_xu_ly') {
        return { http: 202, data: { ...this.viewPayment(s, target, false), trang_thai_phien: 'dang_xu_ly' } }
      }
      if (s.failNextCheckout) {
        s.failNextCheckout = false
        throw new ApiError(0, 'MAT_KET_NOI', 'Mất kết nối trước khi nhận phản hồi.')
      }
      return { http: 200, data: this.viewPayment(s, target, false) }
    })
  }

  listOrderPayments(orderCode: string): Promise<OrderPayments> {
    return this.run(s => {
      const order = s.orders.find(o => o.code === orderCode && o.userId === MOCK_USER_ID)
      if (!order) throw new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy đơn hàng.')
      const data = s.payments.filter(p => p.orderId === order.id)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
        .map(p => this.viewPayment(s, p, true))
      return { data, don_hang: { ma_hien_thi_don_hang: order.code, trang_thai_don_hang: order.status, han_thanh_toan: order.due } }
    })
  }

  // ---------------------------------------------------------------- API quản trị

  listPayments(f: PaymentFilters): Promise<Page<AdminPayment>> {
    return this.run(s => {
      const q = f.q?.trim()
      let items = s.payments.filter(p => {
        const o = s.orders.find(x => x.id === p.orderId)
        if (q && ![p.session, p.intent, p.charge, o?.code].includes(q)
          && !s.refunds.some(r => r.paymentId === p.id && r.stripeId === q)) return false
        if (f.trang_thai_thanh_toan && p.status !== f.trang_thai_thanh_toan) return false
        if (f.trang_thai_doi_soat && p.reconcile !== f.trang_thai_doi_soat) return false
        if (f.bat_thuong && !(['lech', 'chua_ro'].includes(p.reconcile) || s.alerts.some(a => a.paymentId === p.id && !a.resolved))) return false
        if (f.tu_ngay && Date.parse(p.createdAt) < Date.parse(`${f.tu_ngay}T00:00:00+07:00`)) return false
        if (f.den_ngay && Date.parse(p.createdAt) >= Date.parse(`${f.den_ngay}T00:00:00+07:00`) + 24 * 3600_000) return false
        return true
      })
      items = items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
      return this.page(items.map(p => this.viewAdmin(s, p)), f.page, f.per_page)
    })
  }

  getPayment(id: string): Promise<AdminPaymentDetail> {
    return this.run(s => this.detail(s, id))
  }

  private detail(s: State, id: string): AdminPaymentDetail {
    const p = s.payments.find(x => String(x.id) === id)
    if (!p) throw new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy giao dịch.')
    return {
      ...this.viewAdmin(s, p),
      su_kien: s.events.filter(e => e.paymentId === p.id && this.visible(e)).sort((a, b) => a.id - b.id).map(e => this.viewEvent(e, false)),
      canh_bao: s.alerts.filter(a => a.paymentId === p.id).sort((a, b) => a.id - b.id).map(a => ({
        ma_canh_bao: String(a.id), loai_canh_bao: a.type, noi_dung: a.text, du_lieu: a.data, da_xu_ly: a.resolved, ngay_tao: a.createdAt,
      })),
      cac_lan_thu_cua_don: s.payments.filter(x => x.orderId === p.orderId).sort((a, b) => a.id - b.id).map(x => ({
        ma_thanh_toan: String(x.id), trang_thai_thanh_toan: x.status, la_giao_dich_chot: x.settled, so_tien: x.amount, ngay_tao: x.createdAt,
      })),
    }
  }

  reconcile(id: string): Promise<ReconcileResult> {
    return this.run(s => {
      const p = s.payments.find(x => String(x.id) === id)
      if (!p) throw new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy giao dịch.')
      const before = this.snapshot(p)
      p.reconciledAt = iso(this.now())
      if (!p.session) {
        const order = s.orders.find(o => o.id === p.orderId)!
        if (p.status === 'chua_thanh_toan') this.openStripeSession(p, order)
        return { truoc: before, stripe: null, sau: this.snapshot(p), ket_qua: p.session ? 'da_lay_lai_phien' : 'chua_ro' }
      }
      const truth = p.stripe!
      if (truth.unreachable) {
        if (p.reconcile !== 'lech') p.reconcile = 'chua_ro' // giữ dấu lệch như DoiSoatService
        return { truoc: before, stripe: null, sau: this.snapshot(p), ket_qua: 'chua_ro' }
      }
      let result = 'khong_doi'
      if (truth.status === 'complete') result = this.applyPaid(s, p, null)
      else if (truth.status === 'expired' && this.move(p, 'het_han')) result = 'het_han'
      const expected: PaymentStatus = truth.payment_status === 'paid' ? 'da_thanh_toan' : truth.failed ? 'that_bai'
        : truth.status === 'expired' ? 'het_han' : truth.status === 'complete' ? 'dang_xu_ly' : 'chua_thanh_toan'
      const matches = p.status === 'da_thanh_toan' && !p.settled ? false : p.status === 'hoan_tien' ? expected === 'da_thanh_toan' : expected === p.status
      if (p.reconcile !== 'lech') p.reconcile = matches ? 'khop' : 'lech'
      const refunds = s.refunds.filter(r => r.paymentId === p.id)
      for (const r of refunds) {
        if (r.status === 'dang_xu_ly' || r.status === 'can_kiem_tra') {
          // Stripe đã có kết quả cho khoản hoàn đang chờ.
          const pending = s.events.find(e => e.status === 'cho_xu_ly' && e.object.id === r.stripeId)
          if (pending) { pending.receivedAt = iso(this.now()); this.process(s, pending, false) }
        }
      }
      return {
        truoc: before,
        stripe: {
          status: truth.status, payment_status: truth.payment_status, amount_total: truth.amount_total, currency: truth.currency,
          payment_intent_status: truth.payment_status === 'paid' ? 'succeeded' : null, so_khoan_hoan: refunds.filter(r => r.stripeId).length,
        },
        sau: this.snapshot(p),
        ket_qua: result,
      }
    })
  }

  refund(id: string, requestKey: string, reason: string): Promise<RefundResult> {
    return this.run(s => {
      if (!/^[A-Za-z0-9._:-]{8,100}$/.test(requestKey) || !reason.trim()) {
        throw new ApiError(422, 'VALIDATION', 'Dữ liệu không hợp lệ.', { errors: { ly_do: reason.trim() ? [] : ['Cần nhập lý do.'] } })
      }
      const p = s.payments.find(x => String(x.id) === id)
      if (!p) throw new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy giao dịch.')
      const byKey = s.refunds.find(r => r.key === requestKey)
      if (byKey) {
        if (byKey.paymentId !== p.id) throw new ApiError(409, 'KHOA_TRUNG_NOI_DUNG_KHAC', 'Khóa yêu cầu đã dùng cho giao dịch khác.')
        const final = byKey.status === 'thanh_cong' || byKey.status === 'that_bai'
        return { http: final ? 200 : 202, data: this.viewRefund(byKey, true) }
      }
      if (p.status !== 'da_thanh_toan' || !p.intent) {
        throw new ApiError(409, 'SAI_TRANG_THAI', 'Chỉ hoàn được giao dịch đã thu và có mã Stripe.', { trang_thai_thanh_toan: p.status })
      }
      const active = s.refunds.find(r => r.paymentId === p.id && ['cho_gui', 'dang_xu_ly', 'can_kiem_tra', 'thanh_cong'].includes(r.status))
      if (active) {
        throw new ApiError(409, 'DA_CO_YEU_CAU_HOAN', 'Giao dịch đã có yêu cầu hoàn đang xử lý hoặc đã hoàn.', { ma_yeu_cau_hoan: String(active.id) })
      }
      const r: MRefund = {
        id: this.next(s, 'refund'), paymentId: p.id, key: requestKey, amount: p.amount, status: 'dang_xu_ly',
        stripeId: `re_${rand(24)}`, reason: reason.trim().slice(0, 255), source: 'quan_tri', userId: MOCK_USER_ID, sends: 1,
        error: null, createdAt: iso(this.now()), doneAt: null,
      }
      s.refunds.push(r)
      p.updatedAt = iso(this.now())
      // Stripe nhận yêu cầu (pending), vài giây sau gửi refund.updated succeeded.
      this.enqueue(s, p, 'refund.updated', { ...this.refundObject(s, r), status: 'succeeded' }, REFUND_DELAY_MS)
      return { http: 202, data: this.viewRefund(r, true) }
    })
  }

  listWebhooks(f: WebhookFilters): Promise<Page<WebhookEvent>> {
    return this.run(s => {
      const q = f.q?.trim()
      const items = s.events.filter(e => this.visible(e)
        && (!f.trang_thai_xu_ly || e.status === f.trang_thai_xu_ly)
        && (!f.loai_su_kien || e.type === f.loai_su_kien)
        && (!f.ma_thanh_toan || String(e.paymentId) === f.ma_thanh_toan)
        && (!q || e.stripeId === q || e.objectId === q))
        .sort((a, b) => Date.parse(b.receivedAt) - Date.parse(a.receivedAt) || b.id - a.id)
      return this.page(items.map(e => this.viewEvent(e, false)), f.page, f.per_page)
    })
  }

  getWebhook(id: string): Promise<WebhookEvent> {
    return this.run(s => {
      const e = s.events.find(x => String(x.id) === id && this.visible(x))
      if (!e) throw new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy sự kiện.')
      return this.viewEvent(e, true)
    })
  }

  retryWebhook(id: string): Promise<{ http: number; data: WebhookEvent }> {
    return this.run(s => {
      const e = s.events.find(x => String(x.id) === id && this.visible(x))
      if (!e) throw new ApiError(404, 'KHONG_TIM_THAY', 'Không tìm thấy sự kiện.')
      if (e.status === 'da_xu_ly') throw new ApiError(409, 'DA_XU_LY', 'Sự kiện đã xử lý xong, không cần xử lý lại.')
      e.retries += 1
      e.retryBy = MOCK_USER_ID
      const result = this.process(s, e, true)
      const status = e.status as WebhookStatus
      return { http: status === 'da_xu_ly' ? 200 : 422, data: { ...this.viewEvent(e, false), ket_qua_lan_nay: result } }
    })
  }

  // ---------------------------------------------------------------- trang Stripe mô phỏng và công cụ demo

  getHostedSession(sessionId: string) {
    const s = this.load()
    this.tick(s)
    this.save(s)
    const p = s.payments.find(x => x.session === sessionId)
    if (!p) return null
    const o = s.orders.find(x => x.id === p.orderId)!
    const detail = this.detailOf(o)
    return {
      orderCode: o.code, amount: p.amount, status: p.stripe?.status ?? 'open', expiresAt: p.sessionExpires,
      ...stripeProduct(detail), lines: detail.dong, message: stripeSubmitMessage(o.due), email: MOCK_EMAIL,
    }
  }

  /** Khách hoàn tất trên trang Stripe. Trạng thái tại Laravel chỉ đổi khi webhook tới. */
  completeHostedSession(sessionId: string, outcome: 'paid' | 'async_success' | 'async_fail') {
    const s = this.load()
    this.tick(s)
    const p = s.payments.find(x => x.session === sessionId)
    if (!p?.stripe || p.stripe.status !== 'open') { this.save(s); return false }
    p.stripe.status = 'complete'
    p.stripe.payment_status = outcome === 'paid' ? 'paid' : 'unpaid'
    p.intent ??= `pi_${rand(24)}`
    this.enqueue(s, p, 'checkout.session.completed', this.sessionObject(s, p))
    if (outcome !== 'paid') {
      // Thanh toán bất đồng bộ: Stripe báo kết quả cuối sau vài giây.
      const type = outcome === 'async_success' ? 'checkout.session.async_payment_succeeded' : 'checkout.session.async_payment_failed'
      this.enqueue(s, p, type, { ...this.sessionObject(s, p), payment_status: outcome === 'async_success' ? 'paid' : 'unpaid' }, WEBHOOK_DELAY_MS + 6000)
    }
    this.save(s)
    return true
  }

  /** Công cụ demo: mất mạng ở lần tạo phiên tới, tiền đến muộn, Stripe không trả lời. */
  demo(action: 'fail_next_checkout' | 'stripe_not_ready' | 'late_payment' | 'stripe_unreachable' | 'expire_open_sessions', orderCode?: string) {
    const s = this.load()
    this.tick(s)
    const order = orderCode ? s.orders.find(o => o.code === orderCode) : undefined
    let message = ''
    if (action === 'fail_next_checkout') {
      s.failNextCheckout = true
      message = 'Lần bấm thanh toán tới sẽ mất phản hồi sau khi Stripe đã tạo phiên.'
    } else if (action === 'stripe_not_ready') {
      s.stripeNotReady = !s.stripeNotReady
      message = s.stripeNotReady ? 'BE đang thiếu khóa Stripe: mở phiên mới sẽ nhận 503 STRIPE_CHUA_SAN_SANG.' : 'Stripe đã sẵn sàng trở lại.'
    } else if (action === 'expire_open_sessions') {
      for (const p of s.payments.filter(x => x.stripe?.status === 'open' && (!order || x.orderId === order.id))) {
        p.sessionExpires = iso(this.now() - 1000)
      }
      message = 'Các phiên đang mở sẽ hết hạn và Stripe gửi checkout.session.expired.'
    } else if (action === 'late_payment') {
      const p = s.payments.find(x => x.orderId === order?.id && (x.status === 'het_han' || x.status === 'that_bai') && x.stripe)
      if (p?.stripe) {
        p.stripe.status = 'complete'
        p.stripe.payment_status = 'paid'
        p.stripe.failed = false
        this.enqueue(s, p, 'checkout.session.completed', this.sessionObject(s, p))
        message = `Stripe gửi khoản thu đến muộn cho lần thử #${p.id}.`
      } else message = 'Đơn này không có lần thử hết hạn hoặc thất bại để mô phỏng tiền đến muộn.'
    } else if (action === 'stripe_unreachable') {
      for (const p of s.payments) if (p.stripe && (!order || p.orderId === order.id)) p.stripe.unreachable = !p.stripe.unreachable
      message = 'Đã bật/tắt tình huống Stripe không trả lời khi đối soát.'
    }
    this.save(s)
    return message
  }

  /** GET /orders/{ma} của khách: chỉ đơn của chính tài khoản mô phỏng. */
  getOrderDetail(code: string): OrderDetail | null {
    const o = this.load().orders.find(x => x.code === code && x.userId === MOCK_USER_ID)
    return o ? this.detailOf(o) : null
  }

  private detailOf(o: MOrder): OrderDetail {
    const lines = o.lines ?? []
    return {
      ma_hien_thi_don_hang: o.code,
      tam_tinh: lines.reduce((sum, l) => sum + l.qty * l.price, 0),
      phi_van_chuyen: o.shipping ?? 0,
      tong_tien: o.total,
      ngay_dat: o.placedAt ?? null,
      ten_nguoi_nhan: 'Nguyễn Minh Anh',
      so_dien_thoai_nhan: '0900000000',
      dia_chi_giao_hang: '12 Lê Lợi, Phường Bến Nghé, TP. Hồ Chí Minh',
      dong: lines.map((l, i) => ({
        ma_chi_tiet_don_hang: `${o.id}-${i + 1}`, ma_bien_the: `${o.id}${i + 1}`, ma_sku_luc_mua: `MAU-${o.id}-${i + 1}`,
        ten_san_pham_luc_mua: l.name, thong_tin_bien_the_luc_mua: l.spec, so_luong: l.qty,
        don_gia_luc_mua: l.price, thanh_tien: l.qty * l.price,
      })),
    }
  }

  listOrders() {
    const s = this.load()
    this.tick(s)
    this.save(s)
    return s.orders.map(o => ({ code: o.code, status: o.status, total: o.total, due: o.due }))
  }

  /** Cùng dạng với Laravel: chỉ đơn còn chờ thanh toán. */
  listMyOrders(): Promise<OrderLink[]> {
    return this.run(s => s.orders
      .filter(o => o.status === 'cho_thanh_toan')
      .map(o => {
        const latest = s.payments.filter(p => p.orderId === o.id).sort((a, b) => Number(b.id) - Number(a.id))[0]
        return { code: o.code, status: o.status, total: o.total, due: o.due, paymentStatus: latest?.status ?? null }
      }))
  }
}
