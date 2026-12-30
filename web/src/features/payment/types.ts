// Kiểu dữ liệu theo CNM-be/docs/12-thanh-toan-stripe.md và TrinhBay.php.
// ID là chuỗi, tiền là số nguyên VND, thời gian ISO 8601.

export type PaymentStatus =
  | 'chua_thanh_toan'
  | 'dang_xu_ly'
  | 'da_thanh_toan'
  | 'that_bai'
  | 'het_han'
  | 'hoan_tien'

export type ReconcileStatus = 'chua_doi_soat' | 'khop' | 'lech' | 'chua_ro'

export type RefundStatus = 'cho_gui' | 'dang_xu_ly' | 'can_kiem_tra' | 'thanh_cong' | 'that_bai'

export type WebhookStatus = 'cho_xu_ly' | 'da_xu_ly' | 'that_bai'

export type OrderStatus = 'cho_thanh_toan' | 'cho_xac_nhan' | 'da_huy' | (string & {})

export type Refund = {
  ma_yeu_cau_hoan: string
  ma_thanh_toan: string
  so_tien: number
  don_vi_tien_te: string
  trang_thai_hoan: RefundStatus
  ngay_tao: string | null
  ngay_hoan_tat: string | null
  // Chỉ có ở API quản trị
  ma_hoan_stripe?: string | null
  ly_do?: string | null
  nguon_yeu_cau?: string | null
  ma_nguoi_yeu_cau?: string | null
  so_lan_gui?: number
  thong_bao_loi?: string | null
}

export type Payment = {
  ma_thanh_toan: string
  ma_don_hang: string
  so_tien: number
  don_vi_tien_te: string
  trang_thai_thanh_toan: PaymentStatus
  la_giao_dich_chot: boolean
  url: string | null
  het_han_phien: string | null
  thoi_gian_thanh_toan: string | null
  ngay_tao: string | null
  hoan_tien: Refund[] | null
}

export type OrderSummary = {
  ma_hien_thi_don_hang: string
  trang_thai_don_hang: OrderStatus
  han_thanh_toan: string | null
}

export type OrderPayments = { data: Payment[]; don_hang: OrderSummary }

/** Đơn của chính tài khoản, rút gọn từ `GET /orders` (OrderQueries::summary) để mở lại trang trả tiền. */
export type OrderLink = {
  code: string
  status: OrderStatus
  total: number
  due: string | null
  paymentStatus: PaymentStatus | null
}

export type CheckoutResult = {
  http: 200 | 201 | 202
  data: Payment & { trang_thai_phien?: 'dang_tao' | 'dang_xu_ly' }
}

export type AdminPayment = Payment & {
  ma_hien_thi_don_hang: string | null
  trang_thai_don_hang: OrderStatus | null
  ma_phien_stripe: string | null
  ma_payment_intent_stripe: string | null
  ma_charge_stripe: string | null
  khoa_yeu_cau: string | null
  trang_thai_doi_soat: ReconcileStatus
  ngay_doi_soat: string | null
  thong_bao_loi: string | null
  so_canh_bao_mo: number | null
  ngay_cap_nhat: string | null
}

export type WebhookEvent = {
  ma_su_kien: string
  ma_su_kien_stripe: string
  loai_su_kien: string
  ma_doi_tuong_stripe: string | null
  ma_thanh_toan: string | null
  trang_thai_xu_ly: WebhookStatus
  ket_qua_xu_ly: string | null
  so_lan_xu_ly: number
  so_lan_yeu_cau_xu_ly_lai: number
  ma_nguoi_yeu_cau_xu_ly_lai: string | null
  thong_bao_loi: string | null
  thoi_gian_tao_stripe: string | null
  ngay_nhan: string | null
  ngay_xu_ly: string | null
  tom_tat_doi_tuong?: Record<string, unknown>
  ket_qua_lan_nay?: string
}

export type ReconcileAlert = {
  ma_canh_bao: string
  loai_canh_bao: string
  noi_dung: string
  du_lieu: Record<string, unknown> | null
  da_xu_ly: boolean
  ngay_tao: string | null
}

export type AdminPaymentDetail = AdminPayment & {
  su_kien: WebhookEvent[]
  canh_bao: ReconcileAlert[]
  cac_lan_thu_cua_don: {
    ma_thanh_toan: string
    trang_thai_thanh_toan: PaymentStatus
    la_giao_dich_chot: boolean
    so_tien: number
    ngay_tao: string | null
  }[]
}

export type ReconcileSnapshot = {
  trang_thai_thanh_toan: PaymentStatus
  la_giao_dich_chot: boolean
  trang_thai_doi_soat: ReconcileStatus
  ma_phien_stripe: string | null
  ma_payment_intent_stripe: string | null
  ma_charge_stripe: string | null
}

export type ReconcileResult = {
  truoc: ReconcileSnapshot
  stripe: {
    status: string | null
    payment_status: string | null
    amount_total: number | null
    currency: string | null
    payment_intent_status: string | null
    so_khoan_hoan: number
  } | null
  sau: ReconcileSnapshot
  ket_qua: string
}

export type RefundResult = { http: 200 | 201 | 202; data: Refund }

export type Page<T> = {
  data: T[]
  meta: { page: number; per_page: number; total: number; last_page: number }
}

export type PaymentFilters = {
  q?: string
  trang_thai_thanh_toan?: PaymentStatus | ''
  trang_thai_doi_soat?: ReconcileStatus | ''
  bat_thuong?: boolean
  tu_ngay?: string
  den_ngay?: string
  page?: number
  per_page?: number
}

export type WebhookFilters = {
  q?: string
  trang_thai_xu_ly?: WebhookStatus | ''
  loai_su_kien?: string
  ma_thanh_toan?: string
  page?: number
  per_page?: number
}

export interface PaymentApi {
  readonly mode: 'api' | 'mock'
  createCheckoutSession(orderCode: string, requestKey: string): Promise<CheckoutResult>
  listOrderPayments(orderCode: string): Promise<OrderPayments>
  /** Đơn đang chờ thanh toán của tài khoản hiện tại. */
  listMyOrders(): Promise<OrderLink[]>
  listPayments(filters: PaymentFilters): Promise<Page<AdminPayment>>
  getPayment(id: string): Promise<AdminPaymentDetail>
  reconcile(id: string): Promise<ReconcileResult>
  refund(id: string, requestKey: string, reason: string): Promise<RefundResult>
  listWebhooks(filters: WebhookFilters): Promise<Page<WebhookEvent>>
  getWebhook(id: string): Promise<WebhookEvent>
  retryWebhook(id: string): Promise<{ http: number; data: WebhookEvent }>
}

/** Cần đúng cả mã HTTP lẫn `code`: 503 khác (bảo trì, proxy) chưa cho biết yêu cầu đã tới Stripe hay chưa. */
export const isStripeNotReady = (status: number, code: unknown) => status === 503 && code === 'STRIPE_CHUA_SAN_SANG'

/** Lỗi thống nhất cho cả API thật và mô phỏng, theo mẫu {message, code} của hợp đồng API mục 4. */
export class ApiError extends Error {
  status: number
  code: string
  extra: Record<string, unknown>
  retryAfter: number | null

  constructor(status: number, code: string, message: string, extra: Record<string, unknown> = {}, retryAfter: number | null = null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.extra = extra
    this.retryAfter = retryAfter
  }

  /** Không biết yêu cầu đã tới BE hay chưa: giữ nguyên khóa khi gửi lại. */
  get uncertain() {
    return this.status === 0 || this.status >= 500 && this.code !== 'STRIPE_TU_CHOI' && !isStripeNotReady(this.status, this.code)
  }
}
