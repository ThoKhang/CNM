import { ApiError } from '../../lib/http'
import { useRetryAfter } from '../auth/useRetryAfter'
import { retryDeadline } from '../auth/retryAfter'

function userErrorMessage(error: unknown) {
  if (!(error instanceof ApiError)) return 'Không thể xử lý yêu cầu. Vui lòng thử lại.'
  if (error.status === 429) return 'Bạn đã gửi quá nhiều yêu cầu.'
  if (error.sessionIssue === 'locked') return error.message
  if (error.status === 403 && error.code === 'KHONG_CO_QUYEN') return 'Bạn không có quyền truy cập khu vực quản trị.'
  if (error.status === 404) return 'Không tìm thấy tài khoản.'
  if (error.status === 422) return error.errors.page?.[0] ?? error.errors.per_page?.[0] ?? 'Vui lòng kiểm tra lại thông tin đã nhập.'
  return error.message
}

export function UserErrorMessage({ error, action = false }: { error: unknown; action?: boolean }) {
  const reason = action && error instanceof ApiError && (error.status === 403 || error.status === 422)
    ? error.errors.trang_thai_hoat_dong?.[0] ?? error.errors.vai_tro?.[0] ?? error.errors.ly_do?.[0] ?? error.message
    : userErrorMessage(error)
  return (
    <div>
      {reason}
      {error instanceof ApiError && error.requestId && <div>Mã tra cứu: {error.requestId}</div>}
    </div>
  )
}

export function AdminUserError({ error, updatedAt, retry }: { error: unknown; updatedAt: number; retry: () => void }) {
  const limited = error instanceof ApiError && error.status === 429
  const { seconds } = useRetryAfter(limited ? retryDeadline(updatedAt, error.retryAfterSeconds) : 0)
  return (
    <div className="notice warn row" role="alert">
      <UserErrorMessage error={error} />
      <button type="button" className="chip" disabled={seconds > 0} onClick={retry}>
        {seconds ? 'Thử lại sau ' + seconds + ' giây' : 'Thử lại'}
      </button>
    </div>
  )
}
