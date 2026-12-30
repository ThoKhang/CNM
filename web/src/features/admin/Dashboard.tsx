import { useState } from 'react'
import { Camera, Check } from 'lucide-react'
import { Field, Initials } from '../../components/UI'
import { ChangePasswordCard } from '../auth/ChangePasswordCard'
import { useAuth } from '../auth/useAuth'
import {
  extractProfileFieldErrors,
  reconcileDraftAfterSave,
  resolveAvatarUrl,
  resolveProfileValues,
  updateMyProfile,
  uploadMyAvatar,
  type ProfileDraftState,
} from '../account/profileApi'
import { useDemo } from '../../demo'
import { Heading } from './Layout'

export function AdminProfile() {
  const { user, isCurrentSession, setAuthenticatedUser, refreshMe } = useAuth()
  const { notify, profile, setProfile } = useDemo()
  const [draft, setDraft] = useState<ProfileDraftState>({
    userId: null,
    hoTen: null,
    soDienThoai: null,
  })
  const [previewImage, setPreviewImage] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const activeUserId = user?.ma_nguoi_dung ?? null
  const { hoTen, soDienThoai } = resolveProfileValues(user, profile, draft)
  const displayName = user?.ho_ten ?? profile.name
  const displayUsername = user?.ten_dang_nhap ?? profile.username
  const displayEmail = user?.email ?? profile.email
  const avatarSrc = previewImage || resolveAvatarUrl(user?.anh_dai_dien)
  const busy = saving || uploadingAvatar

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setErrorMessage('')
    setFieldErrors({})

    const sentName = hoTen.trim()
    const sentPhone = soDienThoai.trim()

    if (!user) {
      setProfile({ ...profile, name: sentName, phone: sentPhone })
      notify('Đã thử lưu thay đổi trên mẫu giao diện.')
      return
    }

    const requestUserId = user.ma_nguoi_dung
    setSaving(true)
    try {
      const updated = await updateMyProfile({
        ho_ten: sentName,
        so_dien_thoai: sentPhone || null,
      })
      if (!isCurrentSession() || updated.ma_nguoi_dung !== requestUserId) return
      setAuthenticatedUser(updated)
      setDraft((prev) => reconcileDraftAfterSave(prev, requestUserId, sentName, sentPhone))
      await refreshMe(true)
      notify('Đã cập nhật hồ sơ quản trị.')
    } catch (error) {
      const mapped = extractProfileFieldErrors(error)
      setFieldErrors(mapped.fieldErrors)
      setErrorMessage(mapped.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || busy) return

    const reader = new FileReader()
    reader.onload = () => setPreviewImage(String(reader.result))
    reader.readAsDataURL(file)

    if (!user) {
      notify('Đã xem trước ảnh đại diện (chế độ mẫu).')
      return
    }

    const requestUserId = user.ma_nguoi_dung
    setErrorMessage('')
    setFieldErrors({})
    setUploadingAvatar(true)
    try {
      const updated = await uploadMyAvatar(file)
      if (!isCurrentSession() || updated.ma_nguoi_dung !== requestUserId) return
      setAuthenticatedUser(updated)
      setPreviewImage('')
      await refreshMe(true)
      notify('Đã cập nhật ảnh đại diện quản trị.')
    } catch (error) {
      setPreviewImage('')
      const mapped = extractProfileFieldErrors(error)
      setFieldErrors(mapped.fieldErrors)
      setErrorMessage(mapped.fieldErrors.anh_dai_dien || mapped.message || 'Không thể tải ảnh đại diện.')
    } finally {
      setUploadingAvatar(false)
      e.target.value = ''
    }
  }

  return (
    <>
      <Heading>Hồ sơ quản trị</Heading>
      <div className="panel">
        <div className="actions">
          {avatarSrc ? (
            <img className="avatar" src={avatarSrc} alt={displayName} />
          ) : (
            <Initials name={displayName} />
          )}
          <div>
            <h3>{displayName}</h3>
            <small>Quản trị viên　/　@{displayUsername}</small>
          </div>
          <label className="secondary upload">
            <Camera size={18} />
            {uploadingAvatar ? 'Đang tải ảnh...' : 'Đổi ảnh'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={handleAvatarChange}
            />
          </label>
        </div>
        {fieldErrors.anh_dai_dien && <p className="muted">{fieldErrors.anh_dai_dien}</p>}
      </div>
      <div className="pair">
        <form className="panel" onSubmit={handleSave}>
          <h3>Thông tin cá nhân</h3>
          {errorMessage && <div className="notice" role="alert">{errorMessage}</div>}
          <Field title="Họ và tên">
            <input
              required
              value={hoTen}
              maxLength={150}
              disabled={busy}
              onChange={(e) =>
                setDraft((prev) => ({
                  userId: activeUserId,
                  hoTen: e.target.value,
                  soDienThoai: prev.userId === activeUserId ? prev.soDienThoai : null,
                }))
              }
            />
            {fieldErrors.ho_ten && <small className="muted">{fieldErrors.ho_ten}</small>}
          </Field>
          <Field title="Email">
            <input value={displayEmail} disabled={Boolean(user)} readOnly={Boolean(user)} />
          </Field>
          <Field title="Số điện thoại">
            <input
              value={soDienThoai}
              maxLength={20}
              disabled={busy}
              placeholder="Ví dụ: 0912345678"
              onChange={(e) =>
                setDraft((prev) => ({
                  userId: activeUserId,
                  hoTen: prev.userId === activeUserId ? prev.hoTen : null,
                  soDienThoai: e.target.value,
                }))
              }
            />
            {fieldErrors.so_dien_thoai && <small className="muted">{fieldErrors.so_dien_thoai}</small>}
          </Field>
          <button className="primary" disabled={busy}>
            <Check size={17} />
            {saving ? 'Đang lưu...' : 'Lưu thông tin'}
          </button>
        </form>
        <ChangePasswordCard />
      </div>
    </>
  )
}
