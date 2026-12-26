import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { ApiError } from '../../lib/http'
import { AuthLayout } from './AuthLayout'
import { loginAccount } from './api'
import { loginTarget } from './loginRedirect'
import { useAuth } from './useAuth'
import './login.css'

type Feedback = {
  message?: string
  requestId?: string | null
  identifier?: string
  password?: string
}

function feedbackFor(error: unknown): Feedback {
  if (!(error instanceof ApiError)) return { message: 'Không thể đăng nhập. Vui lòng thử lại.' }
  const { message, requestId, errors, status } = error
  if (status === 422) {
    const identifier = errors.dinh_danh?.join(' ')
    const password = errors.mat_khau?.join(' ')
    if (identifier || password) return { identifier, password }
  }
  return { message, requestId }
}

export function LoginPage() {
  const { user, status, setAuthenticatedUser, sessionCheckFailed } = useAuth()
  const { pathname, state, search } = useLocation()
  const navigate = useNavigate()
  const admin = pathname.startsWith('/admin/')
  const reason = status === 'expired' || status === 'locked' ? status : new URLSearchParams(search).get('reason')
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<Feedback>({})
  const [seconds, setSeconds] = useState(0)
  const pending = useRef<AbortController | null>(null)
  const deadline = useRef(0)

  useEffect(() => {
    if (user) void navigate(loginTarget(user.vai_tro, state?.from, search), { replace: true })
  }, [user, navigate, search, state])

  useEffect(() => () => pending.current?.abort(), [])

  useEffect(() => {
    if (!seconds) return
    const timer = window.setTimeout(() => {
      setSeconds(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || seconds) return
    const fields = new FormData(event.currentTarget)
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    setError({})
    try {
      const account = await loginAccount({
        dinh_danh: String(fields.get('dinh_danh')).trim(),
        mat_khau: String(fields.get('mat_khau')),
      }, request.signal)
      if (!request.signal.aborted) setAuthenticatedUser(account)
    } catch (cause) {
      if (request.signal.aborted || (cause instanceof ApiError && cause.isCanceled)) return
      setError(feedbackFor(cause))
      if (cause instanceof ApiError && cause.status === 429) {
        const delay = cause.retryAfterSeconds ?? 60
        deadline.current = Date.now() + delay * 1000
        setSeconds(delay)
      }
    } finally {
      pending.current = null
      if (!request.signal.aborted) setBusy(false)
    }
  }

  if (user) return null
  if (status === 'unknown' && !sessionCheckFailed) {
    return <main className="status-page"><p role="status">Đang kiểm tra phiên…</p></main>
  }
  return (
    <AuthLayout admin={admin}>
      <form className="stack login-form" onSubmit={submit}>
        <div className="login-title">
          <h1 className="display">{admin ? 'Đăng nhập quản trị' : 'Đăng nhập'}</h1>
          <p className="muted">{admin ? 'Dành cho quản trị viên VELO7.' : 'Chào mừng bạn trở lại VELO7.'}</p>
        </div>
        {reason === 'expired' && <div role="status" className="notice">Phiên đã hết hạn. Vui lòng đăng nhập lại.</div>}
        {reason === 'locked' && <div role="alert" className="form-error">Tài khoản đã bị khóa. Vui lòng liên hệ hỗ trợ.</div>}
        {error.message && (
          <div role="alert" className="form-error">
            {error.message}
            {error.requestId && <div>Mã tra cứu: {error.requestId}</div>}
          </div>
        )}
        <div className="field">
          <label htmlFor="dinh_danh">Tên đăng nhập hoặc Email</label>
          <input id="dinh_danh" name="dinh_danh" autoComplete="username" type="text" required
            autoCapitalize="none" spellCheck={false} readOnly={busy}
            aria-invalid={!!error.identifier} aria-describedby={error.identifier ? 'identifier-error' : undefined} />
          {error.identifier && <span id="identifier-error" className="field-error" role="alert">{error.identifier}</span>}
        </div>
        <div className="field">
          <div className="row">
            <label htmlFor="mat_khau">Mật khẩu</label>
            <Link to="/quen-mat-khau" className="link">Quên mật khẩu?</Link>
          </div>
          <div className="password">
            <input id="mat_khau" name="mat_khau" autoComplete="current-password" type={visible ? 'text' : 'password'}
              required readOnly={busy} aria-invalid={!!error.password}
              aria-describedby={error.password ? 'password-error' : undefined} />
            <button className="icon-button" type="button" onClick={() => setVisible(!visible)}
              aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
              {visible ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
          {error.password && <span id="password-error" className="field-error" role="alert">{error.password}</span>}
        </div>
        <button className="primary" disabled={busy || seconds > 0} aria-busy={busy} type="submit">
          {busy ? 'Đang đăng nhập…' : seconds ? 'Thử lại sau ' + seconds + ' giây' : 'Đăng nhập'}
          {!busy && !seconds && <ArrowRight size={18} />}
        </button>
        {!admin && (
          <div className="login-signup muted">
            Chưa có tài khoản? <Link to="/dang-ky" className="link">Đăng ký</Link>
          </div>
        )}
      </form>
    </AuthLayout>
  )
}
