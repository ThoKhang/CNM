import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import { http } from '../../../lib/http'
import { listVariants } from '../products/api'
import { productKeys } from '../products/queries'
import type { Page, ProductVariant } from '../products/types'
import type { ImageFilter } from './imageSupport'
import { uploadBody } from './upload'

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

export function uploadImages(client: QueryClient, productId: string) {
  const key = [...productKeys.detail(productId), 'images']
  return mutationOptions({
    networkMode: 'always',
    retry: false,
    gcTime: 0,
    mutationFn: async ({ files, sku, progress }: {
      files: File[]
      sku: string
      progress: (percent: number) => void
    }) => {
      const path = '/api/v1/admin/products/' + encodeURIComponent(productId) + '/images'
      // Tối đa 50 MiB dữ liệu ảnh, còn 2 MiB cho tên tệp, boundary và các trường multipart.
      const response = await http.post<{ data: ProductImage[] }>(path, uploadBody(files, sku), {
        timeout: 120_000,
        onUploadProgress: event => {
          if (event.total) progress(Math.round(event.loaded * 100 / event.total))
        },
      })
      const images = response.data?.data
      if (response.status !== 201 || !Array.isArray(images) || images.length !== files.length ||
          images.some(image => image.ma_san_pham !== productId || image.ma_bien_the !== (sku || null))) {
        throw new Error('Không xác nhận được kết quả tải ảnh.')
      }
      return images
    },
    onSuccess: async (_, { sku }) => {
      await client.cancelQueries({ queryKey: key })
      await Promise.all([key, productKeys.lists, ['products'], ['catalog'], ['store-home']].map(queryKey =>
        client.invalidateQueries({ queryKey })))
      // Laravel nối ảnh mới vào cuối phạm vi. Đọc metadata ngay cả khi đang xem bộ lọc khác.
      await client.prefetchQuery({ ...imageQuery(productId, 1, uploadFilter(sku)), staleTime: 1000, networkMode: 'always' })
    },
  })
}

export function uploadFilter(sku: string): ImageFilter {
  return sku ? { ma_bien_the: sku } : { pham_vi: 'chung' }
}
