import type { ProductImage } from './queries'
import type { ProductVariant } from '../products/types'

export type ImageFilter =
  | { pham_vi?: 'chung' | 'sku'; ma_bien_the?: never }
  | { ma_bien_the: string; pham_vi?: never }

export function variantLabel(item: ProductVariant) {
  const frame = item.kich_thuoc_khung
  const wheel = item.kich_thuoc_banh
  return [item.ma_sku, item.mau_sac, frame !== 'khong_ap_dung' && frame,
    wheel !== 'khong_ap_dung' && 'Bánh ' + wheel].filter(Boolean).join(' – ')
}

export function imageUrl(path: string | null, apiOrigin: string) {
  if (!path || path.includes('..') || path.includes('\\')) return null
  if (path.startsWith('/images/')) return path
  if (!URL.canParse(path, apiOrigin)) return null
  const url = new URL(path, apiOrigin)
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null
  if (!/^\/(catalog|storage|images)\//.test(url.pathname)) return null
  return url.href
}

export type ImagePatch = Partial<Pick<ProductImage, 'ma_bien_the' | 'la_anh_chinh' | 'thu_tu_hien_thi'>>
export type CoverChoice = 'auto' | 'primary' | 'secondary'

export function parseImageOrder(value: string) {
  if (!/^[0-9]+$/.test(value)) return null
  const order = Number(value)
  return order <= 2147483647 ? order : null
}

export function imagePatch(image: ProductImage, sku: string, cover: CoverChoice, order = image.thu_tu_hien_thi) {
  const patch: ImagePatch = {}
  if (order !== image.thu_tu_hien_thi) patch.thu_tu_hien_thi = order
  const target = sku || null
  const moving = target !== image.ma_bien_the
  if (moving) patch.ma_bien_the = target
  // Khi chuyển phạm vi, chỉ ghi đè quy tắc giữ ảnh chính của Laravel nếu có yêu cầu rõ ràng.
  if (cover !== 'auto' && (moving || image.la_anh_chinh !== (cover === 'primary'))) {
    patch.la_anh_chinh = cover === 'primary'
  }
  return patch
}

export function imageChanged(before: ProductImage, after: ProductImage) {
  return before.ma_bien_the !== after.ma_bien_the || before.la_anh_chinh !== after.la_anh_chinh ||
    before.thu_tu_hien_thi !== after.thu_tu_hien_thi || before.duong_dan_anh !== after.duong_dan_anh
}
