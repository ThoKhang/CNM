import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Loader2, RefreshCw, Scale, Undo2 } from 'lucide-react'
import { readPrivate, reconcileKey, savePrivate } from '../auth/privateStorage'
import { useAuth } from '../auth/useAuth'
import { paymentApi } from './api.ts'
import { stopsAutoCheck } from './errors.ts'
import { paymentKeys, useBoundedPolling, useCrossTabSync } from './hooks.ts'
import {
  ACTIVE_REFUND, alertLabel, amountMismatch, bucketLabel, canRefund, formatMoney, formatTime, newRequestKey,
  orderStatusLabel, paymentStatusLabel, reconcileBucket, reconcileLabel, refundFollowUp, refundStatusLabel, savedReconcileState,
  webhookStatusLabel, type SavedReconcile,
} from './status.ts'
import { ApiError, type AdminPaymentDetail, type ReconcileSnapshot } from './types.ts'
import { Modal } from '../../components/Modal'
import { Badge, ErrorNotice, Notice, PaymentBadge, AdminPaymentShell, StripeId, UpdatedAt } from './ui.tsx'

const REASON_MIN = 5

export function AdminPaymentDetailPage() {
  const { id = '' } = useParams()
  return <PaymentDetail key={id} id={id} />
}

function PaymentDetail({ id }: { id: string }) {
  const { user, isCurrentSession } = useAuth()
  const owner = user?.ma_nguoi_dung
  const client = useQueryClient()
  const notifyTabs = useCrossTabSync()
  const query = useQuery({
    queryKey: paymentKeys.adminDetail(id),
    queryFn: () => paymentApi.getPayment(id),
    retry: false,
    refetchOnWindowFocus: 'always',
  })
  const [saved, setSaved] = useState(() => readPrivate<SavedReconcile>(reconcileKey(id), owner))
  const [refundOpen, setRefundOpen] = useState(false)
  const [refundNotice, setRefundNotice] = useState<{ tone: 'info' | 'warning' | 'success'; text: string } | null>(null)
  const [checking, setChecking] = useState(false)

  const reconcile = useMutation({
    mutationFn: () => paymentApi.reconcile(id),
    onSuccess: async result => {
      if (!owner || !isCurrentSession()) return
      await client.invalidateQueries({ queryKey: ['payments'] })
      if (!isCurrentSession()) return
      // Ghi kèm ngay_doi_soat BE vừa đặt để biết về sau bản này còn là lần đối soát mới nhất không.
      const fresh = client.getQueryData<AdminPaymentDetail>(paymentKeys.adminDetail(id))
      const value: SavedReconcile = { result, ngay_doi_soat: fresh?.ngay_doi_soat ?? null, at: Date.now() }
      savePrivate(reconcileKey(id), owner, value)
      setSaved(value)
      notifyTabs()
    },
    // BE vẫn ghi thời điểm đã thử khi Stripe từ chối tra cứu: đọc lại để bản cũ không hiện như mới.
    onError: () => client.invalidateQueries({ queryKey: ['payments'] }),
  })

  const detail = query.data
  const refundPending = !!detail?.hoan_tien?.some(r => ACTIVE_REFUND.includes(r.trang_thai_hoan))
  // Theo dõi có giới hạn tới khi Stripe trả kết quả hoàn cuối.
  const poll = useBoundedPolling(query.refetch, !refundPending || stopsAutoCheck(query.error), !!detail)

  /** Đọc trạng thái mới trước khi cho hoàn (quay lại tab, tab khác vừa thao tác...). */
  async function openRefund() {
    setRefundNotice(null)
    setChecking(true)
    const { data: fresh, isError } = await query.refetch()
    setChecking(false)
    // Đọc lỗi vẫn còn dữ liệu cũ: không mở hộp thoại hoàn trên trạng thái chưa chắc còn đúng.
    if (!fresh || isError) {
      setRefundNotice({ tone: 'warning', text: 'Chưa đọc được trạng thái mới nên chưa thể hoàn. Vui lòng thử lại.' })
      return
    }
    const check = canRefund(fresh)
    if (!check.allowed) {
      setRefundNotice({ tone: 'warning', text: `Trạng thái vừa cập nhật: ${check.reason}` })
      return
    }
    setRefundOpen(true)
  }

  if (query.isPending) return <AdminPaymentShell><p className="muted" role="status">Đang tải giao dịch…</p></AdminPaymentShell>
  if (!detail) {
    return (
      <AdminPaymentShell>
        <Link className="back-link" to="/admin/payments"><ArrowLeft size={18} /> Giao dịch</Link>
        <ErrorNotice error={query.error} />
      </AdminPaymentShell>
    )
  }

  const refundCheck = canRefund(detail)
  const followUp = refundFollowUp(detail.hoan_tien)
  const bucket = reconcileBucket(detail)
  const savedState = savedReconcileState(saved, detail)
  const lastReconcile = saved?.result ?? null
  const stripeView = lastReconcile?.stripe ?? null
  // Chỉ cảnh báo lệch tiền theo kết quả Stripe khi đó vẫn là lần đối soát mới nhất.
  const mismatch = savedState === 'fresh' ? amountMismatch(detail, stripeView) : null
  const amountAlerts = detail.canh_bao.filter(a => ['lech_so_tien', 'lech_tien_te'].includes(a.loai_canh_bao) && !a.da_xu_ly)

  return (
    <AdminPaymentShell>
      <Link className="back-link" to="/admin/payments"><ArrowLeft size={18} /> Giao dịch</Link>

      <div className="row wrap page-head">
        <div>
          <p className="eyebrow">Lần thử #{detail.ma_thanh_toan} · Đơn <code>{detail.ma_hien_thi_don_hang}</code></p>
          <h1 className="page-title">{formatMoney(detail.so_tien, detail.don_vi_tien_te)}</h1>
        </div>
        <div className="row wrap">
          <PaymentBadge status={detail.trang_thai_thanh_toan} />
          {detail.la_giao_dich_chot ? <Badge tone="success">Lần thu được chốt</Badge> : <Badge>Không chốt</Badge>}
          <UpdatedAt at={query.dataUpdatedAt} fetching={query.isFetching} />
          <button className="secondary" onClick={() => query.refetch()} disabled={query.isFetching}>
            <RefreshCw size={16} className={query.isFetching ? 'spin' : undefined} /> Làm mới
          </button>
        </div>
      </div>
      {query.isError && <ErrorNotice error={query.error} />}

      {/* FE-DQ-6: cục bộ cạnh kết quả Stripe rút gọn, phân biệt đang chờ / lệch / đã xử lý. */}
      <section className="panel" aria-labelledby="doi-soat">
        <div className="row wrap">
          <h2 id="doi-soat" className="section-title"><Scale size={20} /> Đối soát</h2>
          <Badge tone={bucketLabel[bucket].tone}>{bucketLabel[bucket].label}</Badge>
        </div>
        <p className="muted small">{bucketLabel[bucket].hint}</p>

        {(mismatch || amountAlerts.length > 0) && (
          <Notice tone="danger" title="Cảnh báo tiền lệch" live>
            {mismatch
              ? <>Cục bộ {formatMoney(mismatch.local)}, Stripe {formatMoney(mismatch.stripe)} (chênh {formatMoney(mismatch.diff)}){mismatch.currencyDiffers && ', khác tiền tệ'}. Không chốt đơn với khoản này.</>
              : amountAlerts.map(a => <span key={a.ma_canh_bao}>{a.noi_dung} </span>)}
          </Notice>
        )}

        <div className="compare">
          <div>
            <h3>Cục bộ (Laravel)</h3>
            <dl className="facts">
              <div><dt>Thanh toán</dt><dd><PaymentBadge status={detail.trang_thai_thanh_toan} /></dd></div>
              <div><dt>Số tiền</dt><dd>{formatMoney(detail.so_tien, detail.don_vi_tien_te)}</dd></div>
              <div><dt>Đối soát</dt><dd><Badge tone={reconcileLabel[detail.trang_thai_doi_soat].tone}>{reconcileLabel[detail.trang_thai_doi_soat].label}</Badge></dd></div>
              <div><dt>Đối soát gần nhất</dt><dd>{formatTime(detail.ngay_doi_soat)}</dd></div>
              <div><dt>Bản ghi cập nhật</dt><dd>{formatTime(detail.ngay_cap_nhat)}</dd></div>
            </dl>
          </div>
          <div>
            <h3>Stripe (rút gọn)</h3>
            {saved && (
              <p className="muted small">
                Đọc Stripe lúc {formatTime(new Date(saved.at).toISOString())}
                {savedState === 'stale' && <> · <Badge tone="warning">Đã cũ</Badge> Có hoàn tiền, đối soát hoặc sự kiện mới hơn. Bấm đối soát để đọc lại.</>}
              </p>
            )}
            <div className={savedState === 'stale' ? 'stale' : undefined}>
            {lastReconcile
              ? stripeView
                ? (
                  <dl className="facts">
                    <div><dt>Phiên</dt><dd><code>{stripeView.status ?? '—'}</code> · <code>{stripeView.payment_status ?? '—'}</code></dd></div>
                    <div><dt>Số tiền</dt><dd>{formatMoney(stripeView.amount_total, stripeView.currency ?? 'VND')}</dd></div>
                    <div><dt>Payment intent</dt><dd><code>{stripeView.payment_intent_status ?? '—'}</code></dd></div>
                    <div><dt>Khoản hoàn trên Stripe</dt><dd>{stripeView.so_khoan_hoan}</dd></div>
                    <div><dt>Kết quả</dt><dd><code>{lastReconcile.ket_qua}</code></dd></div>
                  </dl>
                )
                : lastReconcile.ket_qua === 'da_lay_lai_phien'
                  ? <p className="muted small">Đã lấy lại phiên Stripe bị mất phản hồi khi tạo. Bấm đối soát lần nữa để đọc trạng thái phiên.</p>
                  : <p className="muted small">Không đọc được Stripe (kết quả <code>{lastReconcile.ket_qua}</code>). Kiểm tra lại sau.</p>
              : <p className="muted small">Bấm "Đối soát với Stripe" để đọc trạng thái thật theo mã phiên.</p>}
            </div>
          </div>
        </div>

        {lastReconcile && savedState === 'fresh' && <SnapshotDiff before={lastReconcile.truoc} after={lastReconcile.sau} />}

        <div className="row wrap">
          <button className="secondary" onClick={() => reconcile.mutate()} disabled={reconcile.isPending || query.isFetching}>
            {reconcile.isPending ? <Loader2 size={16} className="spin" /> : <Scale size={16} />} Đối soát với Stripe
          </button>
        </div>
        {reconcile.isError && <ErrorNotice error={reconcile.error} />}
      </section>

      <div className="grid-2">
        <section className="panel" aria-labelledby="ma-stripe">
          <h2 id="ma-stripe" className="section-title">Mã tham chiếu</h2>
          <dl className="facts">
            <div><dt>Mã phiên</dt><dd><StripeId value={detail.ma_phien_stripe} /></dd></div>
            <div><dt>Payment intent</dt><dd><StripeId value={detail.ma_payment_intent_stripe} /></dd></div>
            <div><dt>Charge</dt><dd><StripeId value={detail.ma_charge_stripe} /></dd></div>
            <div><dt>Khóa yêu cầu</dt><dd><StripeId value={detail.khoa_yeu_cau} /></dd></div>
            <div><dt>Đơn</dt><dd><code>{detail.ma_hien_thi_don_hang}</code> · {orderStatusLabel[detail.trang_thai_don_hang ?? ''] ?? detail.trang_thai_don_hang}</dd></div>
            <div><dt>Tạo lúc</dt><dd>{formatTime(detail.ngay_tao)}</dd></div>
            <div><dt>Thanh toán lúc</dt><dd>{formatTime(detail.thoi_gian_thanh_toan)}</dd></div>
          </dl>
          {detail.thong_bao_loi && <Notice tone="warning">{detail.thong_bao_loi}</Notice>}
        </section>

        <section className="panel" aria-labelledby="lan-thu">
          <h2 id="lan-thu" className="section-title">Các lần thử của đơn</h2>
          <ul className="attempts">
            {detail.cac_lan_thu_cua_don.map(a => (
              <li key={a.ma_thanh_toan} aria-current={a.ma_thanh_toan === detail.ma_thanh_toan ? 'true' : undefined}>
                <Link to={`/admin/payments/${a.ma_thanh_toan}`}>#{a.ma_thanh_toan}</Link>
                <PaymentBadge status={a.trang_thai_thanh_toan} />
                {a.la_giao_dich_chot && <Badge tone="success">Chốt</Badge>}
                <span className="muted small">{formatTime(a.ngay_tao)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel" aria-labelledby="canh-bao">
        <h2 id="canh-bao" className="section-title">Cảnh báo đối soát</h2>
        {detail.canh_bao.length === 0
          ? <p className="muted small">Không có cảnh báo.</p>
          : (
            <ul className="alerts">
              {detail.canh_bao.map(a => (
                <li key={a.ma_canh_bao}>
                  <Badge tone={a.da_xu_ly ? 'success' : 'danger'}>{a.da_xu_ly ? 'Đã xử lý' : 'Chưa xử lý'}</Badge>
                  <strong>{alertLabel[a.loai_canh_bao] ?? a.loai_canh_bao}</strong>
                  <span>{a.noi_dung}</span>
                  <span className="muted small">{formatTime(a.ngay_tao)}</span>
                </li>
              ))}
            </ul>
          )}
      </section>

      <section className="panel" aria-labelledby="hoan-tien">
        <div className="row wrap">
          <h2 id="hoan-tien" className="section-title"><Undo2 size={20} /> Hoàn tiền</h2>
          <button className="primary" onClick={openRefund}
            disabled={!refundCheck.allowed || checking || query.isFetching}
            title={refundCheck.allowed ? undefined : refundCheck.reason}>
            {checking ? <Loader2 size={16} className="spin" /> : <Undo2 size={16} />} Hoàn toàn phần
          </button>
        </div>
        {!refundCheck.allowed && <p className="muted small">{refundCheck.reason}</p>}
        {query.isFetching && refundCheck.allowed && <p className="muted small">Đang đọc trạng thái mới trước khi cho hoàn…</p>}
        {detail.trang_thai_thanh_toan === 'da_thanh_toan' && !detail.la_giao_dich_chot && refundCheck.allowed && (
          <Notice tone="warning" title="Khoản thu này không được tính cho đơn">
            Tiền đến muộn, thu trùng hoặc không khớp đơn. Hoàn toàn phần sẽ khép cảnh báo và đưa giao dịch ra khỏi danh sách bất thường. Đơn không được mở lại.
          </Notice>
        )}
        {refundNotice && <Notice tone={refundNotice.tone} live>{refundNotice.text}</Notice>}
        {followUp?.kind === 'failed' && refundCheck.allowed && (
          <Notice tone="warning" title={`Yêu cầu hoàn #${followUp.id} không thành công`}>
            Tiền chưa về khách. Xem lý do trong lịch sử bên dưới rồi tạo yêu cầu hoàn mới khi đã xử lý nguyên nhân.
          </Notice>
        )}
        {refundPending && (
          <Notice tone={followUp?.kind === 'unclear' ? 'warning' : 'info'}
            title={followUp?.kind === 'unclear' ? `Chưa rõ kết quả hoàn #${followUp.id}` : 'Đang chờ Stripe xác nhận hoàn'}>
            {followUp?.kind === 'unclear' && 'Stripe có thể đã hoàn tiền. Bấm "Đối soát với Stripe" để tra kết quả. Nếu Stripe chưa nhận, hệ thống gửi lại đúng yêu cầu này. Không hoàn thêm trên Stripe Dashboard. '}
            {poll.polling ? 'Đang tự kiểm tra kết quả…' : poll.exhausted ? 'Đã ngừng tự kiểm tra. Bấm "Làm mới" hoặc "Đối soát với Stripe".' : null}
          </Notice>
        )}
        <RefundHistory detail={detail} />
      </section>

      <section className="panel" aria-labelledby="su-kien">
        <div className="row wrap">
          <h2 id="su-kien" className="section-title">Sự kiện webhook</h2>
          <Link to={`/admin/webhooks?ma_thanh_toan=${detail.ma_thanh_toan}`}>Xem trong bảng webhook</Link>
        </div>
        {detail.su_kien.length === 0
          ? <p className="muted small">Chưa nhận sự kiện nào.</p>
          : (
            <ul className="events">
              {detail.su_kien.map(e => (
                <li key={e.ma_su_kien}>
                  <code>{e.loai_su_kien}</code>
                  <Badge tone={webhookStatusLabel[e.trang_thai_xu_ly].tone}>{webhookStatusLabel[e.trang_thai_xu_ly].label}</Badge>
                  {e.ket_qua_xu_ly && <span className="muted small">→ {e.ket_qua_xu_ly}</span>}
                  <span className="muted small">{formatTime(e.ngay_nhan)}</span>
                </li>
              ))}
            </ul>
          )}
      </section>

      {refundOpen && (
        <RefundDialog detail={detail} onClose={() => setRefundOpen(false)} onDone={(tone, text) => {
          setRefundOpen(false)
          setRefundNotice({ tone, text })
          void poll.restart()
          notifyTabs()
        }} />
      )}
    </AdminPaymentShell>
  )
}

function SnapshotDiff({ before, after }: { before: ReconcileSnapshot; after: ReconcileSnapshot }) {
  const rows: [string, string, string][] = [
    ['Thanh toán', paymentStatusLabel[before.trang_thai_thanh_toan]?.label, paymentStatusLabel[after.trang_thai_thanh_toan]?.label],
    ['Chốt', before.la_giao_dich_chot ? 'Có' : 'Không', after.la_giao_dich_chot ? 'Có' : 'Không'],
    ['Đối soát', reconcileLabel[before.trang_thai_doi_soat]?.label, reconcileLabel[after.trang_thai_doi_soat]?.label],
  ]
  return (
    <table className="diff">
      <caption className="muted small">Bằng chứng trước và sau lần đối soát này</caption>
      <thead><tr><th /><th>Trước</th><th>Sau</th></tr></thead>
      <tbody>
        {rows.map(([label, a, b]) => (
          <tr key={label} className={a !== b ? 'changed' : undefined}><th>{label}</th><td>{a}</td><td>{b}</td></tr>
        ))}
      </tbody>
    </table>
  )
}

function RefundHistory({ detail }: { detail: AdminPaymentDetail }) {
  const refunds = detail.hoan_tien ?? []
  if (refunds.length === 0) return <p className="muted small">Chưa có yêu cầu hoàn.</p>
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr><th>#</th><th>Trạng thái</th><th>Số tiền</th><th>Lý do</th><th>Nguồn</th><th>Mã hoàn</th><th>Gửi</th><th>Tạo / kết thúc</th></tr></thead>
        <tbody>
          {refunds.map(r => (
            <tr key={r.ma_yeu_cau_hoan}>
              <td>#{r.ma_yeu_cau_hoan}</td>
              <td>
                <Badge tone={refundStatusLabel[r.trang_thai_hoan].tone}>{refundStatusLabel[r.trang_thai_hoan].label}</Badge>
                {r.thong_bao_loi && <div className="small text-danger">{r.thong_bao_loi}</div>}
              </td>
              <td className="num">{formatMoney(r.so_tien, r.don_vi_tien_te)}</td>
              <td>{r.ly_do ?? '—'}</td>
              <td>{r.nguon_yeu_cau ?? '—'}{r.ma_nguoi_yeu_cau && <span className="muted small"> · ND #{r.ma_nguoi_yeu_cau}</span>}</td>
              <td><StripeId value={r.ma_hoan_stripe} /></td>
              <td>{r.so_lan_gui ?? '—'}</td>
              <td className="small">{formatTime(r.ngay_tao)}<br />{formatTime(r.ngay_hoan_tat)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Xác nhận hoàn toàn phần có lý do. Một khóa cho mỗi lần mở hộp thoại: bấm hai lần hoặc gửi lại
 * sau mất mạng đều dùng cùng khóa nên BE chỉ tạo một yêu cầu (FE-DQ-T3).
 */
function RefundDialog({ detail, onClose, onDone }: {
  detail: AdminPaymentDetail
  onClose: () => void
  onDone: (tone: 'info' | 'warning' | 'success', text: string) => void
}) {
  const client = useQueryClient()
  const [key] = useState(() => newRequestKey('hoan'))
  const sending = useRef(false)
  const [reason, setReason] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const mutation = useMutation({
    mutationFn: () => paymentApi.refund(detail.ma_thanh_toan, key, reason.trim()),
  })
  const reasonOk = reason.trim().length >= REASON_MIN && reason.trim().length <= 255
  // `detail` được đọc lại khi tab khác báo thay đổi: nếu đã có yêu cầu hoàn thì khóa nút gửi (FE-DQ-T4).
  const latest = canRefund(detail)
  const blocked = !latest.allowed && !mutation.isPending && !mutation.isSuccess

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending.current || !reasonOk || !confirmed || blocked) return
    sending.current = true
    try {
      const result = await mutation.mutateAsync()
      await client.invalidateQueries({ queryKey: ['payments'] })
      const s = result.data.trang_thai_hoan
      if (s === 'thanh_cong') onDone('success', `Stripe đã xác nhận hoàn yêu cầu #${result.data.ma_yeu_cau_hoan}.`)
      else if (s === 'that_bai') onDone('warning', `Stripe từ chối yêu cầu hoàn #${result.data.ma_yeu_cau_hoan}. Xem lý do trong lịch sử.`)
      else if (s === 'can_kiem_tra') onDone('warning', `Yêu cầu hoàn #${result.data.ma_yeu_cau_hoan} đã được ghi nhưng chưa rõ kết quả từ Stripe. Chưa báo là đã hoàn.`)
      else onDone('info', `Đã gửi yêu cầu hoàn #${result.data.ma_yeu_cau_hoan}. Đang chờ Stripe xác nhận, chưa báo là đã hoàn.`)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        // Tab khác hoặc lần bấm trước đã tạo yêu cầu: đọc lại để hiện lịch sử.
        await client.invalidateQueries({ queryKey: ['payments'] })
        onDone('warning', `${error.message} Đã tải lại lịch sử để giải thích.`)
      } else {
        // Mất phản hồi: BE có thể đã ghi yêu cầu. Đọc lại để khóa nút nếu yêu cầu đã có.
        await client.invalidateQueries({ queryKey: ['payments'] })
      }
    } finally {
      sending.current = false
    }
  }

  const uncertain = mutation.error instanceof ApiError && mutation.error.uncertain

  return (
    <Modal title="Xác nhận hoàn toàn phần" onClose={() => { if (!mutation.isPending) onClose() }}>
      <form onSubmit={submit} className="refund-form">
        <p>
          Hoàn <strong>{formatMoney(detail.so_tien, detail.don_vi_tien_te)}</strong> cho lần thử #{detail.ma_thanh_toan}, đơn <code>{detail.ma_hien_thi_don_hang}</code>.
          Không thể hoàn một phần hay hoàn lần hai.
        </p>
        <label htmlFor="ly-do">Lý do hoàn <span className="muted small">(bắt buộc, {REASON_MIN}–255 ký tự)</span></label>
        <textarea id="ly-do" value={reason} onChange={e => setReason(e.target.value)} maxLength={255} rows={3}
          disabled={mutation.isPending} required aria-invalid={reason.length > 0 && !reasonOk} />
        <label className="check">
          <input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} disabled={mutation.isPending} />
          <span>Tôi đã kiểm tra trạng thái mới nhất và xác nhận hoàn toàn bộ số tiền.</span>
        </label>
        {blocked && !latest.allowed && (
          <Notice tone="warning" live title="Trạng thái vừa thay đổi">
            {latest.reason} Không gửi thêm yêu cầu hoàn. Đóng hộp thoại để xem lịch sử.
          </Notice>
        )}
        {mutation.isError && !blocked && (
          <ErrorNotice error={mutation.error}>
            {uncertain && <p>Bấm gửi lại sẽ dùng cùng mã yêu cầu nên không tạo khoản hoàn thứ hai.</p>}
          </ErrorNotice>
        )}
        <div className="row end">
          <button type="button" className="secondary" onClick={onClose} disabled={mutation.isPending}>Đóng</button>
          <button type="submit" className="primary" disabled={!reasonOk || !confirmed || mutation.isPending || blocked} aria-busy={mutation.isPending}>
            {mutation.isPending ? <><Loader2 size={16} className="spin" /> Đang gửi…</> : uncertain && !blocked ? 'Gửi lại yêu cầu' : 'Hoàn tiền'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
