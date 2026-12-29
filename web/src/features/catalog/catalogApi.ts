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
  logo_url?: string | null
  trang_thai_hien_thi?: boolean | number
}

export function brandParams(search: URLSearchParams) {
  const params = new URLSearchParams(search)
  const slugs = [...search.getAll('thuong_hieu'), ...search.getAll('thuong_hieu[]'), ...search.getAll('hang')]
  params.delete('hang')
  params.delete('thuong_hieu[]')
  params.delete('thuong_hieu')
  for (const slug of new Set(slugs.map((value) => value.trim().toLowerCase()))) {
    if (slug) params.append('thuong_hieu', slug)
  }
  return params
}

export type ProductList = {
  data: ProductData[]
  meta: {
    page: number
    total: number
    last_page: number
    bo_loc: Record<'mau' | 'khung' | 'banh', string[]> & { ma_thuong_hieu?: string[] }
  }
}

export function catalogRequest(params: URLSearchParams, accessories: boolean, childSlugs?: string[]) {
  const query = new URLSearchParams()
  for (const key of ['q', 'con_hang', 'page', 'gia_tu', 'gia_den']) {
    const value = params.get(key)?.trim()
    if (value) query.set(key, value)
  }
  const legacyPrice = params.get('gia')
  if (legacyPrice && !query.has('gia_den')) query.set('gia_den', legacyPrice)

  for (const key of ['danh_muc', 'thuong_hieu', 'mau', 'khung', 'banh']) {
    let values = params.getAll(key)
    if (key === 'danh_muc') {
      const root = accessories ? 'phu-kien' : 'xe-dap'
      if (childSlugs) values = values.filter((slug) => childSlugs.includes(slug))
      else if (accessories || values.includes('phu-kien')) values = []
      if (!values.length) values = [root]
    }
    if (key === 'thuong_hieu') values = brandParams(params).getAll(key)
    for (const value of [...new Set(values)].sort()) query.append(key + '[]', value)
  }

  const legacySort = params.get('sap_xep')
  const sort = params.get('sort') || (legacySort === 'tang' ? 'gia_tang' : legacySort === 'giam' ? 'gia_giam' : '')
  if (sort) query.set('sort', sort)
  return query.toString()
}

const sizes = ['XXS', 'XS', 'S', 'M', 'M/L', 'ML', 'L', 'XL', 'XXL']
export function compareSizes(a: string, b: string) {
  const rank = (v: string) => sizes.includes(v) ? sizes.indexOf(v) : sizes.length
  return rank(a) - rank(b) || a.localeCompare(b, 'vi', { numeric: true })
}

export function wheelLabel(value: string) {
  return /^\d+(\.\d+)?$/.test(value) ? value.replace('.', ',') + '″' : value
}
