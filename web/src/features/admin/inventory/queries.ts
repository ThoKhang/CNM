import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import { ApiError, http } from '../../../lib/http'
import { productKeys } from '../products/queries'
import type { Page } from '../products/types'
import { matchesMovement, type Movement, type MovementBody } from './movement'
import { validKeyword, type InventoryFilters } from './filters'
import { validateInventory, type InventoryItem, type InventoryPage } from './types'

const root = ['admin', 'inventory'] as const

export function inventoryQuery({ q, trang_thai_ton, page, per_page }: InventoryFilters) {
  const params = { q: q || undefined, trang_thai_ton, page, per_page }
  return queryOptions({
    enabled: validKeyword(q),
    queryKey: [...root, 'list', params],
    queryFn: async ({ signal }) => {
      const { data } = await http.get<InventoryPage>('/api/v1/admin/inventory', { params, signal })
      return validateInventory(data)
    },
    retry: false,
  })
}

const historyKey = (id: string) => [...root, 'history', id] as const
const variantPath = (id: string) => '/api/v1/admin/inventory/' + encodeURIComponent(id)

export function recentMovements(id: string) {
  const params = { page: 1, per_page: 5 }
  return queryOptions({
    queryKey: [...historyKey(id), params],
    queryFn: async ({ signal }) => {
      const { data } = await http.get<Page<Movement>>(variantPath(id) + '/history', { params, signal })
      if (!data.data.every(row => row.ma_bien_the === id)) throw new Error('Lịch sử không khớp SKU.')
      return data
    },
    retry: false,
  })
}

export function uncertainMovement(error: Error) {
  return !(error instanceof ApiError) || !error.status || error.status === 408 || error.status >= 500
}

export function recordMovement(client: QueryClient, item: InventoryItem) {
  const id = item.ma_bien_the
  return mutationOptions({
    mutationKey: [...root, 'movement', id],
    retry: false,
    networkMode: 'always',
    gcTime: 0,
    mutationFn: async (body: MovementBody) => {
      const { loai_bien_dong, so_luong_thay_doi, ghi_chu } = body
      const response = await http.post<{ data: Movement }>(variantPath(id) + '/movements',
        { loai_bien_dong, so_luong_thay_doi, ghi_chu }, { retryOnCsrfMismatch: false })
      if (response.status !== 201 || !matchesMovement(response.data?.data, id, body)) {
        throw new Error('Không xác nhận được kết quả cập nhật kho.')
      }
      return response.data.data
    },
    onSettled: async (_, error) => {
      if (error instanceof ApiError && !uncertainMovement(error) && ![404, 409].includes(error.status)) return
      // Lỗi đọc lại không được biến một POST 201 thành giao dịch thất bại.
      await Promise.allSettled([
        [...root, 'list'], historyKey(id), productKeys.detail(item.ma_san_pham), productKeys.lists,
        ['products'], ['catalog'], ['store-home'], ['admin-dashboard'], ['cart'],
      ].map(queryKey => client.invalidateQueries({ queryKey })))
    },
  })
}
