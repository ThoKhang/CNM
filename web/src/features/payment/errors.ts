import { ApiError, isStripeNotReady } from './types.ts'

/** BE trả cặp mã này khi chưa gửi gì tới Stripe và chưa tạo lần thu (CNM-be/docs/12-thanh-toan-stripe.md). */
export const STRIPE_NOT_READY_MESSAGE = 'Thanh toán Stripe tạm thời chưa sẵn sàng. Bạn có thể thử lại sau hoặc hủy đơn.'

/** Lỗi 5xx do BE chủ động báo, `message` đã viết cho người dùng nên hiển thị được. */
const SAFE_SERVER_CODES = ['STRIPE_TU_CHOI']

/** Chọn thông điệp hiển thị: 5xx khác có thể lộ chi tiết máy chủ nên dùng câu chung. */
export function responseMessage(status: number, code: unknown, message: unknown, fallback: string) {
  if (isStripeNotReady(status, code)) return STRIPE_NOT_READY_MESSAGE
  if (typeof message !== 'string' || !message) return fallback
  return status < 500 || SAFE_SERVER_CODES.includes(String(code)) ? message : fallback
}

/** Thông điệp lỗi an toàn cho người dùng: dùng message của BE, thêm hướng xử lý theo mã HTTP. */
export function errorHint(error: unknown): { title: string; hint?: string } {
  if (!(error instanceof ApiError)) return { title: 'Đã xảy ra lỗi không xác định.' }
  if (isStripeNotReady(error.status, error.code)) {
    return { title: error.message, hint: 'Chưa có phiên thanh toán hay khoản thu nào được tạo. Đơn vẫn được giữ tới hạn thanh toán.' }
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

/** Yêu cầu bị chặn trước khi tới bước mở phiên, nên không nói gì về lần gửi trước đó. */
const BLOCKED_EARLY = [401, 403, 419, 429]

/**
 * Cách xử lý khi mở phiên lỗi. `known`: khóa này đã có lần gửi chưa rõ kết quả hoặc BE đã nhận (202).
 * - Chưa rõ kết quả (mất mạng, 5xx lạ): giữ khóa và theo dõi trạng thái từ BE.
 * - Stripe chưa sẵn sàng: BE khẳng định đơn không có lần thu đang mở, bỏ khóa và không theo dõi.
 * - Bị từ chối dứt khoát (404, 409, 502 STRIPE_TU_CHOI...): bỏ khóa, đọc lại một lần.
 */
export function checkoutFailure(error: unknown, known: boolean): { keepKey: boolean; follow: 'poll' | 'read' | 'none' } {
  if (!(error instanceof ApiError) || error.uncertain) return { keepKey: true, follow: 'poll' }
  if (isStripeNotReady(error.status, error.code)) return { keepKey: false, follow: 'none' }
  if (BLOCKED_EARLY.includes(error.status)) return { keepKey: known, follow: 'none' }
  return { keepKey: false, follow: 'read' }
}

/** Đọc trạng thái gặp lỗi mà hỏi lại cũng không khác (hết phiên, không có quyền, không có đơn, quá nhanh): dừng tự hỏi. */
export const stopsAutoCheck = (error: unknown) =>
  error instanceof ApiError && [401, 403, 404, 419, 429].includes(error.status)
