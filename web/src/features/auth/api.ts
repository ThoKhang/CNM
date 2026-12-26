import { http } from '../../lib/http'
import type { AuthUser } from './types'
export async function getMe(signal?: AbortSignal): Promise<AuthUser> {
  return (await http.get<{ data: AuthUser }>('/api/v1/me', { signal })).data.data
}
export async function logoutSession(signal?: AbortSignal): Promise<void> {
  // Shared write interceptor awaits ensureCsrfCookie before POST.
  await http.post('/api/v1/auth/logout', undefined, { signal })
}
