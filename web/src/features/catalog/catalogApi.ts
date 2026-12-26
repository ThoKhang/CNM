import type { ProductData } from './productSelection'

export type CategoryOption = {
  ma_danh_muc: string
  ma_danh_muc_cha: string | null
  ten_danh_muc: string
  duong_dan_tinh: string
}

export type BrandOption = {
  ma_thuong_hieu: string
  ten_thuong_hieu: string
  duong_dan_tinh: string
}

export type ProductList = {
  data: ProductData[]
  meta: {
    page: number
    total: number
    last_page: number
    bo_loc: Record<'mau' | 'khung' | 'banh', string[]>
  }
}

export function catalogRequest(params: URLSearchParams, accessories: boolean) {
  const query = new URLSearchParams()
  for (const key of ['q', 'con_hang', 'page', 'gia_tu', 'gia_den']) {
    const value = params.get(key)?.trim()
    if (value) query.set(key, value)
  }
  const legacyPrice = params.get('gia')
  if (legacyPrice && !query.has('gia_den')) query.set('gia_den', legacyPrice)

  for (const key of ['danh_muc', 'thuong_hieu', 'mau', 'khung', 'banh']) {
    let values = params.getAll(key)
    if (key === 'danh_muc' && accessories) values = ['phu-kien']
    if (key === 'thuong_hieu' && !values.length) {
      values = params.getAll('hang').map((brand) => brand.toLowerCase())
    }
    for (const value of [...new Set(values)].sort()) query.append(key + '[]', value)
  }

  const legacySort = params.get('sap_xep')
  const sort = params.get('sort') || (legacySort === 'tang' ? 'gia_tang' : legacySort === 'giam' ? 'gia_giam' : '')
  if (sort) query.set('sort', sort)
  return query.toString()
}
