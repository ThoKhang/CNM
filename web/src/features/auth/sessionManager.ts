import type { QueryClient } from '@tanstack/react-query'
import { abortSessionRequests, ApiError, getSessionEpoch, setUnauthorizedHandler } from '../../lib/http'
import { getMe, logoutSession } from './api'
import { clearOAuthIntent } from './oauth'
import { prunePrivateStorage } from './privateStorage'
import { createSessionSync } from './sessionSync'
import type { AuthUser, SessionEnd } from './types'
import { isActiveUser } from './useAuth'

export type Session =
  | { status: 'unknown' | 'checking' | 'guest'; user: null }
  | { status: SessionEnd; user: null; requestId?: string | null; silent?: boolean; message?: string }
  | { status: 'authenticated'; user: AuthUser }

export type SessionFailure = 'me' | 'logout' | null

type Callbacks = {
  setSession: (session: Session) => void
  setFailure: (failure: SessionFailure) => void
  setLoggingOut: (busy: boolean) => void
}

const publicKeys = new Set(['products', 'health', 'store-home', 'catalog', 'catalog-brands', 'catalog-categories'])
const endSignals = { logout: 'LOGOUT', expired: 'EXPIRED', locked: 'LOCKED' } as const
const privateQueries = {
  predicate: ({ queryKey }: { queryKey: readonly unknown[] }) => !publicKeys.has(String(queryKey[0])),
}

export function createSessionManager(client: QueryClient, callbacks: Callbacks) {
  let user: AuthUser | null = null
  let me: { controller: AbortController; pending: Promise<void> } | undefined
  let signingOut: AbortController | undefined
  let logoutFailed = false
  let sync: ReturnType<typeof createSessionSync> | undefined
  let redirectToLogin: (() => void) | undefined

  function cancelPrivateRequests() {
    abortSessionRequests()
    me?.controller.abort()
    void client.cancelQueries(privateQueries)
  }

  function discardPrivateData() {
    cancelPrivateRequests()
    logoutFailed = false
    if (signingOut) {
      signingOut.abort()
      signingOut = undefined
      callbacks.setLoggingOut(false)
    }
    client.removeQueries(privateQueries)
    client.getMutationCache().clear()
    user = null
  }

  function clear(reason: keyof typeof endSignals, options: {
    broadcast?: boolean
    redirect?: boolean
    error?: ApiError
  } = {}) {
    const { broadcast = true, redirect = true, error } = options
    discardPrivateData()
    prunePrivateStorage()
    clearOAuthIntent()
    callbacks.setSession({
      status: reason === 'logout' ? 'expired' : reason,
      user: null,
      silent: reason === 'logout',
      requestId: error?.requestId,
      message: error?.sessionIssue === 'locked' ? error.message : undefined,
    })
    callbacks.setFailure(null)
    if (broadcast) sync?.send(endSignals[reason])
    if (redirect) redirectToLogin?.()
  }

  function authenticate(account: AuthUser, broadcast: boolean) {
    if (account.trang_thai_hoat_dong !== true) {
      clear('locked')
      return
    }
    if (!isActiveUser(account)) {
      callbacks.setFailure('me')
      return
    }
    me?.controller.abort()
    const changed = user?.ma_nguoi_dung !== account.ma_nguoi_dung || user.vai_tro !== account.vai_tro
    const replacingUser = changed && user !== null
    if (changed) {
      discardPrivateData()
      if (replacingUser) clearOAuthIntent()
      // Khi tải lại hoặc nhận SESSION_UPDATED, giữ yêu cầu chờ nếu /me xác nhận cùng chủ.
      prunePrivateStorage(account.ma_nguoi_dung)
    }
    user = account
    callbacks.setSession({ status: 'authenticated', user })
    callbacks.setFailure(null)
    if (broadcast || replacingUser) sync?.send('SESSION_UPDATED')
  }

  async function refreshMe(broadcast = false, cause?: ApiError | 'SESSION_UPDATED') {
    if (signingOut && !(cause instanceof ApiError)) return
    // Các thao tác cùng gặp 403 chưa rõ nguyên nhân chờ chung lượt /me đang chạy.
    if (cause instanceof ApiError && me && !me.controller.signal.aborted) return me.pending
    me?.controller.abort()
    const request = new AbortController()
    const pending = readMe(request, broadcast, cause)
    me = { controller: request, pending }
    try {
      await pending
    } finally {
      if (me?.controller === request) me = undefined
    }
  }

  async function readMe(request: AbortController, broadcast: boolean, cause?: ApiError | 'SESSION_UPDATED') {
    const epoch = getSessionEpoch()
    const stale = () => request.signal.aborted || epoch !== getSessionEpoch()
    if (!user) callbacks.setSession({ status: 'checking', user: null })
    callbacks.setFailure(null)
    try {
      const account = await getMe(request.signal)
      if (stale()) return
      if (typeof account?.ma_nguoi_dung !== 'string' || !account.ma_nguoi_dung ||
          typeof account.trang_thai_hoat_dong !== 'boolean') {
        callbacks.setFailure('me')
        return
      }
      if (cause instanceof ApiError) {
        // Đối chiếu quyền không thay hồ sơ hoặc xóa cache của phiên còn hợp lệ.
        if (account.ma_nguoi_dung !== user?.ma_nguoi_dung || account.vai_tro !== user.vai_tro) {
          clear('expired', { error: cause })
        } else if (!account.trang_thai_hoat_dong) {
          clear('locked', { error: cause })
        }
        return
      }
      authenticate(account, broadcast)
    } catch (error) {
      if (stale()) return
      // Interceptor đã thu hồi phiên nếu có mã khóa. Các 403 còn lại giữ nguyên hồ sơ.
      if (user && error instanceof ApiError && error.status === 403) return
      if (error instanceof ApiError && error.status === 401 && !user) {
        if (cause === 'SESSION_UPDATED') {
          clear('expired', { error })
          return
        }
        // Khách mở trang lần đầu chưa có phiên. Không đẩy các tab công khai về đăng nhập.
        discardPrivateData()
        prunePrivateStorage()
        callbacks.setSession({ status: 'guest', user: null })
      } else {
        callbacks.setFailure('me')
      }
    }
  }

  function start(checkOnMount: boolean, redirect: () => void) {
    redirectToLogin = redirect
    const channel = createSessionSync(event => {
      if (event.type === 'SESSION_UPDATED') {
        // Cookie có thể đã đổi chủ. Ẩn ngay dữ liệu cũ trước khi xác minh lại.
        discardPrivateData()
        clearOAuthIntent()
        void refreshMe(false, event.type)
      } else {
        const reason = event.type === 'LOGOUT' ? 'logout' : event.type === 'LOCKED' ? 'locked' : 'expired'
        clear(reason, { broadcast: false })
      }
    })
    sync = channel
    const unsubscribe = setUnauthorizedHandler(error => {
      const config = error.response?.config
      const path = config?.url?.split('?')[0].replace(/\/$/, '')
      const issue = error.sessionIssue
      // Lỗi thông tin đăng nhập thuộc về biểu mẫu, không thu hồi phiên ở các tab khác.
      if (path === '/api/v1/auth/login') {
        if (!user && issue === 'locked') clear('locked', { broadcast: false, redirect: false, error })
        return
      }
      if (issue === 'locked' || (issue === 'expired' && user)) {
        clear(issue, { error })
        return
      }
      if (issue === 'check' && user) return refreshMe(false, error)
    })
    // StrictMode dọn effect đầu tiên ngay khi mount. OAuthCallback tự gọi /me.
    const epoch = getSessionEpoch()
    queueMicrotask(() => {
      if (checkOnMount && sync === channel && epoch === getSessionEpoch()) void refreshMe()
    })
    return () => {
      me?.controller.abort()
      signingOut?.abort()
      unsubscribe()
      channel.close()
      sync = undefined
      redirectToLogin = undefined
    }
  }

  function suspendForHistory() {
    if (signingOut || (!user && !me)) return
    // Không để trình duyệt lưu cây giao diện riêng trong bộ nhớ Back/Forward.
    discardPrivateData()
    callbacks.setSession({ status: 'checking', user: null })
    return getSessionEpoch()
  }

  async function logout() {
    if (signingOut || (!user && !logoutFailed)) return
    // Dọn ngay tại tab này. Chỉ báo các tab khác khi máy chủ đã kết thúc phiên.
    clear('logout', { broadcast: false, redirect: false })
    const request = new AbortController()
    signingOut = request
    callbacks.setLoggingOut(true)
    try {
      await logoutSession(request.signal)
    } catch (error) {
      if (request.signal.aborted) return
      if (!(error instanceof ApiError && error.status === 401)) {
        logoutFailed = true
        callbacks.setFailure('logout')
        return
      }
    } finally {
      if (signingOut === request) {
        signingOut = undefined
        callbacks.setLoggingOut(false)
      }
    }
    if (!request.signal.aborted) {
      sync?.send('LOGOUT')
      redirectToLogin?.()
    }
  }

  return {
    start, refreshMe, logout, suspendForHistory,
    setAuthenticatedUser: (account: AuthUser) => authenticate(account, true),
    clearSessionLocally: (reason: SessionEnd, broadcast = true) => clear(reason, { broadcast, redirect: false }),
  }
}
