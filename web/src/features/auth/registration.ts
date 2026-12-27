import type { RegisterPayload } from './types'
import { emailError, normalizeEmail, passwordErrors } from './credentials.ts'

export type RegistrationErrors = Partial<Record<keyof RegisterPayload, string[]>>

export function normalizeRegistration(input: RegisterPayload): RegisterPayload {
  const phone = input.so_dien_thoai?.trim()
  return {
    ho_ten: input.ho_ten.trim(),
    ten_dang_nhap: input.ten_dang_nhap.trim().toLowerCase(),
    email: normalizeEmail(input.email),
    ...(phone && { so_dien_thoai: phone }),
    mat_khau: input.mat_khau,
    mat_khau_confirmation: input.mat_khau_confirmation,
  }
}

export function usernameError(value: string) {
  const name = value.trim().toLowerCase()
  if (/[@\s]/.test(name)) return 'Tên đăng nhập không được chứa @ hoặc khoảng trắng.'
  if (name.length < 3 || name.length > 50) return 'Tên đăng nhập phải có từ 3 đến 50 ký tự.'
  if (!/^[a-z0-9._]+$/.test(name)) return 'Chỉ dùng chữ a–z, số, dấu chấm và dấu gạch dưới.'
}

export function validateRegistration(data: RegisterPayload) {
  const errors: RegistrationErrors = {}
  if (!data.ho_ten || Array.from(data.ho_ten).length > 150) {
    errors.ho_ten = ['Vui lòng nhập họ và tên, tối đa 150 ký tự.']
  }
  const username = usernameError(data.ten_dang_nhap)
  if (username) errors.ten_dang_nhap = [username]
  const email = emailError(data.email)
  if (email) errors.email = [email]
  if (data.so_dien_thoai && !/^\+?[0-9]{9,15}$/.test(data.so_dien_thoai)) {
    errors.so_dien_thoai = ['Nhập 9–15 chữ số, có thể bắt đầu bằng dấu +.']
  }
  return { ...errors, ...passwordErrors(data.mat_khau, data.mat_khau_confirmation) }
}

export function verificationPath(email: string) {
  return '/xac-minh-email?' + new URLSearchParams({ email })
}

type VerificationLocation = {
  search: string
  hash: string
  state: { email?: string; resendAt?: number } | null
}

export function verificationContext({ search, hash, state }: VerificationLocation, accountEmail?: string) {
  const query = new URLSearchParams(search)
  return {
    token: (query.get('token') || new URLSearchParams(hash.slice(1)).get('token') || '').trim(),
    email: (typeof state?.email === 'string' && state.email) || query.get('email') || accountEmail || '',
    resendAt: typeof state?.resendAt === 'number' ? state.resendAt : 0,
  }
}

export function verificationFailure(status: number, message: string) {
  return [400, 404, 410, 422].includes(status)
    ? 'Liên kết xác minh không hợp lệ, đã được sử dụng hoặc đã hết hạn. Bạn có thể yêu cầu gửi lại email xác minh mới bên dưới.'
    : message
}
