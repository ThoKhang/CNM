import { API_ORIGIN, ApiError, http, withCsrf } from '../../lib/http'
import type { AuthUser } from '../auth/types'

export type ProfileDraftState = {
  userId: string | null
  hoTen: string | null
  soDienThoai: string | null
}

export function resolveAvatarUrl(path: string | null | undefined): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

export function resolveProfileValues(
  user: Pick<AuthUser, 'ma_nguoi_dung' | 'ho_ten' | 'so_dien_thoai'> | null,
  demoProfile: { name: string; phone: string },
  draft: ProfileDraftState,
): { hoTen: string; soDienThoai: string } {
  const activeUserId = user?.ma_nguoi_dung ?? null
  const isSameUser = draft.userId === activeUserId
  const savedName = user ? user.ho_ten : demoProfile.name
  const savedPhone = user ? (user.so_dien_thoai ?? '') : demoProfile.phone

  return {
    hoTen: isSameUser && draft.hoTen !== null ? draft.hoTen : savedName,
    soDienThoai: isSameUser && draft.soDienThoai !== null ? draft.soDienThoai : savedPhone,
  }
}

export function reconcileDraftAfterSave(
  currentDraft: ProfileDraftState,
  activeUserId: string,
  sentName: string,
  sentPhone: string,
): ProfileDraftState {
  if (currentDraft.userId !== activeUserId) {
    return currentDraft
  }

  return {
    userId: activeUserId,
    hoTen: currentDraft.hoTen === null || currentDraft.hoTen.trim() === sentName ? null : currentDraft.hoTen,
    soDienThoai:
      currentDraft.soDienThoai === null || currentDraft.soDienThoai.trim() === sentPhone
        ? null
        : currentDraft.soDienThoai,
  }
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
