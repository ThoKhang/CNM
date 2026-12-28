import { UserRound } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { shopLoginLink } from './loginRedirect'
import { LogoutButton } from './LogoutButton'
import { useAuth } from './useAuth'

export function SessionLinks() {
  const { user, isCheckingSession, isAdmin } = useAuth()
  const location = useLocation()
  if (isCheckingSession) return null
  if (!user) {
    return <Link {...shopLoginLink(location)} className="login-link"><UserRound size={18} /> Đăng nhập</Link>
  }
  const name = user.ho_ten || user.ten_dang_nhap
  return (
    <>
      <Link to="/tai-khoan" className="account-link" title={name} aria-label={'Tài khoản của ' + name}>
        <UserRound size={18} /><span>{name}</span>
      </Link>
      {isAdmin && <Link to="/admin" className="admin-link">Quản trị</Link>}
      <LogoutButton className="logout-link" />
    </>
  )
}
