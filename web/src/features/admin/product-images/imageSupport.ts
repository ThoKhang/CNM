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
