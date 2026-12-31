import { emailError, normalizeEmail, passwordErrors } from '../auth/credentials.ts'
import { usernameError } from '../auth/registration.ts'
import type { AuthUser, SocialProvider } from '../auth/types'
import type {
  AdminUserAction, AdminUserDetail, AdminUserItem, AdminUserOrderSummary, AdminUsersQuery,
  CreateAdminUserPayload, UpdateAdminUserPayload,
} from './types'

export function normalizeAdminUsersQuery(input: Partial<AdminUsersQuery> = {}) {
  const { page = 1, per_page = 12, vai_tro, trang_thai } = input
  const q = input.q?.trim()
  return {
    ...(q && { q }),
    ...(vai_tro && vai_tro !== 'all' && { vai_tro }),
    ...(trang_thai === 'active' && { trang_thai_hoat_dong: 1 }),
    ...(trang_thai === 'locked' && { trang_thai_hoat_dong: 0 }),
    page: Number.isFinite(page) ? Math.max(1, Math.trunc(page)) : 1,
    per_page: Number.isFinite(per_page) ? Math.min(50, Math.max(1, Math.trunc(per_page))) : 12,
  }
}

type RawOrder = {
  ma_nguoi_dung?: string | number | bigint
  ma_don_hang: string | number | bigint
  ma_hien_thi?: string
  ma_hien_thi_don_hang?: string
  trang_thai_don_hang?: string
  trang_thai_don?: string
  trang_thai_thanh_toan?: string | null
  tong_thanh_toan?: number | string
  tong_tien?: number | string
  ngay_tao?: string
  ngay_dat?: string
}

type RawUser = Omit<AdminUserItem, 'ma_nguoi_dung' | 'nha_cung_cap_da_lien_ket' | 'so_don_hang'> & {
  ma_nguoi_dung: string | number | bigint
  nha_cung_cap_da_lien_ket?: AuthUser['nha_cung_cap_da_lien_ket']
  socialAccounts?: AuthUser['nha_cung_cap_da_lien_ket']
  so_don_hang?: number | null
  so_dia_chi?: number
  tong_don_hang?: number
  tong_chi_tieu?: number | string | null
  don_hang_url?: string
  don_hang_gan_day?: RawOrder[]
  recent_orders?: RawOrder[]
}

export type AdminUserResponse = (RawUser & { data?: null }) | { data: RawUser }

function unwrapUser(raw: AdminUserResponse): RawUser {
  return raw.data == null ? raw : raw.data
}

function linkedProviders(user: RawUser) {
  const providers = new Set<SocialProvider>()
  for (const entries of [user.nha_cung_cap_da_lien_ket, user.socialAccounts]) {
    if (!Array.isArray(entries)) continue
    for (const entry of entries) {
      const value = typeof entry === 'string' ? entry : entry?.nha_cung_cap ?? entry?.provider
      const provider = typeof value === 'string' && value.trim().toLowerCase()
      if (provider === 'google' || provider === 'facebook') providers.add(provider)
    }
  }
  return [...providers]
}

export function normalizeAdminUserItem(raw: AdminUserResponse): AdminUserItem {
  const user = unwrapUser(raw)
  return {
    ma_nguoi_dung: String(user.ma_nguoi_dung),
    ho_ten: user.ho_ten,
    ten_dang_nhap: user.ten_dang_nhap,
    email: user.email,
    so_dien_thoai: user.so_dien_thoai ?? null,
    anh_dai_dien: user.anh_dai_dien ?? null,
    vai_tro: user.vai_tro,
    trang_thai_hoat_dong: user.trang_thai_hoat_dong,
    thoi_gian_xac_thuc_email: user.thoi_gian_xac_thuc_email ?? null,
    co_mat_khau: user.co_mat_khau,
    nha_cung_cap_da_lien_ket: linkedProviders(user),
    ngay_tao: user.ngay_tao ?? null,
    ngay_cap_nhat: user.ngay_cap_nhat ?? null,
    so_don_hang: user.so_don_hang ?? null,
  }
}

export function normalizeOrder(order: RawOrder): AdminUserOrderSummary {
  // OrderQueries::summary trả ma_hien_thi_don_hang, tong_tien và ngay_dat.
  return {
    ma_don_hang: String(order.ma_don_hang),
    ma_hien_thi: order.ma_hien_thi ?? order.ma_hien_thi_don_hang ?? String(order.ma_don_hang),
    trang_thai_don_hang: order.trang_thai_don_hang ?? order.trang_thai_don ?? 'Chưa xác định',
    trang_thai_thanh_toan: order.trang_thai_thanh_toan ?? null,
    tong_thanh_toan: Number(order.tong_thanh_toan ?? order.tong_tien),
    ngay_tao: order.ngay_tao ?? order.ngay_dat ?? '',
  }
}

export function normalizeAdminUserDetail(raw: AdminUserResponse): AdminUserDetail {
  const user = unwrapUser(raw)
  const orders = (user.don_hang_gan_day ?? user.recent_orders ?? []).filter(order =>
    order.ma_nguoi_dung == null || String(order.ma_nguoi_dung) === String(user.ma_nguoi_dung))
  const total = user.tong_chi_tieu == null || user.tong_chi_tieu === '' ? null : Number(user.tong_chi_tieu)
  return {
    ...normalizeAdminUserItem(user),
    so_dia_chi: user.so_dia_chi ?? 0,
    tong_don_hang: user.tong_don_hang ?? user.so_don_hang ?? orders.length,
    tong_chi_tieu: Number.isSafeInteger(total) ? total : null,
    don_hang_url: user.don_hang_url,
    don_hang_gan_day: orders.slice(0, 5).map(normalizeOrder),
  }
}

export const reasonLimit = 255

export function prepareAdminUserAction(action: AdminUserAction, reason = '') {
  const ly_do = reason.trim()
  if (Array.from(ly_do).length > reasonLimit) throw new RangeError('Lý do tối đa 255 ký tự.')
  const payload = ly_do ? { ly_do } : {}
  return action === 'deactivate'
    ? { action, payload } as const
    : { action, payload: { ...payload, trang_thai_hoat_dong: action === 'unlock' } } as const
}

function isActiveAdmin(user: AdminUserItem) {
  return user.vai_tro === 'admin' && user.trang_thai_hoat_dong === true
}

export function countActiveAdmins(users: readonly AdminUserItem[]) {
  return users.filter(isActiveAdmin).length
}

// B02 cần tổng số admin hoạt động toàn hệ thống, kể cả ngoài trang đang xem.
export function evaluateAdminUserGuard(
  targetUser: AdminUserItem, currentAdminId: string | number | bigint, activeAdminCount: number,
) {
  const isSelf = String(targetUser.ma_nguoi_dung) === String(currentAdminId)
  const isLastActiveAdmin = isActiveAdmin(targetUser) && activeAdminCount <= 1
  const reason = isSelf
    ? 'Không thể tự thay đổi vai trò, tự khóa hoặc tự vô hiệu hóa chính tài khoản đang đăng nhập.'
    : isLastActiveAdmin ? 'Hệ thống phải duy trì ít nhất một quản trị viên đang hoạt động.' : null
  return {
    isSelf, isLastActiveAdmin,
    canChangeRole: !reason, canToggleLock: !reason, canDeactivate: !reason,
    lockReason: reason, roleReason: reason, deactivateReason: reason,
  }
}

type UserErrors = Partial<Record<keyof CreateAdminUserPayload, string[]>>

function validateUser<T extends UpdateAdminUserPayload>(input: T, creating: boolean) {
  const payload = { ...input }
  const errors: UserErrors = {}
  if ((creating || input.ho_ten !== undefined) &&
      (!input.ho_ten?.trim() || Array.from(input.ho_ten).length > 150)) {
    errors.ho_ten = ['Vui lòng nhập họ và tên, tối đa 150 ký tự.']
  }
  if (input.so_dien_thoai && !/^\+?[0-9]{9,15}$/.test(input.so_dien_thoai)) {
    errors.so_dien_thoai = ['Nhập 9–15 chữ số, có thể bắt đầu bằng dấu +.']
  }
  if (creating || input.ten_dang_nhap !== undefined) {
    payload.ten_dang_nhap = (input.ten_dang_nhap ?? '').trim().toLowerCase()
    const error = usernameError(payload.ten_dang_nhap)
    if (error) errors.ten_dang_nhap = [error]
  }
  if (creating || input.email !== undefined) {
    payload.email = normalizeEmail(input.email ?? '')
    const error = emailError(payload.email)
    if (error) errors.email = [error]
  }
  const { mat_khau, mat_khau_confirmation } = input
  if (creating || mat_khau !== undefined || mat_khau_confirmation !== undefined) {
    // BE-MH-4 chỉ kiểm tra xác nhận khi có gửi trường này.
    const password = mat_khau ?? ''
    Object.assign(errors, passwordErrors(password, mat_khau_confirmation ?? password))
  }
  return { payload, errors }
}

export function validateCreateAdminUser(input: CreateAdminUserPayload) {
  return validateUser(input, true)
}

export function validateUpdateAdminUser(input: UpdateAdminUserPayload) {
  return validateUser(input, false)
}
