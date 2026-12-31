import { http } from '../../lib/http'

export type MailLogAttempt = {
  ma_lich_su_mail: string
  ma_su_kien: string | null
  lan_thu: number | null
  ma_nguoi_dung: string | null
  ma_don_hang: string | null
  email_nguoi_nhan: string
  tieu_de: string
  loai_mau_mail: string
  trang_thai_gui: 'thanh_cong' | 'that_bai'
  trang_thai_su_kien:
    | 'cho_xu_ly'
    | 'dang_gui'
    | 'thanh_cong'
    | 'cho_thu_lai'
    | 'can_kiem_tra'
    | 'that_bai_vinh_vien'
    | null
  tong_so_lan_thu: number | null
  thong_bao_loi: string | null
  thoi_gian_gui: string
}

export type MailLogDetail = MailLogAttempt & {
  cac_lan_thu: MailLogAttempt[]
}

export type MailLogFilters = {
  ma_su_kien?: string
  loai_mau_mail?: string
  trang_thai_gui?: string
  trang_thai_su_kien?: string
  ma_don_hang?: string
  page?: number
  per_page?: number
}

export type MailLogListResponse = {
  data: MailLogAttempt[]
  meta: {
    page: number
    per_page: number
    total: number
    last_page: number
  }
}

export const MAIL_TYPE_LABELS: Record<string, string> = {
  xac_thuc_email: 'Xác thực email',
  dat_lai_mat_khau: 'Đặt lại mật khẩu',
  da_thu: 'Thanh toán thành công',
  hoan_tien: 'Hoàn tiền thành công',
  hoan_tien_thanh_cong: 'Hoàn tiền thành công',
  hoan_tien_that_bai: 'Hoàn tiền chưa thành công',
  xac_nhan_don: 'Xác nhận đơn hàng',
  da_xac_nhan: 'Xác nhận đơn hàng',
  dang_giao: 'Đơn hàng đang giao',
  da_giao: 'Giao hàng thành công',
  huy_don: 'Đơn hàng đã hủy',
  da_huy: 'Đơn hàng đã hủy',
}

export const EVENT_STATUS_LABELS: Record<string, string> = {
  cho_xu_ly: 'Chờ xử lý',
  dang_gui: 'Đang gửi',
  thanh_cong: 'Thành công',
  cho_thu_lai: 'Đang đợi thử lại',
  can_kiem_tra: 'Cần xác minh',
  that_bai_vinh_vien: 'Lỗi đã dừng',
}

export async function fetchAdminMailLogs(
  filters: MailLogFilters = {},
): Promise<MailLogListResponse> {
  const params: Record<string, string | number> = {}
  if (filters.ma_su_kien?.trim()) params.ma_su_kien = filters.ma_su_kien.trim()
  if (filters.loai_mau_mail?.trim()) params.loai_mau_mail = filters.loai_mau_mail.trim()
  if (filters.trang_thai_gui) params.trang_thai_gui = filters.trang_thai_gui
  if (filters.trang_thai_su_kien) params.trang_thai_su_kien = filters.trang_thai_su_kien
  if (filters.ma_don_hang?.trim()) params.ma_don_hang = filters.ma_don_hang.trim()
  if (filters.page) params.page = filters.page
  if (filters.per_page) params.per_page = filters.per_page

  const response = await http.get<MailLogListResponse>('/api/v1/admin/mail-logs', { params })
  return response.data
}

export async function fetchAdminMailLogDetail(id: string): Promise<MailLogDetail> {
  const response = await http.get<{ data: MailLogDetail }>(
    `/api/v1/admin/mail-logs/${encodeURIComponent(id)}`,
  )
  return response.data.data
}
