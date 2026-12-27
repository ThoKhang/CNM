import { API_ORIGIN } from '../../lib/http'
import { returnTarget } from './loginRedirect'
import type { SocialProvider } from './types'

const key = 'cnm_oauth_return'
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
  if (!/^\/(?:(?:admin\/)?dang-nhap\/?)?$/.test(pathname)) return null
  const params = new URLSearchParams(search)
  if (params.has('oauth_error')) return { error: params.get('oauth_error') ?? '' }
  return params.get('oauth_success') === '1' ? { error: null } : null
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

export function startOAuth(provider: SocialProvider, from: unknown, search: string) {
  const target = safeDestination(from, search)
  try {
    sessionStorage.removeItem(key)
    if (target) sessionStorage.setItem(key, target)
  } catch {
    // Nếu trình duyệt chặn lưu trữ, dùng trang mặc định theo vai trò.
  }
  window.location.assign(new URL('/oauth/' + provider + '/redirect', API_ORIGIN))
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
