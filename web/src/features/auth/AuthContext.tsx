import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { ApiError, onSessionError } from '../../lib/http'
import { getMe, logoutSession } from './api'
import type { AuthStatus, AuthUser } from './types'
import { createSessionSync } from './sessionSync'
type Reason = 'guest' | 'expired' | 'locked'
type Context = {
  user: AuthUser | null; status: AuthStatus; isAuthenticated: boolean; isAdmin: boolean; isUser: boolean
  refreshMe: () => Promise<void>; setAuthenticatedUser: (user: AuthUser) => void
  logout: () => Promise<void>; clearSessionLocally: (reason: Reason) => void
}
const AuthContext = createContext<Context | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('unknown')
  const [failure, setFailure] = useState(false)
  const current = useRef<AuthStatus>('unknown')
  const controller = useRef<AbortController | null>(null)
  const generation = useRef(0)
  const sync = useRef<ReturnType<typeof createSessionSync> | null>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location)
  locationRef.current = location
  const clear = useCallback((reason: Reason, broadcast = true, redirect = true) => {
    generation.current++
    controller.current?.abort()
    current.current = reason
    setUser(null); setStatus(reason); setFailure(false)
    void queryClient.cancelQueries()
    queryClient.removeQueries()
    queryClient.getMutationCache().clear()
    if (broadcast) sync.current?.send('LOGOUT')
    const from = locationRef.current.pathname + locationRef.current.search
    if (redirect && !locationRef.current.pathname.endsWith('/dang-nhap')) {
      navigate('/dang-nhap?returnTo=' + encodeURIComponent(from), { replace: true, state: { from } })
    }
  }, [navigate, queryClient])
  const refreshMe = useCallback(async () => {
    controller.current?.abort()
    const abort = new AbortController()
    controller.current = abort
    const version = ++generation.current
    setFailure(false)
    try {
      const next = await getMe(abort.signal)
      if (abort.signal.aborted || version !== generation.current) return
      if (!next.trang_thai_hoat_dong) { clear('locked'); return }
      setUser(next); setStatus('authenticated'); current.current = 'authenticated'
    } catch (error) {
      if (abort.signal.aborted || version !== generation.current) return
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clear(error.status === 403 ? 'locked' : 'guest', false, false)
      } else setFailure(true)
    }
  }, [clear])
  useEffect(() => {
    sync.current = createSessionSync(event => {
      if (event.type === 'LOGOUT') clear('guest', false)
      else void refreshMe()
    })
    const unsubscribe = onSessionError(error => {
      if (current.current === 'authenticated' && (error.status === 401 || error.status === 403)) clear(error.status === 401 ? 'expired' : 'locked')
    })
    void refreshMe()
    return () => { generation.current++; controller.current?.abort(); unsubscribe(); sync.current?.close() }
  }, [clear, refreshMe])
  const setAuthenticatedUser = (next: AuthUser) => {
    if (!next.trang_thai_hoat_dong) { clear('locked'); return }
    generation.current++; controller.current?.abort()
    setUser(next); setStatus('authenticated'); current.current = 'authenticated'
    sync.current?.send('SESSION_UPDATED')
  }
  const logout = async () => {
    clear('guest')
    await logoutSession()
  }
  return <AuthContext.Provider value={{ user, status, isAuthenticated: status === 'authenticated', isAdmin: status === 'authenticated' && user?.vai_tro === 'admin', isUser: status === 'authenticated' && user?.vai_tro === 'user', refreshMe, setAuthenticatedUser, logout, clearSessionLocally: clear }}>
    {failure && <div role="alert">Kh?ng th? ki?m tra phi?n. <button onClick={() => void refreshMe()}>Th? l?i</button></div>}
    {children}
  </AuthContext.Provider>
}
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('Thi?u AuthProvider')
  return context
}
