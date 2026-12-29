import type { BrandOption } from './catalogApi.ts'
import { featuredBikes } from './sample.ts'

// API chưa có cờ phân biệt hãng của xe minh họa. Chỉ tách khi cả tên và slug khớp.
const showroom = new Set(featuredBikes.map((bike) => bike.brand.toLowerCase()))

export function fallbackDemoBrands(): BrandOption[] {
  const seen = new Set<string>()
  const list: BrandOption[] = []
  for (const bike of featuredBikes) {
    const name = bike.brand.trim()
    const slug = name.toLowerCase()
    if (!name || seen.has(slug)) continue
    seen.add(slug)
    list.push({
      ma_thuong_hieu: 'demo-' + slug,
      ten_thuong_hieu: name,
      duong_dan_tinh: slug,
      logo_url: null,
      trang_thai_hien_thi: true,
    })
  }
  return list.sort((a, b) => a.ten_thuong_hieu.localeCompare(b.ten_thuong_hieu, 'vi'))
}

export function groupBrands(options: BrandOption[]) {
  const catalog: BrandOption[] = []
  const demo: BrandOption[] = []
  const seen = new Set<string>()
  for (const brand of options) {
    const slug = brand.duong_dan_tinh?.trim().toLowerCase()
    const name = brand.ten_thuong_hieu?.trim()
    if (brand.trang_thai_hien_thi === false || brand.trang_thai_hien_thi === 0) continue
    if (!name || !slug || slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || seen.has(slug)) continue
    seen.add(slug)
    const group = showroom.has(slug) && name.toLowerCase() === slug ? demo : catalog
    group.push({ ...brand, duong_dan_tinh: slug, ten_thuong_hieu: name })
  }
  return { catalog, demo }
}

export function homeBrandSections(options: BrandOption[]) {
  const { catalog, demo } = groupBrands(options)
  if (catalog.length === 0 && demo.length === 0) {
    return { catalog: [], demo: fallbackDemoBrands() }
  }
  return { catalog, demo }
}

export function catalogBrandGroups(
  options: BrandOption[],
  availableIds?: string[],
  selectedSlugs: string[] = [],
) {
  const selected = new Set(selectedSlugs.map((slug) => slug.trim().toLowerCase()).filter(Boolean))
  const filtered = availableIds
    ? options.filter((brand) =>
        availableIds.includes(brand.ma_thuong_hieu) ||
        selected.has(brand.duong_dan_tinh?.trim().toLowerCase() ?? ''),
      )
    : options
  return groupBrands(filtered)
}

export function brandLabel(slug: string, options: BrandOption[]) {
  const normalized = slug.trim().toLowerCase()
  const all = [...options, ...fallbackDemoBrands()]
  return all.find((brand) => brand.duong_dan_tinh?.trim().toLowerCase() === normalized)?.ten_thuong_hieu ?? slug
}
