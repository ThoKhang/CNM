export type Photo = {
  ma_hinh_anh: string
  ma_bien_the: string | null
  duong_dan_anh: string
  la_anh_chinh: boolean
  thu_tu_hien_thi: number
}

export type Sku = {
  ma_bien_the: string
  ma_sku: string
  mau_sac: string
  kich_thuoc_khung: string
  kich_thuoc_banh: string
  gia_ban: number
  so_luong_ton: number
  trang_thai_ban: boolean
  hinh_anh: Photo[]
}

export type ProductData = {
  ma_san_pham: string
  ten_san_pham: string
  duong_dan_tinh: string
  mo_ta_chi_tiet: string | null
  thong_so_ky_thuat: Record<string, unknown> | null
  gia_co_ban: number
  noi_bat: boolean
  thuong_hieu: { ten_thuong_hieu: string }
  danh_muc: { ten_danh_muc: string; duong_dan_tinh: string }
  hinh_anh: Photo[]
  bien_the: Sku[]
}

export const dimensions = [
  ['mau_sac', 'Màu sắc'],
  ['kich_thuoc_khung', 'Kích thước khung'],
  ['kich_thuoc_banh', 'Kích thước bánh'],
] as const

// Each chip points to a real SKU matching all preceding choices.
export function choices(rows: Sku[], current: Sku, index: number) {
  const field = dimensions[index][0]
  const options = new Map<string, Sku>()
  for (const row of rows) {
    if (!row.trang_thai_ban || row[field] === 'khong_ap_dung') continue
    if (!dimensions.slice(0, index).every(([key]) => row[key] === current[key])) continue
    const previous = options.get(row[field])
    if (!previous || (!previous.so_luong_ton && row.so_luong_ton)) options.set(row[field], row)
  }
  return options
}

export function selectSku(rows: Sku[], params: URLSearchParams) {
  const allowed = rows.filter((v) => v.trang_thai_ban)
  if (params.has('ma_bien_the')) return allowed.find((v) => v.ma_bien_the === params.get('ma_bien_the'))
  if (params.has('khung')) return allowed.find((v) => v.kich_thuoc_khung === params.get('khung'))
  return allowed.find((v) => v.so_luong_ton > 0) ?? allowed[0]
}

export function purchase(rows: Sku[], id: string, quantity: number) {
  const row = rows.find((v) => v.ma_bien_the === id && v.trang_thai_ban)
  if (!row || !Number.isInteger(quantity) || quantity < 1 || quantity > row.so_luong_ton) return null
  return { ma_bien_the: id, so_luong: quantity }
}

export function gallery(product: ProductData, sku: Sku) {
  // Ảnh bìa chung cũng có thể là ảnh riêng của một màu khác.
  const otherColors = new Set<string>()
  for (const variant of product.bien_the) {
    if (variant.mau_sac === sku.mau_sac) continue
    for (const photo of variant.hinh_anh) otherColors.add(photo.duong_dan_anh)
  }

  const photos = new Map<string, Photo>()
  for (const photo of sku.hinh_anh) {
    if (!photos.has(photo.duong_dan_anh)) photos.set(photo.duong_dan_anh, photo)
  }
  for (const photo of product.hinh_anh) {
    const path = photo.duong_dan_anh
    if (!otherColors.has(path) && !photos.has(path)) photos.set(path, photo)
  }
  return [...photos.values()]
}
