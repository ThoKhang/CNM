import { useId } from 'react'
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
  const { canToggleLock, canDeactivate, lockReason, deactivateReason } = guard(user)
  const active = user.trang_thai_hoat_dong
  const label = active ? 'Khóa tài khoản' : 'Mở khóa'
  const reason = lockReason ?? deactivateReason
  const style = compact ? 'icon-button' : 'secondary'
  return (
    <div className="user-actions">
      <div className="actions">
        <button type="button" className={style} disabled={!canToggleLock} aria-disabled={!canToggleLock}
          aria-describedby={lockReason ? reasonId : undefined} aria-label={label + ' ' + user.ho_ten}
          title={label} onClick={() => onAction(user, active ? 'lock' : 'unlock')}>
          {active ? <LockKeyhole size={17} /> : <LockKeyholeOpen size={17} />}
          {!compact && label}
        </button>
        <button type="button" className={style + ' danger'} disabled={!canDeactivate} aria-disabled={!canDeactivate}
          aria-describedby={deactivateReason ? reasonId : undefined} aria-label={'Vô hiệu hóa tài khoản ' + user.ho_ten}
          title="Vô hiệu hóa tài khoản" onClick={() => onAction(user, 'deactivate')}>
          <UserRoundX size={17} />
          {!compact && 'Vô hiệu hóa tài khoản'}
        </button>
      </div>
      {reason && <small className="user-guard" id={reasonId}>{reason}</small>}
    </div>
  )
}
