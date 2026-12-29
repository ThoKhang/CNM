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

/** Phụ kiện lưu `khong_ap_dung` cho cỡ khung hoặc cỡ bánh: bỏ phần đó, giống PhienThanhToanService::bienTheHienThi. */
export function variantText(info: string | null | undefined) {
  return (info ?? '').split(' / ').map(part => part.trim()).filter(part => part && part !== 'khong_ap_dung').join(' / ')
}

const vnd = (n: number) => `${Math.round(n).toLocaleString('de-DE')} ₫`

/**
 * Tên và mô tả dòng hàng trên Stripe Checkout. Giống PhienThanhToanService::sanPhamHienThi ở BE
 * để trang Stripe giả (mô phỏng) hiện đúng nội dung như Sandbox.
 */
export function stripeProduct(order: Pick<OrderDetail, 'ma_hien_thi_don_hang' | 'phi_van_chuyen' | 'dong'>) {
  const lines = order.dong
  if (lines.length === 0) return { name: `Đơn hàng ${order.ma_hien_thi_don_hang}`, description: null }
  const parts = lines.slice(0, 3).map(l => {
    const variant = variantText(l.thong_tin_bien_the_luc_mua)
    return `${l.ten_san_pham_luc_mua}${variant ? ` (${variant})` : ''} × ${Number(l.so_luong)}`
  })
  if (lines.length > 3) parts.push(`và ${lines.length - 3} sản phẩm khác`)
  const ship = Number(order.phi_van_chuyen)
  parts.push(ship > 0 ? `Gồm phí vận chuyển ${vnd(ship)}` : 'Miễn phí vận chuyển')
  parts.push(`Mã đơn ${order.ma_hien_thi_don_hang}`)
  return { name: orderTitle(lines)!.slice(0, 250), description: parts.join(' · ').slice(0, 500) }
}

/** Lời nhắc trên nút trả tiền, giống PhienThanhToanService::loiNhac (giờ Việt Nam). */
export function stripeSubmitMessage(due: string | null) {
  const at = due ? new Date(due) : null
  const han = at && !Number.isNaN(at.getTime())
    ? new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric', hour12: false })
      .formatToParts(at).reduce((m, p) => ({ ...m, [p.type]: p.value }), {} as Record<string, string>)
    : null
  return (han ? `VELO7 giữ đơn đến ${han.hour}:${han.minute} ${han.day}/${han.month}/${han.year}. ` : '')
    + 'Đơn chỉ được xác nhận khi cửa hàng nhận thông báo đã thu tiền từ Stripe. VELO7 không lưu thông tin thẻ.'
}
