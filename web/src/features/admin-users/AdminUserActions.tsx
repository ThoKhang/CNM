import { useId, type ReactNode } from 'react'
import { LockKeyhole, LockKeyholeOpen, UserRoundX } from 'lucide-react'
import type { AdminUserAction, AdminUserItem } from './types'
import type { evaluateAdminUserGuard } from './userAdminRules'

export type UserActions = {
  guard: (user: AdminUserItem) => ReturnType<typeof evaluateAdminUserGuard>
  onAction: (user: AdminUserItem, action: AdminUserAction) => void
}

type Props = UserActions & { user: AdminUserItem; compact?: boolean }

export function AdminUserActions({ user, guard, onAction, compact }: Props) {
  const reasonId = useId()
  const { canToggleLock, canDeactivate, lockReason, deactivateReason, isSelf, isLastActiveAdmin } = guard(user)
  const active = user.trang_thai_hoat_dong
  const label = active ? 'Khóa tài khoản' : 'Mở khóa'
  const reason = isSelf ? 'Không thể tự khóa hoặc vô hiệu hóa tài khoản.' : lockReason ?? deactivateReason

  function actionButton(action: AdminUserAction, text: string, icon: ReactNode, enabled: boolean) {
    const deactivate = action === 'deactivate'
    const name = text + ' ' + user.ho_ten
    const hint = isSelf
      ? (deactivate ? 'Không thể tự vô hiệu hóa tài khoản.' : 'Không thể tự khóa tài khoản.')
      : isLastActiveAdmin ? 'Đây là quản trị viên hoạt động cuối cùng.' : reason
    const tooltip = compact && !enabled ? hint : null
    const descriptionId = tooltip ? reasonId + '-' + action : reasonId
    const button = (
      <button type="button" className={(compact ? 'icon-button' : 'secondary') + (deactivate ? ' danger' : '')}
        disabled={!enabled} aria-disabled={!enabled} aria-label={name} title={tooltip ?? text}
        aria-describedby={enabled ? undefined : descriptionId} onClick={() => onAction(user, action)}>
        {icon}
        {!compact && text}
      </button>
    )
    if (!tooltip) return button
    // Nút disabled không nhận focus. Bọc ngoài để người dùng bàn phím cũng đọc được lý do.
    return (
      <span className="user-action-hint" tabIndex={0} role="group" aria-label={name} aria-describedby={descriptionId}>
        {button}
        <span role="tooltip" id={descriptionId}>{tooltip}</span>
      </span>
    )
  }

  return (
    <div className="user-actions">
      <div className="actions">
        {actionButton(active ? 'lock' : 'unlock', label,
          active ? <LockKeyhole size={17} /> : <LockKeyholeOpen size={17} />, canToggleLock)}
        {actionButton('deactivate', 'Vô hiệu hóa tài khoản', <UserRoundX size={17} />, canDeactivate)}
      </div>
      {!compact && reason && <small className="user-guard" id={reasonId}>{reason}</small>}
    </div>
  )
}
