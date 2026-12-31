import type { SocialProvider } from '../auth/types'

export type AdminUserRole = 'user' | 'admin'
export type AdminUserStatusFilter = 'all' | 'active' | 'locked'

export type AdminUserItem = {
  ma_nguoi_dung: string
  ho_ten: string
  ten_dang_nhap: string
  email: string
  so_dien_thoai: string | null
  anh_dai_dien: string | null
  vai_tro: AdminUserRole
  trang_thai_hoat_dong: boolean
  thoi_gian_xac_thuc_email: string | null
  co_mat_khau: boolean
  nha_cung_cap_da_lien_ket: SocialProvider[]
  ngay_tao: string | null
  ngay_cap_nhat: string | null
  so_don_hang: number | null
}

export type AdminUserOrderSummary = {
  ma_don_hang: string
  ma_hien_thi: string
  trang_thai_don_hang: string
  trang_thai_thanh_toan: string | null
  tong_thanh_toan: number
  ngay_tao: string
}

export type AdminUserDetail = AdminUserItem & {
  so_dia_chi: number
  tong_don_hang: number
  tong_chi_tieu: number | null
  don_hang_url?: string
  don_hang_gan_day: AdminUserOrderSummary[]
}

export type AdminUserAction = 'lock' | 'unlock' | 'deactivate'

export type AdminUsersQuery = {
  q: string
  vai_tro: 'all' | AdminUserRole
  trang_thai: AdminUserStatusFilter
  page: number
  per_page: number
}

export type PaginationMeta = {
  page: number
  per_page: number
  total: number
  last_page: number
}

export type CreateAdminUserPayload = {
  ho_ten: string
  ten_dang_nhap: string
  email: string
  so_dien_thoai?: string | null
  vai_tro: AdminUserRole
  mat_khau: string
  mat_khau_confirmation?: string
  trang_thai_hoat_dong?: boolean
}

export type UpdateAdminUserPayload = Partial<CreateAdminUserPayload>
