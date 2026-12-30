import type { AuthUser } from '../auth/types'

export type ProfileDraftState = {
  userId: string | null
  hoTen: string | null
  soDienThoai: string | null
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
