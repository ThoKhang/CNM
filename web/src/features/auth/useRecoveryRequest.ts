import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { ApiError } from '../../lib/http'
import { recoveryError, type RecoveryFeedback } from './passwordRecovery'
import { useRetryAfter } from './useRetryAfter'

export function useRecoveryRequest(action: 'forgot' | 'reset') {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const { seconds, startCountdown } = useRetryAfter(typeof state?.retryAt === 'number' ? state.retryAt : 0)
  const pending = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<RecoveryFeedback>({})

  useEffect(() => () => pending.current?.abort(), [])

  function wait(delay: number | null) {
    const retryAt = startCountdown(delay)
    // Lịch sử chỉ giữ thời điểm mở khóa, kể cả khi tải lại trang.
    void navigate(pathname, { replace: true, state: { retryAt } })
  }

  async function send(request: (signal: AbortSignal) => Promise<void>, onSuccess: () => void) {
    if (seconds || (action === 'reset' && pending.current)) return
    pending.current?.abort()
    const controller = new AbortController()
    pending.current = controller
    setBusy(true)
    setFeedback({})
    try {
      await request(controller.signal)
      if (controller.signal.aborted) return
      if (action === 'forgot') wait(null)
      onSuccess()
    } catch (error) {
      if (controller.signal.aborted || (error instanceof ApiError && error.isCanceled)) return
      if (error instanceof ApiError) {
        if (error.status === 429) wait(error.retryAfterSeconds)
        setFeedback(recoveryError(action, error))
      } else {
        setFeedback({ message: 'Không thể xử lý yêu cầu. Vui lòng thử lại.' })
      }
    } finally {
      if (pending.current === controller && !controller.signal.aborted) {
        pending.current = null
        setBusy(false)
      }
    }
  }

  return { busy, seconds, feedback, setFeedback, send }
}
