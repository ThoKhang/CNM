import { ApiError } from '../../../lib/http'
import { productMessage } from './productSupport'

export function ProductError({ error, retry }: { error: Error; retry: () => void }) {
  const status = error instanceof ApiError ? error.status : 0
  return <div className="panel actions" role="alert">
    <span>{productMessage(error)}</span>
    {![401, 403, 404, 419, 422].includes(status) && <button className="secondary" onClick={retry}>Thử lại</button>}
  </div>
}
