import { wheelLabel } from './catalogApi.ts'
import { selectSku, type ProductData, type Sku } from './productSelection.ts'

export function attribute(value: unknown) {
  if (typeof value !== 'string' || value.trim() === 'khong_ap_dung') return ''
  return value.trim()
}

export function bikeSpecs(product: ProductData, sku: Sku) {
  const material = attribute(product.thong_so_ky_thuat?.['Chất liệu'])
  const size = attribute(sku.kich_thuoc_khung)
  const wheel = attribute(sku.kich_thuoc_banh)
  return [
    material ? 'Khung ' + material : size && 'Cỡ ' + size,
    wheel && 'Bánh ' + wheelLabel(wheel),
  ].filter(Boolean).join(' · ')
}

export type Selection = { product: ProductData; sku: Sku }

export function homeSku(product: ProductData, id?: string) {
  return product.bien_the.find(item => item.trang_thai_ban && item.ma_bien_the === id)
    ?? selectSku(product.bien_the, new URLSearchParams())
}
