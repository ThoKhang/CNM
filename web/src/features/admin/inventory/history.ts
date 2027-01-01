import type { Movement } from './movement'

export const labels = {
  nhap_hang: 'Nhập hàng',
  dieu_chinh: 'Điều chỉnh',
  giu_hang: 'Giữ hàng theo đơn',
  tra_hang: 'Trả hàng khi hủy đơn',
} satisfies Record<Movement['loai_bien_dong'], string>

export type HistoryFilters = {
  loai_bien_dong: string
  q: string
  tu_ngay: string
  den_ngay: string
}

export function validVariant(id: string) {
  return /^[1-9]\d{0,19}$/.test(id) && (id.length < 20 || id <= '18446744073709551615')
}

function validDay(day: string) {
  if (!day) return true
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false
  const date = new Date(day + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day
}

export function filterError({ q, loai_bien_dong, tu_ngay, den_ngay }: HistoryFilters) {
  if (Array.from(q.trim()).length > 40) return 'Mã đơn hàng tối đa 40 ký tự.'
  if (loai_bien_dong && !Object.hasOwn(labels, loai_bien_dong)) return 'Loại biến động không hợp lệ.'
  if (!validDay(tu_ngay) || !validDay(den_ngay)) return 'Ngày phải đúng định dạng YYYY-MM-DD.'
  if (tu_ngay && den_ngay && den_ngay < tu_ngay) return 'Ngày kết thúc không được trước ngày bắt đầu.'
}

const formatter = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit',
  day: '2-digit', month: '2-digit', year: 'numeric',
})
export const movementTime = (iso: string) => formatter.format(new Date(iso))
