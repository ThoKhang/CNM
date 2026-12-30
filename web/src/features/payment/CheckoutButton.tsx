import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link } from 'react-router'
import { CreditCard, Loader2, RotateCcw, ShieldCheck } from 'lucide-react'
import { paymentKey, readPrivate, savePrivate } from '../auth/privateStorage'
import { useAuth } from '../auth/useAuth'
import { paymentApi } from './api.ts'
import { checkoutFailure } from './errors.ts'
import { deriveCustomerView, isTrustedCheckoutUrl, newRequestKey, orderDetailPath, payButtonLabel, sendUntilReady, type CustomerView } from './status.ts'
import { ApiError, isStripeNotReady, type OrderPayments } from './types.ts'
import { ErrorNotice, Notice } from './ui.tsx'

const KEY_TTL_MS = 24 * 3600_000

// Chỉ dùng lại khóa chống lặp sau khi xác nhận đúng người đặt đơn.
function readPendingKey(code: string, ownerUserId?: string) {
  const saved = readPrivate<{ key: string; at: number }>(paymentKey(code), ownerUserId)
  if (!saved || typeof saved.key !== 'string' || !Number.isFinite(saved.at)) return null
  if (ownerUserId && Date.now() - saved.at > KEY_TTL_MS) {
    savePrivate(paymentKey(code), ownerUserId, null)
    return null
  }
  return saved.key
}

type Props = {
  orderCode: string
  view: CustomerView
  /** Đọc lại trạng thái từ BE. Trả undefined khi không đọc được, lúc đó không mở phiên. */
  refresh: () => Promise<OrderPayments | undefined>
  /** Chưa rõ kết quả (202, mất mạng, 5xx lạ): trang cha đọc lại ngay rồi theo dõi có giới hạn. */
  onPending?: () => Promise<unknown>
  /** Gọi khi đã có phiên, ngay trước khi chuyển sang Stripe, để tab khác đọc lại. */
  onReady?: () => void
}

/**
 * FE-DQ-1: chỉ nhận URL phiên từ BE, không thu dữ liệu thẻ trong React.
 * Chặn bấm lặp bằng cờ đồng bộ (ref) cộng trạng thái disabled.
 */
export function CheckoutButton({ orderCode, view, refresh, onPending, onReady }: Props) {
  const { user, isCurrentSession } = useAuth()
  const owner = user?.ma_nguoi_dung
  const busy = useRef(false)
  const mounted = useRef(true)
  /** Khóa đang gửi có lần gửi trước chưa rõ kết quả, hoặc BE đã nhận bằng 202. */
  const known = useRef(false)
  const [working, setWorking] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  /** Hết lượt gửi lại mà BE vẫn trả 202 `dang_tao`. */
  const [waiting, setWaiting] = useState(false)
  const [hasPendingKey, setHasPendingKey] = useState(() => readPendingKey(orderCode, owner) !== null)
  const mutation = useMutation({
    mutationFn: (key: string) => sendUntilReady(async () => {
      const result = await paymentApi.createCheckoutSession(orderCode, key)
      if (result.http === 202) known.current = true
      return result
    }, {
      wait: ms => new Promise(resolve => setTimeout(resolve, ms)),
      alive: () => mounted.current,
    }),
  })

  useEffect(() => {
    mounted.current = true
    // Bấm Back từ Stripe: trình duyệt có thể dựng lại nguyên trang cũ (bfcache) với nút còn khóa.
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      setRedirecting(false)
      void refresh()
    }
    // Tab khác vừa nhận được phản hồi hoặc vừa gửi: đọc lại khóa chờ dùng chung.
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === paymentKey(orderCode)) setHasPendingKey(readPendingKey(orderCode, owner) !== null)
    }
    window.addEventListener('pageshow', onShow)
    window.addEventListener('storage', onStorage)
    return () => {
      mounted.current = false
      window.removeEventListener('pageshow', onShow)
      window.removeEventListener('storage', onStorage)
    }
  }, [refresh, orderCode, owner])

  const go = (url: string | null | undefined) => {
    if (!isTrustedCheckoutUrl(url, paymentApi.mode === 'mock', window.location.origin)) {
      setMessage('Máy chủ trả về địa chỉ thanh toán không hợp lệ. Không chuyển trang.')
      return false
    }
    setRedirecting(true)
    window.location.assign(url!)
    return true
  }

  async function start() {
    if (busy.current || !owner || !isCurrentSession()) return
    busy.current = true
    setWorking(true)
    setMessage(null)
    setWaiting(false)
    mutation.reset()
    try {
      // Đọc trạng thái mới trước khi cho trả (quay lại tab, tab khác đã trả...).
      const fresh = await refresh()
      if (!fresh || !isCurrentSession()) return
      const freshView = deriveCustomerView(fresh)
      if (!freshView.canPay) {
        setMessage(`Trạng thái vừa cập nhật: ${freshView.title.toLowerCase()}. Không tạo phiên mới.`)
        return
      }

      const pendingKey = readPendingKey(orderCode, owner)
      const key = pendingKey ?? newRequestKey('tra')
      known.current = pendingKey !== null
      savePrivate(paymentKey(orderCode), owner, { key, at: Date.now() })
      setHasPendingKey(true)
      const result = await mutation.mutateAsync(key)
      // Khách đã rời trang trong lúc chờ: giữ khóa, không tự kéo khách sang Stripe.
      if (!mounted.current) return
      if (!isCurrentSession()) return

      if (result.http === 202) {
        // BE chưa có kết quả từ Stripe: giữ khóa, gọi lại với cùng khóa sau.
        if (result.data.trang_thai_phien === 'dang_xu_ly') setMessage('Thanh toán trước đó đang được Stripe xử lý. Không mở phiên mới.')
        else setWaiting(true)
        await onPending?.()
        return
      }
      savePrivate(paymentKey(orderCode), owner, null)
      setHasPendingKey(false)
      if (!result.data.url) {
        // Khóa cũ trỏ tới lần thử đã kết thúc (đã trả, hết hạn...): đọc lại thay vì báo sai địa chỉ.
        setMessage('Lần thanh toán trước đã kết thúc. Trạng thái mới nhất hiện ở trang này.')
        await refresh()
        return
      }
      onReady?.()
      if (!go(result.data.url)) await refresh()
    } catch (error) {
      if (!isCurrentSession()) return
      const { keepKey, follow } = checkoutFailure(error, known.current)
      if (!keepKey) {
        savePrivate(paymentKey(orderCode), owner, null)
        setHasPendingKey(false)
      }
      // Đọc xong trạng thái mới mở lại nút, tránh bấm tiếp khi chưa biết lần vừa rồi ra sao.
      if (follow === 'poll') await onPending?.()
      else if (follow === 'read') await refresh()
    } finally {
      busy.current = false
      setWorking(false)
    }
  }

  const disabled = working || redirecting
  // BE chưa ghi nhận phiên nào thì mới nhắc gửi lại. Đã đọc được phiên hoặc kết quả thì theo trạng thái đó.
  const unanswered = view.state === 'unpaid' || view.state === 'creating'
  const retrying = hasPendingKey && !working && unanswered
  const error = mutation.error
  const outdated = error instanceof ApiError && error.uncertain && !unanswered
  const notReady = error instanceof ApiError && isStripeNotReady(error.status, error.code)

  return (
    <div className="checkout-action">
      <button className="primary" onClick={start} disabled={disabled || !view.canPay} aria-busy={disabled}>
        {disabled ? <Loader2 className="spin" size={18} /> : retrying ? <RotateCcw size={18} /> : <CreditCard size={18} />}
        {redirecting ? 'Đang chuyển sang Stripe…'
          : mutation.isPending ? 'Đang tạo phiên…'
            : working ? 'Đang đọc trạng thái…'
              : retrying ? 'Gửi lại yêu cầu thanh toán' : payButtonLabel(view.state)}
      </button>
      <p className="pay-secure">
        <ShieldCheck size={18} />
        <span>Bạn nhập thông tin thẻ trên trang bảo mật của Stripe. VELO7 không nhận hay lưu dữ liệu thẻ.</span>
      </p>
      {retrying && (
        <p className="muted small">
          {waiting ? 'Stripe chưa trả kết quả tạo phiên.' : 'Lần trước chưa nhận được phản hồi.'} Bấm lại sẽ gửi đúng yêu cầu cũ, không tạo phiên thứ hai.
        </p>
      )}
      {message && <Notice tone="warning" live>{message}</Notice>}
      {error && !outdated && (
        <ErrorNotice error={error}>
          {notReady && paymentApi.mode === 'api' && <p><Link className="link" to={orderDetailPath(orderCode)}>Xem hoặc hủy đơn</Link></p>}
        </ErrorNotice>
      )}
    </div>
  )
}
