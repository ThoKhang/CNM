import { useState } from 'react'
import { useQuery, type UseQueryResult } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { Status } from '../../components/UI'
import { formatMoney, formatTime, orderStatusLabel, paymentStatusLabel } from '../payment/status'
import { AdminUserActions, type UserActions } from './AdminUserActions'
import { AdminUserError } from './AdminUserError'
import { fetchAdminUserSpending } from './api'
import { orderHistory, type OrderSelection } from './orderHistory'
import type { AdminUserDetail, AdminUserOrderSummary } from './types'

const paymentLabels: Record<string, { label: string }> = paymentStatusLabel
const orderLabels: Record<string, string> = { ...orderStatusLabel, da_xac_nhan: 'Đã xác nhận' }

function Spending({ user }: { user: AdminUserDetail }) {
  const known = user.tong_chi_tieu ?? ((user.so_don_hang ?? user.tong_don_hang) === 0 ? 0 : null)
  const amount = useQuery({
    queryKey: ['admin', 'users', 'spending', user.ma_nguoi_dung],
    queryFn: ({ signal }) => fetchAdminUserSpending(user.ma_nguoi_dung, signal),
    enabled: known === null, gcTime: 0, retry: false, refetchOnWindowFocus: false, networkMode: 'always',
  })
  if (known !== null) return formatMoney(known)
  if (amount.isFetching) return 'Đang tính…'
  if (amount.error) return (
    <div role="alert">
      Chưa xác định
      <button className="link" onClick={() => void amount.refetch()}>Thử lại</button>
    </div>
  )
  return <>{formatMoney(amount.data)}<small>Đơn đã thanh toán</small></>
}

function OrderList({ orders }: { orders: AdminUserOrderSummary[] }) {
  if (!orders.length) return <p role="status" className="muted">Tài khoản chưa phát sinh đơn hàng.</p>
  return (
    <ul>
      {orders.map(order => {
        const payment = order.trang_thai_thanh_toan
        return (
          <li key={order.ma_don_hang}>
            <div>
              <strong>{order.ma_hien_thi}</strong>
              <small>{formatTime(order.ngay_tao)}</small>
            </div>
            <div>
              <span>{orderLabels[order.trang_thai_don_hang] ?? order.trang_thai_don_hang}</span>
              <small>{payment ? paymentLabels[payment]?.label ?? payment : 'Chưa rõ thanh toán'}</small>
            </div>
            <strong>{formatMoney(order.tong_thanh_toan)}</strong>
          </li>
        )
      })}
    </ul>
  )
}

function OrderHistory({ view, setPage }: { view: ReturnType<typeof orderHistory>; setPage: (page: number) => void }) {
  const { page, options } = view
  const history = useQuery(options)
  if (history.isPending || history.isFetching) return <p role="status">Đang tải đơn hàng trang {page}…</p>
  if (history.error) return (
    <AdminUserError error={history.error} updatedAt={history.errorUpdatedAt} retry={() => void history.refetch()} />
  )
  const { items, meta } = history.data
  if (page > meta.last_page) return (
    <div className="row">
      <p role="status">Trang này không còn đơn hàng.</p>
      <button type="button" className="chip" onClick={() => setPage(1)}>Về trang đầu</button>
    </div>
  )
  return (
    <>
      <nav className="row order-pages" aria-label="Phân trang đơn hàng">
        <button type="button" className="chip" disabled={page === 1} onClick={() => setPage(page - 1)}>
          <ChevronLeft size={16} />Trang trước
        </button>
        <small role="status">{meta.total} đơn · Trang {page} / {meta.last_page}</small>
        <button type="button" className="chip" disabled={page >= meta.last_page} onClick={() => setPage(page + 1)}>
          Trang sau<ChevronRight size={16} />
        </button>
      </nav>
      <OrderList orders={items} />
    </>
  )
}

function UserOrders({ user }: { user: AdminUserDetail }) {
  const [selection, setSelection] = useState<OrderSelection>()
  const view = orderHistory(user, selection)
  const { expanded, hasMore } = view
  const setPage = (page: number) => setSelection({ userId: user.ma_nguoi_dung, page })
  return (
    <section className="recent-orders">
      <div className="row">
        <h3>{expanded ? 'Lịch sử đơn hàng' : 'Đơn hàng gần nhất'}</h3>
        {hasMore && (
          <button type="button" className="chip" aria-expanded={expanded}
            onClick={() => expanded ? setSelection(undefined) : setPage(1)}>
            {expanded ? 'Thu gọn' : 'Xem thêm đơn hàng'}
          </button>
        )}
      </div>
      {expanded ? <OrderHistory view={view} setPage={setPage} /> : <OrderList orders={user.don_hang_gan_day} />}
    </section>
  )
}

function Profile({ user, guard, onAction }: UserActions & { user: AdminUserDetail }) {
  const verified = user.thoi_gian_xac_thuc_email
  const methods = user.nha_cung_cap_da_lien_ket.map(provider => provider === 'google' ? 'Google' : 'Facebook')
  const profile = [
    ['Email', user.email],
    ['Xác thực email', verified ? 'Đã xác thực · ' + formatTime(verified) : 'Chưa xác thực'],
    ['Số điện thoại', user.so_dien_thoai ?? 'Chưa có'],
    ['Vai trò', user.vai_tro === 'admin' ? 'Quản trị viên' : 'Khách hàng'],
    ['Mật khẩu', user.co_mat_khau ? 'Đã thiết lập' : 'Chưa thiết lập'],
    ['Tài khoản liên kết', methods.join(', ') || 'Chưa liên kết'],
    ['Ngày tạo', formatTime(user.ngay_tao)],
    ['Cập nhật lần cuối', formatTime(user.ngay_cap_nhat)],
  ]
  return (
    <>
      <div className="row">
        <div>
          <h3>{user.ho_ten}</h3>
          <p className="muted">@{user.ten_dang_nhap} · ID {user.ma_nguoi_dung}</p>
        </div>
        <Status>{user.trang_thai_hoat_dong ? 'Hoạt động' : 'Đã khóa'}</Status>
      </div>
      <dl className="user-profile">
        {profile.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <dl className="user-totals">
        <div><dt>Địa chỉ</dt><dd>{user.so_dia_chi}</dd></div>
        <div><dt>Tổng số đơn</dt><dd>{user.so_don_hang ?? user.tong_don_hang}</dd></div>
        <div><dt>Tổng chi tiêu</dt><dd><Spending user={user} /></dd></div>
      </dl>
      <AdminUserActions user={user} guard={guard} onAction={onAction} />
      <UserOrders user={user} />
    </>
  )
}

type Props = UserActions & {
  detail: UseQueryResult<AdminUserDetail>
  onClose: () => void
  message: string
}

export function AdminUserDetailModal({ detail, message, onClose, ...actions }: Props) {
  return (
    <Modal title="Chi tiết người dùng" onClose={onClose}>
      <div className="stack user-detail">
        {message && <p className="notice good" role="status">{message}</p>}
        {detail.isFetching || detail.isPending ? <p role="status">Đang tải hồ sơ…</p>
          : detail.error ? <AdminUserError error={detail.error} updatedAt={detail.errorUpdatedAt}
            retry={() => void detail.refetch()} />
          : <Profile key={detail.data.ma_nguoi_dung} user={detail.data} {...actions} />}
      </div>
    </Modal>
  )
}
