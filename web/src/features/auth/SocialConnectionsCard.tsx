import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { CircleCheck, Link2, TriangleAlert } from 'lucide-react'
import { ApiError } from '../../lib/http'
import { startSocialLink, unlinkSocialProvider } from './api'
import { evaluateSignInMethods } from './oauth'
import { ProviderIcon } from './OAuthButtons'
import type { AuthUser, SocialProvider } from './types'
import { useAuth } from './useAuth'

const providers = ['google', 'facebook'] as const
const names = { google: 'Google', facebook: 'Facebook' }
type Prompt = { provider: SocialProvider; action: 'unlink' | 'password' }
type Feedback = { success?: boolean; message: string; requestId?: string | null }

export function SocialConnectionsCard() {
  const { user, refreshMe, sessionCheckFailed } = useAuth()
  const { state, pathname, search } = useLocation()
  const navigate = useNavigate()
  const [feedback, setFeedback] = useState<Feedback | null>(() => state?.socialLink ?? null)
  const [prompt, setPrompt] = useState<Prompt | null>(null)
  const [busy, setBusy] = useState<SocialProvider | null>(null)
  const pending = useRef<AbortController | null>(null)
  const card = useRef<HTMLDivElement>(null)
  // UserResource cũ có thể thiếu co_mat_khau. Tôn trọng quyết định 409 đến khi hồ sơ được cập nhật.
  const [blocked, setBlocked] = useState<{ user: AuthUser; provider: SocialProvider } | null>(null)
  const { linkedProviders, isLastSignInMethod } = evaluateSignInMethods(user)

  useEffect(() => () => pending.current?.abort(), [])
  useEffect(() => {
    if (!state?.socialLink) return
    // SessionRoutes cuộn về đầu trang khi đổi đường dẫn. Đưa kết quả vào tầm nhìn sau đó.
    const frame = window.requestAnimationFrame(() => {
      card.current?.scrollIntoView({ block: 'center' })
      void navigate(pathname + search, { replace: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [navigate, pathname, search, state])

  function protectedMethod(provider: SocialProvider) {
    return isLastSignInMethod(provider) || (blocked?.user === user && blocked?.provider === provider)
  }

  async function perform(provider: SocialProvider, action: 'link' | 'unlink', currentPassword?: string) {
    if (!user || pending.current || sessionCheckFailed) return
    const linked = linkedProviders.includes(provider)
    if (action === 'unlink' && (!linked || protectedMethod(provider) ||
        prompt?.action !== 'unlink' || prompt.provider !== provider)) return
    if (action === 'link' && linked) return
    const controller = new AbortController()
    pending.current = controller
    setBusy(provider)
    setFeedback(null)
    let redirecting = false
    try {
      if (action === 'link') {
        await startSocialLink(provider, controller.signal, { userId: user.ma_nguoi_dung, currentPassword })
        redirecting = true
        return
      }
      await unlinkSocialProvider(provider, controller.signal)
      if (controller.signal.aborted) return
      setPrompt(null)
      await refreshMe(true)
      if (!controller.signal.aborted) setFeedback({ success: true, message: 'Đã gỡ liên kết ' + names[provider] + '.' })
    } catch (error) {
      if (controller.signal.aborted || (error instanceof ApiError && error.isCanceled)) return
      if (!(error instanceof ApiError)) {
        setFeedback({ message: 'Không thể cập nhật liên kết. Vui lòng tải lại hồ sơ và thử lại.' })
        return
      }
      const { code, errors, requestId, status } = error
      if (action === 'link' && status === 422 && errors.mat_khau_hien_tai?.length) {
        setPrompt({ provider, action: 'password' })
        if (currentPassword || requestId) {
          setFeedback({
            message: currentPassword ? errors.mat_khau_hien_tai.join(' ') : 'Cần xác nhận mật khẩu hiện tại.',
            requestId,
          })
        }
        return
      }
      setPrompt(null)
      if (action === 'unlink' && status === 409 && code === 'KHONG_THE_GO_PHUONG_THUC_CUOI') {
        setBlocked({ user, provider })
        setFeedback({ message: 'Không thể gỡ phương thức đăng nhập cuối cùng.', requestId })
        return
      }
      const detail = status === 422 && Object.values(errors).flat().join(' ')
      setFeedback({ message: detail || error.message, requestId })
    } finally {
      if (!redirecting && !controller.signal.aborted) {
        pending.current = null
        setBusy(null)
      }
    }
  }

  function confirmPassword(event: FormEvent<HTMLFormElement>, provider: SocialProvider) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('mat_khau_hien_tai'))
    event.currentTarget.reset()
    void perform(provider, 'link', password)
  }

  function cancel() {
    setPrompt(null)
    setFeedback(null)
  }

  return (
    <div className="panel social-connections" ref={card} role="region" aria-labelledby="connections-title">
      <div>
        <h3 id="connections-title"><Link2 size={20} /> Tài khoản liên kết</h3>
        <p className="muted">Quản lý cách bạn đăng nhập vào VELO7 bằng Google và Facebook.</p>
      </div>
      {feedback && !sessionCheckFailed && (
        <div role={feedback.success ? 'status' : 'alert'} className={feedback.success ? 'notice' : 'form-error'}>
          {feedback.message}
          {feedback.requestId && <div>Mã tra cứu: {feedback.requestId}</div>}
        </div>
      )}
      {providers.map(provider => {
        const name = names[provider]
        const linked = linkedProviders.includes(provider)
        const last = linked && protectedMethod(provider)
        const open = prompt?.provider === provider
        const processing = busy === provider
        return (
          <div key={provider} className="social-provider" role="group" aria-label={name}>
            <div className="row">
              <div className="social-identity">
                <span className="social-icon"><ProviderIcon provider={provider} /></span>
                <div>
                  <strong>{name}</strong>
                  <span className="muted">
                    {linked && <CircleCheck size={14} />}{linked ? 'Đã liên kết' : 'Chưa liên kết'}
                  </span>
                </div>
              </div>
              <button type="button" className="secondary" disabled={!!busy || !!prompt || last || sessionCheckFailed}
                aria-busy={processing} aria-describedby={last ? 'last-method' : undefined}
                onClick={() => {
                  if (linked) {
                    setFeedback(null)
                    setPrompt({ provider, action: 'unlink' })
                  } else {
                    void perform(provider, 'link')
                  }
                }}>
                {processing ? 'Đang xử lý…' : linked ? 'Gỡ liên kết' : 'Liên kết ' + name}
              </button>
            </div>
            {last && (
              <div id="last-method" className="social-warning" role="alert">
                <TriangleAlert size={19} />
                <p>Đây là phương thức đăng nhập duy nhất của tài khoản. Vui lòng thiết lập mật khẩu ở mục Đổi mật khẩu phía trên trước khi gỡ liên kết.</p>
              </div>
            )}
            {open && prompt.action === 'unlink' && linked && !last && (
              <div className="social-confirm">
                <p>Sau khi gỡ liên kết, bạn sẽ không thể đăng nhập vào tài khoản này bằng {name} nữa.</p>
                <div className="actions">
                  <button type="button" className="primary" disabled={!!busy}
                    onClick={() => void perform(provider, 'unlink')}>Xác nhận gỡ liên kết</button>
                  <button type="button" className="secondary" disabled={!!busy} onClick={cancel}>Hủy</button>
                </div>
              </div>
            )}
            {open && prompt.action === 'password' && !linked && (
              <form className="social-confirm" method="post" onSubmit={event => confirmPassword(event, provider)}>
                <label className="field">
                  Mật khẩu hiện tại để liên kết {name}
                  <input type="password" name="mat_khau_hien_tai" autoComplete="current-password" required readOnly={!!busy} />
                </label>
                <div className="actions">
                  <button type="submit" className="primary" disabled={!!busy}>Tiếp tục với {name}</button>
                  <button type="button" className="secondary" disabled={!!busy} onClick={cancel}>Hủy</button>
                </div>
              </form>
            )}
          </div>
        )
      })}
    </div>
  )
}
