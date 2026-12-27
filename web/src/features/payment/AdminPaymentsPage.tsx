import { useState, type FormEvent } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { AlertTriangle, ArrowUpRight, ChevronDown, RefreshCw, RotateCcw, Search } from 'lucide-react'
import { SearchBox } from '../../components/UI'
import { Heading } from '../admin/Layout'
import { paymentApi } from './api.ts'
import { paymentKeys, useCrossTabSync } from './hooks.ts'
import { formatMoney, paymentStatusLabel, reconcileLabel } from './status.ts'
import type { PaymentFilters, PaymentStatus, ReconcileStatus } from './types.ts'
import { AdminPager, AdminPaymentShell, ErrorNotice, ModeBadge, StatusPill, StripeId, TimeCell, UpdatedAt } from './ui.tsx'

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
  const invalidRange = !!filters.tu_ngay && !!filters.den_ngay && filters.den_ngay < filters.tu_ngay
  const query = useQuery({
    queryKey: paymentKeys.adminList(filters),
    queryFn: () => paymentApi.listPayments(filters),
    placeholderData: keepPreviousData,
    retry: false,
    enabled: !invalidRange,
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

  const rows = query.data?.data ?? []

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
        Giao dịch Stripe
      </Heading>
      {query.isError && <ErrorNotice error={query.error} />}

      <section className="table-wrap admin-list" aria-label="Danh sách giao dịch">
        <form className="table-controls" role="search" onSubmit={search}>
          <SearchBox placeholder="Mã cs_, pi_, ch_, re_ hoặc mã đơn" value={q} onChange={setQ} />
          <label className="select">
            <select aria-label="Trạng thái thanh toán" value={filters.trang_thai_thanh_toan}
              onChange={e => update({ trang_thai_thanh_toan: e.target.value })}>
              <option value="">Mọi trạng thái thanh toán</option>
              {Object.entries(paymentStatusLabel).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <ChevronDown size={16} />
          </label>
          <label className="select">
            <select aria-label="Trạng thái đối soát" value={filters.trang_thai_doi_soat}
              onChange={e => update({ trang_thai_doi_soat: e.target.value })}>
              <option value="">Mọi trạng thái đối soát</option>
              {Object.entries(reconcileLabel).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <ChevronDown size={16} />
          </label>
          <button className="primary" type="submit"><Search size={16} /> Tìm</button>
        </form>
        <div className="table-controls">
          <label className="pay-date">
            Từ ngày
            <input type="date" value={filters.tu_ngay} max={filters.den_ngay || undefined}
              onChange={e => update({ tu_ngay: e.target.value })} />
          </label>
          <label className="pay-date">
            Đến ngày
            <input type="date" value={filters.den_ngay} min={filters.tu_ngay || undefined}
              onChange={e => update({ den_ngay: e.target.value })} />
          </label>
          <button type="button" className="chip" aria-pressed={!!filters.bat_thuong}
            onClick={() => update({ bat_thuong: filters.bat_thuong ? null : '1' })}>
            <AlertTriangle size={16} /> Chỉ giao dịch bất thường
          </button>
          <button type="button" className="secondary" disabled={params.size === 0}
            onClick={() => { setQ(''); setParams({}) }}>
            <RotateCcw size={16} /> Xóa bộ lọc
          </button>
        </div>
        {invalidRange && <p className="error-text" role="alert">Ngày kết thúc phải sau ngày bắt đầu.</p>}

        <div className="admin-table" aria-busy={query.isFetching}>
          {query.isError && !query.data ? <p className="error-text">Không tải được danh sách giao dịch.</p>
            : query.isPending ? <p role="status">Đang tải giao dịch…</p>
              : rows.length === 0 ? <p role="status">{params.size ? 'Không có giao dịch phù hợp.' : 'Chưa có giao dịch nào.'}</p>
                : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Lần thử</th><th>Đơn hàng</th><th>Số tiền</th><th>Thanh toán</th><th>Đối soát</th>
                          <th>Mã phiên Stripe</th><th>Tạo lúc</th><th aria-label="Thao tác" />
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map(p => {
                          const pay = paymentStatusLabel[p.trang_thai_thanh_toan]
                          const rec = reconcileLabel[p.trang_thai_doi_soat]
                          return (
                            <tr key={p.ma_thanh_toan}>
                              <td><Link to={`/admin/payments/${p.ma_thanh_toan}`}>#{p.ma_thanh_toan}</Link></td>
                              <td>
                                <div className="cell-stack">
                                  <code>{p.ma_hien_thi_don_hang ?? p.ma_don_hang}</code>
                                  {p.la_giao_dich_chot && <span className="cell-note">Lần thu được chốt</span>}
                                </div>
                              </td>
                              <td>{formatMoney(p.so_tien, p.don_vi_tien_te)}</td>
                              <td><StatusPill tone={pay?.tone}>{pay?.label ?? p.trang_thai_thanh_toan}</StatusPill></td>
                              <td>
                                <div className="cell-inline">
                                  <StatusPill tone={rec?.tone}>{rec?.label ?? p.trang_thai_doi_soat}</StatusPill>
                                  {!!p.so_canh_bao_mo && (
                                    <span className="alert-count" title="Cảnh báo chưa xử lý"><AlertTriangle size={14} /> {p.so_canh_bao_mo}</span>
                                  )}
                                </div>
                              </td>
                              <td><StripeId value={p.ma_phien_stripe} /></td>
                              <td><TimeCell iso={p.ngay_tao} /></td>
                              <td>
                                <Link to={`/admin/payments/${p.ma_thanh_toan}`} aria-label={`Xem lần thử #${p.ma_thanh_toan}`}>
                                  <ArrowUpRight size={19} />
                                </Link>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
          {query.data && (
            <AdminPager meta={query.data.meta} unit="giao dịch" onPage={p => update({ page: String(p) })} />
          )}
        </div>
      </section>
    </AdminPaymentShell>
  )
}
