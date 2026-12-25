import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { paymentApi } from './api.ts'
import { CheckoutButton } from './CheckoutButton.tsx'
import { paymentKeys, useBoundedPolling, useNow } from './hooks.ts'
import { deriveCustomerView, formatMoney, formatRemaining, formatTime, orderStatusLabel, type CustomerView } from './status.ts'
import type { OrderPayments } from './types.ts'
import { AttemptHistory, Badge, ErrorNotice, Notice, PaymentLayout, UpdatedAt } from './ui.tsx'

function useOrderPayments(code: string) {
  return useQuery({
    queryKey: paymentKeys.order(code),
    queryFn: () => paymentApi.listOrderPayments(code),
    retry: false,
    // Quay lại tab: đọc trạng thái mới trước khi cho trả (FE-DQ-6).
    refetchOnWindowFocus: 'always',
  })
}

function StatusCard({ view, data, now }: { view: CustomerView; data: OrderPayments; now: number }) {
  const due = data.don_hang.han_thanh_toan ? Date.parse(data.don_hang.han_thanh_toan) : null
  const amount = view.current?.so_tien ?? data.data[0]?.so_tien
  return (
    <section className={`status-card tone-${view.tone}`} aria-labelledby="trang-thai">
      <div className="row wrap">
        <div>
          <p className="eyebrow">Đơn {data.don_hang.ma_hien_thi_don_hang}</p>
          <h1 id="trang-thai">{view.title}</h1>
        </div>
        <Badge tone="neutral">{orderStatusLabel[data.don_hang.trang_thai_don_hang] ?? data.don_hang.trang_thai_don_hang}</Badge>
      </div>
      <p role="status">{view.description}</p>
      <dl className="facts">
        {amount != null && <div><dt>Số tiền</dt><dd className="money">{formatMoney(amount)}</dd></div>}
        {due && data.don_hang.trang_thai_don_hang === 'cho_thanh_toan' && !view.settled && (
          <div>
            <dt>Hạn thanh toán</dt>
            <dd>{formatTime(data.don_hang.han_thanh_toan)} · <span className={due - now < 10 * 60_000 ? 'text-danger' : undefined}>còn {formatRemaining(due - now)}</span></dd>
          </div>
        )}
        {view.state === 'open' && view.current?.het_han_phien && (
          <div><dt>Phiên Stripe đóng lúc</dt><dd>{formatTime(view.current.het_han_phien)}</dd></div>
        )}
        {view.settled?.thoi_gian_thanh_toan && <div><dt>Thanh toán lúc</dt><dd>{formatTime(view.settled.thoi_gian_thanh_toan)}</dd></div>}
      </dl>
    </section>
  )
}

/** Dùng chung cho trang đơn và trang quay về từ Stripe. */
export function OrderPaymentView({ code, mode }: { code: string; mode: 'order' | 'return-success' | 'return-cancel' }) {
  const query = useOrderPayments(code)
  const now = useNow()
  const [watch, setWatch] = useState(mode === 'return-success')
  const view = query.data ? deriveCustomerView(query.data, now) : null

  // Trang đơn: theo dõi khi đang tạo phiên hoặc đang xử lý. Trang quay về thành công: theo dõi tới khi có kết quả cuối.
  const shouldPoll = !!view && (['creating', 'processing'].includes(view.state) || watch && !view.final)
  const poll = useBoundedPolling(query.refetch, !shouldPoll, !!view)

  const refresh = async () => (await query.refetch()).data

  return (
    <PaymentLayout>
      <Link className="back-link" to="/thanh-toan/stripe"><ArrowLeft size={18} /> Danh sách đơn</Link>

      {mode === 'return-success' && (
        <Notice tone="info" title="Bạn vừa quay lại từ Stripe">
          Kết quả bên dưới được đọc từ máy chủ, không dựa vào đường dẫn quay về. Đơn chỉ được ghi nhận đã thanh toán khi Laravel nhận xác nhận đã ký từ Stripe.
        </Notice>
      )}
      {mode === 'return-cancel' && (
        <Notice tone="warning" title="Bạn đã rời trang Stripe khi chưa hoàn tất">
          Đơn chưa bị hủy. Nếu phiên còn mở, bạn có thể tiếp tục thanh toán trước khi hết hạn.
        </Notice>
      )}

      {query.isPending && <p className="muted" role="status">Đang tải trạng thái thanh toán…</p>}
      {query.isError && !query.data && (
        <ErrorNotice error={query.error}>
          <button className="secondary" onClick={() => query.refetch()}><RefreshCw size={16} /> Thử tải lại</button>
        </ErrorNotice>
      )}

      {query.data && view && (
        <>
          <StatusCard view={view} data={query.data} now={now} />

          {query.isError && <ErrorNotice error={query.error} />}

          <div className="action-bar">
            {view.canPay && (
              <CheckoutButton orderCode={code} view={view} refresh={refresh} onPending={() => setWatch(true)} />
            )}
            <div className="check-again">
              <button className="secondary" onClick={() => { setWatch(true); void poll.restart() }} disabled={query.isFetching}>
                <RefreshCw size={16} className={query.isFetching ? 'spin' : undefined} /> Kiểm tra lại
              </button>
              <UpdatedAt at={query.dataUpdatedAt} fetching={query.isFetching} />
            </div>
          </div>

          {shouldPoll && poll.polling && (
            <p className="muted small" role="status">Đang tự kiểm tra trạng thái (lần {poll.attempt + 1}). Bạn có thể rời trang, đơn vẫn được giữ.</p>
          )}
          {shouldPoll && poll.paused && <p className="muted small">Tạm dừng tự kiểm tra khi tab bị ẩn.</p>}
          {shouldPoll && poll.exhausted && (
            <Notice tone="warning" title="Chưa nhận được kết quả cuối từ Stripe">
              Hệ thống đã ngừng tự kiểm tra để tránh gọi liên tục. Bấm "Kiểm tra lại" hoặc mở lại trang này sau, kể cả khi đã đóng tab.
            </Notice>
          )}
          {view.state === 'refunding' && (
            <Notice tone="info">Yêu cầu hoàn tiền đã được ghi nhận. Trang chỉ báo đã hoàn khi Stripe xác nhận.</Notice>
          )}
          {!view.canPay && view.settled && (
            <p className="muted small">Đơn đã có lần thu được chốt nên không thể mở thêm phiên thanh toán.</p>
          )}

          <section aria-labelledby="lich-su">
            <h2 id="lich-su" className="section-title">Lịch sử thanh toán</h2>
            <AttemptHistory payments={query.data.data} />
          </section>
        </>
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
