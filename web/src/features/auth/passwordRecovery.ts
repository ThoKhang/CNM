import type { ApiError } from '../../lib/http'
import type { ResetPasswordPayload } from './types'
import { emailError, normalizeEmail, passwordErrors } from './credentials.ts'

export type RecoveryFeedback = {
  errors?: Partial<Record<keyof ResetPasswordPayload, string[]>>
  message?: string
  requestId?: string | null
  invalidToken?: boolean
}

export function readResetLink(search: string, hash = '') {
  const query = new URLSearchParams(search)
  // Laravel đặt mã sau dấu # để tránh gửi mã đến máy chủ phục vụ frontend.
  const token = query.get('token') || new URLSearchParams(hash.slice(1)).get('token') || ''
  return { token: token.trim(), email: normalizeEmail(query.get('email') ?? '') }
}

export function resetPayload(form: FormData): ResetPasswordPayload {
  const email = normalizeEmail(String(form.get('email') ?? ''))
  return {
    token: String(form.get('token') ?? '').trim(),
    ...(email && { email }),
    mat_khau: String(form.get('mat_khau') ?? ''),
    mat_khau_confirmation: String(form.get('mat_khau_confirmation') ?? ''),
  }
}

export function validateReset(payload: ResetPasswordPayload) {
  const errors: NonNullable<RecoveryFeedback['errors']> =
    passwordErrors(payload.mat_khau, payload.mat_khau_confirmation)
  if (!payload.token) errors.token = ['Vui lòng nhập mã đặt lại mật khẩu.']
  const email = payload.email && emailError(payload.email)
  if (email) errors.email = [email]
  return errors
}

export function recoveryError(
  action: 'forgot' | 'reset',
  { status, code, message, errors, requestId }: Pick<ApiError, 'status' | 'code' | 'message' | 'errors' | 'requestId'>,
): RecoveryFeedback {
  if (action === 'reset') {
    const invalidToken = status === 410 || code === 'TOKEN_KHONG_HOP_LE_HOAC_DA_DUNG' ||
      code === 'TOKEN_DA_HET_HAN' || (status === 422 && !!errors.token?.length)
    if (invalidToken) {
      return {
        invalidToken: true,
        message: 'Liên kết hoặc mã đặt lại mật khẩu không hợp lệ, đã được sử dụng hoặc đã hết hạn.',
        errors, requestId,
      }
    }
  }
  if (status === 422) {
    const fields = action === 'forgot' ? ['email'] : ['email', 'mat_khau', 'mat_khau_confirmation']
    if (fields.some(field => errors[field]?.length)) return { errors }
  }
  return { message, requestId }
}
