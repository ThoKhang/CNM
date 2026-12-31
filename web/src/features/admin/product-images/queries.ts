import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import { ApiError, http } from '../../../lib/http'
import { listVariants } from '../products/api'
import { productKeys } from '../products/queries'
import type { Page, ProductVariant } from '../products/types'
import { imageChanged, type ImageFilter, type ImagePatch } from './imageSupport'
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
    queryKey: [...imageKey(productId), 'list', params],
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
      await refreshImages(client, productId)
      // Laravel nối ảnh mới vào cuối phạm vi. Đọc metadata ngay cả khi đang xem bộ lọc khác.
      await client.prefetchQuery({ ...imageQuery(productId, 1, uploadFilter(sku)), staleTime: 1000, networkMode: 'always' })
    },
  })
}

export function uploadFilter(sku: string): ImageFilter {
  return sku ? { ma_bien_the: sku } : { pham_vi: 'chung' }
}

const imageKey = (id: string) => [...productKeys.detail(id), 'images'] as const

async function refreshImages(client: QueryClient, productId: string) {
  await client.cancelQueries({ queryKey: imageKey(productId) })
  // Số lượng và ảnh đại diện thuộc sản phẩm. Danh sách biến thể A07 không chứa ảnh.
  await Promise.all([
    client.invalidateQueries({ queryKey: productKeys.detail(productId), exact: true }),
    client.invalidateQueries({ queryKey: [...imageKey(productId), 'detail'], refetchType: 'none' }),
    client.invalidateQueries({ queryKey: [...imageKey(productId), 'list'] }),
    client.invalidateQueries({ queryKey: productKeys.lists }),
    ...[['products'], ['catalog'], ['store-home']].map(queryKey => client.invalidateQueries({ queryKey })),
  ])
}

function imagePath(productId: string, imageId: string) {
  return '/api/v1/admin/products/' + encodeURIComponent(productId) + '/images/' + encodeURIComponent(imageId)
}

function checkedImage(data: ProductImage, productId: string, imageId: string) {
  if (data?.ma_san_pham !== productId || data.ma_hinh_anh !== imageId || typeof data.la_anh_chinh !== 'boolean' ||
      (data.ma_bien_the !== null && typeof data.ma_bien_the !== 'string')) {
    throw new Error('Không xác nhận được dữ liệu ảnh. Vui lòng tải lại.')
  }
  return data
}

async function getImage(productId: string, imageId: string, signal?: AbortSignal) {
  const response = await http.get<{ data: ProductImage }>(imagePath(productId, imageId), { signal })
  return checkedImage(response.data.data, productId, imageId)
}

export function imageDetail(productId: string, imageId: string) {
  return queryOptions({
    queryKey: [...imageKey(productId), 'detail', imageId],
    queryFn: ({ signal }) => getImage(productId, imageId, signal),
    retry: false,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

export class ImageConflict extends Error {}

export function editImage(client: QueryClient, productId: string, imageId: string) {
  return mutationOptions({
    retry: false,
    networkMode: 'always',
    mutationFn: async ({ original, patch }: { original: ProductImage; patch: ImagePatch }) => {
      if (!Object.keys(patch).length) throw new Error('Chưa có thay đổi để lưu.')
      // API chưa hỗ trợ If-Match. Kiểm tra bản ghi trước khi gửi thay đổi.
      if (imageChanged(original, await getImage(productId, imageId))) {
        throw new ImageConflict('Dữ liệu ảnh đã thay đổi. Hãy tải lại ảnh trước khi chỉnh sửa tiếp.')
      }
      const response = await http.patch<{ data: ProductImage }>(imagePath(productId, imageId), patch)
      return checkedImage(response.data.data, productId, imageId)
    },
    onError: async error => {
      if (error instanceof ApiError && needsRefresh(error)) {
        await client.invalidateQueries({ queryKey: [...imageKey(productId), 'list'] })
      }
    },
    onSuccess: async image => {
      client.setQueryData(imageDetail(productId, imageId).queryKey, image)
      await refreshImages(client, productId)
    },
  })
}

export function needsRefresh(error: Error) {
  return !(error instanceof ApiError) || !error.status || error.status === 404 || error.status >= 500
}

export function deleteImage(client: QueryClient, productId: string, imageId: string) {
  return mutationOptions({
    networkMode: 'always',
    retry: false,
    mutationFn: async () => {
      const response = await http.delete<void>(imagePath(productId, imageId))
      if (response.status !== 204) throw new Error('Không xác nhận được kết quả xóa ảnh.')
    },
    onSettled: async (_, error) => {
      if (error instanceof ApiError && !needsRefresh(error) && error.status !== 409) return
      client.removeQueries({ queryKey: imageDetail(productId, imageId).queryKey, exact: true })
      await refreshImages(client, productId)
    },
  })
}
