import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { AlertTriangle, ArrowLeft, CheckCircle2, Clock3, CreditCard, Package, RefreshCw, ShieldCheck, XCircle } from 'lucide-react'
import { Status } from '../../components/UI'
import { paymentApi } from './api.ts'
import { CheckoutButton } from './CheckoutButton.tsx'
import { stopsAutoCheck } from './errors.ts'
import { checkoutMethod } from './methods.ts'
import { paymentKeys, useBoundedPolling, useCrossTabSync, useNow, useOrderDetail } from './hooks.ts'
import { deriveCustomerView, formatMoney, formatRemaining, formatTime, isMoneyReceived, orderDetailPath, orderFingerprint, orderStatusLabel, placedNotice, returnNotice, shouldAutoCheck, type CustomerView, type ReturnMode, type Tone } from './status.ts'
import type { OrderPayments } from './types.ts'
import { OrderItemList, OrderThumbs } from './OrderItems.tsx'
import { itemCount, orderTitle, type OrderDetail } from './orderItems.ts'
import { AttemptHistory, ErrorNotice, Notice, PaymentLayout, PaymentSteps, UpdatedAt } from './ui.tsx'

function useOrderPayments(code: string) {
  return useQuery({
    queryKey: paymentKeys.order(code),
    queryFn: () => paymentApi.listOrderPayments(code),
    retry: false,
    // Quay lại tab: đọc trạng thái mới trước khi cho trả (FE-DQ-6).
    refetchOnWindowFocus: 'always',
  })
}

const toneIcon: Record<Tone, ReactNode> = {
  success: <CheckCircle2 size={38} />,
  info: <Clock3 size={38} />,
  warning: <AlertTriangle size={38} />,
  danger: <XCircle size={38} />,
  neutral: <CreditCard size={38} />,
}

function StatusCard({ view }: { view: CustomerView }) {
  return (
    <section className={`panel pay-status tone-${view.tone}`} aria-labelledby="trang-thai">
      <div className="pay-status-head">
        <span className="pay-status-icon" aria-hidden="true">{toneIcon[view.tone]}</span>
        <div>
          <h2 id="trang-thai">{view.title}</h2>
          <p role="status">{view.description}</p>
        </div>
      </div>
      <PaymentSteps state={view.state} />
    </section>
  )
}

/** Cột phải giống "Tóm tắt đơn hàng" của Giỏ hàng: số tiền, hạn và nút thanh toán. */
function PaymentSummary({ view, data, detail, now, children }: { view: CustomerView; data: OrderPayments; detail: OrderDetail | null | undefined; now: number; children: ReactNode }) {
  const order = data.don_hang
  const due = order.han_thanh_toan ? Date.parse(order.han_thanh_toan) : null
  // Chưa có lần thu nào (vừa đặt, Stripe chưa sẵn sàng) thì lấy tổng của đơn.
  const amount = view.current?.so_tien ?? data.data[0]?.so_tien ?? (detail ? Number(detail.tong_tien) : null)
  const received = isMoneyReceived(view.state)
  const status = orderStatusLabel[order.trang_thai_don_hang] ?? order.trang_thai_don_hang
  return (
    <aside className="panel summary pay-aside" aria-labelledby="tom-tat">
      <h2 id="tom-tat">Tóm tắt thanh toán</h2>
      <dl className="pay-summary">
        {detail && <div><dt>Sản phẩm</dt><dd>{itemCount(detail.dong)} sản phẩm</dd></div>}
        <div><dt>Trạng thái đơn</dt><dd><Status>{status}</Status></dd></div>
        <div><dt>Phương thức</dt><dd>{checkoutMethod.name}</dd></div>
        {due && order.trang_thai_don_hang === 'cho_thanh_toan' && !received && (
          <div>
            <dt>Hạn thanh toán</dt>
            <dd>{formatTime(order.han_thanh_toan)}<small className={due - now < 10 * 60_000 ? 'danger' : undefined}>còn {formatRemaining(due - now)}</small></dd>
          </div>
        )}
        {view.state === 'open' && view.current?.het_han_phien && (
          <div><dt>Phiên Stripe đóng lúc</dt><dd>{formatTime(view.current.het_han_phien)}</dd></div>
        )}
        {received && view.current?.thoi_gian_thanh_toan && <div><dt>Thanh toán lúc</dt><dd>{formatTime(view.current.thoi_gian_thanh_toan)}</dd></div>}
        {detail && <div className="pay-summary-split"><dt>Tạm tính</dt><dd>{formatMoney(Number(detail.tam_tinh))}</dd></div>}
        {detail && <div><dt>Vận chuyển</dt><dd>{Number(detail.phi_van_chuyen) ? formatMoney(Number(detail.phi_van_chuyen)) : 'Miễn phí'}</dd></div>}
        {amount != null && (
          <div className="pay-summary-total"><dt>{received ? 'Đã thanh toán' : 'Cần thanh toán'}</dt><dd>{formatMoney(amount)}</dd></div>
        )}
      </dl>
      {children}
    </aside>
  )
}

/** Dùng chung cho trang đơn và trang quay về từ Stripe. */
export function OrderPaymentView({ code, mode }: { code: string; mode: ReturnMode }) {
  const notifyTabs = useCrossTabSync()
  const query = useOrderPayments(code)
  const detail = useOrderDetail(code)
  const now = useNow()
  const lines = detail.data?.dong ?? []
  const title = orderTitle(lines)
  const [watch, setWatch] = useState(mode === 'return-success')
  const view = query.data ? deriveCustomerView(query.data, now) : null

  const placed = !!(useLocation().state as { placed?: boolean } | null)?.placed
  const notice = view && query.data
    ? returnNotice(mode, view) ?? placedNotice(placed, view, query.data.don_hang.han_thanh_toan)
    : null

  const shouldPoll = !!view && shouldAutoCheck(view, watch) && !stopsAutoCheck(query.error)
  const poll = useBoundedPolling(query.refetch, !shouldPoll, !!view)

  const { refetch } = query
  // Đọc lỗi thì React Query vẫn giữ dữ liệu cũ: không trả bản cũ như trạng thái mới.
  const refresh = useCallback(async () => {
    const result = await refetch()
    return result.isError ? undefined : result.data
  }, [refetch])

  // Trạng thái BE vừa đổi ở tab này (đã trả, hết hạn, đã hoàn): báo tab khác đang mở cùng đơn.
  // Vừa rời Stripe thì báo ngay lần đọc đầu, vì webhook có thể tới trước khi trang này mở.
  const fingerprint = query.data ? orderFingerprint(query.data) : null
  const lastFingerprint = useRef<string | null>(null)
  useEffect(() => {
    const changed = lastFingerprint.current ? fingerprint !== lastFingerprint.current : mode !== 'order'
    if (fingerprint && changed) notifyTabs()
    lastFingerprint.current = fingerprint
  }, [fingerprint, mode, notifyTabs])

  return (
    <PaymentLayout crumbs={<><Link to="/thanh-toan/stripe">Thanh toán</Link><span>/</span>{title ?? 'Đơn hàng'}</>}>
      <div className="pay-heading row">
        <div className="pay-heading-main">
          {lines.length > 0 && <OrderThumbs lines={lines} />}
          <div>
            <p className="pay-eyebrow">Thanh toán đơn hàng</p>
            <h1 className={'display ' + (title ? 'pay-title' : 'pay-code')}>{title ?? code}</h1>
            <p className="pay-meta">
              {title && <>Mã đơn <code>{code}</code></>}
              {title && detail.data?.ngay_dat && ' · '}
              {detail.data?.ngay_dat && <>Đặt lúc {formatTime(detail.data.ngay_dat)}</>}
            </p>
          </div>
        </div>
        <Link className="link" to="/thanh-toan/stripe"><ArrowLeft size={18} /> Đơn chờ thanh toán</Link>
      </div>

      {notice && <Notice tone={notice.tone} title={notice.title}>{notice.text}</Notice>}

      {query.isPending && <p className="panel pay-empty" role="status">Đang tải trạng thái thanh toán…</p>}
      {query.isError && !query.data && (
        <ErrorNotice error={query.error}>
          <button className="secondary" onClick={() => query.refetch()}><RefreshCw size={16} /> Thử tải lại</button>
        </ErrorNotice>
      )}

      {query.data && view && (
        <div className="pay-grid">
          <div className="pay-column">
            <StatusCard view={view} />

            {query.isError && <ErrorNotice error={query.error} />}
            {shouldPoll && poll.exhausted && (
              <Notice tone="warning" title="Chưa nhận được kết quả cuối từ Stripe">
                Hệ thống đã ngừng tự kiểm tra để tránh gọi liên tục. Bấm "Kiểm tra lại" hoặc mở lại trang này sau, kể cả khi đã đóng tab.
              </Notice>
            )}
            {view.state === 'refunding' && (
              <Notice tone="info">Yêu cầu hoàn tiền đã được ghi nhận. Trang chỉ báo đã hoàn khi Stripe xác nhận.</Notice>
            )}

            {detail.data && detail.data.dong.length > 0 && <OrderItemList order={detail.data} />}

            <section className="panel pay-history" aria-labelledby="lich-su">
              <h2 id="lich-su">Lịch sử thanh toán</h2>
              <AttemptHistory payments={query.data.data} />
            </section>
          </div>

          <PaymentSummary view={view} data={query.data} detail={detail.data} now={now}>
            {view.canPay && (
              <CheckoutButton orderCode={code} view={view} refresh={refresh} onReady={notifyTabs}
                onPending={() => { setWatch(true); return poll.restart() }} />
            )}
            {/* Đơn mô phỏng không có trong Laravel nên không có trang chi tiết để mở. */}
            {paymentApi.mode === 'api' && (
              <Link className={`${isMoneyReceived(view.state) ? 'primary' : 'secondary'} pay-order-link`} to={orderDetailPath(code)}>
                <Package size={18} /> Xem đơn hàng
              </Link>
            )}
            <div className="check-again">
              <button className="secondary" onClick={() => { setWatch(true); void poll.restart() }} disabled={query.isFetching}>
                <RefreshCw size={16} className={query.isFetching ? 'spin' : undefined} /> Kiểm tra lại
              </button>
              <UpdatedAt at={query.dataUpdatedAt} fetching={query.isFetching} />
            </div>
            {shouldPoll && poll.polling && (
              <small role="status">Đang tự kiểm tra trạng thái (lần {poll.attempt + 1}). Bạn có thể rời trang, đơn vẫn được giữ.</small>
            )}
            {shouldPoll && poll.paused && <small>Tạm dừng tự kiểm tra khi tab bị ẩn.</small>}
            {!view.canPay && view.settled && (
              <small>Đơn đã có lần thu được chốt nên không thể mở thêm phiên thanh toán.</small>
            )}
            {!view.canPay && <p className="pay-secure"><ShieldCheck size={18} /> Thanh toán bảo mật bởi Stripe</p>}
          </PaymentSummary>
        </div>
      )}
    </PaymentLayout>
  )
}

export function OrderPaymentPage() {
  const { ma = '' } = useParams()
  return <OrderPaymentView key={ma} code={ma} mode="order" />
}

/**
 * success_url / cancel_url của Stripe. Chỉ đọc query để chọn lời nhắn,
 * không bao giờ dùng session_id hay cancelled để kết luận đã trả (FE-DQ-3, FE-DQ-T1).
 */
export function PaymentResultPage() {
  const { ma = '' } = useParams()
  const [params] = useSearchParams()
  const mode = params.get('cancelled') === '1' ? 'return-cancel' : params.has('session_id') ? 'return-success' : 'order'
  return <OrderPaymentView key={`${ma}-${mode}`} code={ma} mode={mode} />
}
