import { http } from '../../lib/http'
import type { OrderSummary } from '../orders/orderApi'
import type {
  AdminUserAction, AdminUserDetail, AdminUserItem, AdminUsersQuery, CreateAdminUserPayload, PaginationMeta, UpdateAdminUserPayload,
} from './types'
import {
  type AdminUserResponse, normalizeAdminUserDetail, normalizeAdminUserItem, normalizeAdminUsersQuery, normalizeOrder,
  prepareAdminUserAction,
} from './userAdminRules'

const users = '/api/v1/admin/users'
const userPath = (id: string) => `${users}/${encodeURIComponent(id)}`

export async function fetchAdminUsers(
  query: Partial<AdminUsersQuery>, signal?: AbortSignal,
): Promise<{ items: AdminUserItem[]; meta: PaginationMeta }> {
  const { data } = await http.get<{ data: AdminUserResponse[]; meta: PaginationMeta }>(users, {
    params: normalizeAdminUsersQuery(query), signal,
  })
  return { items: data.data.map(normalizeAdminUserItem), meta: data.meta }
}

export async function fetchAdminUserDetail(userId: string, signal?: AbortSignal): Promise<AdminUserDetail> {
  const { data } = await http.get<AdminUserResponse>(userPath(userId), { signal })
  const detail = normalizeAdminUserDetail(data)
  if (detail.ma_nguoi_dung !== userId) throw new Error('Hồ sơ không khớp với tài khoản được chọn.')
  return detail
}

type UserOrderPage = {
  data: (OrderSummary & { ma_don_hang: string; don_vi_tien_te: 'VND' })[]
  meta: PaginationMeta
}

export async function fetchAdminUserOrders(
  user: Pick<AdminUserDetail, 'ma_nguoi_dung' | 'don_hang_url'>, page: number, perPage: number, signal?: AbortSignal,
) {
  const expectedPath = userPath(user.ma_nguoi_dung) + '/orders'
  const path = user.don_hang_url ?? expectedPath
  if (path !== expectedPath) throw new Error('Đường dẫn đơn hàng không khớp với tài khoản.')
  const { data: { data, meta } } = await http.get<UserOrderPage>(path, { params: { page, per_page: perPage }, signal })
  if (meta?.page !== page || meta.per_page !== perPage || !Number.isSafeInteger(meta.total) || meta.total < 0 ||
      meta.last_page !== Math.max(1, Math.ceil(meta.total / perPage)) || !Array.isArray(data) ||
      data.some(order => order.ma_nguoi_dung !== user.ma_nguoi_dung)) {
    throw new Error('Không xác nhận được lịch sử đơn hàng của tài khoản.')
  }
  return { items: data.map(normalizeOrder), meta }
}

type PaidOrderPage = {
  current_page: number
  last_page: number
  total: number
  data: {
    ma_nguoi_dung: string
    ma_don_hang: string
    trang_thai_thanh_toan: string
    tong_tien: number
  }[]
}

// Khi UserResource chưa có tổng chi tiêu, đọc đủ các trang đơn đã thanh toán.
// Không hiển thị tổng tạm nếu đơn bị trùng hoặc danh sách đổi trong lúc tải.
export async function fetchAdminUserSpending(userId: string, signal?: AbortSignal): Promise<number> {
  const seen = new Set<string>()
  let total = 0
  let expected: number | undefined
  for (let page = 1; ; page++) {
    const { data } = await http.get<PaidOrderPage>('/api/v1/admin/orders', {
      signal, params: { ma_nguoi_dung: userId, trang_thai_thanh_toan: 'da_thanh_toan', page, per_page: 50 },
    })
    expected ??= data.total
    if (data.current_page !== page || expected !== data.total || !Number.isSafeInteger(data.last_page) ||
        data.last_page < page || (!data.data.length && expected !== 0)) {
      throw new Error('Không xác nhận được danh sách đơn hàng.')
    }
    for (const order of data.data) {
      if (String(order.ma_nguoi_dung) !== userId || order.trang_thai_thanh_toan !== 'da_thanh_toan' ||
          !order.ma_don_hang || seen.has(order.ma_don_hang) || !Number.isSafeInteger(order.tong_tien)) {
        throw new Error('Không xác nhận được đơn đã thanh toán.')
      }
      seen.add(order.ma_don_hang)
      total += order.tong_tien
    }
    if (page === data.last_page) break
  }
  if (seen.size !== expected || !Number.isSafeInteger(total)) throw new Error('Không xác nhận được tổng chi tiêu.')
  return total
}

// Interceptor của http gọi ensureCsrfCookie(signal) trước mỗi lượt ghi, kể cả khi thử lại sau 419.
export async function createAdminUser(payload: CreateAdminUserPayload, signal?: AbortSignal): Promise<AdminUserItem> {
  const { data } = await http.post<AdminUserResponse>(users, payload, { signal, retryOnCsrfMismatch: true })
  return normalizeAdminUserItem(data)
}

export async function updateAdminUser(
  userId: string, payload: UpdateAdminUserPayload, signal?: AbortSignal,
): Promise<AdminUserItem> {
  const { data } = await http.patch<AdminUserResponse>(userPath(userId), payload, { signal, retryOnCsrfMismatch: true })
  return normalizeAdminUserItem(data)
}

export async function updateAdminUserStatus(
  userId: string, payload: { trang_thai_hoat_dong: boolean; ly_do?: string }, signal?: AbortSignal,
): Promise<AdminUserItem> {
  const { data } = await http.patch<AdminUserResponse>(userPath(userId) + '/status', payload, {
    signal, retryOnCsrfMismatch: true,
  })
  return normalizeAdminUserItem(data)
}

export async function deactivateAdminUser(
  userId: string, payload?: { ly_do?: string }, signal?: AbortSignal,
): Promise<void> {
  await http.delete(userPath(userId), { data: payload, signal, retryOnCsrfMismatch: true })
}

export async function applyAdminUserAction(userId: string, action: AdminUserAction, reason: string, signal?: AbortSignal) {
  const request = prepareAdminUserAction(action, reason)
  if (request.action === 'deactivate') return deactivateAdminUser(userId, request.payload, signal)
  return updateAdminUserStatus(userId, request.payload, signal)
}
