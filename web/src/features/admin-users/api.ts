import { http } from '../../lib/http'
import type {
  AdminUserDetail, AdminUserItem, AdminUsersQuery, CreateAdminUserPayload, PaginationMeta, UpdateAdminUserPayload,
} from './types'
import {
  type AdminUserResponse, normalizeAdminUserDetail, normalizeAdminUserItem, normalizeAdminUsersQuery,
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
  return normalizeAdminUserDetail(data)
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
