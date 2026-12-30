import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { CreditCard, Loader2, RotateCcw, ShieldCheck } from 'lucide-react'
import { paymentKey, readPrivate, savePrivate } from '../auth/privateStorage'
import { useAuth } from '../auth/useAuth'
import { paymentApi } from './api.ts'
import { deriveCustomerView, isTrustedCheckoutUrl, newRequestKey, payButtonLabel, sendUntilReady, type CustomerView } from './status.ts'
import { ApiError, type OrderPayments } from './types.ts'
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
  /** Đọc lại trạng thái từ BE ngay trước khi tạo phiên. */
  refresh: () => Promise<OrderPayments | undefined>
  /** Gọi khi BE trả 202 hoặc lỗi để trang cha bắt đầu theo dõi. */
  onPending?: () => void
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
  const [redirecting, setRedirecting] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [hasPendingKey, setHasPendingKey] = useState(() => readPendingKey(orderCode, owner) !== null)
  const mutation = useMutation({
    mutationFn: (key: string) => sendUntilReady(() => paymentApi.createCheckoutSession(orderCode, key), {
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
    window.addEventListener('pageshow', onShow)
    return () => { mounted.current = false; window.removeEventListener('pageshow', onShow) }
  }, [refresh])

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
    setMessage(null)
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

      const key = readPendingKey(orderCode, owner) ?? newRequestKey('tra')
      savePrivate(paymentKey(orderCode), owner, { key, at: Date.now() })
      setHasPendingKey(true)
      const result = await mutation.mutateAsync(key)
      // Khách đã rời trang trong lúc chờ: giữ khóa, không tự kéo khách sang Stripe.
      if (!mounted.current) return
      if (!isCurrentSession()) return

      if (result.http === 202) {
        // BE chưa có kết quả từ Stripe: giữ khóa, gọi lại với cùng khóa sau.
        setMessage(result.data.trang_thai_phien === 'dang_xu_ly'
          ? 'Thanh toán trước đó đang được Stripe xử lý. Không mở phiên mới.'
          : 'Hệ thống đang chờ Stripe tạo phiên. Bấm lại để tiếp tục với cùng yêu cầu.')
        onPending?.()
        return
      }
      savePrivate(paymentKey(orderCode), owner, null)
      setHasPendingKey(false)
      if (!result.data.url) {
        // Khóa cũ trỏ tới lần thử đã kết thúc (đã trả, hết hạn...): đọc lại thay vì báo sai địa chỉ.
        setMessage('Lần thanh toán trước đã kết thúc. Trạng thái mới nhất hiện ở trang này.')
        onPending?.()
        return
      }
      onReady?.()
      if (!go(result.data.url)) onPending?.()
    } catch (error) {
      if (!isCurrentSession()) return
      if (error instanceof ApiError && !error.uncertain) {
        // BE đã trả lời rõ ràng (409, 404, 502...): khóa này xong, lần bấm sau dùng khóa mới.
        savePrivate(paymentKey(orderCode), owner, null)
        setHasPendingKey(false)
      }
      if (!(error instanceof ApiError && error.stripeUnavailable)) onPending?.()
    } finally {
      busy.current = false
    }
  }

  const disabled = mutation.isPending || redirecting
  const retrying = hasPendingKey && !mutation.isPending

  return (
    <div className="checkout-action">
      <button className="primary" onClick={start} disabled={disabled || !view.canPay} aria-busy={disabled}>
        {disabled ? <Loader2 className="spin" size={18} /> : retrying ? <RotateCcw size={18} /> : <CreditCard size={18} />}
        {redirecting ? 'Đang chuyển sang Stripe…'
          : mutation.isPending ? 'Đang tạo phiên…'
            : retrying ? 'Gửi lại yêu cầu thanh toán' : payButtonLabel(view.state)}
      </button>
      <p className="pay-secure">
        <ShieldCheck size={18} />
        <span>Bạn nhập thông tin thẻ trên trang bảo mật của Stripe. VELO7 không nhận hay lưu dữ liệu thẻ.</span>
      </p>
      {retrying && (
        <p className="muted small">Lần trước chưa nhận được phản hồi. Bấm lại sẽ gửi đúng yêu cầu cũ, không tạo phiên thứ hai.</p>
      )}
      {message && <Notice tone="warning" live>{message}</Notice>}
      {mutation.isError && <ErrorNotice error={mutation.error} />}
    </div>
  )
}
