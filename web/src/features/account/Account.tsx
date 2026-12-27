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
import { useDemo } from '../../demo'
import { LogoutButton } from '../auth/LogoutButton'
import { verificationPath } from '../auth/registration'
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
export function Account({
  title,
  children,
  action,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  const { profile } = useDemo()
  return (
    <main className="container page">
      <Crumb>Tài khoản　/　{title}</Crumb>
      <div className="account-grid">
        <aside className="panel">
          <div className="actions">
            <Initials name={profile.name} />
            <div>
              <strong>{profile.name}</strong>
              <p className="muted">@{profile.username}</p>
            </div>
          </div>
          <hr />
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
  const { user } = useAuth()
  const { profile, setProfile, notify, changes, update } = useDemo()
  const [image, setImage] = useState('')
  return (
    <Account title="Hồ sơ cá nhân">
      {user && (user.thoi_gian_xac_thuc_email === null || user.da_xac_thuc_email === false) && (
        <div className="notice">
          Email của bạn chưa được xác minh.{' '}
          <Link className="link" to={verificationPath(user.email)}>Xác minh email</Link>
        </div>
      )}
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault()
          const d = new FormData(e.currentTarget)
          setProfile({ ...profile, ...Object.fromEntries(d) })
          notify('Đã cập nhật hồ sơ mẫu.')
        }}
      >
        <div className="actions">
          {image ? (
            <img className="avatar" src={image} alt="Ảnh đại diện" />
          ) : (
            <Initials name={profile.name} />
          )}
          <label className="secondary upload">
            <Camera size={18} />
            Đổi ảnh
            <input
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) {
                  const reader = new FileReader()
                  reader.onload = () => setImage(String(reader.result))
                  reader.readAsDataURL(file)
                }
              }}
            />
          </label>
        </div>
        <div className="pair">
          {Object.entries(profile).map(([k, value], i) => (
            <Field key={k} title={['Họ và tên', 'Tên đăng nhập', 'Email', 'Số điện thoại'][i]}>
              <input required name={k} defaultValue={value} type={k === 'email' ? 'email' : 'text'} />
            </Field>
          ))}
        </div>
        <button className="primary end">Lưu thay đổi</button>
      </form>
      <ChangePasswordCard />
      <div className="panel">
        <h3>Tài khoản liên kết</h3>
        {(['google', 'facebook'] as const).map(provider => {
          const s = provider === 'google' ? 'Google' : 'Facebook'
          const linked = user?.nha_cung_cap_da_lien_ket?.includes(provider)
          const active = changes[s] ? changes[s] === 'on' : linked
          return (
            <div className="row" key={s}>
              <strong>{s}</strong>
              <span className="muted">{active ? 'Đã kết nối' : 'Chưa kết nối'}</span>
              <button
                className="secondary"
                onClick={() => {
                  update({ ...changes, [s]: active ? 'off' : 'on' })
                  notify('Thao tác mẫu. Liên kết trên tài khoản chưa thay đổi.')
                }}
              >
                {active ? 'Gỡ liên kết' : 'Liên kết'}
              </button>
            </div>
          )
        })}
      </div>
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
