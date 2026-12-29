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
import { API_ORIGIN, ApiError, http, withCsrf } from '../../lib/http'
import type { AuthUser } from '../auth/types'
import { useAuth } from '../auth/useAuth'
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
function resolveAvatarUrl(path: string | null | undefined): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path
  return `${API_ORIGIN}${path.startsWith('/') ? '' : '/'}${path}`
}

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
  const [draftHoTen, setDraftHoTen] = useState<string | null>(null)
  const [draftSoDienThoai, setDraftSoDienThoai] = useState<string | null>(null)
  const [previewImage, setPreviewImage] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const hoTen = draftHoTen ?? user?.ho_ten ?? profile.name
  const soDienThoai = draftSoDienThoai ?? user?.so_dien_thoai ?? profile.phone
  const avatarSrc = previewImage || resolveAvatarUrl(user?.anh_dai_dien)

  async function handleSaveProfile(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorMessage('')
    setFieldErrors({})

    if (!user) {
      setProfile({ ...profile, name: hoTen.trim(), phone: soDienThoai.trim() })
      notify('Đã cập nhật hồ sơ mẫu.')
      return
    }

    setSaving(true)
    try {
      const response = await withCsrf(() =>
        http.patch<{ data: AuthUser }>('/api/v1/me', {
          ho_ten: hoTen.trim(),
          so_dien_thoai: soDienThoai.trim() || null,
        }),
      )
      if (!isCurrentSession() || response.data.data.ma_nguoi_dung !== user.ma_nguoi_dung) return
      setAuthenticatedUser(response.data.data)
      setDraftHoTen(null)
      setDraftSoDienThoai(null)
      await refreshMe(true)
      notify('Đã cập nhật hồ sơ cá nhân.')
    } catch (error) {
      if (error instanceof ApiError) {
        const mapped: Record<string, string> = {}
        for (const [key, messages] of Object.entries(error.errors ?? {})) {
          if (messages?.[0]) mapped[key] = messages[0]
        }
        setFieldErrors(mapped)
        setErrorMessage(error.message || 'Không thể cập nhật hồ sơ.')
      } else {
        setErrorMessage('Không thể cập nhật hồ sơ.')
      }
    } finally {
      setSaving(false)
    }
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => setPreviewImage(String(reader.result))
    reader.readAsDataURL(file)

    if (!user) {
      notify('Đã xem trước ảnh đại diện (chế độ mẫu).')
      return
    }

    setErrorMessage('')
    setFieldErrors({})
    setUploadingAvatar(true)
    try {
      const formData = new FormData()
      formData.append('anh_dai_dien', file)
      const response = await withCsrf(() =>
        http.post<{ data: AuthUser }>('/api/v1/me/avatar', formData, {
          headers: { 'Content-Type': undefined },
        }),
      )
      if (!isCurrentSession() || response.data.data.ma_nguoi_dung !== user.ma_nguoi_dung) return
      setAuthenticatedUser(response.data.data)
      setPreviewImage('')
      await refreshMe(true)
      notify('Đã cập nhật ảnh đại diện.')
    } catch (error) {
      setPreviewImage('')
      if (error instanceof ApiError) {
        const avatarErr = error.errors?.anh_dai_dien?.[0]
        if (avatarErr) setFieldErrors({ anh_dai_dien: avatarErr })
        setErrorMessage(avatarErr || error.message || 'Không thể tải ảnh đại diện.')
      } else {
        setErrorMessage('Không thể tải ảnh đại diện.')
      }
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
              disabled={uploadingAvatar}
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
              onChange={(e) => setDraftHoTen(e.target.value)}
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
              placeholder="Ví dụ: 0912345678"
              onChange={(e) => setDraftSoDienThoai(e.target.value)}
              type="text"
            />
            {fieldErrors.so_dien_thoai && <small className="muted">{fieldErrors.so_dien_thoai}</small>}
          </Field>
        </div>
        <button className="primary end" disabled={saving || uploadingAvatar}>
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
