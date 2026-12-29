import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { ApiError, getSessionEpoch } from '../../lib/http'
import { AuthLayout } from './AuthLayout'
import { loginAccount } from './api'
import { loginTarget } from './loginRedirect'
import { OAuthButtons } from './OAuthButtons'
import { oauthMessage } from './oauth'
import { useAuth } from './useAuth'
import { useRetryAfter } from './useRetryAfter'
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
  const {
    user, isCheckingSession, sessionNotice, sessionMessage, setAuthenticatedUser, sessionCheckFailed, sessionRequestId,
  } = useAuth()
  const { pathname, state, search } = useLocation()
  const navigate = useNavigate()
  const admin = pathname.startsWith('/admin/')
  // Tham số URL không đủ để xác nhận tài khoản bị khóa.
  const reason = sessionNotice ?? (new URLSearchParams(search).get('reason') === 'expired' ? 'expired' : null)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [oauthError] = useState(() => typeof state?.oauthError === 'string' ? oauthMessage(state.oauthError) : null)
  const [error, setError] = useState<Feedback>({ message: oauthError ?? undefined })
  const { seconds, startCountdown } = useRetryAfter()
  const pending = useRef<AbortController | null>(null)

  useEffect(() => {
    // Lỗi OAuth chỉ hiển thị một lần, kể cả khi tải lại trang.
    if (typeof state?.oauthError === 'string') void navigate(pathname + search, { replace: true })
    else if (user && !oauthError) void navigate(loginTarget(user.vai_tro, state?.from, search), { replace: true })
  }, [user, navigate, pathname, search, state, oauthError])

  useEffect(() => () => pending.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || seconds) return
    const fields = new FormData(event.currentTarget)
    const request = new AbortController()
    const epoch = getSessionEpoch()
    pending.current = request
    setBusy(true)
    setError({})
    try {
      const account = await loginAccount({
        dinh_danh: String(fields.get('dinh_danh')).trim(),
        mat_khau: String(fields.get('mat_khau')),
      }, request.signal)
      if (!request.signal.aborted && epoch === getSessionEpoch()) setAuthenticatedUser(account)
    } catch (cause) {
      if (request.signal.aborted || (cause instanceof ApiError && cause.isCanceled)) return
      setError(feedbackFor(cause))
      if (cause instanceof ApiError && cause.status === 429) {
        startCountdown(cause.retryAfterSeconds)
      }
    } finally {
      pending.current = null
      if (!request.signal.aborted) setBusy(false)
    }
  }

  if (user && oauthError) {
    return (
      <main className="status-page">
        <h1>Đăng nhập mạng xã hội</h1>
        <p role="alert">{oauthError}</p>
        <Link className="primary" to="/" replace>Về trang chủ</Link>
      </main>
    )
  }
  if (user) return null
  if (isCheckingSession && !sessionCheckFailed) {
    return <main className="status-page"><p role="status">Đang kiểm tra phiên…</p></main>
  }
  return (
    <AuthLayout admin={admin}>
      <form className="stack login-form" onSubmit={submit}>
        <div className="login-title">
          <h1 className="display">{admin ? 'Đăng nhập quản trị' : 'Đăng nhập'}</h1>
          <p className="muted">{admin ? 'Dành cho quản trị viên VELO7.' : 'Chào mừng bạn trở lại VELO7.'}</p>
        </div>
        {reason === 'expired' && !error.message && (
          <div role="status" className="notice">Phiên đã hết hạn. Vui lòng đăng nhập lại.</div>
        )}
        {reason === 'locked' && !error.message && (
          <div role="alert" className="form-error">{sessionMessage ?? ApiError.lockedMessage}</div>
        )}
        {reason && sessionRequestId && !error.message && <small>Mã tra cứu: {sessionRequestId}</small>}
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
        <OAuthButtons disabled={busy} />
        {!admin && (
          <div className="login-signup muted">
            Chưa có tài khoản? <Link to="/dang-ky" className="link">Đăng ký ngay</Link>
          </div>
        )}
      </form>
    </AuthLayout>
  )
}
