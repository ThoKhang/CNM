import { useEffect, useState } from 'react'
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from 'react-router'
import { ChevronDown, ChevronLeft, ChevronRight, Plus, Search, UserCheck, Users, UserX, X } from 'lucide-react'
import { useDemo } from '../../demo'
import { ApiError } from '../../lib/http'
import { Heading } from '../admin/Layout'
import { useAuth } from '../auth/useAuth'
import { fetchAdminUserDetail, fetchAdminUsers } from './api'
import { evaluateAdminUserGuard } from './userAdminRules'
import { AdminUserFormModal } from './AdminUserFormModal'
import { AdminUsersTable } from './AdminUsersTable'
import { AdminUserDetailModal } from './AdminUserDetailModal'
import { AdminUserStatusModal } from './AdminUserStatusModal'
import { AdminUserError } from './AdminUserError'
import type { AdminUserAction, AdminUserItem, AdminUsersQuery } from './types'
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

export function AdminUsersSection({ edit }: { edit: boolean }) {
  const { id } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const { user, refreshMe } = useAuth()
  const { notify } = useDemo()
  const [filters, setFilters] = useState(defaults)
  const [term, setTerm] = useState('')
  const [editor, setEditor] = useState<AdminUserItem | 'create' | null>(null)
  const [viewId, setViewId] = useState<string>()
  const [message, setMessage] = useState<{ userId: string; text: string }>()
  const [confirmation, setConfirmation] = useState<{ user: AdminUserItem; action: AdminUserAction } | null>(null)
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
  const detailId = id ?? viewId
  const detail = useQuery({
    ...requestOptions, queryKey: [...userKey, 'detail', detailId], gcTime: 0,
    queryFn: detailId ? ({ signal }) => fetchAdminUserDetail(detailId, signal) : skipToken,
  })
  const selected = edit ? (id ? detail.data : 'create') : editor
  const target = selected && selected !== 'create' ? selected : undefined
  const currentId = user?.ma_nguoi_dung ?? ''
  const needCount = [target, detail.data, confirmation?.user, ...(list.data?.items ?? [])].some(item =>
    item?.vai_tro === 'admin' && item.trang_thai_hoat_dong && item.ma_nguoi_dung !== currentId)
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
    if (rules.isSelf) return { ...rules, roleReason: 'Không thể tự thay đổi vai trò.' }
    if (item.vai_tro === 'admin' && item.trang_thai_hoat_dong &&
        (admins.isFetching || admins.error || admins.data === undefined)) {
      const trace = admins.error instanceof ApiError && admins.error.requestId ? ' Mã tra cứu: ' + admins.error.requestId : ''
      const reason = admins.error ? 'Chưa xác minh được số quản trị viên đang hoạt động.' + trace : 'Đang kiểm tra quyền…'
      return { ...rules, isLastActiveAdmin: false, canChangeRole: false, canToggleLock: false, canDeactivate: false,
        roleReason: reason, lockReason: reason, deactivateReason: reason }
    }
    return rules
  }

  function close() {
    if (edit || id) void navigate(base, { replace: true })
    setEditor(null)
    setViewId(undefined)
    setMessage(undefined)
  }

  function onAction(item: AdminUserItem, action: AdminUserAction) {
    const rules = guard(item)
    if (action === 'deactivate' ? !rules.canDeactivate : !rules.canToggleLock) return
    setMessage(undefined)
    setConfirmation({ user: item, action })
  }

  function statusSaved(success: string) {
    setConfirmation(null)
    if (detailId && confirmation?.user.ma_nguoi_dung === detailId) setMessage({ userId: detailId, text: success })
    else notify(success)
    void client.invalidateQueries({ queryKey: userKey })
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
  const rules = confirmation && guard(confirmation.user)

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
                <AdminUsersTable users={data.items} onEdit={setEditor} onViewDetail={item => setViewId(item.ma_nguoi_dung)}
                  guard={guard} onAction={onAction} />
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
      {edit && id && (detail.error ? (
        <>
          <AdminUserError error={detail.error} updatedAt={detail.errorUpdatedAt} retry={() => void detail.refetch()} />
          <button className="link" onClick={close}>Quay lại danh sách</button>
        </>
      ) : detail.isPending && <p role="status">Đang tải tài khoản…</p>)}
      {selected && !detail.error && (
        <AdminUserFormModal user={target} roleReason={target ? guard(target).roleReason : null}
          onClose={close} onSaved={saved} />
      )}
      {!edit && detailId && <AdminUserDetailModal key={detailId} detail={detail} onClose={close}
        message={message?.userId === detailId ? message.text : ''} guard={guard} onAction={onAction} />}
      {confirmation && rules && <AdminUserStatusModal {...confirmation}
        blocked={confirmation.action === 'deactivate' ? rules.deactivateReason : rules.lockReason}
        onClose={() => setConfirmation(null)} onSaved={statusSaved} />}
    </>
  )
}
