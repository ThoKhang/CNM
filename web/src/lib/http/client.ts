import axios from 'axios'
import { ApiError } from './ApiError'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Chỉ bật khi có thể gửi lại thao tác ghi một lần sau lỗi 419. */
    retryOnCsrfMismatch?: boolean
  }
}

export const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080'

export const http = axios.create({
  baseURL: API_ORIGIN,
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
  timeout: 8000,
})

type Handler = (error: ApiError) => void
let unauthorizedHandler: Handler | null = null

export function setUnauthorizedHandler(handler: Handler | null) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null
  }
}

// Giữ tương thích với các listener dùng API cũ.
const listeners = new Set<Handler>()
export function onSessionError(listener: Handler) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

function isSessionError(error: ApiError, url = '') {
  if (error.status === 401) return true
  if (error.status !== 403) return false
  // Laravel còn trả KHONG_CO_QUYEN khi middleware khóa phiên trên các API này.
  // 403 trên API quản trị cũng có thể chỉ là thiếu quyền.
  return error.code === 'TAI_KHOAN_BI_KHOA' ||
    /^\/api\/v1\/(?:me(?:\/.*)?|auth\/(?:login|logout))\/?$/.test(url.split('?')[0])
}

export async function ensureCsrfCookie(signal?: AbortSignal): Promise<void> {
  await http.get('/sanctum/csrf-cookie', { signal })
}

const writes = new Set(['post', 'patch', 'put', 'delete'])
let sessionRequests = new AbortController()

export function abortSessionRequests() {
  sessionRequests.abort()
  sessionRequests = new AbortController()
}

http.interceptors.request.use(async config => {
  // Các API riêng tư gọi trực tiếp (ví dụ sổ địa chỉ) cũng phải dừng khi đổi phiên.
  if (/^\/api\/v1\/(?!products\b|health\b)/.test(config.url ?? '')) {
    const session = sessionRequests.signal
    config.signal = config.signal
      ? AbortSignal.any([session, config.signal as AbortSignal])
      : session
  }
  if (writes.has(config.method ?? '')) {
    await ensureCsrfCookie(config.signal as AbortSignal | undefined)
  }
  return config
})

http.interceptors.response.use(response => response, (error: unknown) => {
  // Lỗi GET cookie đã đi qua interceptor, không thông báo hai lần.
  if (error instanceof ApiError || !axios.isAxiosError(error)) throw error
  const normalized = new ApiError(error)
  const config = error.config
  if (normalized.status === 419 && config?.retryOnCsrfMismatch === true &&
      writes.has(config.method ?? '')) {
    // Lượt thử lại đi qua interceptor lấy cookie mới và không được thử thêm.
    return http.request({ ...config, retryOnCsrfMismatch: false })
  }
  if (isSessionError(normalized, config?.url)) {
    unauthorizedHandler?.(normalized)
    for (const listener of listeners) listener(normalized)
  }
  throw normalized
})
