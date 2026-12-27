export type SocialProvider = 'google' | 'facebook'
type SocialEntry = string | { nha_cung_cap?: string; provider?: string }

export type RegisterPayload = {
  ho_ten: string
  ten_dang_nhap: string
  email: string
  so_dien_thoai?: string
  mat_khau: string
  mat_khau_confirmation: string
}

export type VerifyEmailPayload = { token: string }
export type ResendEmailPayload = { email: string }
export type ForgotPasswordPayload = { email: string }
export type ResetPasswordPayload = {
  token: string
  email?: string
  mat_khau: string
  mat_khau_confirmation: string
}

export type AuthUser = {
  ma_nguoi_dung: string
  ho_ten: string
  ten_dang_nhap: string
  email: string
  so_dien_thoai: string | null
  anh_dai_dien: string | null
  vai_tro: 'user' | 'admin'
  trang_thai_hoat_dong: boolean
  thoi_gian_xac_thuc_email: string | null
  da_xac_thuc_email?: boolean
  ngay_tao: string | null
  ngay_cap_nhat: string | null
  nha_cung_cap_da_lien_ket?: SocialEntry[]
  tai_khoan_mang_xa_hoi?: SocialEntry[]
  social_providers?: SocialEntry[]
  socialAccounts?: Array<{
    ma_tai_khoan_mxh: string
    nha_cung_cap: SocialProvider
    ngay_lien_ket: string | null
  }>
  // UserResource hiện chưa cung cấp cờ này.
  co_mat_khau?: boolean
}

export type AuthStatus = 'unknown' | 'guest' | 'authenticated' | 'expired' | 'locked'
export type SessionEnd = Exclude<AuthStatus, 'unknown' | 'authenticated'>
