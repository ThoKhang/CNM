import { useEffect, useState } from 'react'
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ChevronDown, ChevronLeft, ChevronRight, Plus, Search, UserCheck, Users, UserX, X } from 'lucide-react'
import { useDemo } from '../../demo'
import { ApiError } from '../../lib/http'
import { Heading } from '../admin/Layout'
import { useAuth } from '../auth/useAuth'
import { fetchAdminUserDetail, fetchAdminUsers } from './api'
import { evaluateAdminUserGuard } from './userAdminRules'
import { AdminUserFormModal } from './AdminUserFormModal'
import { AdminUsersTable, type UserActions } from './AdminUsersTable'
import { AdminUserError } from './AdminUserError'
import type { AdminUserItem, AdminUsersQuery } from './types'
import './adminUsers.css'

const base = '/admin/nguoi-dung'
const userKey = ['admin', 'users'] as const
const defaults: AdminUsersQuery = { q: '', vai_tro: 'all', trang_thai: 'all', page: 1, per_page: 12 }
const requestOptions = { retry: false, refetchOnWindowFocus: false, networkMode: 'always' } as const

function UserMetrics({ data }: { data?: Awaited<ReturnType<typeof fetchAdminUsers>> }) {
  const active = data?.items.filter(item => item.trang_thai_hoat_dong).length ?? 0
  return (
    <div className="metrics user-metrics">
      <section className="panel">
        <div className="row">Tài khoản phù hợp<Users size={19} /></div>
        <strong>{data?.meta.total.toLocaleString('vi-VN') ?? '—'}</strong>
      </section>
      <section className="panel">
        <div className="row">Hoạt động trên trang<UserCheck size={19} /></div>
        <strong>{data ? active : '—'}</strong>
      </section>
      <section className="panel">
        <div className="row">Đã khóa trên trang<UserX size={19} /></div>
        <strong>{data ? data.items.length - active : '—'}</strong>
      </section>
    </div>
  )
}

export function AdminUsersSection({ edit, onViewDetail, onToggleLock }: UserActions & { edit: boolean }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { user, refreshMe } = useAuth()
  const { notify } = useDemo()
  const [filters, setFilters] = useState(defaults)
  const [term, setTerm] = useState('')
  const [editor, setEditor] = useState<AdminUserItem | 'create' | null>(null)
  const q = term.trim()
  const searching = q !== filters.q

  useEffect(() => {
    if (!searching) return
    const timer = window.setTimeout(() => setFilters(prev => ({ ...prev, q, page: 1 })), 300)
    return () => window.clearTimeout(timer)
  }, [q, searching])

  // Đổi key ngay khi gõ để AbortController của Query hủy GET cũ trong lúc chờ debounce.
  const list = useQuery({
    ...requestOptions, queryKey: [...userKey, 'list', searching ? null : filters],
    queryFn: ({ signal }) => fetchAdminUsers(filters, signal),
    enabled: !searching,
  })
  // Chỉ cần tải riêng hồ sơ khi mở trực tiếp đường dẫn /:id/sua.
  const direct = useQuery({
    ...requestOptions, queryKey: [...userKey, 'edit', id],
    queryFn: edit && id ? ({ signal }) => fetchAdminUserDetail(id, signal) : skipToken,
  })
  const selected = edit ? (id ? direct.data : 'create') : editor
  const target = selected && selected !== 'create' ? selected : undefined
  const currentId = user?.ma_nguoi_dung ?? ''
  const needCount = !!onToggleLock || (target?.vai_tro === 'admin' &&
    target.trang_thai_hoat_dong && target.ma_nguoi_dung !== currentId)
  const admins = useQuery({
    ...requestOptions, queryKey: [...userKey, 'active-admins'],
    queryFn: async ({ signal }) => {
      const result = await fetchAdminUsers({ vai_tro: 'admin', trang_thai: 'active', per_page: 1 }, signal)
      return result.meta.total
    },
    enabled: needCount,
  })

  function guard(item: AdminUserItem) {
    const rules = evaluateAdminUserGuard(item, currentId, admins.data ?? 0)
    if (!rules.isSelf && item.vai_tro === 'admin' && item.trang_thai_hoat_dong &&
        (admins.isFetching || admins.error || admins.data === undefined)) {
      const trace = admins.error instanceof ApiError && admins.error.requestId ? ' Mã tra cứu: ' + admins.error.requestId : ''
      const reason = admins.error ? 'Chưa xác minh được số quản trị viên đang hoạt động.' + trace : 'Đang kiểm tra quyền…'
      return { roleReason: reason, lockReason: reason }
    }
    return rules
  }

  function close() {
    if (edit) void navigate(base, { replace: true })
    else setEditor(null)
  }

  function saved(item: AdminUserItem) {
    notify(target ? 'Đã cập nhật tài khoản.' : 'Đã tạo tài khoản.')
    close()
    void client.invalidateQueries({ queryKey: userKey })
    if (item.ma_nguoi_dung === currentId) void refreshMe(true)
  }

  function change(filter: Partial<AdminUsersQuery>) {
    setFilters({ ...filters, q, page: 1, ...filter })
  }

  const { data, error, isFetching, isPending } = list
  const meta = data?.meta
  const busy = isFetching || isPending || searching
  if (id && !edit) return <Navigate replace to={base} />

  return (
    <>
      <Heading action={<button className="primary" disabled={busy || edit} onClick={() => setEditor('create')}>
        <Plus size={18} />Tạo tài khoản
      </button>}>Người dùng</Heading>
      <UserMetrics data={busy || error ? undefined : data} />
      <section className="table-wrap admin-users" aria-label="Quản lý người dùng">
        <div className="table-controls">
          <div className="search">
            <Search size={19} />
            <input type="search" aria-label="Tìm người dùng" placeholder="Họ tên, tên đăng nhập hoặc email"
              value={term} maxLength={255} onChange={e => setTerm(e.target.value)} />
            {term && <button className="icon-button" aria-label="Xóa từ khóa"
              onClick={() => { setTerm(''); change({ q: '' }) }}><X size={17} /></button>}
          </div>
          <label className="select">
            <select aria-label="Vai trò" value={filters.vai_tro}
              onChange={e => change({ vai_tro: e.target.value as AdminUsersQuery['vai_tro'] })}>
              <option value="all">Tất cả vai trò</option>
              <option value="user">Khách hàng</option>
              <option value="admin">Quản trị viên</option>
            </select><ChevronDown size={16} />
          </label>
          <label className="select">
            <select aria-label="Trạng thái" value={filters.trang_thai}
              onChange={e => change({ trang_thai: e.target.value as AdminUsersQuery['trang_thai'] })}>
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="locked">Đã khóa</option>
            </select><ChevronDown size={16} />
          </label>
        </div>
        {busy ? <div className="admin-table"><p role="status">Đang tải danh sách người dùng…</p></div>
          : error ? <AdminUserError error={error} updatedAt={list.errorUpdatedAt} retry={() => void list.refetch()} />
          : data && meta && (
            <div className="admin-table">
              {data.items.length ? (
                <AdminUsersTable users={data.items} onEdit={setEditor} onViewDetail={onViewDetail}
                  onToggleLock={onToggleLock} lockReason={item => guard(item).lockReason} />
              ) : (
                <div className="empty">
                  <p role="status">Không tìm thấy tài khoản phù hợp.</p>
                  <button className="secondary" onClick={() => { setTerm(''); setFilters(defaults) }}>
                    Đặt lại bộ lọc
                  </button>
                </div>
              )}
              <div className="row pagination">
                <small>{meta.total.toLocaleString('vi-VN')} tài khoản · Trang {meta.page} / {meta.last_page}</small>
                <div className="actions">
                  <button className="chip" disabled={meta.page <= 1} onClick={() => change({ page: meta.page - 1 })}>
                    <ChevronLeft size={16} />Trang trước
                  </button>
                  <button className="chip" disabled={meta.page >= meta.last_page} onClick={() => change({ page: meta.page + 1 })}>
                    Trang sau<ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          )}
      </section>
      {edit && id && (direct.error ? (
        <>
          <AdminUserError error={direct.error} updatedAt={direct.errorUpdatedAt} retry={() => void direct.refetch()} />
          <button className="link" onClick={close}>Quay lại danh sách</button>
        </>
      ) : direct.isPending && <p role="status">Đang tải tài khoản…</p>)}
      {selected && !direct.error && (
        <AdminUserFormModal user={target} roleReason={target ? guard(target).roleReason : null}
          onClose={close} onSaved={saved} />
      )}
    </>
  )
}
