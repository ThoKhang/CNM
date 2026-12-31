import { API_ORIGIN } from '../../lib/http'
import { returnTarget } from './loginRedirect'
import type { AuthUser, SocialProvider } from './types'

const key = 'cnm_oauth_return'
const linkKey = 'cnm_oauth_link_provider'

export function evaluateSignInMethods(user?: Partial<AuthUser> | null) {
  const linked = user?.nha_cung_cap_da_lien_ket
  // Hồ sơ mới là nguồn chính. Không cộng thêm liên kết cũ đã bị gỡ.
  const canonical = Array.isArray(linked) && linked.every(value => value === 'google' || value === 'facebook')
  const hasPassword = user?.co_mat_khau ?? !canonical
  const providers = new Set<SocialProvider>()
  const sources = canonical ? [linked] : [linked, user?.tai_khoan_mang_xa_hoi, user?.social_providers, user?.socialAccounts]
  for (const entries of sources) {
    if (!Array.isArray(entries)) continue
    for (const entry of entries) {
      const raw = typeof entry === 'string' ? entry : entry?.nha_cung_cap ?? entry?.provider
      const provider = typeof raw === 'string' && raw.trim().toLowerCase()
      if (provider === 'google' || provider === 'facebook') providers.add(provider)
    }
  }
  const linkedProviders = [...providers]
  const totalMethods = Number(hasPassword) + linkedProviders.length
  return {
    hasPassword, linkedProviders, totalMethods,
    isLastSignInMethod: (provider: SocialProvider) => !hasPassword && linkedProviders.length <= 1 && providers.has(provider),
  }
}

const linkErrors = new Map([
  ['tai_khoan_mxh_da_lien_ket_khac', 'Tài khoản mạng xã hội này đã được liên kết với người dùng khác.'],
  ['da_lien_ket_tai_khoan_khac', 'Tài khoản mạng xã hội này đã được liên kết với người dùng khác.'],
  ['email_da_ton_tai', 'Email của tài khoản mạng xã hội này đã được sử dụng bởi tài khoản khác.'],
  ['nha_cung_cap_da_lien_ket', 'Bạn đã liên kết nhà cung cấp này.'],
  ['xac_thuc_mxh_that_bai', 'Xác thực mạng xã hội đã bị hủy hoặc hết hạn. Vui lòng thử liên kết lại.'],
  ['lien_ket_mxh_het_han', 'Yêu cầu liên kết đã hết hạn. Vui lòng thử lại.'],
])

export function socialLinkError(code: string) {
  return linkErrors.get(code) ?? messages.get(code) ?? 'Không thể liên kết tài khoản mạng xã hội. Vui lòng thử lại.'
}

const messages = new Map([
  ['email_da_ton_tai', 'Email từ tài khoản mạng xã hội này đã được đăng ký trước đó. Vui lòng đăng nhập bằng mật khẩu để bảo vệ tài khoản.'],
  ['tai_khoan_bi_khoa', 'Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ quản trị viên.'],
  ['thieu_email_mxh', 'Nhà cung cấp mạng xã hội không chia sẻ địa chỉ email. Vui lòng cấp quyền email hoặc đăng ký bằng biểu mẫu.'],
  ['xac_thuc_mxh_that_bai', 'Quá trình xác thực mạng xã hội đã bị hủy hoặc hết hạn. Bạn có thể thử lại bên dưới.'],
  ['chua_cau_hinh_oauth', 'Tính năng đăng nhập qua mạng xã hội này chưa được cấu hình trên máy chủ.'],
])

export function oauthMessage(code: string) {
  return messages.get(code) ?? 'Đăng nhập mạng xã hội không thành công. Vui lòng thử lại.'
}

export function oauthResult({ pathname, search }: { pathname: string; search: string }) {
  if (!/^\/(?:(?:(?:admin\/)?dang-nhap|tai-khoan)\/?)?$/.test(pathname)) return null
  const params = new URLSearchParams(search)
  const linked = params.get('oauth_linked') === '1'
  const error = params.get('oauth_error')
  const linking = linked || pathname.startsWith('/tai-khoan') ||
    (error !== null && linkErrors.has(error) && !messages.has(error))
  if (error !== null) return { error, linking }
  return linked || params.get('oauth_success') === '1' ? { error: null, linking } : null
}

// Chỉ giữ tham số điều hướng của cửa hàng. Không mang theo fragment, mã OAuth hay mã phiên.
const routeParams = new Set([
  'sku', 'size', 'sl', 'ma_bien_the', 'khung', 'mau', 'hang', 'danh_muc', 'gia', 'con_hang',
  'sap_xep', 'zoom', 'don', 'them', 'huy', 'buoc', 'tt', 'page', 'xe', 'cancelled', 'doi-gia',
  'bat_thuong', 'den_ngay', 'tu_ngay', 'trang_thai_thanh_toan', 'trang_thai_doi_soat',
  'loai_su_kien', 'ma_thanh_toan', 'trang_thai_xu_ly', 'nhan-vien', 'q',
])

function safeDestination(value: unknown, search = '') {
  const target = returnTarget(value, search)
  if (!target) return
  const url = new URL(target, window.location.origin)
  const path = decodeURIComponent(url.pathname)
  if (/^\/(?:mock-stripe|oauth|api|sanctum|dat-lai-mat-khau|xac-thuc|xac-minh-email)(?:\/|$)/i.test(path)) return
  for (const name of Array.from(url.searchParams.keys())) {
    if (!routeParams.has(name)) url.searchParams.delete(name)
  }
  return url.pathname + url.search
}

export function clearOAuthIntent() {
  try {
    sessionStorage.removeItem(linkKey)
    sessionStorage.removeItem(key)
  } catch {
    // Trình duyệt có thể chặn lưu trữ.
  }
}

export function startOAuth(provider: SocialProvider, from: unknown, search: string) {
  const target = safeDestination(from, search)
  clearOAuthIntent()
  try {
    if (target) sessionStorage.setItem(key, target)
  } catch {
    // Nếu trình duyệt chặn lưu trữ, dùng trang mặc định theo vai trò.
  }
  window.location.assign(new URL('/oauth/' + provider + '/redirect', API_ORIGIN))
}

export function socialRedirectUrl(provider: SocialProvider, redirect?: string) {
  const path = '/oauth/' + provider + '/redirect'
  const fallback = new URL(path + '?intent=link', API_ORIGIN)
  if (!redirect) return fallback
  const url = new URL(redirect, API_ORIGIN)
  const backend = url.origin === fallback.origin && url.pathname === path
  const external = provider === 'google'
    ? url.origin === 'https://accounts.google.com' && /^\/o\/oauth2\/(?:v2\/)?auth$/.test(url.pathname)
    : url.origin === 'https://www.facebook.com' && /^\/(?:v\d+\.\d+\/)?dialog\/oauth$/.test(url.pathname)
  if (url.username || url.password || (!backend && !external)) {
    throw new Error('Địa chỉ liên kết không hợp lệ.')
  }
  return url
}

export function redirectToSocialLink(provider: SocialProvider, redirect?: string) {
  const url = socialRedirectUrl(provider, redirect)
  try {
    // Không lưu URL của nhà cung cấp vì có thể chứa dữ liệu OAuth.
    sessionStorage.setItem(key, '/tai-khoan')
    sessionStorage.setItem(linkKey, provider)
  } catch {
    // Laravel vẫn trả oauth_linked=1 khi trình duyệt chặn lưu trữ.
  }
  window.location.assign(url)
}

export function takeLinkProvider() {
  try {
    const value = sessionStorage.getItem(linkKey)
    sessionStorage.removeItem(linkKey)
    if (value === 'google' || value === 'facebook') return value
  } catch {
    return undefined
  }
}

export function takeOAuthTarget() {
  try {
    const target = sessionStorage.getItem(key)
    sessionStorage.removeItem(key)
    return safeDestination(target)
  } catch {
    return undefined
  }
}
