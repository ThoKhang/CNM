import { useState, type FormEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { AlertTriangle, RefreshCw, Search } from 'lucide-react'
import { paymentApi } from './api.ts'
import { paymentKeys, useCrossTabSync } from './hooks.ts'
import { formatMoney, formatTime, paymentStatusLabel, reconcileLabel } from './status.ts'
import type { PaymentFilters, PaymentStatus, ReconcileStatus } from './types.ts'
import { Badge, ErrorNotice, Pagination, PaymentBadge, AdminPaymentShell, StripeId, UpdatedAt } from './ui.tsx'

function readFilters(params: URLSearchParams): PaymentFilters {
  return {
    q: params.get('q') ?? '',
    trang_thai_thanh_toan: (params.get('trang_thai_thanh_toan') ?? '') as PaymentStatus | '',
    trang_thai_doi_soat: (params.get('trang_thai_doi_soat') ?? '') as ReconcileStatus | '',
    bat_thuong: params.get('bat_thuong') === '1',
    tu_ngay: params.get('tu_ngay') ?? '',
    den_ngay: params.get('den_ngay') ?? '',
    page: Number(params.get('page') ?? 1) || 1,
    per_page: 12,
  }
}

/** A11: tìm mã Stripe, lọc, xem lần thử. Bộ lọc nằm trên URL để chia sẻ và quay lại. */
export function AdminPaymentsPage() {
  useCrossTabSync()
  const [params, setParams] = useSearchParams()
  const filters = readFilters(params)
  const [q, setQ] = useState(filters.q ?? '')
  const query = useQuery({
    queryKey: paymentKeys.adminList(filters),
    queryFn: () => paymentApi.listPayments(filters),
    placeholderData: keepPreviousData,
    retry: false,
    enabled: !(filters.tu_ngay && filters.den_ngay && filters.den_ngay < filters.tu_ngay),
  })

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

  const invalidRange = !!filters.tu_ngay && !!filters.den_ngay && filters.den_ngay < filters.tu_ngay

  return (
    <AdminPaymentShell>
      <div className="row wrap page-head">
        <h1 className="page-title">Giao dịch thanh toán</h1>
        <div className="row">
          <UpdatedAt at={query.dataUpdatedAt} fetching={query.isFetching} />
          <button className="secondary" onClick={() => query.refetch()} disabled={query.isFetching}>
            <RefreshCw size={16} /> Làm mới
          </button>
        </div>
      </div>

      <form className="filters" onSubmit={search} role="search">
        <label className="grow">
          <span>Tìm mã</span>
          <div className="input-icon">
            <Search size={16} />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="cs_…, pi_…, ch_…, re_… hoặc mã đơn" />
          </div>
        </label>
        <label>
          <span>Trạng thái thanh toán</span>
          <select value={filters.trang_thai_thanh_toan} onChange={e => update({ trang_thai_thanh_toan: e.target.value })}>
            <option value="">Tất cả</option>
            {Object.entries(paymentStatusLabel).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label>
          <span>Đối soát</span>
          <select value={filters.trang_thai_doi_soat} onChange={e => update({ trang_thai_doi_soat: e.target.value })}>
            <option value="">Tất cả</option>
            {Object.entries(reconcileLabel).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </label>
        <label>
          <span>Từ ngày</span>
          <input type="date" value={filters.tu_ngay} onChange={e => update({ tu_ngay: e.target.value })} />
        </label>
        <label>
          <span>Đến ngày</span>
          <input type="date" value={filters.den_ngay} min={filters.tu_ngay || undefined} onChange={e => update({ den_ngay: e.target.value })} />
        </label>
        <label className="check">
          <input type="checkbox" checked={!!filters.bat_thuong} onChange={e => update({ bat_thuong: e.target.checked ? '1' : null })} />
          <span>Chỉ giao dịch bất thường</span>
        </label>
        <button className="primary" type="submit">Tìm</button>
        {params.size > 0 && <button type="button" className="link-button" onClick={() => { setQ(''); setParams({}) }}>Xóa lọc</button>}
      </form>
      {invalidRange && <p className="text-danger small">Ngày kết thúc phải sau ngày bắt đầu.</p>}

      {query.isError && <ErrorNotice error={query.error} />}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th><th>Đơn</th><th>Số tiền</th><th>Thanh toán</th><th>Đối soát</th><th>Mã phiên</th><th>Tạo lúc</th>
            </tr>
          </thead>
          <tbody>
            {query.data?.data.map(p => (
              <tr key={p.ma_thanh_toan}>
                <td><Link to={`/admin/payments/${p.ma_thanh_toan}`}>#{p.ma_thanh_toan}</Link></td>
                <td>
                  <code>{p.ma_hien_thi_don_hang ?? p.ma_don_hang}</code>
                  {p.la_giao_dich_chot && <Badge tone="success">Chốt</Badge>}
                </td>
                <td className="num">{formatMoney(p.so_tien, p.don_vi_tien_te)}</td>
                <td><PaymentBadge status={p.trang_thai_thanh_toan} /></td>
                <td>
                  <Badge tone={reconcileLabel[p.trang_thai_doi_soat].tone}>{reconcileLabel[p.trang_thai_doi_soat].label}</Badge>
                  {!!p.so_canh_bao_mo && (
                    <span className="alert-count" title="Cảnh báo chưa xử lý"><AlertTriangle size={14} /> {p.so_canh_bao_mo}</span>
                  )}
                </td>
                <td><StripeId value={p.ma_phien_stripe} /></td>
                <td>{formatTime(p.ngay_tao)}</td>
              </tr>
            ))}
            {query.data?.data.length === 0 && (
              <tr><td colSpan={7} className="empty">Không có giao dịch phù hợp.</td></tr>
            )}
            {query.isPending && <tr><td colSpan={7} className="empty">Đang tải…</td></tr>}
          </tbody>
        </table>
      </div>
      {query.data && (
        <Pagination page={query.data.meta.page} lastPage={query.data.meta.last_page} total={query.data.meta.total}
          onPage={p => update({ page: String(p) })} />
      )}
    </AdminPaymentShell>
  )
}
