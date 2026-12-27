import { http } from '../../../lib/http'
import { productSorts } from './types'
import type {
  CreateProductPayload, CreateVariantPayload, Pagination, ProductDetail, ProductFilters,
  ProductList, ProductVariant, UpdateProductPayload, UpdateVariantPayload, VariantList,
} from './types'

const products = '/api/v1/admin/products'
const productPath = (id: string) => `${products}/${encodeURIComponent(id)}`
const variantsPath = (productId: string) => `${productPath(productId)}/variants`
const variantPath = (productId: string, id: string) => `${variantsPath(productId)}/${encodeURIComponent(id)}`

function pagination({ page = 1, per_page = 12 }: Pagination) {
  if (!Number.isInteger(page) || page < 1 || page > 2147483647) throw new RangeError('Số trang không hợp lệ.')
  if (!Number.isInteger(per_page) || per_page < 1 || per_page > 50) throw new RangeError('Mỗi trang từ 1 đến 50 dòng.')
  return { page, per_page }
}

function productParams(filters: ProductFilters) {
  const { q, ma_danh_muc, ma_thuong_hieu, trang_thai_ban, noi_bat, sort } = filters
  if (sort !== undefined && !productSorts.includes(sort)) throw new RangeError('Kiểu sắp xếp không hợp lệ.')
  return {
    ...pagination(filters), q, ma_danh_muc, ma_thuong_hieu, sort,
    trang_thai_ban: trang_thai_ban === undefined ? undefined : Number(trang_thai_ban),
    noi_bat: noi_bat === undefined ? undefined : Number(noi_bat),
  }
}

// Chỉ gửi trường được phép ghi, kể cả khi form truyền cả bản ghi đã tải.
function productBody(input: UpdateProductPayload) {
  const { ten_san_pham, duong_dan_tinh, ma_danh_muc, ma_thuong_hieu, gia_co_ban,
    trang_thai_ban, noi_bat, mo_ta_chi_tiet, thong_so_ky_thuat } = input
  return { ten_san_pham, duong_dan_tinh, ma_danh_muc, ma_thuong_hieu, gia_co_ban,
    trang_thai_ban, noi_bat, mo_ta_chi_tiet, thong_so_ky_thuat }
}

function variantBody(input: UpdateVariantPayload) {
  const { ma_sku, mau_sac, kich_thuoc_khung, kich_thuoc_banh, gia_ban, trang_thai_ban } = input
  return { ma_sku, mau_sac, kich_thuoc_khung, kich_thuoc_banh, gia_ban, trang_thai_ban }
}

export async function listProducts(filters: ProductFilters = {}, signal?: AbortSignal): Promise<ProductList> {
  const response = await http.get<ProductList>(products, { params: productParams(filters), signal })
  return response.data
}

export async function getProduct(id: string, signal?: AbortSignal): Promise<ProductDetail> {
  const response = await http.get<{ data: ProductDetail }>(productPath(id), { signal })
  return response.data.data
}

export async function createProduct(body: CreateProductPayload): Promise<ProductDetail> {
  const response = await http.post<{ data: ProductDetail }>(products, productBody(body))
  return response.data.data
}

export async function updateProduct(id: string, body: UpdateProductPayload): Promise<ProductDetail> {
  const response = await http.patch<{ data: ProductDetail }>(productPath(id), productBody(body))
  return response.data.data
}

export async function deleteProduct(id: string): Promise<void> {
  await http.delete(productPath(id))
}

export async function listVariants(productId: string, page: Pagination = {}, signal?: AbortSignal): Promise<VariantList> {
  const response = await http.get<VariantList>(variantsPath(productId), { params: pagination(page), signal })
  return response.data
}

export async function getVariant(productId: string, id: string, signal?: AbortSignal): Promise<ProductVariant> {
  const response = await http.get<{ data: ProductVariant }>(variantPath(productId, id), { signal })
  return response.data.data
}

export async function createVariant(productId: string, body: CreateVariantPayload): Promise<ProductVariant> {
  const response = await http.post<{ data: ProductVariant }>(variantsPath(productId), variantBody(body))
  return response.data.data
}

export async function updateVariant(productId: string, id: string, body: UpdateVariantPayload): Promise<ProductVariant> {
  const response = await http.patch<{ data: ProductVariant }>(variantPath(productId, id), variantBody(body))
  return response.data.data
}

export async function deleteVariant(productId: string, id: string): Promise<void> {
  await http.delete(variantPath(productId, id))
}
