import { useRef, useState, type FormEvent } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { ChevronDown, Eye, Loader2, RefreshCw, RotateCcw, RotateCw, Search, X } from 'lucide-react'
import { SearchBox } from '../../components/UI'
import { Heading } from '../admin/Layout'
import { Modal } from '../../components/Modal'
import { paymentApi } from './api.ts'
import { paymentKeys, useCrossTabSync } from './hooks.ts'
import { canRetryWebhook, formatTime, shortId, webhookStatusLabel } from './status.ts'
import { ApiError, type WebhookEvent, type WebhookFilters, type WebhookStatus } from './types.ts'
import { AdminPager, AdminPaymentShell, Badge, ErrorNotice, ModeBadge, Notice, StatusPill, StripeId, TimeCell, UpdatedAt } from './ui.tsx'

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
  // Ref chặn bấm lặp ngay lập tức, state giữ nút của từng sự kiện khóa khi nhiều sự kiện cùng gửi.
  const inFlight = useRef(new Set<string>())
  const [retrying, setRetrying] = useState<ReadonlySet<string>>(new Set())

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
    setRetrying(new Set(inFlight.current))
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
      // Đọc lại trước khi mở khóa để nút không hiện lại với trạng thái cũ.
      await client.invalidateQueries({ queryKey: ['payments'] })
      inFlight.current.delete(event.ma_su_kien)
      setRetrying(new Set(inFlight.current))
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

  const rows = query.data?.data ?? []
  const filtered = !!(filters.q || filters.trang_thai_xu_ly || filters.loai_su_kien || filters.ma_thanh_toan)

  return (
    <AdminPaymentShell>
      <Heading action={
        <div className="actions">
          <ModeBadge />
          <UpdatedAt at={query.dataUpdatedAt} fetching={query.isFetching} />
          <button className="secondary" onClick={() => query.refetch()} disabled={query.isFetching}>
            <RefreshCw size={16} className={query.isFetching ? 'spin' : undefined} /> Làm mới
          </button>
        </div>
      }>
        Webhook Stripe
      </Heading>
      {outcome && <Notice tone={outcome.tone} live>{outcome.text}</Notice>}
      {query.isError && <ErrorNotice error={query.error} />}

      <section className="table-wrap admin-list" aria-label="Danh sách sự kiện webhook">
        <form className="table-controls" role="search" onSubmit={search}>
          <SearchBox placeholder="Mã evt_, cs_, pi_ hoặc re_" value={q} onChange={setQ} />
          <label className="select">
            <select aria-label="Trạng thái xử lý" value={filters.trang_thai_xu_ly}
              onChange={e => update({ trang_thai_xu_ly: e.target.value })}>
              <option value="">Mọi trạng thái xử lý</option>
              {Object.entries(webhookStatusLabel).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <ChevronDown size={16} />
          </label>
          <label className="select">
            <select aria-label="Loại sự kiện" value={filters.loai_su_kien} onChange={e => update({ loai_su_kien: e.target.value })}>
              <option value="">Mọi loại sự kiện</option>
              {EVENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <ChevronDown size={16} />
          </label>
          <button className="primary" type="submit"><Search size={16} /> Tìm</button>
          {filtered && (
            <button type="button" className="secondary" onClick={() => { setQ(''); setParams({}) }}>
              <RotateCcw size={16} /> Xóa bộ lọc
            </button>
          )}
        </form>
        {filters.ma_thanh_toan && (
          <div className="table-controls">
            <button type="button" className="chip" aria-pressed="true" onClick={() => update({ ma_thanh_toan: null })}>
              Lần thử #{filters.ma_thanh_toan} <X size={14} aria-label="Bỏ lọc lần thử" />
            </button>
          </div>
        )}

        <div className="admin-table" aria-busy={query.isFetching}>
          {query.isError && !query.data ? <p className="error-text">Không tải được danh sách sự kiện.</p>
            : query.isPending ? <p role="status">Đang tải sự kiện…</p>
              : rows.length === 0 ? <p role="status">{filtered ? 'Không có sự kiện phù hợp.' : 'Chưa nhận sự kiện nào từ Stripe.'}</p>
                : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Nhận lúc</th><th>Sự kiện</th><th>Loại</th><th>Đối tượng</th><th>Lần thử</th>
                          <th>Trạng thái</th><th title="Số lần xử lý / số lần quản trị yêu cầu xử lý lại">Lượt xử lý</th><th aria-label="Thao tác" />
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(e => {
                          const busy = retrying.has(e.ma_su_kien)
                          const st = webhookStatusLabel[e.trang_thai_xu_ly]
                          return (
                            <tr key={e.ma_su_kien}>
                              <td><TimeCell iso={e.ngay_nhan} /></td>
                              <td><StripeId value={e.ma_su_kien_stripe} /></td>
                              <td><code>{e.loai_su_kien}</code></td>
                              <td><StripeId value={e.ma_doi_tuong_stripe} /></td>
                              <td>{e.ma_thanh_toan ? <Link to={`/admin/payments/${e.ma_thanh_toan}`}>#{e.ma_thanh_toan}</Link> : '—'}</td>
                              <td>
                                <div className="cell-stack">
                                  <StatusPill tone={st?.tone}>{st?.label ?? e.trang_thai_xu_ly}</StatusPill>
                                  {e.ket_qua_xu_ly && <span className="cell-note">{e.ket_qua_xu_ly}</span>}
                                </div>
                              </td>
                              <td title="Xử lý / yêu cầu lại">{e.so_lan_xu_ly} / {e.so_lan_yeu_cau_xu_ly_lai}</td>
                              <td>
                                <div className="row-actions">
                                  {canRetryWebhook(e) && (
                                    <button className="secondary" onClick={() => runRetry(e)} disabled={busy} aria-busy={busy}>
                                      {busy ? <Loader2 size={14} className="spin" /> : <RotateCw size={14} />} {busy ? 'Đang gửi…' : 'Xử lý lại'}
                                    </button>
                                  )}
                                  <button className="icon-mini" aria-label={`Chi tiết sự kiện ${e.ma_su_kien}`} onClick={() => setOpenId(e.ma_su_kien)}>
                                    <Eye size={18} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
          {query.data && (
            <AdminPager meta={query.data.meta} unit="sự kiện" onPage={p => update({ page: String(p) })} />
          )}
        </div>
      </section>

      {openId && (
        <WebhookDetail id={openId} onClose={() => setOpenId(null)} busy={retrying.has(openId)} onRetry={runRetry}
          outcome={outcome?.id === openId ? outcome : null} />
      )}
    </AdminPaymentShell>
  )
}

function WebhookDetail({ id, onClose, busy, onRetry, outcome }: {
  id: string; onClose: () => void; busy: boolean; onRetry: (e: WebhookEvent) => void; outcome: RetryOutcome | null
}) {
  const query = useQuery({ queryKey: paymentKeys.webhook(id), queryFn: () => paymentApi.getWebhook(id), retry: false })
  const e = query.data
  return (
    <Modal title={`Sự kiện #${id}`} onClose={onClose}>
      {query.isPending && <p className="muted">Đang tải…</p>}
      {query.isError && <ErrorNotice error={query.error} />}
      {e && (
        <div className="webhook-detail">
          {/* Hộp thoại che thông báo của trang nên hiện kết quả ngay tại đây. */}
          {outcome && <Notice tone={outcome.tone} live>{outcome.text}</Notice>}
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
