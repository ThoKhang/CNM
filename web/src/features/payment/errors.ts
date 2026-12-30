import { ApiError } from './types.ts'

/** Lỗi 5xx do BE chủ động báo, `message` đã viết cho người dùng nên hiển thị được. */
const SAFE_SERVER_CODES = ['STRIPE_TU_CHOI']

/** Chọn thông điệp hiển thị: 5xx khác có thể lộ chi tiết máy chủ nên dùng câu chung. */
export function responseMessage(status: number, code: unknown, message: unknown, fallback: string) {
  if (typeof message !== 'string' || !message) return fallback
  return status < 500 || SAFE_SERVER_CODES.includes(String(code)) ? message : fallback
}

/** Thông điệp lỗi an toàn cho người dùng: dùng message của BE, thêm hướng xử lý theo mã HTTP. */
export function errorHint(error: unknown): { title: string; hint?: string } {
  if (!(error instanceof ApiError)) return { title: 'Đã xảy ra lỗi không xác định.' }
  if (error.stripeUnavailable) {
    return {
      title: 'Thanh toán Stripe tạm thời chưa sẵn sàng.',
      hint: 'Bạn có thể thử lại sau hoặc mở chi tiết để hủy đơn.',
    }
  }
  const hints: Record<number, string> = {
    0: 'Yêu cầu có thể đã tới máy chủ. Bấm "Kiểm tra lại" để đọc trạng thái trước khi thử lại.',
    401: 'Đăng nhập lại rồi mở lại trang này.',
    403: 'Tài khoản hiện tại không có quyền với thao tác này.',
    419: 'Tải lại trang để làm mới phiên làm việc.',
    429: error.retryAfter ? `Thử lại sau ${error.retryAfter} giây.` : 'Chờ một lát rồi thử lại.',
  }
  const hint = hints[error.status] ?? (error.status >= 500 ? 'Kiểm tra lại trạng thái trước khi thử lại.' : undefined)
  return { title: error.message, hint }
}
