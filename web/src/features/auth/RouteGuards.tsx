import { Link, Navigate, Outlet, useLocation } from 'react-router'
import type { ReactNode } from 'react'
import { useAuth } from './AuthContext'
export function RequireAuth({ children }: { children?: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'unknown') return <p role="status">?ang ki?m tra phi?n?</p>
  const from = location.pathname + location.search
  if (status !== 'authenticated') return <Navigate replace to={'/dang-nhap?returnTo=' + encodeURIComponent(from)} state={{ from }} />
  return children ?? <Outlet />
}
export function RequireAdmin({ children }: { children?: ReactNode }) {
  const { isAuthenticated, isAdmin } = useAuth()
  if (isAuthenticated && !isAdmin) return <main className="status-page"><h1>403 ? Kh?ng c? quy?n truy c?p</h1><Link to="/">V? trang ch?</Link></main>
  return <RequireAuth>{children ?? <Outlet />}</RequireAuth>
}
