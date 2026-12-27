import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { loginTarget } from './loginRedirect'
import { takeOAuthTarget } from './oauth'
import { useAuth } from './useAuth'

export function OAuthCallback({ error }: { error: string | null }) {
  const { user, status, sessionCheckFailed, refreshMe } = useAuth()
  const navigate = useNavigate()
  const handled = useRef(false)
  const [checked, setChecked] = useState(false)

  useEffect(() => {
    if (error !== null) return
    let active = true
    // Chỉ gửi một lần trong StrictMode. Không dùng phiên cũ để quyết định trang đích.
    queueMicrotask(async () => {
      if (!active) return
      await refreshMe(true)
      if (active) setChecked(true)
    })
    return () => { active = false }
  }, [error, refreshMe])

  useEffect(() => {
    if (handled.current || (error === null && !checked)) return
    if (status === 'unknown' && !sessionCheckFailed) return
    handled.current = true
    const from = takeOAuthTarget()
    if (error === null && user && !sessionCheckFailed) {
      void navigate(loginTarget(user.vai_tro, from, ''), { replace: true })
      return
    }
    const oauthError = error ?? (status === 'locked' ? 'tai_khoan_bi_khoa' : 'xac_thuc_mxh_that_bai')
    const to = '/dang-nhap' + (from ? '?returnTo=' + encodeURIComponent(from) : '')
    void navigate(to, { replace: true, state: { oauthError } })
  }, [checked, error, navigate, sessionCheckFailed, status, user])

  return <main className="status-page"><p role="status">Đang xác nhận đăng nhập…</p></main>
}
