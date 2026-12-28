import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { Modal } from '../../components/Modal'
import { ApiError } from '../../lib/http'
import { useRetryAfter } from '../auth/useRetryAfter'
import { createAdminUser, updateAdminUser } from './api'
import { readAdminUserForm } from './adminUserForm'
import { UserErrorMessage } from './AdminUserError'
import type { AdminUserItem, CreateAdminUserPayload } from './types'

type Props = {
  user?: AdminUserItem
  roleReason?: string | null
  onClose: () => void
  onSaved: (saved: AdminUserItem) => void
}
type FieldName = keyof CreateAdminUserPayload

export function AdminUserFormModal({ user, roleReason, onClose, onSaved }: Props) {
  const [errors, setErrors] = useState<Partial<Record<FieldName, string[]>>>({})
  const [message, setMessage] = useState<ReactNode>(null)
  const [busy, setBusy] = useState(false)
  const pending = useRef<AbortController | null>(null)
  const { seconds, startCountdown } = useRetryAfter()
  useEffect(() => () => pending.current?.abort(), [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || seconds) return
    const form = event.currentTarget
    const result = readAdminUserForm(new FormData(form), user, !roleReason)
    setErrors(result.errors)
    setMessage(null)
    const firstError = Object.keys(result.errors)[0]
    if (firstError) {
      form.querySelector<HTMLElement>('[name="' + firstError + '"]')?.focus()
      return
    }
    if (result.mode === 'update' && !Object.keys(result.payload).length) {
      setMessage('Chưa có thay đổi để lưu.')
      form.closest('dialog')?.scrollTo(0, 0)
      return
    }
    const request = new AbortController()
    pending.current = request
    setBusy(true)
    try {
      const saved = result.mode === 'create'
        ? await createAdminUser(result.payload, request.signal)
        : await updateAdminUser(result.id, result.payload, request.signal)
      if (!request.signal.aborted) onSaved(saved)
    } catch (error) {
      if (request.signal.aborted || (error instanceof ApiError && error.isCanceled)) return
      if (error instanceof ApiError) {
        if (error.status === 422) setErrors(error.errors)
        if (error.status === 429) startCountdown(error.retryAfterSeconds)
      }
      setMessage(<UserErrorMessage error={error} />)
      form.closest('dialog')?.scrollTo(0, 0)
    } finally {
      pending.current = null
      if (!request.signal.aborted) setBusy(false)
    }
  }

  function field(name: FieldName, label: string, control: ReactNode, hint?: string | null) {
    const error = errors[name]?.join(' ')
    return (
      <div className="field">
        <label htmlFor={'admin-' + name}>{label}</label>
        {control}
        {hint && <small className="muted" id={name + '-hint'}>{hint}</small>}
        {error && <small role="alert" className="danger" id={name + '-error'}>{error}</small>}
      </div>
    )
  }

  function attributes(name: FieldName) {
    return {
      id: 'admin-' + name, name, 'aria-invalid': !!errors[name],
      'aria-describedby': errors[name] ? name + '-error' : undefined,
    }
  }

  function close() {
    if (!pending.current) onClose()
  }

  return (
    <Modal title={user ? 'Chỉnh sửa tài khoản' : 'Tạo tài khoản'} onClose={close}>
      <form className="stack admin-user-form" method="post" noValidate onSubmit={submit} aria-busy={busy}>
        {message && <div className="notice warn" role="alert">{message}</div>}
        <fieldset className="pair" disabled={busy}>
          {field('ho_ten', 'Họ và tên',
            <input {...attributes('ho_ten')} required maxLength={150} defaultValue={user?.ho_ten} />)}
          {field('ten_dang_nhap', 'Tên đăng nhập',
            <input {...attributes('ten_dang_nhap')} required maxLength={50} autoCapitalize="none"
              autoComplete="off" defaultValue={user?.ten_dang_nhap} />)}
          {field('email', 'Email',
            <input {...attributes('email')} type="email" required maxLength={255} defaultValue={user?.email} />)}
          {field('so_dien_thoai', 'Số điện thoại',
            <input {...attributes('so_dien_thoai')} type="tel" defaultValue={user?.so_dien_thoai ?? ''} />)}
          {field('vai_tro', 'Vai trò',
            <select {...attributes('vai_tro')} disabled={!!roleReason} defaultValue={user?.vai_tro ?? 'user'}
              aria-describedby={roleReason ? 'vai_tro-hint' : errors.vai_tro ? 'vai_tro-error' : undefined}>
              <option value="user">Khách hàng</option>
              <option value="admin">Quản trị viên</option>
            </select>, roleReason)}
          {!user && field('trang_thai_hoat_dong', 'Trạng thái',
            <select {...attributes('trang_thai_hoat_dong')} defaultValue="1">
              <option value="1">Hoạt động</option>
              <option value="0">Đã khóa</option>
            </select>)}
          {field('mat_khau', user ? 'Mật khẩu mới' : 'Mật khẩu',
            <input {...attributes('mat_khau')} type="password" autoComplete="new-password" required={!user} />,
            user ? 'Để trống nếu giữ nguyên mật khẩu.' : 'Ít nhất 8 ký tự.')}
          {field('mat_khau_confirmation', user ? 'Xác nhận mật khẩu mới' : 'Xác nhận mật khẩu',
            <input {...attributes('mat_khau_confirmation')} type="password" autoComplete="new-password" required={!user} />)}
        </fieldset>
        <div className="actions">
          <button type="button" className="secondary" disabled={busy} onClick={close}>Hủy</button>
          <button type="submit" className="primary" disabled={busy || seconds > 0}>
            <Check size={17} />
            {busy ? 'Đang lưu…' : seconds ? 'Thử lại sau ' + seconds + ' giây' :
              user ? 'Lưu thay đổi' : 'Tạo tài khoản'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
