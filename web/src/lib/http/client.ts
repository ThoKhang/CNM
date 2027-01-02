import axios, { CanceledError, type AxiosRequestConfig } from 'axios'
import { ApiError } from './ApiError'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Chỉ bật khi có thể gửi lại thao tác ghi một lần sau lỗi 419. */
    retryOnCsrfMismatch?: boolean
    /** Bản chụp cục bộ khi Axios nhận yêu cầu, không gửi lên máy chủ. */
    sessionEpoch?: number
  }
}

export const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080'

export const http = axios.create({
  baseURL: API_ORIGIN,
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
  timeout: 8000,
  sessionEpoch: 0,
})

type Handler = (error: ApiError) => void | Promise<void>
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

export async function ensureCsrfCookie(signal?: AbortSignal): Promise<void> {
  await http.get('/sanctum/csrf-cookie', { signal })
}

const writes = new Set(['post', 'patch', 'put', 'delete'])
let sessionRequests = new AbortController()

export function getSessionEpoch() {
  return http.defaults.sessionEpoch!
}

export function abortSessionRequests() {
  const previous = sessionRequests
  // Axios sao chép defaults đồng bộ, trước cả interceptor bất đồng bộ và bước lấy CSRF.
  http.defaults.sessionEpoch = getSessionEpoch() + 1
  sessionRequests = new AbortController()
  previous.abort()
}

function isPrivateRequest(config: AxiosRequestConfig) {
  // Cùng phạm vi công khai với query store-home khi /me xác nhận phiên khách.
  if (config.method === 'get' && config.url === '/api/v1/home') return false
  return /^\/api\/v1\/(?!products\b|health\b|categories\b|brands\b)/.test(config.url ?? '')
}

function checkSession(config?: AxiosRequestConfig) {
  if (config && isPrivateRequest(config) && config.sessionEpoch !== getSessionEpoch()) {
    throw new ApiError(new CanceledError())
  }
}

http.interceptors.request.use(async config => {
  // Các API riêng tư gọi trực tiếp (ví dụ sổ địa chỉ) cũng phải dừng khi đổi phiên.
  checkSession(config)
  if (isPrivateRequest(config)) {
    const session = sessionRequests.signal
    config.signal = config.signal
      ? AbortSignal.any([session, config.signal as AbortSignal])
      : session
  }
  if (writes.has(config.method ?? '')) {
    await ensureCsrfCookie(config.signal as AbortSignal | undefined)
    checkSession(config)
  }
  return config
})

http.interceptors.response.use(response => {
  checkSession(response.config)
  return response
}, async (error: unknown) => {
  // Lỗi GET cookie đã đi qua interceptor, không thông báo hai lần.
  if (error instanceof ApiError || !axios.isAxiosError(error)) throw error
  const config = error.config
  // Lỗi cũ cũng không được thử lại 419 hoặc kết thúc phiên mới bằng 401/403.
  checkSession(config)
  const normalized = new ApiError(error)
  if (normalized.status === 419 && config?.retryOnCsrfMismatch === true &&
      writes.has(config.method ?? '')) {
    // Lượt thử lại đi qua interceptor lấy cookie mới và không được thử thêm.
    return http.request({ ...config, retryOnCsrfMismatch: false })
  }
  // Mã xác minh hoặc đặt lại mật khẩu có thể thuộc tài khoản khác với phiên hiện tại.
  const tokenAction = /^\/api\/v1\/auth\/(?:verify|reset-password)\b/.test(config?.url ?? '')
  const issue = normalized.sessionIssue
  if (!issue || (tokenAction && normalized.status === 403) ||
      (config?.sessionEpoch !== undefined && config.sessionEpoch !== getSessionEpoch())) throw normalized

  if (issue === 'check') {
    // GET /me là bước đối chiếu cuối cùng, kể cả khi chính nó trả 403 thiếu mã.
    const checkingMe = config?.method === 'get' && /^\/api\/v1\/me\/?(?:[?#]|$)/.test(config.url ?? '')
    if (!checkingMe) {
      await unauthorizedHandler?.(normalized)
      checkSession(config)
    }
  } else {
    unauthorizedHandler?.(normalized)
    for (const listener of listeners) listener(normalized)
  }
  throw normalized
})
