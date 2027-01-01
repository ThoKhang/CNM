export type MovementType = 'nhap_hang' | 'dieu_chinh'
export type Direction = 'increase' | 'decrease'
export type MovementBody = {
  loai_bien_dong: MovementType
  so_luong_thay_doi: number
  ghi_chu: string
}

export type Movement = {
  ma_lich_su_ton_kho: string
  ma_bien_the: string
  ma_sku: string
  ten_san_pham: string | null
  ma_don_hang: string | null
  ma_hien_thi_don_hang: string | null
  trang_thai_don_hang: string | null
  ma_nguoi_thuc_hien: string | null
  loai_bien_dong: MovementType | 'giu_hang' | 'tra_hang'
  so_luong_truoc: number
  so_luong_thay_doi: number
  so_luong_sau: number
  ghi_chu: string | null
  ngay_tao: string
  ten_nguoi_thuc_hien: string | null
}

const maxStock = 2147483647

export function prepareMovement(type: MovementType, direction: Direction, quantity: string, note: string, stock: number) {
  const errors: Partial<Record<keyof MovementBody, string>> = {}
  const amount = Number(quantity)
  const delta = type === 'dieu_chinh' && direction === 'decrease' ? -amount : amount
  const after = stock + delta
  if (!/^[0-9]+$/.test(quantity) || amount < 1 || amount > maxStock) {
    errors.so_luong_thay_doi = 'Nhập số nguyên từ 1 đến 2147483647.'
  } else if (after < 0) {
    errors.so_luong_thay_doi = 'Số lượng giảm vượt quá tồn kho hiện tại.'
  } else if (after > maxStock) {
    errors.so_luong_thay_doi = 'Tồn dự kiến vượt giới hạn 2147483647.'
  }
  if (!note.trim()) errors.ghi_chu = 'Vui lòng nhập lý do.'
  else if (new TextEncoder().encode(note).length > 65535) errors.ghi_chu = 'Lý do vượt quá 65.535 byte UTF-8.'

  const body = Object.keys(errors).length ? undefined :
    { loai_bien_dong: type, so_luong_thay_doi: delta, ghi_chu: note }
  return { errors, body, delta, after }
}

export function matchesMovement(row: Movement, id: string, body: MovementBody) {
  return row?.ma_bien_the === id && !!row.ma_lich_su_ton_kho && row.loai_bien_dong === body.loai_bien_dong &&
    row.so_luong_thay_doi === body.so_luong_thay_doi && Number.isInteger(row.so_luong_truoc) &&
    row.so_luong_truoc + row.so_luong_thay_doi === row.so_luong_sau
}
