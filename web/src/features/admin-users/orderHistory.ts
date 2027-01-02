import { queryOptions } from '@tanstack/react-query'
import { fetchAdminUserOrders } from './api'
import type { AdminUserDetail } from './types'

const perPage = 5
export type OrderSelection = { userId: string; page: number }

export function orderHistory(user: AdminUserDetail, selection?: OrderSelection) {
  const userId = user.ma_nguoi_dung
  const hasMore = (user.so_don_hang ?? user.tong_don_hang) > user.don_hang_gan_day.length
  // Không chờ effect đặt lại trang sau khi React đã vẽ hồ sơ mới.
  const expanded = hasMore && selection?.userId === userId
  const page = expanded ? selection.page : 1
  const options = queryOptions({
    queryKey: ['admin', 'users', 'orders', userId, page, perPage],
    queryFn: ({ signal }) => fetchAdminUserOrders(user, page, perPage, signal),
    enabled: expanded, gcTime: 0, retry: false, refetchOnWindowFocus: false, networkMode: 'always',
  })
  return { hasMore, expanded, page, options }
}
