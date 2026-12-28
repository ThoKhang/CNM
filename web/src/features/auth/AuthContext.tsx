import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { abortSessionRequests, ApiError, http, setUnauthorizedHandler } from '../../lib/http'
import { getMe, logoutSession } from './api'
import { loginRedirect } from './loginRedirect'
import { oauthResult } from './oauth'
import { createSessionSync } from './sessionSync'
import type { AuthUser, SessionEnd } from './types'
import { AuthContext } from './useAuth'

type Session =
  | { status: 'unknown' | SessionEnd; user: null; requestId?: string | null }
  | { status: 'authenticated'; user: AuthUser }

type Runtime = {
  user: AuthUser | null
  me?: AbortController
  logout?: AbortController
  sync?: ReturnType<typeof createSessionSync>
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'unknown', user: null })
  const [failure, setFailure] = useState<'me' | 'logout' | null>(null)
  const [isLoggingOut, setLoggingOut] = useState(false)
  const runtime = useRef<Runtime>({ user: null })
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef({ location, navigate })

  // useNavigate có thể thay đổi khi chuyển trang. Chỉ đăng ký phiên một lần.
  useEffect(() => {
    locationRef.current = { location, navigate }
  }, [location, navigate])

  const discardPrivateData = useCallback(() => {
    const active = runtime.current
    active.me?.abort()
    active.logout?.abort()
    active.user = null
    abortSessionRequests()
    const privateQueries = {
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey[0] !== 'products' && queryKey[0] !== 'health',
    }
    void queryClient.cancelQueries(privateQueries)
    queryClient.removeQueries(privateQueries)
    queryClient.getMutationCache().clear()
  }, [queryClient])

  const clear = useCallback((reason: SessionEnd, broadcast = true, redirect = true, requestId?: string | null) => {
    discardPrivateData()
    setSession({ status: reason, user: null, requestId })
    setFailure(null)
    if (broadcast) runtime.current.sync?.send('LOGOUT')

    const { location, navigate } = locationRef.current
    if (redirect && !/^\/(admin\/)?dang-nhap\/?$/.test(location.pathname)) {
      const { to, state } = loginRedirect(location)
      void navigate(to, { replace: true, state })
    }
  }, [discardPrivateData])

  const authenticate = useCallback((user: AuthUser, broadcast: boolean) => {
    const active = runtime.current
    if (user.trang_thai_hoat_dong !== true) {
      clear('locked', broadcast || !!active.user, !!active.user)
      return
    }
    active.me?.abort()
    if (active.user && active.user.ma_nguoi_dung !== user.ma_nguoi_dung) discardPrivateData()
    active.user = user
    setSession({ status: 'authenticated', user })
    setFailure(null)
    if (broadcast) active.sync?.send('SESSION_UPDATED')
  }, [clear, discardPrivateData])

  const refreshMe = useCallback(async (broadcast = false, forbidden?: ApiError) => {
    const active = runtime.current
    active.me?.abort()
    const request = new AbortController()
    active.me = request
    try {
      const user = await getMe(request.signal)
      if (request.signal.aborted) return
      if (forbidden && (user.vai_tro !== 'admin' || user.ma_nguoi_dung !== active.user?.ma_nguoi_dung ||
          !user.trang_thai_hoat_dong)) {
        clear(user.trang_thai_hoat_dong ? 'expired' : 'locked', true, true, forbidden.requestId)
        return
      }
      authenticate(user, broadcast)
    } catch (error) {
      // Nếu interceptor đã kết thúc phiên, giữ nguyên trạng thái expired hoặc locked.
      if (request.signal.aborted) return
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clear(error.status === 403 ? 'locked' : 'guest', false, false)
      } else {
        setFailure('me')
      }
    } finally {
      if (active.me === request) active.me = undefined
    }
  }, [authenticate, clear])

  useEffect(() => {
    const active = runtime.current
    const sync = createSessionSync(event => {
      if (event.type === 'LOGOUT') {
        clear('guest', false)
      } else {
        // Cookie phiên có thể thuộc tài khoản khác. Ẩn dữ liệu cũ trước khi đọc lại.
        discardPrivateData()
        setSession({ status: 'unknown', user: null })
        setFailure(null)
        void refreshMe()
      }
    })
    active.sync = sync
    const unsubscribe = setUnauthorizedHandler(error => {
      if (active.user) clear(error.status === 401 ? 'expired' : 'locked', true, true, error.requestId)
    })
    // 403 của B02 có thể chỉ từ chối thao tác. Kiểm tra lại /me trước khi kết thúc phiên.
    const checkAdmin = http.interceptors.response.use(undefined, (error: unknown) => {
      if (error instanceof ApiError && error.status === 403 && active.user?.vai_tro === 'admin' &&
          /^\/admin\/nguoi-dung(\/|$)/.test(locationRef.current.location.pathname) &&
          /^\/api\/v1\/admin\/(users|orders)(\/|$)/.test(error.response?.config.url ?? '')) {
        void refreshMe(false, error)
      }
      throw error
    })
    // StrictMode có thể dọn effect đầu tiên ngay khi mount. Chỉ gửi GET cho lần còn hiệu lực.
    queueMicrotask(() => {
      if (active.sync !== sync) return
      // OAuthCallback tự xác nhận phiên thành công, tránh gửi hai GET /me khi tải trang.
      if (oauthResult(locationRef.current.location)?.error !== null) void refreshMe()
    })
    return () => {
      active.me?.abort()
      active.logout?.abort()
      unsubscribe()
      http.interceptors.response.eject(checkAdmin)
      sync.close()
      active.sync = undefined
    }
  }, [clear, discardPrivateData, refreshMe])

  const logout = useCallback(async () => {
    const active = runtime.current
    if (active.logout) return
    const request = new AbortController()
    active.logout = request
    setLoggingOut(true)
    try {
      await logoutSession(request.signal)
      if (!request.signal.aborted) clear('guest')
    } catch {
      if (!request.signal.aborted) setFailure('logout')
    } finally {
      if (active.logout === request) {
        active.logout = undefined
        setLoggingOut(false)
      }
    }
  }, [clear])

  const { user, status } = session
  return (
    <AuthContext.Provider value={{
      user,
      status,
      isAuthenticated: status === 'authenticated',
      isAdmin: user?.vai_tro === 'admin',
      isUser: user?.vai_tro === 'user',
      isLoggingOut,
      sessionCheckFailed: failure === 'me',
      sessionRequestId: session.status === 'authenticated' ? null : session.requestId ?? null,
      refreshMe,
      setAuthenticatedUser: user => authenticate(user, true),
      logout,
      // Trang gọi tự quyết định điều hướng sau khi xóa phiên cục bộ.
      clearSessionLocally: (reason, broadcast = true) => clear(reason, broadcast, false),
    }}>
      {failure && (
        <div role="alert">
          {failure === 'me' ? 'Không thể kiểm tra phiên.' : 'Chưa thể đăng xuất.'}{' '}
          <button className="link" disabled={isLoggingOut} onClick={() => void (failure === 'me' ? refreshMe() : logout())}>
            Thử lại
          </button>
        </div>
      )}
      {children}
    </AuthContext.Provider>
  )
}
