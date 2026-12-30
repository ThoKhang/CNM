import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, CreditCard, MapPin, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Empty, Field } from '../../components/UI'
import { PaymentMethods } from '../payment/PaymentMethods'
import { checkoutMethod } from '../payment/methods'
import { paymentMode } from '../payment/mode'
import { orderPaymentPath, shouldPayNow } from '../payment/status'
import type { Address } from '../../demo'
import { AddressForm } from '../account/AddressBook'
import { AddressApiError, fetchAddresses } from '../account/addressApi'
import { formatAddressLine, resolveDefaultAddress, upsertAddressList } from '../account/addressModel'
import { useAuth } from '../auth/useAuth'
import { useRefreshCart } from '../cart/queries'
import {
  OrderApiError, orderApi, orderDate, orderListKey, orderPath,
  type CheckoutInput, type CheckoutSelection, type OrderAttempt, type OrderQuote,
} from './orderApi'
import { OrderTotalsDisplay } from './OrderTotals'
import { readPendingOrder, savePendingOrder } from './pendingOrder'

type PendingOrder = { key: string; attempt?: OrderAttempt }

type CheckoutProps = {
  selection: CheckoutSelection | null
  back: { to: string; label: string }
  children: (quote: OrderQuote | null) => ReactNode
}

export function OrderCheckout(props: CheckoutProps) {
  const { user, isUser } = useAuth()
  if (!user || !isUser) return <Empty>Vui lòng dùng tài khoản khách hàng để đặt đơn.</Empty>
  return <CheckoutSession key={user.ma_nguoi_dung} owner={user.ma_nguoi_dung}
    recipient={{ name: user.ho_ten, phone: user.so_dien_thoai }} {...props} />
}

function CheckoutSession({ owner, recipient, selection, back, children }: CheckoutProps & {
  owner: string
  recipient: { name?: string | null; phone?: string | null }
}) {
  const navigate = useNavigate()
  const client = useQueryClient()
  const { isCurrentSession } = useAuth()
  const refreshCart = useRefreshCart()
  const [pending, setPending] = useState<PendingOrder | null>(() => {
    const key = readPendingOrder(owner)
    return key ? { key } : null
  })
  const [addressId, setAddressId] = useState('')
  const [addingAddress, setAddingAddress] = useState(false)
  const [note, setNote] = useState('')
  const [quote, setQuote] = useState<{ snapshot: string; data: OrderQuote } | null>(null)
  const [expiredQuote, setExpiredQuote] = useState('')
  const [issue, setIssue] = useState<OrderApiError | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [notFound, setNotFound] = useState(false)
  const inFlight = useRef(false)
  const recoveryKey = useRef<string | null>(null)
  const mounted = useRef(false)
  const addressKey = ['checkout-addresses', owner] as const
  const addresses = useQuery({
    queryKey: addressKey,
    queryFn: fetchAddresses,
    enabled: !!selection && !pending,
    retry: false,
    gcTime: 0,
  })
  const quoteRequest = useMutation({
    mutationFn: (input: CheckoutInput) => {
      if (!isCurrentSession()) throw new DOMException('Phiên đã thay đổi.', 'AbortError')
      return orderApi.quote(input)
    },
  })
  const address = addresses.data?.find((entry) => entry.id === addressId)
    ?? resolveDefaultAddress(addresses.data ?? [])
  const input: CheckoutInput | null = address && selection ? { ...selection, ma_dia_chi: address.id } : null
  const snapshot = JSON.stringify(input)
  const currentQuote = quote?.snapshot === snapshot ? quote.data : null
  const isExpired = !!currentQuote && expiredQuote === currentQuote.ma_bao_gia

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (!currentQuote) return
    const id = currentQuote.ma_bao_gia
    const wait = Math.max(0, Date.parse(currentQuote.het_han) - Date.now())
    const timer = window.setTimeout(() => setExpiredQuote(id), wait)
    return () => window.clearTimeout(timer)
  }, [currentQuote])

  function quoteOrder() {
    if (!input || !input.dong.length || addresses.isError || quoteRequest.isPending) return
    setIssue(null)
    setQuote(null)
    quoteRequest.mutate(input, {
      onSuccess: (data) => {
        if (isCurrentSession()) setQuote({ snapshot, data })
      },
    })
  }

  function finishAddress(saved?: Address) {
    if (!isCurrentSession()) return
    setAddingAddress(false)
    if (saved) {
      client.setQueryData<Address[]>(addressKey, (known) => upsertAddressList(known ?? [], saved))
      setAddressId(saved.id)
      setQuote(null)
      setIssue(null)
      quoteRequest.reset()
    }
  }

  function clearPending() {
    setPending(null)
    savePendingOrder(owner, null)
    recoveryKey.current = null
    setNotFound(false)
    setQuote(null)
  }

  function quoteAgain(key: string) {
    // Giữ cùng khóa nếu lượt đặt trước vẫn đang đến máy chủ lúc tra cứu trả 404.
    recoveryKey.current = key
    setPending(null)
    setNotFound(false)
    setIssue(null)
    setQuote(null)
  }

  async function resolveOrder(request: PendingOrder, lookup: boolean) {
    if (inFlight.current || !isCurrentSession()) return
    const isCurrent = () => mounted.current && isCurrentSession()
    inFlight.current = true
    setSubmitting(true)
    setIssue(null)
    setNotFound(false)
    setPending(request)
    savePendingOrder(owner, request.key)
    try {
      const order = await (lookup || !request.attempt ? orderApi.lookup(request.key) : orderApi.place(request.attempt))
      if (!isCurrent()) return
      clearPending()
      void client.invalidateQueries({ queryKey: orderListKey })
      void refreshCart()
      const code = order.ma_hien_thi_don_hang
      navigate(shouldPayNow(order, paymentMode) ? orderPaymentPath(code) : orderPath(code), { replace: true, state: { placed: true } })
    } catch (error) {
      if (!isCurrent()) return
      if (error instanceof OrderApiError) {
        if (lookup && error.status === 404) {
          setNotFound(true)
          setIssue(new OrderApiError('Máy chủ chưa tìm thấy đơn cho lần đặt hàng này.'))
        } else {
          setIssue(error)
        }
        // The server checks for a replay before rejecting the cart or quote.
        if (!lookup && [400, 404, 409, 422].includes(error.status ?? 0) && error.code !== 'KHOA_TRUNG_NOI_DUNG_KHAC') {
          if (recoveryKey.current) quoteAgain(request.key)
          else clearPending()
          setIssue(error)
          void refreshCart()
          if (request.attempt?.body.nguon === 'mua_ngay') void client.invalidateQueries({ queryKey: ['products'] })
        }
      } else {
        setIssue(new OrderApiError('Chưa xác định được kết quả đặt hàng. Vui lòng kiểm tra lại.'))
      }
    } finally {
      inFlight.current = false
      if (isCurrent()) setSubmitting(false)
    }
  }

  function placeOrder() {
    if (!input || !currentQuote || addresses.isError) return
    if (Date.parse(currentQuote.het_han) <= Date.now()) {
      setExpiredQuote(currentQuote.ma_bao_gia)
      return
    }
    const key = recoveryKey.current ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
    const attempt = {
      key,
      body: { ...input, ma_bao_gia: currentQuote.ma_bao_gia, ...(note.trim() && { ghi_chu: note.trim() }) },
    }
    void resolveOrder({ key, attempt }, false)
  }

  if (pending) {
    return (
      <section className="panel checkout-recovery" aria-busy={submitting}>
        <h2>{submitting ? 'Đang xử lý yêu cầu đặt hàng…' : 'Kiểm tra đơn vừa đặt'}</h2>
        {!submitting && <p>Kiểm tra xem máy chủ đã tạo đơn chưa trước khi gửi lại.</p>}
        {issue && <p className="danger" role="alert">{issue.message}</p>}
        <div className="actions checkout-actions">
          <button className="primary" disabled={submitting} onClick={() => void resolveOrder(pending, true)}>Kiểm tra trạng thái</button>
          {notFound && pending.attempt && <button className="secondary" onClick={() => void resolveOrder(pending, false)}>Gửi lại yêu cầu</button>}
          {notFound && <button className="secondary" onClick={() => { quoteAgain(pending.key); void refreshCart() }}>Lấy báo giá mới</button>}
          {issue?.status === 401 && <Link className="link" to="/dang-nhap">Đăng nhập</Link>}
        </div>
      </section>
    )
  }

  if (!selection) return <>{issue && <p className="cart-banner danger" role="alert">{issue.message}</p>}{children(null)}</>

  const addressError = addresses.error
  const requestError = issue ?? quoteRequest.error
  const canQuote = !!input && !addresses.isError && !addresses.isPending
  return (
    <>
      {requestError && <p className="cart-banner danger" role="alert">{requestError.message}</p>}
      <div className="shopping-grid">
        <div className="stack">
          <section className="panel checkout-addresses" aria-labelledby="checkout-address-title">
            <div className="row checkout-actions">
              <h2 id="checkout-address-title"><MapPin size={20} /> Địa chỉ giao hàng</h2>
              {!addressError && !addresses.isPending && (
                <button className="secondary" disabled={quoteRequest.isPending} onClick={() => setAddingAddress(true)}><Plus size={17} /> Thêm địa chỉ</button>
              )}
            </div>
            {addresses.isPending && <p role="status">Đang tải địa chỉ…</p>}
            {addressError && (
              <>
                <p className="danger" role="alert">{addressError.message}</p>
                <div className="actions checkout-actions">
                  {addressError instanceof AddressApiError && addressError.status === 401 && <Link className="primary" to="/dang-nhap">Đăng nhập</Link>}
                  <button className="secondary" disabled={addresses.isFetching} onClick={() => void addresses.refetch()}>Tải lại địa chỉ</button>
                </div>
              </>
            )}
            {!addresses.isPending && !addressError && !addresses.data?.length && <Empty>Thêm địa chỉ giao hàng để tiếp tục.</Empty>}
            {!addressError && addresses.data?.map((entry) => (
              <label key={entry.id} className="checkout-address">
                <input type="radio" name="checkout-address" checked={address?.id === entry.id} disabled={quoteRequest.isPending}
                  onChange={() => { setAddressId(entry.id); setQuote(null); setIssue(null); quoteRequest.reset() }} />
                <span><strong>{entry.name} · {entry.phone}</strong><span>{formatAddressLine(entry)}</span></span>
              </label>
            ))}
          </section>
          {children(currentQuote)}
          <section className="panel">
            <h2><CreditCard size={20} /> Phương thức thanh toán</h2>
            <PaymentMethods />
            <Field title="Ghi chú giao hàng (không bắt buộc)">
              <textarea rows={3} value={note} maxLength={1000} onChange={(event) => setNote(event.target.value)} />
            </Field>
          </section>
        </div>
        <aside className="panel summary cart-summary" aria-labelledby="order-summary-title">
          <h2 id="order-summary-title">Tóm tắt đơn hàng</h2>
          {currentQuote ? (
            <>
              <OrderTotalsDisplay totals={currentQuote} />
              <small>{isExpired ? 'Báo giá đã hết hạn.' : `Báo giá có hiệu lực đến ${orderDate(currentQuote.het_han)}.`}</small>
            </>
          ) : <p className="muted">Xem báo giá để biết phí giao hàng và số tiền cần thanh toán.</p>}
          <div className="pay-method-confirm">
            <p><span>Thanh toán bằng</span><strong>{checkoutMethod.name}</strong></p>
            <small>Bấm Đặt hàng chưa trừ tiền. Bạn được chuyển tới bước thanh toán của đơn để mở trang Stripe.</small>
          </div>
          {currentQuote && !isExpired ? (
            <button className="primary" disabled={!canQuote || submitting} onClick={placeOrder}>Đặt hàng <ArrowRight size={18} /></button>
          ) : (
            <button className="primary" disabled={!canQuote || quoteRequest.isPending} onClick={quoteOrder}>
              {quoteRequest.isPending ? 'Đang lấy báo giá…' : isExpired ? 'Lấy báo giá mới' : 'Xem báo giá'}
            </button>
          )}
          <Link className="secondary" to={back.to}>{back.label}</Link>
        </aside>
      </div>
      {addingAddress && <AddressForm allowPreview={false} finish={finishAddress}
        checkout={{ ...recipient, hasSavedAddresses: Boolean(addresses.data?.length) }} />}
    </>
  )
}