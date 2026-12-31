import { queryOptions } from '@tanstack/react-query'
import { http } from '../../../lib/http'
import { listVariants } from '../products/api'
import { productKeys } from '../products/queries'
import type { Page, ProductVariant } from '../products/types'
import type { ImageFilter } from './imageSupport'

export type ProductImage = {
  ma_hinh_anh: string
  ma_san_pham: string
  ma_bien_the: string | null
  duong_dan_anh: string | null
  la_anh_chinh: boolean
  thu_tu_hien_thi: number
}

export function imageQuery(productId: string, page: number, filter: ImageFilter) {
  const params = { page, per_page: 12, ...filter }
  return queryOptions({
    queryKey: [...productKeys.detail(productId), 'images', params],
    queryFn: async ({ signal }) => {
      const path = '/api/v1/admin/products/' + encodeURIComponent(productId) + '/images'
      const response = await http.get<Page<ProductImage>>(path, { params, signal })
      return response.data
    },
    retry: false,
  })
}

export function imageVariantsQuery(productId: string) {
  return queryOptions({
    queryKey: [...productKeys.variants(productId), 'all'],
    queryFn: async ({ signal }) => {
      const variants = new Map<string, ProductVariant>()
      let lastPage = 1
      for (let page = 1; page <= lastPage; page++) {
        const result = await listVariants(productId, { page, per_page: 50 }, signal)
        lastPage = result.meta.last_page
        for (const item of result.data) {
          if (item.ma_san_pham !== productId) throw new Error('Biến thể không thuộc sản phẩm đã chọn.')
          variants.set(item.ma_bien_the, item)
        }
      }
      return variants
    },
    retry: false,
  })
}
