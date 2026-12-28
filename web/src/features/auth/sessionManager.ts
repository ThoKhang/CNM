import type { QueryClient } from '@tanstack/react-query'
import { abortSessionRequests, ApiError, getSessionEpoch, http, setUnauthorizedHandler } from '../../lib/http'
import { getMe, logoutSession } from './api'
import { createSessionSync } from './sessionSync'
import type { AuthUser, SessionEnd } from './types'

export type Session =
  | { status: 'unknown' | 'checking'; user: null }
  | { status: SessionEnd; user: null; requestId?: string | null; silent?: boolean }
  | { status: 'authenticated'; user: AuthUser }

export type SessionFailure = 'me' | 'logout' | null

type Callbacks = {
  setSession: (session: Session) => void
  setFailure: (failure: SessionFailure) => void
  setLoggingOut: (busy: boolean) => void
}

const publicKeys = new Set(['products', 'health', 'catalog', 'catalog-brands', 'catalog-categories'])
const privateQueries = {
  predicate: ({ queryKey }: { queryKey: readonly unknown[] }) => !publicKeys.has(String(queryKey[0])),
}

export function createSessionManager(client: QueryClient, callbacks: Callbacks) {
  let user: AuthUser | null = null
  let me: AbortController | undefined
  let signingOut: AbortController | undefined
  let sync: ReturnType<typeof createSessionSync> | undefined
  let redirectToLogin: (() => void) | undefined

  function cancelPrivateRequests() {
    abortSessionRequests()
    me?.abort()
    void client.cancelQueries(privateQueries)
  }

  function discardPrivateData() {
    cancelPrivateRequests()
    if (signingOut) {
      signingOut.abort()
      signingOut = undefined
      callbacks.setLoggingOut(false)
    }
    user = null
    client.removeQueries(privateQueries)
    client.getMutationCache().clear()
  }

  function clear(reason: SessionEnd, broadcast = true, redirect = true, requestId?: string | null) {
    discardPrivateData()
    callbacks.setSession({ status: reason, user: null, requestId })
    callbacks.setFailure(null)
    if (broadcast) sync?.send(reason === 'locked' ? 'LOCKED' : 'LOGOUT')
    if (redirect) redirectToLogin?.()
  }

  function authenticate(account: AuthUser, broadcast: boolean) {
    if (account.trang_thai_hoat_dong !== true) {
      clear('locked')
      return
    }
    me?.abort()
    if (user?.ma_nguoi_dung !== account.ma_nguoi_dung || user.vai_tro !== account.vai_tro) {
      discardPrivateData()
    }
    user = account
    callbacks.setSession({ status: 'authenticated', user })
    callbacks.setFailure(null)
    if (broadcast) sync?.send('SESSION_UPDATED')
  }

  async function refreshMe(broadcast = false, cause?: ApiError | 'SESSION_UPDATED') {
    if (signingOut) return
    me?.abort()
    const request = new AbortController()
    me = request
    const epoch = getSessionEpoch()
    const stale = () => request.signal.aborted || epoch !== getSessionEpoch()
    if (!user) callbacks.setSession({ status: 'checking', user: null })
    callbacks.setFailure(null)
    try {
      const account = await getMe(request.signal)
      if (stale()) return
      if (cause instanceof ApiError && (account.vai_tro !== user?.vai_tro || account.ma_nguoi_dung !== user.ma_nguoi_dung ||
          !account.trang_thai_hoat_dong)) {
        clear(account.trang_thai_hoat_dong ? 'expired' : 'locked', true, true, cause.requestId)
        return
      }
      authenticate(account, broadcast)
    } catch (error) {
      if (stale()) return
      if (error instanceof ApiError && error.status === 401 && !user) {
        if (cause === 'SESSION_UPDATED') {
          clear('expired', true, true, error.requestId)
          return
        }
        // Khách mở trang lần đầu chưa có phiên. Không đẩy các tab công khai về đăng nhập.
        discardPrivateData()
        callbacks.setSession({ status: 'expired', user: null, silent: true })
      } else {
        callbacks.setFailure('me')
      }
    } finally {
      if (me === request) me = undefined
    }
  }

  function start(checkOnMount: boolean, redirect: () => void) {
    redirectToLogin = redirect
    const channel = createSessionSync(event => {
      if (event.type === 'SESSION_UPDATED') {
        // Cookie có thể đã đổi chủ. Ẩn ngay dữ liệu cũ trước khi xác minh lại.
        discardPrivateData()
        void refreshMe(false, event.type)
      } else {
        clear(event.type === 'LOCKED' ? 'locked' : 'expired', false)
      }
    })
    sync = channel
    const unsubscribe = setUnauthorizedHandler(error => {
      const path = error.response?.config.url
      if (path === '/api/v1/auth/login') return
      if (user || error.status === 403) {
        clear(error.status === 401 ? 'expired' : 'locked', true, true, error.requestId)
      }
    })
    // 403 của tài nguyên (đơn, giỏ, B02…) có thể chỉ từ chối một thao tác.
    const checkPermission = http.interceptors.response.use(undefined, (error: unknown) => {
      if (error instanceof ApiError && error.status === 403 && user &&
          error.response?.config.sessionEpoch === getSessionEpoch() &&
          /^\/api\/v1\/(?!auth\/|me(?:\/|$))/.test(error.response.config.url ?? '')) {
        void refreshMe(false, error)
      }
      throw error
    })
    // StrictMode dọn effect đầu tiên ngay khi mount. OAuthCallback tự gọi /me.
    const epoch = getSessionEpoch()
    queueMicrotask(() => {
      if (checkOnMount && sync === channel && epoch === getSessionEpoch()) void refreshMe()
    })
    return () => {
      me?.abort()
      signingOut?.abort()
      unsubscribe()
      http.interceptors.response.eject(checkPermission)
      channel.close()
      sync = undefined
      redirectToLogin = undefined
    }
  }

  async function logout() {
    if (signingOut) return
    // Chặn kết quả cũ ngay lúc bấm, kể cả khi POST đăng xuất còn đang chờ CSRF.
    cancelPrivateRequests()
    const request = new AbortController()
    signingOut = request
    callbacks.setLoggingOut(true)
    try {
      await logoutSession(request.signal)
      if (!request.signal.aborted) clear('expired')
    } catch {
      if (!request.signal.aborted) callbacks.setFailure('logout')
    } finally {
      if (signingOut === request) {
        signingOut = undefined
        callbacks.setLoggingOut(false)
      }
    }
  }

  return {
    start, refreshMe, logout,
    setAuthenticatedUser: (account: AuthUser) => authenticate(account, true),
    clearSessionLocally: (reason: SessionEnd, broadcast = true) => clear(reason, broadcast, false),
  }
}
