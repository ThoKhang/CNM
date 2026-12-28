import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { CircleCheck, KeyRound } from 'lucide-react'
import { AuthLayout } from './AuthLayout'
import { resetPassword } from './api'
import { readResetLink, resetPayload, validateReset } from './passwordRecovery'
import { RecoveryAlert, RecoveryField } from './RecoveryFields'
import { useAuth } from './useAuth'
import { useRecoveryRequest } from './useRecoveryRequest'
import './login.css'

function ResetForm() {
  const { isAuthenticated, clearSessionLocally } = useAuth()
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const [link] = useState(() => readResetLink(search, hash))
  const { busy, seconds, feedback, setFeedback, send } = useRecoveryRequest('reset')
  const { errors } = feedback

  useEffect(() => {
    // Chỉ giữ mã trong form hiện tại. Không chuyển mã vào returnTo hoặc lịch sử điều hướng.
    if (search || hash) void navigate(pathname, { replace: true })
  }, [pathname, search, hash, navigate])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (seconds || busy) return
    const form = new FormData(event.currentTarget)
    const payload = resetPayload(form)
    const invalid = validateReset(payload)
    if (form.has('email') && !payload.email) invalid.email = ['Vui lòng nhập email.']
    if (Object.keys(invalid).length) {
      setFeedback({ errors: invalid })
      return
    }
    void send(signal => resetPassword(payload, signal), () => {
      // SessionRoutes được dựng lại khi xóa phiên. Chỉ giữ cờ thành công qua lần chuyển này.
      void navigate(pathname, { replace: true, state: { passwordReset: true } })
      if (isAuthenticated) clearSessionLocally('expired', true)
    })
  }

  return (
    <form className="stack login-form recovery" method="post" noValidate onSubmit={submit}>
      <div className="login-title">
        <KeyRound size={36} />
        <h1 className="display">Đặt lại mật khẩu</h1>
        <p className="muted">Dùng mã trong email và chọn mật khẩu mới có ít nhất 8 ký tự.</p>
      </div>
      <RecoveryAlert feedback={feedback} />
      <RecoveryField name="token" label="Mã đặt lại mật khẩu" initial={link.token}
        errors={errors?.token} busy={busy} />
      {(link.email || errors?.email) && (
        <RecoveryField name="email" label="Email" initial={link.email} errors={errors?.email} busy={busy} />
      )}
      <RecoveryField name="mat_khau" label="Mật khẩu mới" errors={errors?.mat_khau} busy={busy} />
      <RecoveryField name="mat_khau_confirmation" label="Xác nhận mật khẩu mới"
        errors={errors?.mat_khau_confirmation} busy={busy} />
      <button type="submit" className="primary" disabled={busy || seconds > 0} aria-busy={busy}>
        {busy ? 'Đang lưu…' : seconds ? 'Thử lại sau ' + seconds + ' giây' : 'Đặt lại mật khẩu'}
      </button>
      {!feedback.invalidToken && (
        <Link className="link login-signup" to="/quen-mat-khau">Yêu cầu liên kết mới</Link>
      )}
    </form>
  )
}

export function ResetPasswordPage() {
  const { isCheckingSession, sessionCheckFailed } = useAuth()
  const { search, hash, state } = useLocation()
  const hasLink = !!(search || hash)
  const [entry, setEntry] = useState({ hasLink, version: 0 })
  // Dán liên kết #token mới vào cùng tab không tải lại trang. Bỏ cả form cũ,
  // nhưng giữ nguyên form khi router chỉ xóa mã khỏi URL hoặc cập nhật thời gian chờ.
  if (hasLink !== entry.hasLink) {
    setEntry({ hasLink, version: hasLink ? entry.version + 1 : entry.version })
  }
  if (isCheckingSession && !sessionCheckFailed) return <p role="status">Đang kiểm tra phiên…</p>
  return (
    <AuthLayout>
      {state?.passwordReset === true ? (
        <div className="stack login-form recovery">
          <div className="login-title" role="status">
            <CircleCheck size={38} />
            <h1 className="display">Đặt lại mật khẩu thành công</h1>
            <p className="muted">Bạn có thể đăng nhập bằng mật khẩu mới.</p>
          </div>
          <Link className="primary" to="/dang-nhap" replace>Đăng nhập ngay</Link>
        </div>
      ) : <ResetForm key={entry.version} />}
    </AuthLayout>
  )
}
