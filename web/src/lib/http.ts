import { ApiError } from './http/ApiError'

export * from './http/index'

export async function withCsrf<T>(request: () => Promise<T>): Promise<T> {
  try {
    return await request()
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 419) throw error
    // Client chung lấy cookie CSRF mới trước khi gửi lại yêu cầu.
    return request()
  }
}