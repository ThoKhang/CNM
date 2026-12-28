import type { AdminUserItem, AdminUserRole, UpdateAdminUserPayload } from './types'
import { validateCreateAdminUser, validateUpdateAdminUser } from './userAdminRules.ts'

export function readAdminUserForm(data: FormData, user?: AdminUserItem, canChangeRole = false) {
  const value = (key: keyof UpdateAdminUserPayload) => String(data.get(key) ?? '')
  const ho_ten = value('ho_ten').trim()
  const ten_dang_nhap = value('ten_dang_nhap')
  const email = value('email')
  const so_dien_thoai = value('so_dien_thoai').trim() || null
  const vai_tro: AdminUserRole = value('vai_tro') === 'admin' ? 'admin' : 'user'
  const mat_khau = value('mat_khau')
  const mat_khau_confirmation = value('mat_khau_confirmation')

  if (!user) {
    return { mode: 'create' as const, ...validateCreateAdminUser({
      ho_ten, ten_dang_nhap, email, so_dien_thoai, vai_tro, mat_khau, mat_khau_confirmation,
      trang_thai_hoat_dong: value('trang_thai_hoat_dong') === '1',
    }) }
  }

  // Chỉ PATCH trường đã đổi. Không lấy trạng thái hoặc vai trò bị khóa từ DOM.
  const changes: UpdateAdminUserPayload = {}
  if (ho_ten !== user.ho_ten) changes.ho_ten = ho_ten
  if (ten_dang_nhap !== user.ten_dang_nhap) changes.ten_dang_nhap = ten_dang_nhap
  if (email !== user.email) changes.email = email
  if (so_dien_thoai !== user.so_dien_thoai) changes.so_dien_thoai = so_dien_thoai
  if (canChangeRole && data.has('vai_tro') && vai_tro !== user.vai_tro) changes.vai_tro = vai_tro
  if (mat_khau || mat_khau_confirmation) {
    changes.mat_khau = mat_khau
    changes.mat_khau_confirmation = mat_khau_confirmation
  }
  return { mode: 'update' as const, id: user.ma_nguoi_dung, ...validateUpdateAdminUser(changes) }
}
