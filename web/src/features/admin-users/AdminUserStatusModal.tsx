import { useEffect, useRef, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Modal } from '../../components/Modal'
import { ApiError } from '../../lib/http'
import { useRetryAfter } from '../auth/useRetryAfter'
import { applyAdminUserAction } from './api'
import { reasonLimit } from './userAdminRules'
import { UserErrorMessage } from './AdminUserError'
import type { AdminUserAction, AdminUserItem } from './types'

const labels = { lock: 'Khóa tài khoản', unlock: 'Mở khóa', deactivate: 'Vô hiệu hóa tài khoản' }
const messages = { lock: 'Đã khóa tài khoản.', unlock: 'Đã mở khóa tài khoản.', deactivate: 'Đã vô hiệu hóa tài khoản.' }

type Props = {
  user: AdminUserItem
  action: AdminUserAction
  blocked: string | null
  onClose: () => void
  onSaved: (message: string) => void
}

export function AdminUserStatusModal({ user, action, blocked, onClose, onSaved }: Props) {
  const pending = useRef<AbortController | null>(null)
  useEffect(() => () => pending.current?.abort(), [])
  const { seconds, startCountdown } = useRetryAfter()
  const { mutate, isPending, error } = useMutation({
    networkMode: 'always', retry: false, gcTime: 0,
    mutationFn: ({ reason, signal }: { reason: string; signal: AbortSignal }) =>
      applyAdminUserAction(user.ma_nguoi_dung, action, reason, signal),
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending.current || isPending || seconds || blocked) return
    const reason = String(new FormData(event.currentTarget).get('ly_do') ?? '')
    const request = new AbortController()
    pending.current = request
    mutate({ reason, signal: request.signal }, {
      onSuccess: () => {
        if (!request.signal.aborted) onSaved(messages[action])
      },
      onError: failure => {
        if (failure instanceof ApiError && failure.status === 429) startCountdown(failure.retryAfterSeconds)
      },
      onSettled: () => { pending.current = null },
    })
  }

  function close() {
    if (!pending.current) onClose()
  }

  return (
    <Modal title={labels[action]} onClose={close}>
      <form className="stack user-confirm" method="post" onSubmit={submit} aria-busy={isPending}>
        <div>
          <strong>{user.ho_ten}</strong>
          <p className="muted">@{user.ten_dang_nhap} · ID {user.ma_nguoi_dung}</p>
        </div>
        {action === 'unlock'
          ? <p>Tài khoản có thể đăng nhập lại. Các phiên cũ vẫn hết hiệu lực.</p>
          : <p>Thao tác này sẽ thu hồi ngay phiên đăng nhập hiện tại của tài khoản và giữ nguyên lịch sử đơn hàng, thanh toán.</p>}
        <label className="field">
          <span>Lý do (không bắt buộc)</span>
          <textarea name="ly_do" rows={3} maxLength={reasonLimit} readOnly={isPending} placeholder="Tối đa 255 ký tự" />
        </label>
        {blocked && <p className="notice warn" role="alert">{blocked}</p>}
        {error && <div className="notice warn" role="alert"><UserErrorMessage error={error} action /></div>}
        <div className="actions">
          <button type="button" className="secondary" disabled={isPending} onClick={close}>Hủy</button>
          <button type="submit" className="primary" disabled={isPending || !!blocked || seconds > 0}
            data-danger={action !== 'unlock'}>
            {isPending ? 'Đang xử lý…' : seconds ? 'Thử lại sau ' + seconds + ' giây' :
              'Xác nhận ' + labels[action].toLowerCase()}
          </button>
        </div>
      </form>
    </Modal>
  )
}
