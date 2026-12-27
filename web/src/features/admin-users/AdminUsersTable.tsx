import { Eye, Pencil } from 'lucide-react'
import { Status } from '../../components/UI'
import { AdminUserActions, type UserActions } from './AdminUserActions'
import type { AdminUserItem } from './types'

type UserAction = (user: AdminUserItem) => void
type Props = UserActions & {
  users: AdminUserItem[]
  onEdit: UserAction
  onViewDetail: UserAction
}

export function AdminUsersTable({ users, onEdit, onViewDetail, guard, onAction }: Props) {
  return (
    <div className="table-scroll">
      <table aria-label="Danh sách người dùng">
        <thead>
          <tr>
            <th>ID</th><th>Người dùng</th><th>Liên hệ</th><th>Liên kết MXH</th>
            <th>Vai trò</th><th>Trạng thái</th><th>Số đơn</th><th>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {users.map(user => {
            const active = user.trang_thai_hoat_dong
            const admin = user.vai_tro === 'admin'
            return (
              <tr key={user.ma_nguoi_dung}>
                <td data-label="ID">{user.ma_nguoi_dung}</td>
                <td data-label="Người dùng">
                  <div><strong>{user.ho_ten}</strong><small>@{user.ten_dang_nhap}</small></div>
                </td>
                <td data-label="Liên hệ">
                  <div>{user.email}<small>{user.so_dien_thoai || 'Chưa có SĐT'}</small></div>
                </td>
                <td data-label="Liên kết MXH">
                  <div>{user.nha_cung_cap_da_lien_ket.length
                    ? user.nha_cung_cap_da_lien_ket.map(provider =>
                      <div key={provider}>{provider === 'google' ? 'Google' : 'Facebook'}</div>)
                    : <span className="muted">Chưa liên kết</span>}</div>
                </td>
                <td data-label="Vai trò">
                  <span className={admin ? 'status' : 'status user-customer'}>{admin ? 'Quản trị viên' : 'Khách hàng'}</span>
                </td>
                <td data-label="Trạng thái"><Status>{active ? 'Hoạt động' : 'Đã khóa'}</Status></td>
                <td data-label="Số đơn">{user.so_don_hang ?? '—'}</td>
                <td>
                  <div className="user-row-actions">
                    <button className="icon-button" onClick={() => onViewDetail(user)}
                      aria-label={'Xem chi tiết ' + user.ho_ten} title="Xem chi tiết"><Eye size={17} /></button>
                    <button className="icon-button" onClick={() => onEdit(user)}
                      aria-label={'Sửa ' + user.ho_ten} title="Sửa"><Pencil size={17} /></button>
                    <AdminUserActions compact user={user} guard={guard} onAction={onAction} />
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
