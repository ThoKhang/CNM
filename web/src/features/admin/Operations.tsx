import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Check, Mail, RefreshCw } from 'lucide-react'
import { states, addressLine, orderTotal, useDemo } from '../../demo'
import { Status, Field, Stars } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { Heading, SummaryCard, Table } from './Layout'
import { formatPrice, bikes, skuInfo } from '../catalog/sample'
import { useAuth } from '../auth/useAuth'
import { fetchAdminReviews } from '../orders/reviewApi'
import {
  EVENT_STATUS_LABELS,
  MAIL_TYPE_LABELS,
  fetchAdminMailLogDetail,
  fetchAdminMailLogs,
} from '../support/mailLogApi'
import { ItemRow } from '../orders/Shopping'
import { Progress } from '../orders/Orders'
import { BikeImage } from '../catalog/ShopPanels'
import { emails } from '../support/mailData'

// Giao dịch Stripe thật nằm ở /admin/payments (DQ). Đơn mẫu mở bảng giao dịch đã lọc theo mã đơn.
const paymentsOf = (orderId: string) => '/admin/payments?q=' + encodeURIComponent(orderId)
const adminOrders = '/admin/don-hang'
const paymentCode = (id: string) => 'pi_demo_' + id.slice(-7, -5) + id.slice(-2)
export function Sales() {
  const { orders, setOrders } = useDemo()
  const { id } = useParams()
  const [params, set] = useSearchParams()
  const [cancel, toggle] = useState(params.has('huy'))
  const nav = useNavigate()
  const order = orders.find((o) => o.id === id)
  if (!order)
    return (
      <>
        <Heading>Đơn hàng</Heading>
        <Table
          columns={['Mã đơn', 'Khách hàng', 'Ngày đặt', 'Tổng tiền', 'Đơn hàng', 'Thanh toán']}
          placeholder="Mã đơn hoặc khách hàng"
          filters={['Ngày đặt', 'Trạng thái đơn', 'Thanh toán']}
          rows={orders.map((o) => ({
            cells: [
              o.id,
              o.address.name,
              o.date,
              formatPrice(orderTotal(o)),
              <Status key="status">{states[o.status]}</Status>,
              <Status key="payment">{o.payment}</Status>,
            ],
            tags: [o.date, states[o.status], o.payment],
            url: adminOrders + '/' + o.id,
          }))}
        />
      </>
    )
  const stage = Number(params.get('buoc') ?? order.status)
  const status = Number.isInteger(stage) && states[stage] ? stage : order.status
  const paid = order.payment === 'Đã thu'
  function change(step: number) {
    if (!order) return
    if (step === 4 && paid) nav(paymentsOf(order.id))
    else set({}, { replace: true })
    setOrders(
      orders.map((o) =>
        o === order
          ? { ...o, status: step, payment: step === 4 ? (paid ? 'Đang hoàn' : 'Đã hủy') : o.payment }
          : o,
      ),
    )
    toggle(false)
  }
  return (
    <>
      <Heading
        action={
          status < 3 ? (
            <button className="primary" disabled={!paid} onClick={() => change(status + 1)}>
              <Check size={17} />
              {['Xác nhận đơn', 'Bắt đầu giao', 'Xác nhận đã giao'][status]}
            </button>
          ) : (
            <Link className="primary" to={adminOrders}>
              Danh sách đơn
            </Link>
          )
        }
      >
        {order.id}
      </Heading>
      <section className="panel">
        <Progress status={status} />
      </section>
      <div className="admin-split">
        <section className="panel">
          <h3>Sản phẩm</h3>
          {order.items.map((l) => (
            <ItemRow item={l} key={l.sku} />
          ))}
          <hr />
          <div className="row">
            Phí giao hàng　30.000 ₫<h3>{formatPrice(orderTotal(order))}</h3>
          </div>
        </section>
        <SummaryCard
          title="Thanh toán"
          action={
            <Link className="link" to={paymentsOf(order.id)}>
              Chi tiết
            </Link>
          }
          lines={[
            ['Phương thức', 'Stripe'],
            ['Trạng thái', order.payment],
            ['Giao dịch', paymentCode(order.id)],
            ['Tổng tiền', formatPrice(orderTotal(order))],
          ]}
        />
        <section className="panel">
          <h3>Lịch sử đơn hàng</h3>
          <span>{order.date}　·　Đặt đơn trên website</span>
          {(status === 4 ? [states[4]] : states.slice(0, status + 1)).map((s) => (
            <strong key={s}>{s}</strong>
          ))}
        </section>
        <section className="panel">
          <h3>Giao hàng</h3>
          <strong>
            {order.address.name}　/　{order.address.phone}
          </strong>
          {addressLine(order.address)}
          <hr />
          {order.note || 'Không có ghi chú.'}
        </section>
      </div>
      <div className="row">
        <Link className="link" to={adminOrders}>
          ← Danh sách đơn
        </Link>
        {status === 0 && (
          <button className="secondary" onClick={() => toggle(true)}>
            Hủy đơn hàng
          </button>
        )}
      </div>
      {cancel && status === 0 && (
        <Modal title={'Hủy đơn / ' + order.id} onClose={() => toggle(false)}>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              change(4)
            }}
          >
            <Field title="Lý do hủy">
              <input required placeholder="Nhập lý do hủy đơn" />
            </Field>
            <p className="notice warn">
              Trả sản phẩm về kho{paid ? ' và theo dõi hoàn tiền ' + formatPrice(orderTotal(order)) : ''}.
            </p>
            <div className="row">
              <button type="button" className="secondary" onClick={() => toggle(false)}>
                Quay lại
              </button>
              <button className="primary">Xác nhận hủy</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
export function Ratings() {
  const { isAdmin } = useAuth()
  const { reviews } = useDemo()
  const [selectedIdx, select] = useState(0)
  const [q, setQ] = useState('')
  const [productId, setProductId] = useState('')
  const [star, setStar] = useState<string>('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const adminReviewsQuery = useQuery({
    queryKey: ['admin-reviews', q, productId, star, fromDate, toDate, page],
    queryFn: () =>
      fetchAdminReviews({
        q: q || undefined,
        ma_san_pham: productId || undefined,
        so_sao: star ? Number(star) : undefined,
        tu_ngay: fromDate || undefined,
        den_ngay: toDate || undefined,
        page,
      }),
    enabled: isAdmin,
  })

  if (isAdmin) {
    const apiRows = adminReviewsQuery.data?.data ?? []
    const meta = adminReviewsQuery.data?.meta
    const current = apiRows[selectedIdx] ?? apiRows[0]
    return (
      <>
        <Heading>Đánh giá sản phẩm</Heading>
        <div className="panel">
          <div className="actions">
            <Field title="Tìm kiếm">
              <input
                value={q}
                placeholder="Tìm nội dung, sản phẩm hoặc người viết"
                onChange={(e) => {
                  setQ(e.target.value)
                  setPage(1)
                  select(0)
                }}
              />
            </Field>
            <Field title="Mã sản phẩm">
              <input
                value={productId}
                placeholder="Ví dụ: 1"
                onChange={(e) => {
                  setProductId(e.target.value)
                  setPage(1)
                  select(0)
                }}
              />
            </Field>
            <Field title="Số sao">
              <select
                value={star}
                onChange={(e) => {
                  setStar(e.target.value)
                  setPage(1)
                  select(0)
                }}
              >
                <option value="">Tất cả</option>
                {[5, 4, 3, 2, 1].map((s) => (
                  <option key={s} value={String(s)}>{s} sao</option>
                ))}
              </select>
            </Field>
            <Field title="Từ ngày">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value)
                  setPage(1)
                  select(0)
                }}
              />
            </Field>
            <Field title="Đến ngày">
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value)
                  setPage(1)
                  select(0)
                }}
              />
            </Field>
          </div>
        </div>
        {adminReviewsQuery.isPending && <p className="panel" role="status">Đang tải danh sách đánh giá…</p>}
        {adminReviewsQuery.isError && <p className="notice" role="alert">Không thể tải đánh giá từ máy chủ.</p>}
        {!adminReviewsQuery.isPending && !adminReviewsQuery.isError && (
          <>
            <div className="panel">
              <table className="table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Người viết</th>
                    <th>Số sao</th>
                    <th>Nội dung</th>
                    <th>Ngày gửi</th>
                  </tr>
                </thead>
                <tbody>
                  {apiRows.map((r, idx) => (
                    <tr
                      key={r.ma_danh_gia}
                      className={idx === selectedIdx ? 'active' : undefined}
                      onClick={() => select(idx)}
                    >
                      <td>{r.ten_san_pham}</td>
                      <td>{r.ten_nguoi_danh_gia}</td>
                      <td><Stars value={r.so_sao} /></td>
                      <td>{r.noi_dung_danh_gia || '—'}</td>
                      <td>{new Date(r.ngay_tao).toLocaleDateString('vi-VN')}</td>
                    </tr>
                  ))}
                  {!apiRows.length && (
                    <tr>
                      <td colSpan={5} className="muted">Không có đánh giá phù hợp.</td>
                    </tr>
                  )}
                </tbody>
              </table>
              {meta && meta.last_page > 1 && (
                <div className="actions">
                  <button
                    type="button"
                    className="secondary"
                    disabled={meta.page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1))
                      select(0)
                    }}
                  >
                    Trang trước
                  </button>
                  <span className="muted">Trang {meta.page} / {meta.last_page}</span>
                  <button
                    type="button"
                    className="secondary"
                    disabled={meta.page >= meta.last_page}
                    onClick={() => {
                      setPage((p) => Math.min(meta.last_page, p + 1))
                      select(0)
                    }}
                  >
                    Trang sau
                  </button>
                </div>
              )}
            </div>
            {current && (
              <div className="panel">
                <div className="row">
                  <h3>Nội dung đánh giá</h3>
                  <Link className="link" to={'/san-pham/' + current.duong_dan_tinh}>
                    Xem xe →
                  </Link>
                </div>
                <div className="actions">
                  <strong>{current.ten_nguoi_danh_gia}</strong>
                  <Stars value={current.so_sao} />
                  {current.ma_sku && <span>{current.ma_sku}</span>}
                </div>
                <p>{current.noi_dung_danh_gia || 'Không có nhận xét chữ.'}</p>
              </div>
            )}
          </>
        )}
      </>
    )
  }

  const rows = [
    ...reviews.map((r) => ({ ...r, name: 'Minh An' })),
    {
      sku: 'DH01-DEN-M-275',
      name: 'Minh An',
      stars: 5,
      text: 'Xe đúng màu, cỡ khung vừa với mình.',
      date: '18/12/2026',
    },
    { sku: 'AERO-R1-54', name: 'Đức Lâm', stars: 4, text: 'Khung nhẹ, sang số êm.', date: '15/12/2026' },
  ]
  const item = rows[selectedIdx] || rows[0]
  const product = skuInfo(item.sku).bike
  return (
    <>
      <Heading>Đánh giá sản phẩm</Heading>
      <Table
        placeholder="Tìm nội dung hoặc người đánh giá"
        columns={['Sản phẩm', 'Người viết', 'Số sao', 'Nội dung', 'Ngày gửi']}
        selected={selectedIdx}
        onSelect={select}
        filters={['Sản phẩm', 'Số sao', 'Ngày gửi']}
        rows={rows.map((r) => {
          const b = bikes.find((x) => x.variants.some((v) => v.sku === r.sku))!
          return {
            cells: [
              <span key="product" className="product-cell">
                <BikeImage bike={b} />
                {b.name}
              </span>,
              r.name,
              <Stars key="rating" value={r.stars} />,
              r.text,
              r.date,
            ],
            tags: [b.name, r.stars + ' sao', r.date],
          }
        })}
      />
      <div className="panel">
        <div className="row">
          <h3>Nội dung đánh giá</h3>
          <Link className="link" to={'/san-pham/' + product.id}>
            Xem xe →
          </Link>
        </div>
        <div className="actions">
          <strong>{item.name}</strong>
          <Stars value={item.stars} />
          {item.sku}
        </div>
        <p>{item.text}</p>
      </div>
    </>
  )
}
export function MailLog() {
  const { isAdmin } = useAuth()
  const [selectedIdx, select] = useState(0)
  const [retried, retry] = useState(false)
  const [maSuKien, setMaSuKien] = useState('')
  const [loaiThu, setLoaiThu] = useState('')
  const [trangThaiGui, setTrangThaiGui] = useState('')
  const [trangThaiSuKien, setTrangThaiSuKien] = useState('')
  const [maDonHang, setMaDonHang] = useState('')
  const [page, setPage] = useState(1)

  const mailLogsQuery = useQuery({
    queryKey: ['admin-mail-logs', maSuKien, loaiThu, trangThaiGui, trangThaiSuKien, maDonHang, page],
    queryFn: () =>
      fetchAdminMailLogs({
        ma_su_kien: maSuKien || undefined,
        loai_mau_mail: loaiThu || undefined,
        trang_thai_gui: trangThaiGui || undefined,
        trang_thai_su_kien: trangThaiSuKien || undefined,
        ma_don_hang: maDonHang || undefined,
        page,
      }),
    enabled: isAdmin,
  })

  const apiRows = mailLogsQuery.data?.data ?? []
  const selectedRow = apiRows[selectedIdx] ?? apiRows[0]
  const detailQuery = useQuery({
    queryKey: ['admin-mail-log-detail', selectedRow?.ma_lich_su_mail ?? ''],
    queryFn: () => fetchAdminMailLogDetail(selectedRow!.ma_lich_su_mail),
    enabled: Boolean(isAdmin && selectedRow?.ma_lich_su_mail),
  })

  if (isAdmin) {
    const meta = mailLogsQuery.data?.meta
    const detail = detailQuery.data
    return (
      <>
        <Heading
          action={
            <Link className="primary" to="/email/xac-thuc">
              <Mail size={18} />
              Xem mẫu email
            </Link>
          }
        >
          Lịch sử gửi email
        </Heading>
        <div className="panel">
          <div className="actions">
            <Field title="Mã sự kiện">
              <input
                value={maSuKien}
                placeholder="Lọc theo mã sự kiện"
                onChange={(e) => {
                  setMaSuKien(e.target.value)
                  setPage(1)
                  select(0)
                }}
              />
            </Field>
            <Field title="Mã đơn hàng">
              <input
                value={maDonHang}
                placeholder="Ví dụ: 101"
                onChange={(e) => {
                  setMaDonHang(e.target.value)
                  setPage(1)
                  select(0)
                }}
              />
            </Field>
            <Field title="Loại thư">
              <select
                value={loaiThu}
                onChange={(e) => {
                  setLoaiThu(e.target.value)
                  setPage(1)
                  select(0)
                }}
              >
                <option value="">Tất cả</option>
                {Object.entries(MAIL_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
            <Field title="Kết quả lượt gửi">
              <select
                value={trangThaiGui}
                onChange={(e) => {
                  setTrangThaiGui(e.target.value)
                  setPage(1)
                  select(0)
                }}
              >
                <option value="">Tất cả</option>
                <option value="thanh_cong">Thành công</option>
                <option value="that_bai">Thất bại</option>
              </select>
            </Field>
            <Field title="Trạng thái sự kiện">
              <select
                value={trangThaiSuKien}
                onChange={(e) => {
                  setTrangThaiSuKien(e.target.value)
                  setPage(1)
                  select(0)
                }}
              >
                <option value="">Tất cả</option>
                {Object.entries(EVENT_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </Field>
          </div>
        </div>
        {mailLogsQuery.isPending && <p className="panel" role="status">Đang tải lịch sử gửi email…</p>}
        {mailLogsQuery.isError && (
          <p className="notice" role="alert">
            Không thể tải nhật ký email từ máy chủ (kiểm tra quyền quản trị hoặc kết nối API).
          </p>
        )}
        {!mailLogsQuery.isPending && !mailLogsQuery.isError && (
          <>
            <div className="panel">
              <table className="table">
                <thead>
                  <tr>
                    <th>Loại thư</th>
                    <th>Người nhận</th>
                    <th>Thời điểm</th>
                    <th>Lần thử</th>
                    <th>Kết quả</th>
                    <th>Sự kiện</th>
                  </tr>
                </thead>
                <tbody>
                  {apiRows.map((m, idx) => (
                    <tr
                      key={m.ma_lich_su_mail}
                      className={idx === selectedIdx ? 'active' : undefined}
                      onClick={() => select(idx)}
                    >
                      <td>{MAIL_TYPE_LABELS[m.loai_mau_mail] ?? m.loai_mau_mail}</td>
                      <td>{m.email_nguoi_nhan}</td>
                      <td>{new Date(m.thoi_gian_gui).toLocaleString('vi-VN')}</td>
                      <td>{m.lan_thu ?? '—'}</td>
                      <td>
                        <Status>{m.trang_thai_gui === 'thanh_cong' ? 'Thành công' : 'Thất bại'}</Status>
                      </td>
                      <td>
                        {m.trang_thai_su_kien
                          ? (EVENT_STATUS_LABELS[m.trang_thai_su_kien] ?? m.trang_thai_su_kien)
                          : 'Bản ghi cũ'}
                      </td>
                    </tr>
                  ))}
                  {!apiRows.length && (
                    <tr>
                      <td colSpan={6} className="muted">Chưa có bản ghi nhật ký email phù hợp.</td>
                    </tr>
                  )}
                </tbody>
              </table>
              {meta && meta.last_page > 1 && (
                <div className="actions">
                  <button
                    type="button"
                    className="secondary"
                    disabled={meta.page <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1))
                      select(0)
                    }}
                  >
                    Trang trước
                  </button>
                  <span className="muted">Trang {meta.page} / {meta.last_page}</span>
                  <button
                    type="button"
                    className="secondary"
                    disabled={meta.page >= meta.last_page}
                    onClick={() => {
                      setPage((p) => Math.min(meta.last_page, p + 1))
                      select(0)
                    }}
                  >
                    Trang sau
                  </button>
                </div>
              )}
            </div>
            {selectedRow && (
              <div className="panel">
                <h3>
                  Chi tiết　/　{MAIL_TYPE_LABELS[selectedRow.loai_mau_mail] ?? selectedRow.loai_mau_mail}
                </h3>
                <p className="muted">
                  Mã sự kiện: {selectedRow.ma_su_kien ?? 'Không có'} · Người nhận: {selectedRow.email_nguoi_nhan}
                </p>
                {selectedRow.thong_bao_loi && (
                  <p className="notice warn">{selectedRow.thong_bao_loi}</p>
                )}
                {detailQuery.isPending && <p className="muted">Đang tải các lần thử của sự kiện…</p>}
                {detail && detail.cac_lan_thu.length > 0 && (
                  <div className="stack">
                    <strong>Các lần thử theo mã sự kiện ({detail.cac_lan_thu.length})</strong>
                    {detail.cac_lan_thu.map((attempt) => (
                      <div className="row" key={attempt.ma_lich_su_mail}>
                        <span>
                          Lần {attempt.lan_thu ?? '—'} ·{' '}
                          {new Date(attempt.thoi_gian_gui).toLocaleString('vi-VN')}
                        </span>
                        <Status>
                          {attempt.trang_thai_gui === 'thanh_cong' ? 'Thành công' : 'Thất bại'}
                        </Status>
                        <span className="muted">{attempt.thong_bao_loi ?? 'Không có lỗi'}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </>
    )
  }

  const list = [emails[1], emails[2], emails[0], ...emails.slice(3)]
  const item = list[selectedIdx] || list[0]
  return (
    <>
      <Heading
        action={
          <Link className="primary" to="/email/xac-thuc">
            <Mail size={18} />
            Xem mẫu email
          </Link>
        }
      >
        Lịch sử gửi email
      </Heading>
      <Table
        columns={['Loại thư', 'Người nhận', 'Thời điểm', 'Số lần thử', 'Kết quả']}
        placeholder="Mã đơn hoặc email"
        filters={['Tất cả loại thư', 'Trạng thái gửi']}
        selected={selectedIdx}
        onSelect={select}
        rows={list.map((m, j) => {
          const state = j || retried ? 'Đã gửi' : 'Thất bại'
          return {
            cells: [
              m.title,
              'm***@example.com',
              '26/12　10:0' + j,
              j ? 1 : retried ? 3 : 2,
              <Status key="status">{state}</Status>,
            ],
            query: j ? 'XD-20261226-0001' : '',
            tags: [m.title, state],
          }
        })}
      />
      <div className="panel">
        <div className="row">
          <h3>Chi tiết　/　{item.title}</h3>
          <Link className="link" to={'/email/' + item.slug}>
            Xem mẫu
          </Link>
        </div>
        {selectedIdx === 0 && !retried ? (
          <>
            <p className="notice warn">Máy chủ gửi thư không phản hồi. Hệ thống đã thử 2 lần.</p>
            <button className="secondary end" onClick={() => retry(true)}>
              <RefreshCw size={17} />
              Thử gửi lại
            </button>
          </>
        ) : (
          <p className="notice good">Đã gửi · Dữ liệu mẫu</p>
        )}
      </div>
    </>
  )
}
