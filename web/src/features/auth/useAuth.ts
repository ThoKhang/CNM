import { createContext, useContext } from 'react'
import type { AuthUser, SessionEnd, SessionStatus } from './types'

export function isActiveUser(user: AuthUser | null): user is AuthUser {
  return typeof user?.ma_nguoi_dung === 'string' && !!user.ma_nguoi_dung.trim() &&
    user.trang_thai_hoat_dong === true && (user.vai_tro === 'admin' || user.vai_tro === 'user')
}

type AuthValue = {
  user: AuthUser | null
  status: SessionStatus
  isCheckingSession: boolean
  sessionNotice: SessionEnd | null
  sessionMessage: string | null
  isAuthenticated: boolean
  isCurrentSession: () => boolean
  isAdmin: boolean
  isUser: boolean
  isLoggingOut: boolean
  sessionCheckFailed: boolean
  sessionRequestId: string | null
  refreshMe: (broadcast?: boolean) => Promise<void>
  setAuthenticatedUser: (user: AuthUser) => void
  logout: () => Promise<void>
  clearSessionLocally: (reason: SessionEnd, broadcast?: boolean) => void
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth cần được gọi bên trong AuthProvider.')
  return context
}
