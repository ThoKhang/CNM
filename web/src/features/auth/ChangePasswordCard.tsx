import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'
import { ApiError } from '../../lib/http'
import { changeAccountPassword, type PasswordChange } from './api'
import { evaluateSignInMethods } from './oauth'
import { useAuth } from './useAuth'
import { useRetryAfter } from './useRetryAfter'

const fields = [
  ['mat_khau_hien_tai', 'Mật khẩu hiện tại'],
  ['mat_khau_moi', 'Mật khẩu mới'],
  ['mat_khau_moi_confirmation', 'Xác nhận mật khẩu mới'],
] as const

type Feedback = {
  message?: string
  requestId?: string | null
  errors?: Record<string, string[]>
  success?: boolean
}

export function ChangePasswordCard() {
  const { user, refreshMe } = useAuth()
  const [passwordSet, setPasswordSet] = useState(false)
  const firstPassword = user?.co_mat_khau === false
  const unknownPassword = !passwordSet && user?.co_mat_khau === undefined &&
    evaluateSignInMethods(user).linkedProviders.length > 0
  const [shown, setShown] = useState<Partial<Record<keyof PasswordChange, boolean>>>({})
  const [feedback, setFeedback] = useState<Feedback>({})
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const { seconds, startCountdown } = useRetryAfter()

  useEffect(() => () => pending.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || seconds) return
    const form = event.currentTarget
    const data = new FormData(form)
    const current = data.get('mat_khau_hien_tai')
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    setFeedback({})
    try {
      await changeAccountPassword({
        ...(!firstPassword && typeof current === 'string' && current ? { mat_khau_hien_tai: current } : {}),
        mat_khau_moi: String(data.get('mat_khau_moi')),
        mat_khau_moi_confirmation: String(data.get('mat_khau_moi_confirmation')),
      }, request.signal)
      if (request.signal.aborted) return
      form.reset()
      setShown({})
      setPasswordSet(true)
      setFeedback({ success: true, message: firstPassword ? 'Đã thiết lập mật khẩu.' : 'Đổi mật khẩu thành công.' })
      await refreshMe()
    } catch (error) {
      if (request.signal.aborted || (error instanceof ApiError && error.isCanceled)) return
      if (error instanceof ApiError) {
        if (error.status === 429) startCountdown(error.retryAfterSeconds)
        const fieldErrors = error.status === 422 && fields.some(([name]) =>
          !(firstPassword && name === 'mat_khau_hien_tai') && error.errors[name]?.length)
        setFeedback(fieldErrors ? { errors: error.errors } : { message: error.message, requestId: error.requestId })
      } else {
        setFeedback({ message: 'Không thể cập nhật mật khẩu. Vui lòng thử lại.' })
      }
    } finally {
      pending.current = null
      if (!request.signal.aborted) setBusy(false)
    }
  }

  return (
    <form className="panel change-password" method="post" onSubmit={submit} aria-labelledby="password-title">
      <div>
        <h3 id="password-title"><LockKeyhole size={20} /> {firstPassword ? 'Thiết lập mật khẩu' : 'Đổi mật khẩu'}</h3>
        <p className="muted">
          {firstPassword && 'Tạo mật khẩu lần đầu để có thể đăng nhập bằng email hoặc tên đăng nhập. '}
          {unknownPassword && 'Nếu chưa từng đặt mật khẩu, bạn có thể để trống ô mật khẩu hiện tại. '}
          Mật khẩu mới cần ít nhất 8 ký tự.
        </p>
      </div>
      {fields.map(([name, label]) => {
        const isCurrent = name === 'mat_khau_hien_tai'
        if (firstPassword && isCurrent) return null
        const error = feedback.errors?.[name]?.join(' ')
        return (
          <div className="field" key={name}>
            <label htmlFor={name}>{label}</label>
            <div className="password">
              <input
                id={name}
                name={name}
                type={shown[name] ? 'text' : 'password'}
                autoComplete={isCurrent ? 'current-password' : 'new-password'}
                required={!isCurrent || !unknownPassword}
                readOnly={busy}
                aria-invalid={!!error}
                aria-describedby={error ? name + '-error' : undefined}
              />
              <button type="button" className="icon-button"
                aria-label={(shown[name] ? 'Ẩn ' : 'Hiện ') + label.toLowerCase()}
                onClick={() => setShown(prev => ({ ...prev, [name]: !prev[name] }))}>
                {shown[name] ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {error && <span role="alert" className="field-error" id={name + '-error'}>{error}</span>}
          </div>
        )
      })}
      {feedback.message && (
        <div role={feedback.success ? 'status' : 'alert'} className={feedback.success ? 'notice' : 'form-error'}>
          {feedback.message}
          {feedback.requestId && <div>Mã tra cứu: {feedback.requestId}</div>}
        </div>
      )}
      <button type="submit" disabled={busy || seconds > 0} aria-busy={busy} className="primary end">
        {busy ? 'Đang lưu…' : seconds ? 'Thử lại sau ' + seconds + ' giây' :
          firstPassword ? 'Thiết lập mật khẩu' : 'Cập nhật mật khẩu'}
      </button>
    </form>
  )
}
