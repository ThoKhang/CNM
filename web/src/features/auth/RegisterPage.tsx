import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { ApiError } from '../../lib/http'
import { AuthLayout } from './AuthLayout'
import { registerAccount } from './api'
import {
  normalizeRegistration, usernameError, validateRegistration, verificationPath, type RegistrationErrors,
} from './registration'
import { retryDeadline } from './retryAfter'
import { useRetryAfter } from './useRetryAfter'
import './login.css'

const fields = [
  ['ho_ten', 'Họ và tên', 'text', 'name'],
  ['ten_dang_nhap', 'Tên đăng nhập', 'text', 'username'],
  ['email', 'Email', 'email', 'email'],
  ['so_dien_thoai', 'Số điện thoại', 'tel', 'tel'],
  ['mat_khau', 'Mật khẩu', 'password', 'new-password'],
  ['mat_khau_confirmation', 'Xác nhận mật khẩu', 'password', 'new-password'],
] as const

export function RegisterPage() {
  const navigate = useNavigate()
  const { seconds, startCountdown } = useRetryAfter()
  const pending = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [shown, setShown] = useState<Record<string, boolean>>({})
  const [errors, setErrors] = useState<RegistrationErrors>({})
  const [error, setError] = useState<{ message: string; requestId?: string | null }>()

  useEffect(() => () => pending.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (seconds) return
    pending.current?.abort()
    const form = new FormData(event.currentTarget)
    const payload = normalizeRegistration({
      ho_ten: String(form.get('ho_ten')),
      ten_dang_nhap: String(form.get('ten_dang_nhap')),
      email: String(form.get('email')),
      so_dien_thoai: String(form.get('so_dien_thoai')),
      mat_khau: String(form.get('mat_khau')),
      mat_khau_confirmation: String(form.get('mat_khau_confirmation')),
    })
    const invalid = validateRegistration(payload)
    setErrors(invalid)
    setError(undefined)
    if (Object.keys(invalid).length) {
      setBusy(false)
      return
    }
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    try {
      await registerAccount(payload, request.signal)
      if (request.signal.aborted) return
      void navigate(verificationPath(payload.email), {
        replace: true,
        state: { email: payload.email, resendAt: retryDeadline(Date.now()) },
      })
    } catch (cause) {
      if (request.signal.aborted || (cause instanceof ApiError && cause.isCanceled)) return
      if (cause instanceof ApiError) {
        if (cause.status === 429) startCountdown(cause.retryAfterSeconds)
        if (cause.status === 422 && fields.some(([name]) => cause.errors[name]?.length)) {
          setErrors(cause.errors)
        } else {
          setError({ message: cause.message, requestId: cause.requestId })
        }
      } else {
        setError({ message: 'Không thể đăng ký. Vui lòng thử lại.' })
      }
    } finally {
      if (pending.current === request) {
        pending.current = null
        setBusy(false)
      }
    }
  }

  return (
    <AuthLayout signup>
      <form className="stack login-form register-form" method="post" noValidate onSubmit={submit}>
        <div className="login-title">
          <h1 className="display">Tạo tài khoản</h1>
          <p className="muted">Lưu xe yêu thích và theo dõi đơn hàng tại VELO7.</p>
        </div>
        {error && (
          <div role="alert" className="form-error">
            {error.message}
            {error.requestId && <div>Mã tra cứu: {error.requestId}</div>}
          </div>
        )}
        <div className="register-fields">
          {fields.map(([name, label, type, autoComplete]) => {
            const password = type === 'password'
            const optional = name === 'so_dien_thoai'
            const issue = errors[name]?.join(' ')
            const input = (
              <input id={name} name={name} type={password && shown[name] ? 'text' : type}
                autoComplete={autoComplete} autoCapitalize={name === 'ho_ten' ? 'words' : 'none'}
                required={!optional} readOnly={busy} maxLength={name === 'ho_ten' ? 150 : undefined}
                placeholder={name === 'mat_khau' ? 'Ít nhất 8 ký tự' : undefined}
                aria-invalid={!!issue} aria-describedby={issue ? name + '-error' : undefined}
                onChange={event => {
                  const warning = name === 'ten_dang_nhap' && usernameError(event.target.value)
                  if (issue || warning) setErrors(prev => ({ ...prev, [name]: warning ? [warning] : undefined }))
                }} />
            )
            return (
              <div key={name} className="field">
                <label htmlFor={name}>{label}{optional && <span className="muted"> (tùy chọn)</span>}</label>
                {password ? (
                  <div className="password">
                    {input}
                    <button type="button" className="icon-button"
                      onClick={() => setShown(prev => ({ ...prev, [name]: !prev[name] }))}
                      aria-label={(shown[name] ? 'Ẩn ' : 'Hiện ') + label.toLowerCase()}>
                      {shown[name] ? <EyeOff size={19} /> : <Eye size={19} />}
                    </button>
                  </div>
                ) : input}
                {issue && <span className="field-error" id={name + '-error'} role="alert">{issue}</span>}
              </div>
            )
          })}
        </div>
        <button type="submit" className="primary" disabled={busy || seconds > 0} aria-busy={busy}>
          {busy ? 'Đang đăng ký…' : seconds ? 'Thử lại sau ' + seconds + ' giây' : 'Đăng ký'}
          {!busy && !seconds && <ArrowRight size={18} />}
        </button>
        <div className="login-signup muted">
          Đã có tài khoản? <Link className="link" to="/dang-nhap">Đăng nhập</Link>
        </div>
      </form>
    </AuthLayout>
  )
}
