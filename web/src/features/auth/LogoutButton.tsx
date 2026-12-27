import { LogOut } from 'lucide-react'
import { useAuth } from './useAuth'

export function LogoutButton({ className }: { className?: string }) {
  const { logout, isLoggingOut } = useAuth()
  const label = isLoggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'
  return (
    <button type="button" className={className} aria-label={label} title={label}
      disabled={isLoggingOut} aria-busy={isLoggingOut} onClick={() => void logout()}>
      <LogOut size={18} aria-hidden="true" />
      <span>{label}</span>
    </button>
  )
}
