import { API_ORIGIN, ApiError, http, withCsrf } from '../../lib/http'
import type { AuthUser } from '../auth/types'
export {
  reconcileDraftAfterSave,
  resolveProfileValues,
  type ProfileDraftState,
} from './profileModel'

export function resolveAvatarUrl(path: string | null | undefined): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

export function extractProfileFieldErrors(error: unknown): {
  message: string
  fieldErrors: Record<string, string>
} {
  if (error instanceof ApiError) {
    const fieldErrors: Record<string, string> = {}
    for (const [key, messages] of Object.entries(error.errors ?? {})) {
      if (messages?.[0]) fieldErrors[key] = messages[0]
    }
    return {
      message: error.message || 'Không thể cập nhật hồ sơ.',
      fieldErrors,
    }
  }
  return {
    message: 'Không thể cập nhật hồ sơ.',
    fieldErrors: {},
  }
}

export async function updateMyProfile(payload: {
  ho_ten: string
  so_dien_thoai: string | null
}): Promise<AuthUser> {
  const response = await withCsrf(() => http.patch<{ data: AuthUser }>('/api/v1/me', payload))
  return response.data.data
}

export async function uploadMyAvatar(file: File): Promise<AuthUser> {
  const formData = new FormData()
  formData.append('anh_dai_dien', file)
  const response = await withCsrf(() =>
    http.post<{ data: AuthUser }>('/api/v1/me/avatar', formData, {
      headers: { 'Content-Type': undefined },
    }),
  )
  return response.data.data
}
