import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CircleCheck, MailCheck } from 'lucide-react'
import { ApiError } from '../../lib/http'
import { AuthLayout } from './AuthLayout'
import { resendVerificationEmail, verifyEmailToken } from './api'
import { verificationContext, verificationFailure } from './registration'
import { useAuth } from './useAuth'
import { useRetryAfter } from './useRetryAfter'
import './login.css'

type Feedback =
  | { status: 'idle' | 'pending' | 'success' }
  | { status: 'error'; message: string; requestId?: string | null }

function Failure({ result }: { result: Feedback }) {
  if (result.status !== 'error') return null
  return (
    <div role="alert" className="form-error">
      {result.message}
      {result.requestId && <div>Mã tra cứu: {result.requestId}</div>}
    </div>
  )
}

function ResendForm({ email, resendAt }: { email: string; resendAt: number }) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { seconds, startCountdown } = useRetryAfter(resendAt)
  const [result, setResult] = useState<Feedback>({ status: 'idle' })
  const request = useRef<AbortController | null>(null)
  const busy = result.status === 'pending'
  useEffect(() => () => request.current?.abort(), [])

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (seconds || request.current) return
    const address = String(new FormData(event.currentTarget).get('email')).trim().toLowerCase()
    function waitToResend(delay: number | null) {
      // Giữ mốc chờ khi tải lại trang mà không đưa mã xác minh vào lịch sử.
      const state = { email: address, resendAt: startCountdown(delay) }
      void navigate({ pathname, search }, { replace: true, state })
    }
    const controller = new AbortController()
    request.current = controller
    setResult({ status: 'pending' })
    try {
      await resendVerificationEmail({ email: address }, controller.signal)
      if (controller.signal.aborted) return
      waitToResend(null)
      setResult({ status: 'success' })
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError) {
        if (error.status === 429) waitToResend(error.retryAfterSeconds)
        setResult({ status: 'error', message: error.errors.email?.join(' ') || error.message, requestId: error.requestId })
      } else {
        setResult({ status: 'error', message: 'Không thể gửi email. Vui lòng thử lại.' })
      }
    } finally {
      request.current = null
    }
  }

  return (
    <form className="stack" method="post" onSubmit={resend}>
      <div className="field">
        <label htmlFor="email">Email</label>
        <input type="email" name="email" id="email" defaultValue={email} autoComplete="email"
          readOnly={busy} required />
      </div>
      <Failure result={result} />
      {result.status === 'success' && (
        <div role="status" className="notice">Nếu tài khoản cần xác thực, bạn sẽ nhận được email hướng dẫn.</div>
      )}
      <button className="primary" type="submit" disabled={busy || seconds > 0} aria-busy={busy}>
        {busy ? 'Đang gửi…' : seconds ? 'Gửi lại sau ' + seconds + 's...' : 'Gửi lại email xác thực'}
      </button>
    </form>
  )
}

function Verification({ token, email, resendAt }: ReturnType<typeof verificationContext>) {
  const { user, refreshMe } = useAuth()
  const { pathname, search, state } = useLocation()
  const navigate = useNavigate()
  const { seconds, startCountdown } = useRetryAfter()
  const [result, setResult] = useState<Feedback>({ status: token ? 'pending' : 'idle' })
  const pending = useRef<AbortController | null>(null)
  const busy = result.status === 'pending'
  const verified = result.status === 'success'

  useEffect(() => () => pending.current?.abort(), [])

  async function verify(value: string) {
    if (!value) {
      setResult({ status: 'error', message: 'Vui lòng nhập mã xác minh.' })
      return
    }
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    setResult({ status: 'pending' })
    try {
      await verifyEmailToken({ token: value }, controller.signal)
      if (controller.signal.aborted) return
      setResult({ status: 'success' })
      if (user) await refreshMe()
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError) {
        if (error.status === 429) startCountdown(error.retryAfterSeconds)
        setResult({
          status: 'error', message: verificationFailure(error.status, error.message), requestId: error.requestId,
        })
      } else {
        setResult({ status: 'error', message: 'Không thể xác minh email. Vui lòng thử lại.' })
      }
    } finally {
      if (pending.current === controller) pending.current = null
    }
  }

  const verifyLink = useEffectEvent((value: string) => {
    const params = new URLSearchParams(search)
    params.delete('token')
    void navigate({ pathname, search: params.toString() }, { replace: true, state })
    void verify(value)
  })

  useEffect(() => {
    if (!token) return
    // Chỉ lần mount còn hiệu lực trong StrictMode mới được dùng mã một lần.
    let active = true
    queueMicrotask(() => {
      if (active) verifyLink(token)
    })
    return () => { active = false }
  }, [token])

  function submitToken(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || seconds) return
    const value = String(new FormData(event.currentTarget).get('token')).trim()
    event.currentTarget.reset()
    void verify(value)
  }

  return (
    <AuthLayout>
      <div className="stack login-form verification">
        <div className="login-title">
          {verified ? <CircleCheck size={38} /> : <MailCheck size={38} />}
          <h1 className="display">Xác minh email</h1>
          {result.status === 'idle' && (
            <p className="muted">Mở liên kết trong email VELO7 gửi đến {email ? <strong>{email}</strong> : 'bạn'}.
              Nếu chưa thấy thư, hãy kiểm tra mục thư rác.</p>
          )}
        </div>
        {busy && <p role="status">Đang xác minh email...</p>}
        <Failure result={result} />
        {verified && <p role="status" className="notice">Xác minh email thành công.</p>}
        {verified && <Link replace className="primary" to={user ? '/' : '/dang-nhap'}>
          {user ? 'Về trang chủ' : 'Đăng nhập'}
        </Link>}
        <ResendForm email={email} resendAt={resendAt} />
        {!verified && (
          <details>
            <summary className="link">Nhập mã xác minh thủ công</summary>
            <form className="stack" method="post" onSubmit={submitToken}>
              <div className="field">
                <label htmlFor="token">Mã xác minh</label>
                <input id="token" name="token" required autoComplete="off" spellCheck={false}
                  autoCapitalize="none" readOnly={busy} placeholder="Dán mã từ email" />
              </div>
              <button type="submit" className="secondary" disabled={busy || seconds > 0}>
                {seconds ? 'Thử lại sau ' + seconds + ' giây' : 'Xác minh mã'}
              </button>
            </form>
          </details>
        )}
        {!verified && !user && <Link className="link login-signup" to="/dang-nhap">Quay lại đăng nhập</Link>}
      </div>
    </AuthLayout>
  )
}

export function VerifyEmailPage() {
  const { isCheckingSession, sessionCheckFailed, user } = useAuth()
  const context = verificationContext(useLocation(), user?.email)
  // AuthProvider có thể hủy các request và dựng lại cây route khi /me hoàn tất.
  if (isCheckingSession && !sessionCheckFailed) {
    return <main className="status-page"><p role="status">{context.token ? 'Đang xác minh email...' : 'Đang kiểm tra phiên…'}</p></main>
  }
  return <Verification {...context} />
}
