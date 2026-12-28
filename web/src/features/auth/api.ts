import { ApiError, http } from '../../lib/http'
import { redirectToSocialLink } from './oauth'
import type {
  AuthUser, ForgotPasswordPayload, RegisterPayload, ResendEmailPayload, ResetPasswordPayload, VerifyEmailPayload,
  SocialProvider,
} from './types'

// Mỗi POST dùng interceptor Sanctum để lấy cookie CSRF, kể cả lần thử lại sau 419.
export async function registerAccount(payload: RegisterPayload, signal?: AbortSignal): Promise<void> {
  const response = await http.post('/api/v1/auth/register', payload, { signal, retryOnCsrfMismatch: true })
  if (response.status !== 201) throw new Error('Chưa xác nhận được kết quả đăng ký.')
}

export async function verifyEmailToken(payload: VerifyEmailPayload, signal?: AbortSignal): Promise<void> {
  await http.post('/api/v1/auth/verify', payload, { signal, retryOnCsrfMismatch: true })
}

export async function resendVerificationEmail(payload: ResendEmailPayload, signal?: AbortSignal): Promise<void> {
  await http.post('/api/v1/auth/resend', payload, { signal, retryOnCsrfMismatch: true })
}

export async function forgotPassword(payload: ForgotPasswordPayload, signal?: AbortSignal): Promise<void> {
  const response = await http.post('/api/v1/auth/forgot-password', payload, { signal, retryOnCsrfMismatch: true })
  if (response.status !== 200) throw new Error('Chưa xác nhận được yêu cầu đặt lại mật khẩu.')
}

export async function resetPassword(payload: ResetPasswordPayload, signal?: AbortSignal): Promise<void> {
  const response = await http.post('/api/v1/auth/reset-password', payload, { signal, retryOnCsrfMismatch: true })
  if (response.status !== 200) throw new Error('Chưa xác nhận được kết quả đặt lại mật khẩu.')
}

export async function getMe(signal?: AbortSignal): Promise<AuthUser> {
  const response = await http.get<{ data: AuthUser }>('/api/v1/me', { signal })
  return response.data.data
}

type LinkResponse = { redirect_url?: string; url?: string; data?: { redirect_url?: string; url?: string } }

export async function startSocialLink(
  provider: SocialProvider,
  signal?: AbortSignal,
  options: { userId?: string; currentPassword?: string } = {},
): Promise<void> {
  const current = await getMe(signal)
  if (!current?.ma_nguoi_dung || current.trang_thai_hoat_dong !== true ||
      (options.userId && current.ma_nguoi_dung !== options.userId)) {
    throw new Error('Phiên đăng nhập đã thay đổi. Vui lòng tải lại hồ sơ.')
  }
  const path = '/api/v1/me/social/' + provider + '/link'
  const payload = options.currentPassword ? { mat_khau_hien_tai: options.currentPassword } : {}
  let redirect: string | undefined
  try {
    const { data } = await http.post<LinkResponse>(path, payload, { signal, retryOnCsrfMismatch: true })
    redirect = data?.redirect_url ?? data?.data?.redirect_url ?? data?.url ?? data?.data?.url
  } catch (error) {
    // Chỉ dự phòng cho endpoint chưa hỗ trợ. Không bỏ qua lỗi phiên hoặc xác nhận mật khẩu.
    if (!(error instanceof ApiError) || error.response?.config.url !== path ||
        ![404, 405, 501].includes(error.status)) throw error
  }
  if (!signal?.aborted) redirectToSocialLink(provider, redirect)
}

export async function unlinkSocialProvider(provider: SocialProvider, signal?: AbortSignal): Promise<void> {
  await http.delete('/api/v1/me/social/' + provider, { signal, retryOnCsrfMismatch: true })
}

type LoginPayload = { dinh_danh: string; mat_khau: string }

function hasIdentity(user: Partial<AuthUser> | undefined) {
  return typeof user?.ma_nguoi_dung === 'string' && !!user.ma_nguoi_dung &&
    typeof user.ho_ten === 'string' && typeof user.ten_dang_nhap === 'string' &&
    typeof user.email === 'string' && typeof user.trang_thai_hoat_dong === 'boolean' &&
    (user.vai_tro === 'user' || user.vai_tro === 'admin')
}

function hasProfile(user: Partial<AuthUser> | undefined): user is AuthUser {
  return !!user && hasIdentity(user) &&
    [user.so_dien_thoai, user.anh_dai_dien, user.thoi_gian_xac_thuc_email, user.ngay_tao, user.ngay_cap_nhat]
      .every(value => value === null || typeof value === 'string') &&
    Array.isArray(user.nha_cung_cap_da_lien_ket) && Array.isArray(user.socialAccounts)
}

export async function loginAccount(payload: LoginPayload, signal?: AbortSignal): Promise<AuthUser> {
  // Interceptor gọi ensureCsrfCookie trước mỗi POST, kể cả lần thử lại sau 419.
  const response = await http.post<{ data?: Partial<AuthUser> }>('/api/v1/auth/login', payload, {
    signal,
    retryOnCsrfMismatch: true,
  })
  const user = response.data?.data
  // Laravel chỉ gửi các tài khoản liên kết khi đã tải quan hệ socialAccounts.
  if (hasProfile(user)) return user
  const profile = await getMe(signal)
  if (!hasIdentity(profile)) throw new Error('Không thể xác nhận thông tin tài khoản.')
  return profile
}

export async function logoutSession(signal?: AbortSignal): Promise<void> {
  await http.post('/api/v1/auth/logout', {}, { signal, retryOnCsrfMismatch: true })
}

export type PasswordChange = {
  mat_khau_hien_tai?: string
  mat_khau_moi: string
  mat_khau_moi_confirmation: string
}

export async function changeAccountPassword(payload: PasswordChange, signal?: AbortSignal): Promise<void> {
  // Interceptor gọi ensureCsrfCookie trước PATCH và khi thử lại sau 419.
  await http.patch('/api/v1/me/password', payload, { signal, retryOnCsrfMismatch: true })
}
