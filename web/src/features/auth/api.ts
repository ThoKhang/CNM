import { http } from '../../lib/http'
import type { AuthUser } from './types'

export async function getMe(signal?: AbortSignal): Promise<AuthUser> {
  const response = await http.get<{ data: AuthUser }>('/api/v1/me', { signal })
  return response.data.data
}

export async function logoutSession(signal?: AbortSignal): Promise<void> {
  await http.post('/api/v1/auth/logout', {}, { signal, retryOnCsrfMismatch: true })
}
