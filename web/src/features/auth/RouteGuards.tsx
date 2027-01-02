import type { ReactNode } from 'react'
import { Link, Navigate, Outlet, useLocation } from 'react-router'
import { loginRedirect } from './loginRedirect'
import { isActiveUser, useAuth } from './useAuth'

type Props = { children?: ReactNode }

export function GuestOnlyRoute({ children }: Props) {
  const { status, user, isAdmin, isCheckingSession, sessionCheckFailed } = useAuth()
  if (isCheckingSession && !sessionCheckFailed) return <p role="status">Đang kiểm tra phiên…</p>
  if (status === 'authenticated' && isActiveUser(user)) return <Navigate replace to={isAdmin ? '/admin' : '/'} />
  return children ?? <Outlet />
}

export function RequireAuth({ children }: Props) {
  const { status, user, isCheckingSession, isLoggingOut } = useAuth()
  const location = useLocation()
  if (isCheckingSession) return <p role="status">Đang kiểm tra phiên…</p>
  if (isLoggingOut || status !== 'authenticated' || !isActiveUser(user)) {
    return <Navigate replace {...loginRedirect(location)} />
  }
  return children ?? <Outlet />
}

export function RequireAdmin({ children }: Props) {
  const { status, user } = useAuth()
  if (status === 'authenticated' && isActiveUser(user) && user.vai_tro !== 'admin') {
    return (
      <main className="status-page">
        <h1>403 — Không có quyền truy cập</h1>
        <p>Tài khoản của bạn không có quyền truy cập khu vực quản trị.</p>
        <Link className="primary" to="/">Về trang chủ</Link>
      </main>
    )
  }
  return <RequireAuth>{children}</RequireAuth>
}
