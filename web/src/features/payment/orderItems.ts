/**
 * Dữ liệu sản phẩm của đơn cho trang thanh toán khách: tên xe, biến thể, số lượng, ảnh.
 * Không phụ thuộc React hay axios để kiểm thử trực tiếp bằng node --test.
 */

/** Một dòng của GET /orders/{ma} (ảnh chụp lúc mua). */
export type OrderLine = {
  ma_chi_tiet_don_hang: string
  ma_bien_the: string
  ma_sku_luc_mua: string
  ten_san_pham_luc_mua: string
  thong_tin_bien_the_luc_mua: string | null
  so_luong: number
  don_gia_luc_mua: number
  thanh_tien: number
}

export type OrderDetail = {
  ma_hien_thi_don_hang: string
  tam_tinh: number
  phi_van_chuyen: number
  tong_tien: number
  ngay_dat: string | null
  ten_nguoi_nhan: string | null
  so_dien_thoai_nhan: string | null
  dia_chi_giao_hang: string | null
  dong: OrderLine[]
}

type Photo = { ma_bien_the?: string | null; duong_dan_anh: string; la_anh_chinh?: boolean; thu_tu_hien_thi?: number }
export type ProductForPhoto = {
  hinh_anh?: Photo[]
  bien_the?: { ma_bien_the: string; hinh_anh?: Photo[] }[]
}

/** Đường dẫn tĩnh theo quy ước BE: chữ thường không dấu, nối bằng gạch ngang ("Đi Học 01" → "di-hoc-01"). */
export function productSlug(name: string) {
  return name
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Chọn ảnh cho một dòng đơn. Chỉ nhận khi sản phẩm tìm theo tên thật sự chứa biến thể đã mua,
 * để không gắn nhầm ảnh xe khác. Ưu tiên ảnh của biến thể, rồi ảnh chính của sản phẩm.
 */
export function pickLinePhoto(product: ProductForPhoto | null | undefined, variantId: string): string | null {
  if (!product) return null
  const variant = product.bien_the?.find(v => String(v.ma_bien_the) === String(variantId))
  if (!variant) return null
  const order = (list: Photo[]) => [...list].sort((a, b) =>
    Number(!!b.la_anh_chinh) - Number(!!a.la_anh_chinh) || (a.thu_tu_hien_thi ?? 0) - (b.thu_tu_hien_thi ?? 0))
  const own = order([...(variant.hinh_anh ?? []), ...(product.hinh_anh ?? []).filter(p => String(p.ma_bien_the ?? '') === String(variantId))])
  const shared = order((product.hinh_anh ?? []).filter(p => !p.ma_bien_the))
  return own[0]?.duong_dan_anh ?? shared[0]?.duong_dan_anh ?? null
}

/** "Giant Contend 3" hoặc "Giant Contend 3 và 2 sản phẩm khác". */
export function orderTitle(lines: Pick<OrderLine, 'ten_san_pham_luc_mua'>[]) {
  if (lines.length === 0) return null
  const first = lines[0].ten_san_pham_luc_mua
  return lines.length > 1 ? `${first} và ${lines.length - 1} sản phẩm khác` : first
}

export const itemCount = (lines: Pick<OrderLine, 'so_luong'>[]) => lines.reduce((sum, l) => sum + Number(l.so_luong || 0), 0)
