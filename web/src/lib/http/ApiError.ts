import { isCancel, type AxiosError, type AxiosResponse } from 'axios'

const messages: Record<number, string> = {
  0: 'Không nhận được phản hồi từ máy chủ. Vui lòng kiểm tra kết nối.',
  401: 'Bạn cần đăng nhập để tiếp tục.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  419: 'Phiên xác thực đã hết hạn. Vui lòng tải lại trang.',
  422: 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra các trường đã nhập.',
  429: 'Bạn gửi yêu cầu quá nhanh. Vui lòng chờ rồi thử lại.',
  500: 'Máy chủ gặp sự cố. Vui lòng thử lại sau.',
  503: 'Dịch vụ tạm thời không khả dụng. Vui lòng thử lại sau.',
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

// Chỉ dùng thông báo khẳng định trạng thái tài khoản, tránh nhầm với lỗi quyền khóa người khác.
const lockedAccount = /^tài khoản(?: của bạn)? (?:hiện )?(?:(?:đã |đang )?bị |đã )(?:khóa|khoá|vô hiệu hóa|vô hiệu hoá)(?=[\s.,!]|$)/iu

function sessionIssue(status: number, code: string | null, confirmsLock: boolean) {
  if (status === 401) return 'expired'
  if (status !== 403) return null
  if (code === 'KHONG_CO_QUYEN') return null
  if (code === 'TAI_KHOAN_BI_KHOA' || code === 'TAI_KHOAN_BI_VO_HIEU_HOA' || (!code && confirmsLock)) return 'locked'
  return 'check'
}

function retryAfter(value: unknown): number | null {
  const raw = typeof value === 'number' ? String(value) : text(value)
  if (!raw) return null
  if (/^\d+$/.test(raw)) return Number.isSafeInteger(Number(raw)) ? Number(raw) : null
  // Retry-After cũng có thể là ngày HTTP. Tránh Date.parse hiểu "-1" là ngày.
  if (!/^[a-z]{3}/i.test(raw)) return null
  const date = Date.parse(raw)
  return Number.isFinite(date) ? Math.max(0, Math.ceil((date - Date.now()) / 1000)) : null
}

function fieldErrors(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const fields: [string, string[]][] = []
  for (const [key, entry] of Object.entries(value)) {
    const values = Array.isArray(entry) ? entry : [entry]
    const errors = values.filter((v): v is string => typeof v === 'string')
    if (errors.length) fields.push([key, errors])
  }
  return Object.fromEntries(fields)
}

export class ApiError extends Error {
  static readonly lockedMessage = 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.'
  readonly status: number
  readonly sessionIssue: 'expired' | 'locked' | 'check' | null
  readonly code: string | null
  readonly errors: Record<string, string[]>
  readonly requestId: string | null
  readonly retryAfterSeconds: number | null
  readonly isCanceled: boolean

  // Các API cũ dùng isAxiosError và response. Không đưa config vào JSON của lỗi.
  readonly #response?: AxiosResponse
  get response() { return this.#response }
  get isAxiosError() { return true }
  get __CANCEL__() { return this.isCanceled }

  constructor(error: AxiosError) {
    const canceled = isCancel(error) || error.code === 'ERR_CANCELED'
    const response = canceled ? undefined : error.response
    const status = response?.status ?? 0
    const body = response?.data as Record<string, unknown> | undefined
    const headers = response?.headers
    const header = (name: string) =>
      Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === name)?.[1]
    const fallback = messages[status] ?? 'Không thể xử lý yêu cầu lúc này.'
    const code = text(body?.code) ?? (error.code === 'ECONNABORTED' ? error.code : null)
    const message = text(body?.message)
    const confirmsLock = lockedAccount.test(message ?? '')
    const issue = sessionIssue(status, code, confirmsLock)
    // Không hiển thị chi tiết ngoại lệ máy chủ (mục 4 hợp đồng API).
    let detail = message ?? fallback
    if (canceled) detail = 'Yêu cầu đã bị hủy.'
    else if (status >= 500 || (confirmsLock && (issue === 'expired' || code === 'KHONG_CO_QUYEN'))) detail = fallback
    else if (issue === 'locked' && !confirmsLock) detail = ApiError.lockedMessage
    super(detail)
    this.name = 'ApiError'
    this.#response = response
    this.status = status
    this.isCanceled = canceled
    this.code = code
    this.sessionIssue = issue
    this.errors = fieldErrors(body?.errors)
    this.requestId = text(body?.request_id) ?? text(header('x-request-id'))
    this.retryAfterSeconds = status === 429 ? retryAfter(header('retry-after')) : null
  }
}
