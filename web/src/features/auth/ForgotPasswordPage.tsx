import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Mail } from 'lucide-react'
import { AuthLayout } from './AuthLayout'
import { forgotPassword } from './api'
import { emailError, normalizeEmail } from './credentials'
import { RecoveryAlert, RecoveryField } from './RecoveryFields'
import { useAuth } from './useAuth'
import { useRecoveryRequest } from './useRecoveryRequest'
import './login.css'

export function ForgotPasswordPage() {
  const { isCheckingSession, sessionCheckFailed } = useAuth()
  const [sent, setSent] = useState(false)
  const { busy, seconds, feedback, setFeedback, send } = useRecoveryRequest('forgot')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (seconds) return
    const email = normalizeEmail(String(new FormData(event.currentTarget).get('email') ?? ''))
    const issue = emailError(email)
    setSent(false)
    if (issue) {
      setFeedback({ errors: { email: [issue] } })
      return
    }
    void send(signal => forgotPassword({ email }, signal), () => setSent(true))
  }

  if (isCheckingSession && !sessionCheckFailed) return <p role="status">Đang kiểm tra phiên…</p>
  return (
    <AuthLayout>
      <form className="stack login-form recovery" method="post" noValidate onSubmit={submit}>
        <div className="login-title">
          <Mail size={36} />
          <h1 className="display">Quên mật khẩu</h1>
          <p className="muted">Nhập email bạn đã dùng để đăng ký tài khoản VELO7.</p>
        </div>
        <RecoveryAlert feedback={feedback} />
        <RecoveryField name="email" label="Email" errors={feedback.errors?.email} busy={busy} />
        {sent && (
          <div className="notice" role="status">
            Nếu địa chỉ email tồn tại trong hệ thống và đang hoạt động, chúng tôi đã gửi hướng dẫn đặt lại mật khẩu. Vui lòng kiểm tra hộp thư của bạn.
          </div>
        )}
        <button className="primary" type="submit" disabled={busy || seconds > 0} aria-busy={busy}>
          {busy ? 'Đang gửi…' : seconds ? 'Gửi lại sau ' + seconds + ' giây' : 'Gửi liên kết đặt lại mật khẩu'}
        </button>
        <div className="login-signup muted">
          Đã có mã? <Link className="link" to="/dat-lai-mat-khau">Nhập mã đặt lại mật khẩu</Link>
        </div>
        <Link className="link login-signup" to="/dang-nhap">Quay lại đăng nhập</Link>
      </form>
    </AuthLayout>
  )
}
