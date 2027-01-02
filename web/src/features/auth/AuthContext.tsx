import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { ApiError, getSessionEpoch } from '../../lib/http'
import { loginRedirect } from './loginRedirect'
import { oauthResult } from './oauth'
import { createSessionManager, type Session, type SessionFailure } from './sessionManager'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'unknown', user: null })
  const [failure, setFailure] = useState<SessionFailure>(null)
  const [isLoggingOut, setLoggingOut] = useState(false)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef({ location, navigate })

  // useNavigate có thể thay đổi khi chuyển trang. Chỉ đăng ký phiên một lần.
  useEffect(() => {
    locationRef.current = { location, navigate }
  }, [location, navigate])

  const redirect = useCallback(() => {
    const { location, navigate } = locationRef.current
    if (location.pathname === '/dang-nhap' && !oauthResult(location)) return
    if (/^\/(?:admin\/dang-nhap|dat-lai-mat-khau|xac-minh-email|xac-thuc)\/?$/.test(location.pathname) ||
        oauthResult(location)) {
      void navigate('/dang-nhap', { replace: true })
      return
    }
    const { to, state } = loginRedirect(location)
    void navigate(to, { replace: true, state })
  }, [])

  const manager = useMemo(() => createSessionManager(queryClient, {
    setSession, setFailure, setLoggingOut,
  }), [queryClient])

  useEffect(() => manager.start(oauthResult(locationRef.current.location)?.error !== null, redirect), [manager, redirect])

  const { refreshMe, logout, setAuthenticatedUser, clearSessionLocally } = manager
  const { user, status } = session
  // Callback của cây React cũ vẫn giữ thế hệ đã khởi tạo thao tác.
  const epoch = getSessionEpoch()
  const isCurrentSession = useCallback(() => epoch === getSessionEpoch(), [epoch])
  const ended = status === 'expired' || status === 'locked'
  return (
    <AuthContext.Provider value={{
      user,
      status: status === 'expired' && session.silent ? 'guest' : status,
      isCheckingSession: status === 'unknown' || status === 'checking',
      isAuthenticated: status === 'authenticated',
      isAdmin: user?.vai_tro === 'admin',
      isUser: user?.vai_tro === 'user',
      isLoggingOut,
      sessionCheckFailed: failure === 'me',
      sessionRequestId: ended ? session.requestId ?? null : null,
      sessionNotice: ended && !session.silent ? status : null,
      sessionMessage: status === 'locked' ? session.message ?? ApiError.lockedMessage : null,
      isCurrentSession, refreshMe, logout,
      setAuthenticatedUser: account => {
        if (isCurrentSession()) setAuthenticatedUser(account)
      },
      clearSessionLocally: (reason, broadcast) => {
        if (isCurrentSession()) clearSessionLocally(reason, broadcast)
      },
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
