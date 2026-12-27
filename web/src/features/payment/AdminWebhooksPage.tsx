import { useRef, useState, type FormEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Eye, Loader2, RefreshCw, RotateCw, Search } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { paymentApi } from './api.ts'
import { paymentKeys, useCrossTabSync } from './hooks.ts'
import { canRetryWebhook, formatTime, shortId, webhookStatusLabel } from './status.ts'
import { ApiError, type WebhookEvent, type WebhookFilters, type WebhookStatus } from './types.ts'
import { Badge, ErrorNotice, Notice, Pagination, AdminPaymentShell, StripeId, UpdatedAt } from './ui.tsx'

const EVENT_TYPES = [
  'checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed',
  'checkout.session.expired', 'refund.created', 'refund.updated', 'refund.failed', 'charge.refunded',
]

type RetryOutcome = { id: string; tone: 'success' | 'danger' | 'warning'; text: string }

/** A11-10, A11-11: lịch sử webhook và xử lý lại sự kiện phù hợp (FE-DQ-5). */
export function AdminWebhooksPage() {
  const notifyTabs = useCrossTabSync()
  const client = useQueryClient()
  const [params, setParams] = useSearchParams()
  const filters: WebhookFilters = {
    q: params.get('q') ?? '',
    trang_thai_xu_ly: (params.get('trang_thai_xu_ly') ?? '') as WebhookStatus | '',
    loai_su_kien: params.get('loai_su_kien') ?? '',
    ma_thanh_toan: params.get('ma_thanh_toan') ?? '',
    page: Number(params.get('page') ?? 1) || 1,
    per_page: 12,
  }
  const [q, setQ] = useState(filters.q ?? '')
  const [openId, setOpenId] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<RetryOutcome | null>(null)
  const inFlight = useRef(new Set<string>())

  const query = useQuery({
    queryKey: paymentKeys.webhooks(filters),
    queryFn: () => paymentApi.listWebhooks(filters),
    placeholderData: keepPreviousData,
    retry: false,
  })

  const retry = useMutation({
    mutationFn: (id: string) => paymentApi.retryWebhook(id),
  })

  async function runRetry(event: WebhookEvent) {
    // Khóa theo từng sự kiện: bấm lặp không gửi yêu cầu thứ hai khi yêu cầu đầu chưa xong.
    if (inFlight.current.has(event.ma_su_kien) || !canRetryWebhook(event)) return
    inFlight.current.add(event.ma_su_kien)
    setOutcome(null)
    try {
      const res = await retry.mutateAsync(event.ma_su_kien)
      const ok = res.data.trang_thai_xu_ly === 'da_xu_ly'
      setOutcome({
        id: event.ma_su_kien,
        tone: ok ? 'success' : 'danger',
        text: ok
          ? `Sự kiện #${event.ma_su_kien} đã xử lý. Kết quả từ BE: ${res.data.ket_qua_lan_nay ?? res.data.ket_qua_xu_ly ?? '—'}.`
          : `Sự kiện #${event.ma_su_kien} vẫn lỗi: ${res.data.thong_bao_loi ?? 'không rõ'} (lần xử lý thứ ${res.data.so_lan_xu_ly}).`,
      })
    } catch (error) {
      const e = error instanceof ApiError ? error : null
      setOutcome({
        id: event.ma_su_kien,
        tone: e?.code === 'DA_XU_LY' ? 'warning' : 'danger',
        text: e?.code === 'DA_XU_LY' ? `Sự kiện #${event.ma_su_kien} đã được xử lý xong trước đó (có thể từ tab khác).` : e?.message ?? 'Không gửi được yêu cầu.',
      })
    } finally {
      inFlight.current.delete(event.ma_su_kien)
      await client.invalidateQueries({ queryKey: ['payments'] })
      notifyTabs()
    }
  }

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  function search(event: FormEvent) {
    event.preventDefault()
    update({ q: q.trim() || null })
  }

  const retryingId = retry.isPending ? retry.variables : null

  return (
    <AdminPaymentShell>
      <div className="row wrap page-head">
        <h1 className="page-title">Sự kiện webhook Stripe</h1>
        <div className="row">
          <UpdatedAt at={query.dataUpdatedAt} fetching={query.isFetching} />
          <button className="secondary" onClick={() => query.refetch()} disabled={query.isFetching}><RefreshCw size={16} /> Làm mới</button>
        </div>
      </div>

      <form className="filters" onSubmit={search} role="search">
        <label className="grow">
          <span>Mã sự kiện hoặc đối tượng</span>
          <div className="input-icon">
            <Search size={16} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="evt_…, cs_…, re_…" />
          </div>
        </label>
        <label>
          <span>Trạng thái</span>
          <select value={filters.trang_thai_xu_ly} onChange={e => update({ trang_thai_xu_ly: e.target.value })}>
            <option value="">Tất cả</option>
            {Object.entries(webhookStatusLabel).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label>
          <span>Loại sự kiện</span>
          <select value={filters.loai_su_kien} onChange={e => update({ loai_su_kien: e.target.value })}>
            <option value="">Tất cả</option>
            {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        {filters.ma_thanh_toan && (
          <span className="chip">Lần thử #{filters.ma_thanh_toan}
            <button type="button" aria-label="Bỏ lọc lần thử" onClick={() => update({ ma_thanh_toan: null })}>×</button>
          </span>
        )}
        <button className="primary" type="submit">Tìm</button>
      </form>

      {outcome && <Notice tone={outcome.tone} live>{outcome.text}</Notice>}
      {query.isError && <ErrorNotice error={query.error} />}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr><th>Nhận lúc</th><th>Sự kiện</th><th>Loại</th><th>Đối tượng</th><th>Lần thử</th><th>Trạng thái</th><th>Xử lý / yêu cầu lại</th><th /></tr>
          </thead>
          <tbody>
            {query.data?.data.map(e => {
              const busy = retryingId === e.ma_su_kien
              return (
                <tr key={e.ma_su_kien}>
                  <td className="small">{formatTime(e.ngay_nhan)}</td>
                  <td><StripeId value={e.ma_su_kien_stripe} /></td>
                  <td><code className="small">{e.loai_su_kien}</code></td>
                  <td><StripeId value={e.ma_doi_tuong_stripe} /></td>
                  <td>{e.ma_thanh_toan ? <Link to={`/admin/payments/${e.ma_thanh_toan}`}>#{e.ma_thanh_toan}</Link> : '—'}</td>
                  <td>
                    <Badge tone={webhookStatusLabel[e.trang_thai_xu_ly].tone}>{webhookStatusLabel[e.trang_thai_xu_ly].label}</Badge>
                    {e.ket_qua_xu_ly && <div className="muted small">{e.ket_qua_xu_ly}</div>}
                  </td>
                  <td className="num">{e.so_lan_xu_ly} / {e.so_lan_yeu_cau_xu_ly_lai}</td>
                  <td className="actions-cell">
                    <button className="icon-mini" aria-label={`Chi tiết sự kiện ${e.ma_su_kien}`} onClick={() => setOpenId(e.ma_su_kien)}><Eye size={16} /></button>
                    {canRetryWebhook(e) && (
                      <button className="secondary compact" onClick={() => runRetry(e)} disabled={busy} aria-busy={busy}>
                        {busy ? <Loader2 size={14} className="spin" /> : <RotateCw size={14} />} {busy ? 'Đang gửi…' : 'Xử lý lại'}
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
            {query.data?.data.length === 0 && <tr><td colSpan={8} className="empty">Không có sự kiện phù hợp.</td></tr>}
            {query.isPending && <tr><td colSpan={8} className="empty">Đang tải…</td></tr>}
          </tbody>
        </table>
      </div>
      {query.data && (
        <Pagination page={query.data.meta.page} lastPage={query.data.meta.last_page} total={query.data.meta.total}
          onPage={p => update({ page: String(p) })} />
      )}

      {openId && (
        <WebhookDetail id={openId} onClose={() => setOpenId(null)} busy={retryingId === openId} onRetry={runRetry} />
      )}
    </AdminPaymentShell>
  )
}

function WebhookDetail({ id, onClose, busy, onRetry }: { id: string; onClose: () => void; busy: boolean; onRetry: (e: WebhookEvent) => void }) {
  const query = useQuery({ queryKey: paymentKeys.webhook(id), queryFn: () => paymentApi.getWebhook(id), retry: false })
  const e = query.data
  return (
    <Modal title={`Sự kiện #${id}`} onClose={onClose}>
      {query.isPending && <p className="muted">Đang tải…</p>}
      {query.isError && <ErrorNotice error={query.error} />}
      {e && (
        <div className="webhook-detail">
          <dl className="facts">
            <div><dt>Loại</dt><dd><code>{e.loai_su_kien}</code></dd></div>
            <div><dt>Mã Stripe</dt><dd><StripeId value={e.ma_su_kien_stripe} /></dd></div>
            <div><dt>Trạng thái</dt><dd><Badge tone={webhookStatusLabel[e.trang_thai_xu_ly].tone}>{webhookStatusLabel[e.trang_thai_xu_ly].label}</Badge></dd></div>
            <div><dt>Kết quả</dt><dd>{e.ket_qua_xu_ly ?? '—'}</dd></div>
            <div><dt>Stripe tạo lúc</dt><dd>{formatTime(e.thoi_gian_tao_stripe)}</dd></div>
            <div><dt>Nhận / xử lý</dt><dd>{formatTime(e.ngay_nhan)} · {formatTime(e.ngay_xu_ly)}</dd></div>
            <div><dt>Số lần xử lý</dt><dd>{e.so_lan_xu_ly} · yêu cầu lại {e.so_lan_yeu_cau_xu_ly_lai}{e.ma_nguoi_yeu_cau_xu_ly_lai && ` (ND #${e.ma_nguoi_yeu_cau_xu_ly_lai})`}</dd></div>
          </dl>
          {e.thong_bao_loi && (
            <Notice tone="danger" title="Lỗi xử lý">
              {/* Hiển thị dạng văn bản thuần, không render HTML từ máy chủ. */}
              <p className="pre">{e.thong_bao_loi.slice(0, 500)}</p>
            </Notice>
          )}
          <h3 className="small-title">Tóm tắt đối tượng Stripe</h3>
          <p className="muted small">Chỉ gồm trường cần đối chiếu. BE đã loại email, địa chỉ và dữ liệu thẻ.</p>
          <SafeObject value={e.tom_tat_doi_tuong ?? {}} />
          <div className="row end">
            {canRetryWebhook(e)
              ? (
                <button className="primary" disabled={busy} onClick={() => onRetry(e)}>
                  {busy ? <><Loader2 size={16} className="spin" /> Đang gửi…</> : <><RotateCw size={16} /> Xử lý lại</>}
                </button>
              )
              : <span className="muted small">Sự kiện đã xử lý xong, không cần xử lý lại.</span>}
          </div>
        </div>
      )}
    </Modal>
  )
}

function SafeObject({ value }: { value: Record<string, unknown> }) {
  const entries = Object.entries(value)
  if (entries.length === 0) return <p className="muted small">Không có dữ liệu.</p>
  const show = (v: unknown): string => {
    if (v == null) return '—'
    if (typeof v === 'string') return /^(cs|pi|ch|re|evt)_/.test(v) ? shortId(v) : v
    if (typeof v === 'object') return Object.entries(v as Record<string, unknown>).map(([k, x]) => `${k}: ${show(x)}`).join(', ')
    return String(v)
  }
  return (
    <dl className="facts compact">
      {entries.map(([k, v]) => <div key={k}><dt><code>{k}</code></dt><dd>{show(v)}</dd></div>)}
    </dl>
  )
}
