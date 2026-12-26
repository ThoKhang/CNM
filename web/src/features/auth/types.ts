export type AuthUser = {
  ma_nguoi_dung: string
  ho_ten: string
  ten_dang_nhap: string
  email: string
  so_dien_thoai?: string | null
  vai_tro: 'user' | 'admin'
  trang_thai_hoat_dong: boolean
  thoi_gian_xac_thuc_email?: string | null
  nha_cung_cap_da_lien_ket: Array<'google' | 'facebook'>
  co_mat_khau?: boolean
}
export type AuthStatus = 'unknown' | 'guest' | 'authenticated' | 'expired' | 'locked'
