import { labels, type HistoryFilters } from './history'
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
    refetchOnWindowFocus: 'always', refetchOnMount: 'always',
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

export function recentMovements(id: string, page = 1, per_page = 5, filters?: HistoryFilters) {
  const params = {
    page, per_page, q: filters?.q.trim() || undefined,
    loai_bien_dong: filters?.loai_bien_dong || undefined,
    tu_ngay: filters?.tu_ngay || undefined, den_ngay: filters?.den_ngay || undefined,
  }
  return queryOptions({
    refetchOnMount: 'always', refetchOnWindowFocus: 'always',
    queryKey: [...historyKey(id), params],
    queryFn: async ({ signal }) => {
      const { data } = await http.get<Page<Movement>>(variantPath(id) + '/history', { params, signal })
      if (!data.data.every(row => row.ma_bien_the === id && typeof row.ma_lich_su_ton_kho === 'string' &&
        Object.hasOwn(labels, row.loai_bien_dong) && Number.isFinite(Date.parse(row.ngay_tao)) &&
        [row.so_luong_truoc, row.so_luong_thay_doi, row.so_luong_sau].every(Number.isInteger)) ||
        data.meta.page !== page || data.meta.last_page < 1) throw new Error('Lịch sử không hợp lệ.')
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

// A09 không có GET chi tiết theo ID. Tìm đúng ID trong danh sách sắp tăng theo ma_bien_the.
// Khi mở URL trực tiếp và chưa có mã SKU, tìm nhị phân theo trang, kể cả khi lịch sử trống.
export function currentSku(id: string, hint: string) {
  return queryOptions({
    queryKey: [...root, 'list', 'sku', id, hint],
    retry: false, refetchOnMount: 'always', refetchOnWindowFocus: 'always',
    queryFn: async ({ signal }) => {
      for (const q of hint ? [hint, ''] : ['']) {
        let low = 1
        let high = Infinity
        let page = 1
        while (low <= high) {
          const res = await http.get<InventoryPage>('/api/v1/admin/inventory', {
            params: { page, per_page: 50, q: q || undefined }, signal,
          })
          const { data, meta } = validateInventory(res.data)
          const found = data.find(row => row.ma_bien_the === id)
          if (found) return found
          if (q || !data.length) break
          high = Math.min(high, meta.last_page)
          if (BigInt(id) < BigInt(data[0].ma_bien_the)) high = page - 1
          else low = page + 1
          page = Math.floor((low + high) / 2)
        }
      }
      return null
    },
  })
}
