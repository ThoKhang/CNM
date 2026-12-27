export type Pagination = { page?: number; per_page?: number }

export type Page<T> = {
  data: T[]
  meta: { page: number; per_page: number; total: number; last_page: number }
}

export const productSorts = ['moi_nhat', 'gia_tang', 'gia_giam', 'ten_tang'] as const

export type ProductFilters = Pagination & {
  q?: string
  ma_danh_muc?: string
  ma_thuong_hieu?: string
  trang_thai_ban?: boolean | 0 | 1
  noi_bat?: boolean | 0 | 1
  sort?: typeof productSorts[number]
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue }
type ProductFields = {
  ten_san_pham: string
  duong_dan_tinh: string
  ma_danh_muc: string
  ma_thuong_hieu: string
  gia_co_ban: number
}

export type Product = ProductFields & {
  readonly ma_san_pham: string
  trang_thai_ban: boolean
  noi_bat: boolean
  danh_muc: { ma_danh_muc: string; ten_danh_muc: string }
  thuong_hieu: { ma_thuong_hieu: string; ten_thuong_hieu: string }
  anh_dai_dien: string | null
  so_bien_the: number
}

export type ProductDetail = Product & {
  mo_ta_chi_tiet: string | null
  thong_so_ky_thuat: Record<string, JsonValue> | null
  ngay_tao: string
  ngay_cap_nhat: string
}

export type ProductList = Page<Product>
export type CreateProductPayload = ProductFields & Partial<Pick<ProductDetail,
  'trang_thai_ban' | 'noi_bat' | 'mo_ta_chi_tiet' | 'thong_so_ky_thuat'
>>
export type UpdateProductPayload = Partial<CreateProductPayload>

export type ProductVariant = {
  readonly ma_bien_the: string
  readonly ma_san_pham: string
  readonly so_luong_ton: number
  ma_sku: string
  mau_sac: string
  kich_thuoc_khung: string
  kich_thuoc_banh: string
  gia_ban: number
  trang_thai_ban: boolean
}

export type VariantList = Page<ProductVariant>
export type CreateVariantPayload = Pick<ProductVariant, 'ma_sku' | 'mau_sac' | 'gia_ban'> & {
  kich_thuoc_khung?: string | null
  kich_thuoc_banh?: string | null
  trang_thai_ban?: boolean
}
export type UpdateVariantPayload = Partial<CreateVariantPayload>
