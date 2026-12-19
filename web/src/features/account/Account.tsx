import { useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation, useNavigate, useSearchParams } from 'react-router'
import {
  Eye,
  EyeOff,
  UserRound,
  MapPin,
  Package,
  Star,
  MessagesSquare,
  LockKeyhole,
  LogOut,
  Plus,
  MailCheck,
  Camera,
  Heart,
} from 'lucide-react'
import { Logo, Field, Crumb, Status, Empty } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { ThemeToggle } from '../../components/Theme'
import { useDemo, type Address, addressLine } from '../../demo'
import { ProductCard } from '../catalog/ShopPanels'
import { bikes } from '../catalog/sample'
import './account.css'

const authPages: Record<string, [string, string, string[], string, string]> = {
  '/dang-nhap': [
    'Đăng nhập',
    'Tiếp tục mua chiếc xe bạn đã chọn.',
    ['Tên đăng nhập hoặc email', 'Mật khẩu'],
    'Đăng nhập',
    '/tai-khoan',
  ],
  '/dang-ky': [
    'Tạo tài khoản',
    'Lưu cấu hình yêu thích và theo dõi đơn hàng.',
    ['Họ và tên', 'Tên đăng nhập', 'Email', 'Mật khẩu', 'Xác nhận mật khẩu'],
    'Đăng ký',
    '/xac-thuc',
  ],
  '/xac-thuc': [
    'Xác thực email',
    'Mở liên kết đã gửi tới m***@example.com. Liên kết đã hết hạn? Yêu cầu một email mới.',
    [],
    'Gửi lại email xác thực',
    '/email/xac-thuc',
  ],
  '/quen-mat-khau': [
    'Quên mật khẩu',
    'Nhập email bạn đã dùng để đăng ký.',
    ['Email'],
    'Gửi liên kết đặt lại',
    '/email/dat-lai',
  ],
  '/dat-lai-mat-khau': [
    'Đặt lại mật khẩu',
    'Chọn mật khẩu mới cho tài khoản của bạn.',
    ['Mật khẩu mới', 'Nhập lại mật khẩu mới'],
    'Lưu mật khẩu',
    '/dang-nhap',
  ],
  '/doi-mat-khau': [
    'Đổi mật khẩu',
    'Xác minh mật khẩu hiện tại trước khi thay đổi.',
    ['Mật khẩu hiện tại', 'Mật khẩu mới', 'Nhập lại mật khẩu mới'],
    'Cập nhật mật khẩu',
    '/tai-khoan',
  ],
  '/admin/dang-nhap': [
    'Đăng nhập quản trị',
    'Chỉ dành cho nhân viên được phân quyền.',
    ['Tên đăng nhập hoặc email', 'Mật khẩu'],
    'Vào trang quản trị',
    '/admin',
  ],
}
export function Password({ name }: { name: string }) {
  const [show, set] = useState(false)
  return (
    <Field title={name}>
      <span className="password">
        <input
          required
          type={show ? 'text' : 'password'}
          defaultValue="velo7demo"
          autoComplete="new-password"
        />
        <button
          type="button"
          className="icon-button"
          onClick={() => set(!show)}
          aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </Field>
  )
}
export function Auth() {
  const path = useLocation().pathname.replace(/\/$/, '')
  const [title, desc, fields, cta, next] = authPages[path]
  const admin = path.startsWith('/admin'),
    login = path === '/dang-nhap',
    signup = path === '/dang-ky'
  const nav = useNavigate()
  const { notify } = useDemo()
  function proceed() {
    notify(
      next.startsWith('/email')
        ? 'Đang xem email mẫu. Không có thư nào được gửi.'
        : 'Đang sử dụng tài khoản mẫu.',
    )
    nav(next)
  }
  return (
    <main className="auth">
      <section
        style={{
          backgroundImage:
            'linear-gradient(180deg,#102b5099,transparent 40%,#102b50fa),url(/images/' +
            (admin ? 'race' : signup ? 'urban' : 'trail') +
            '.jpg)',
        }}
      >
        <Logo />
        <div>
          <h4>VELO7　/　{admin ? 'Quản trị' : 'Thành viên'}</h4>
          <h2 className="display">
            {admin ? 'Vận hành' : 'Chinh phục'}
            <br />
            <em>{admin ? 'cửa hàng' : 'cung đường'}</em>
          </h2>
        </div>
      </section>
      <div>
        <div className="auth-nav">
          <Link className="muted" to="/">
            ←　Về cửa hàng
          </Link>
          {!admin && <ThemeToggle />}
        </div>
        <form
          className="stack"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            proceed()
          }}
        >
          {!fields.length && <MailCheck size={52} color="var(--accent)" />}
          <h1 className="display">{title}</h1>
          <p className="muted">{desc}</p>
          {fields.map((n) =>
            n.toLowerCase().includes('mật khẩu') ? (
              <Password key={n} name={n} />
            ) : (
              <Field key={n} title={n}>
                <input
                  required
                  autoComplete="off"
                  type={n === 'Email' ? 'email' : 'text'}
                  defaultValue={
                    n === 'Họ và tên'
                      ? 'Minh An'
                      : n === 'Tên đăng nhập'
                        ? 'minhan'
                        : admin
                          ? 'qa@example.com'
                          : 'minh.an@example.com'
                  }
                />
              </Field>
            ),
          )}
          {login && (
            <Link to="/quen-mat-khau" className="link forgot">
              Quên mật khẩu?
            </Link>
          )}
          <button className="primary">{cta}</button>
          {login && (
            <>
              <small>hoặc tiếp tục với</small>
              <div className="pair">
                {['Google', 'Facebook'].map((s) => (
                  <button key={s} className="secondary" type="button" onClick={proceed}>
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
          {!admin && (
            <Link to={login ? '/dang-ky' : '/dang-nhap'} className="link">
              {login
                ? 'Chưa có tài khoản?　Đăng ký'
                : signup
                  ? 'Đã có tài khoản?　Đăng nhập'
                  : 'Quay lại đăng nhập'}
            </Link>
          )}
          <small>Bản thử giao diện · Dùng thông tin mẫu, không nhập mật khẩu thật.</small>
        </form>
      </div>
    </main>
  )
}
const links = [
  ['Hồ sơ', '/tai-khoan', UserRound],
  ['Địa chỉ giao hàng', '/tai-khoan/dia-chi', MapPin],
  ['Đơn hàng', '/don-hang', Package],
  ['Đánh giá của tôi', '/tai-khoan/danh-gia', Star],
  ['Lịch sử tư vấn', '/tai-khoan/tu-van', MessagesSquare],
  ['Xe yêu thích', '/tai-khoan/yeu-thich', Heart],
  ['Đổi mật khẩu', '/doi-mat-khau', LockKeyhole],
  ['Đăng xuất', '/dang-nhap', LogOut],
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
            <div className="avatar">
              {profile.name
                .split(' ')
                .map((s) => s[0])
                .join('')
                .slice(-2)}
            </div>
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
  const { profile, setProfile, notify, changes, update } = useDemo()
  const [image, setImage] = useState('')
  return (
    <Account title="Hồ sơ cá nhân">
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
            <div className="avatar">MA</div>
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
      <div className="panel">
        <h3>Tài khoản liên kết</h3>
        {['Google', 'Facebook'].map((s, i) => {
          const active = changes[s] ? changes[s] === 'on' : !i
          return (
            <div className="row" key={s}>
              <strong>{s}</strong>
              <span className="muted">{active ? 'm***@example.com' : 'Chưa kết nối'}</span>
              <button
                className="secondary"
                onClick={() => update({ ...changes, [s]: active ? 'off' : 'on' })}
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

export function AddressForm({ address, finish }: { address?: Address; finish: (a?: Address) => void }) {
  const { addresses, setAddresses } = useDemo()
  const [primary, toggle] = useState(!addresses.length || addresses[0]?.id === address?.id)
  return (
    <Modal title="Địa chỉ giao hàng" onClose={() => finish()}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          const value = (k: string) => String(data.get(k)).trim()
          const a = {
            id: address?.id || Date.now(),
            name: value('name'),
            phone: value('phone'),
            area: value('area'),
            city: value('city'),
            street: value('street'),
          }
          const others = addresses.filter((x) => x.id !== a.id)
          setAddresses(primary ? [a, ...others] : [...others, a])
          finish(a)
        }}
      >
        <div className="pair">
          {(['name', 'phone', 'city', 'area', 'street'] as const).map((key, i) => (
            <Field
              key={key}
              title={
                ['Người nhận', 'Số điện thoại', 'Tỉnh / thành phố', 'Phường / xã', 'Số nhà, tên đường'][i]
              }
            >
              <input required name={key} defaultValue={address?.[key]} />
            </Field>
          ))}
        </div>
        <label className="actions">
          <input
            type="checkbox"
            checked={primary}
            onChange={() => toggle(!primary)}
            disabled={!addresses.length}
          />
          Dùng làm địa chỉ mặc định
        </label>
        <div className="row">
          <button type="button" className="secondary" onClick={() => finish()}>
            Hủy
          </button>
          <button className="primary">Lưu địa chỉ</button>
        </div>
      </form>
    </Modal>
  )
}
export function Addresses() {
  const { addresses, setAddresses } = useDemo()
  const [params] = useSearchParams()
  const [edit, setEdit] = useState<Address | 'new' | null>(params.has('them') ? 'new' : null)
  return (
    <Account
      title="Địa chỉ giao hàng"
      action={
        <button className="primary" onClick={() => setEdit('new')}>
          <Plus size={18} />
          Thêm địa chỉ
        </button>
      }
    >
      {addresses.map((a, i) => (
        <article key={a.id} className="panel">
          <div className="row">
            <div className="actions">
              <h3>{a.name}</h3>
              {i === 0 && <Status>Mặc định</Status>}
            </div>
            <div className="actions">
              <button className="link" onClick={() => setEdit(a)}>
                Chỉnh sửa
              </button>
              <button className="danger" onClick={() => setAddresses(addresses.filter((b) => b.id !== a.id))}>
                Xóa
              </button>
            </div>
          </div>
          <strong>{a.phone}</strong>
          <p>{addressLine(a)}</p>
          {i > 0 && (
            <button
              className="link"
              onClick={() => setAddresses([a, ...addresses.filter((b) => b.id !== a.id)])}
            >
              Đặt làm mặc định
            </button>
          )}
        </article>
      ))}
      {!addresses.length && <Empty>Chưa có địa chỉ giao hàng.</Empty>}
      {edit && <AddressForm address={edit === 'new' ? undefined : edit} finish={() => setEdit(null)} />}
    </Account>
  )
}
