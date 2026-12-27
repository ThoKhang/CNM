import { createContext, useContext } from 'react'
import type { AuthStatus, AuthUser, SessionEnd } from './types'

type AuthValue = {
  user: AuthUser | null
  status: AuthStatus
  isAuthenticated: boolean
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
