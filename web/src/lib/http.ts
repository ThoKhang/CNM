import { ApiError } from './http/ApiError'
import { getSessionEpoch } from './http/client'

export * from './http/index'

export async function withCsrf<T>(request: () => Promise<T>): Promise<T> {
  const epoch = getSessionEpoch()
  try {
    return await request()
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 419 || epoch !== getSessionEpoch()) throw error
    // Client chung lấy cookie CSRF mới trước khi gửi lại yêu cầu.
    return request()
  }
}
