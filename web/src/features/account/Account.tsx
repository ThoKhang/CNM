import { useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import {
  UserRound,
  MapPin,
  Package,
  Star,
  MessagesSquare,
  LockKeyhole,
  Camera,
  Heart,
} from 'lucide-react'
import { Field, Crumb, Empty, Initials } from '../../components/UI'
import { ChangePasswordCard } from '../auth/ChangePasswordCard'
import { SocialConnectionsCard } from '../auth/SocialConnectionsCard'
import { useDemo } from '../../demo'
import { LogoutButton } from '../auth/LogoutButton'
import { verificationPath } from '../auth/registration'
import { API_ORIGIN } from '../../lib/http'
import { useAuth } from '../auth/useAuth'
import {
  extractProfileFieldErrors,
  reconcileDraftAfterSave,
  resolveAvatarUrl,
  resolveProfileValues,
  updateMyProfile,
  uploadMyAvatar,
  type ProfileDraftState,
} from './profileApi'
import { ProductCard } from '../catalog/ShopPanels'
import { bikes } from '../catalog/sample'
import './account.css'

const links = [
  ['Hồ sơ', '/tai-khoan', UserRound],
  ['Địa chỉ giao hàng', '/tai-khoan/dia-chi', MapPin],
  ['Đơn hàng', '/don-hang', Package],
  ['Đánh giá của tôi', '/tai-khoan/danh-gia', Star],
  ['Lịch sử tư vấn', '/tai-khoan/tu-van', MessagesSquare],
  ['Xe yêu thích', '/tai-khoan/yeu-thich', Heart],
  ['Đổi mật khẩu', '/doi-mat-khau', LockKeyhole],
] as const
export function Account({
  title,
  children,
  action,
  showProfile = true,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
  showProfile?: boolean
}) {
  const { user } = useAuth()
  const { profile } = useDemo()
  const displayName = user?.ho_ten || profile.name
  const displayUsername = user?.ten_dang_nhap || profile.username
  const avatarSrc = resolveAvatarUrl(user?.anh_dai_dien)
  return (
    <main className="container page">
      <Crumb>Tài khoản　/　{title}</Crumb>
      <div className="account-grid">
        <aside className="panel">
          {showProfile && (
            <>
              <div className="actions">
                {avatarSrc ? (
                  <img className="avatar" src={avatarSrc} alt={displayName} />
                ) : (
                  <Initials name={displayName} />
                )}
                <div>
                  <strong>{displayName}</strong>
                  <p className="muted">@{displayUsername}</p>
                </div>
              </div>
              <hr />
            </>
          )}
          <nav>
            {links.map(([s, url, Icon]) => (
              <NavLink to={url} key={url} end={url === '/tai-khoan'}>
                <Icon size={19} />
                {s}
              </NavLink>
            ))}
            <LogoutButton />
          </nav>
        </aside>
        <section className="stack">
          <div className="row">
            <h1 className="display">{title}</h1>
            {action}
          </div>
          {children}
        </section>
      </div>
    </main>
  )
}
export function Profile() {
  const { user, isCurrentSession, setAuthenticatedUser, refreshMe } = useAuth()
  const { profile, setProfile, notify } = useDemo()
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
  const avatarSrc = previewImage || resolveAvatarUrl(user?.anh_dai_dien)
  const busy = saving || uploadingAvatar

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy) return
    setErrorMessage('')
    setFieldErrors({})

    const sentName = hoTen.trim()
    const sentPhone = soDienThoai.trim()

    if (!user) {
      setProfile({ ...profile, name: sentName, phone: sentPhone })
      notify('Đã cập nhật hồ sơ mẫu.')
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
      notify('Đã cập nhật hồ sơ cá nhân.')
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
      notify('Đã cập nhật ảnh đại diện.')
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
    <Account title="Hồ sơ cá nhân">
      {user && (user.thoi_gian_xac_thuc_email === null || user.da_xac_thuc_email === false) && (
        <div className="notice">
          Email của bạn chưa được xác minh.{' '}
          <Link className="link" to={verificationPath(user.email)}>Xác minh email</Link>
        </div>
      )}
      <form className="panel" onSubmit={handleSaveProfile}>
        {errorMessage && <div className="notice" role="alert">{errorMessage}</div>}
        <div className="actions">
          {avatarSrc ? (
            <img className="avatar" src={avatarSrc} alt="Ảnh đại diện" />
          ) : (
            <Initials name={user?.ho_ten ?? profile.name} />
          )}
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
        <div className="pair">
          <Field title="Họ và tên">
            <input
              required
              name="ho_ten"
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
              type="text"
            />
            {fieldErrors.ho_ten && <small className="muted">{fieldErrors.ho_ten}</small>}
          </Field>
          <Field title="Tên đăng nhập">
            <input
              name="ten_dang_nhap"
              value={user?.ten_dang_nhap ?? profile.username}
              disabled={Boolean(user)}
              readOnly={Boolean(user)}
              type="text"
            />
          </Field>
          <Field title="Email">
            <input
              name="email"
              value={user?.email ?? profile.email}
              disabled={Boolean(user)}
              readOnly={Boolean(user)}
              type="email"
            />
          </Field>
          <Field title="Số điện thoại">
            <input
              name="so_dien_thoai"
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
              type="text"
            />
            {fieldErrors.so_dien_thoai && <small className="muted">{fieldErrors.so_dien_thoai}</small>}
          </Field>
        </div>
        <button className="primary end" disabled={busy}>
          {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </form>
      <ChangePasswordCard />
      <SocialConnectionsCard />
    </Account>
  )
}
export function Favorites() {
  const { saved } = useDemo()
  return (
    <Account title="Xe yêu thích">
      {saved.length ? (
        <div className="products">
          {bikes
            .filter((b) => saved.includes(b.id))
            .map((b) => (
              <ProductCard key={b.id} bike={b} />
            ))}
        </div>
      ) : (
        <Empty>
          Chưa lưu mẫu xe nào.
          <Link to="/xe-dap" className="link">
            Khám phá xe →
          </Link>
        </Empty>
      )}
    </Account>
  )
}

export { AddressForm, Addresses } from './AddressBook'
