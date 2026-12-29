import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import {
  ArrowUpRight,
  Menu,
  X,
  LayoutDashboard,
  Users,
  Folders,
  Tag,
  Bike,
  Layers,
  Image,
  Warehouse,
  Package,
  CreditCard,
  Webhook,
  Star,
  MessagesSquare,
  Mail,
  ExternalLink,
} from 'lucide-react'
import { Initials, Logo, SearchBox, Select } from '../../components/UI'
import { normalize } from '../catalog/sample'
import { useAuth } from '../auth/useAuth'
import { LogoutButton } from '../auth/LogoutButton'
import './admin.css'

const nav = [
  ['Tổng quan', '', LayoutDashboard],
  ['Người dùng', '/nguoi-dung', Users],
  ['Danh mục', '/danh-muc', Folders],
  ['Thương hiệu', '/thuong-hieu', Tag],
  ['Sản phẩm', '/san-pham', Bike],
  ['Biến thể', '/bien-the', Layers],
  ['Hình ảnh', '/hinh-anh', Image],
  ['Kho hàng', '/kho', Warehouse],
  ['Đơn hàng', '/don-hang', Package],
  ['Thanh toán', '/payments', CreditCard],
  ['Webhook Stripe', '/webhooks', Webhook],
  ['Đánh giá', '/danh-gia', Star],
  ['Trò chuyện', '/tro-chuyen', MessagesSquare],
  ['Email', '/email', Mail],
] as const
export function AdminLayout() {
  const { user } = useAuth()
  const name = user?.ho_ten || user?.ten_dang_nhap || 'Quản trị viên'
  const [menu, setMenu] = useState(false)
  const { pathname } = useLocation()
  const title =
    nav.find(([, path]) => (path ? pathname.startsWith('/admin' + path) : pathname === '/admin'))?.[0] ||
    'Hồ sơ'
  return (
    <div className="admin">
      {menu && <button className="scrim" aria-label="Đóng" onClick={() => setMenu(false)} />}
      <aside className={'rail ' + (menu ? 'open' : '')}>
        <div className="row">
          <Logo />
          <button className="mobile icon-button" aria-label="Đóng menu" onClick={() => setMenu(false)}>
            <X />
          </button>
        </div>
        <h4>Quản trị</h4>
        <nav>
          {nav.map(([name, path, Icon]) => (
            <NavLink key={name} onClick={() => setMenu(false)} to={'/admin' + path} end={!path}>
              <Icon size={20} />
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="rail-bottom">
          <hr />
          <Link onClick={() => setMenu(false)} className="actions" to="/admin/ho-so">
            <Initials name={name} />
            <div>
              <strong>{name}</strong>
              <p>Quản trị viên</p>
            </div>
          </Link>
          <LogoutButton className="actions" />
        </div>
      </aside>
      <div className="admin-main">
        <header className="row">
          <button className="icon-button mobile" aria-label="Mở menu quản trị" onClick={() => setMenu(true)}>
            <Menu />
          </button>
          <span>Quản trị　/　{title}</span>
          <Link className="actions" to="/">
            <ExternalLink size={17} />
            Xem cửa hàng
          </Link>
        </header>
        <main className="stack" key={pathname}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
export function Heading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="row admin-title">
      <h1 className="display">{children}</h1>
      {action}
    </div>
  )
}
type TableRow = { cells: ReactNode[]; tags?: string[]; query?: string; url?: string }
type TableProps = {
  columns: string[]
  rows: TableRow[]
  title?: string
  placeholder?: string
  filters?: string[]
  onSelect?: (index: number) => void
  selected?: number
  pageSize?: number
}
export function Table({ columns, rows, title, placeholder, filters = [], onSelect, selected, pageSize = 8 }: TableProps) {
  const [q, query] = useState('')
  const [choices, pick] = useState<string[]>([])
  const [page, setPage] = useState(0)
  const hits = rows
    .map((row, index) => ({ row, index }))
    .filter(
      ({ row }) =>
        normalize(
          [row.query, ...row.cells.filter((c) => typeof c === 'string'), ...(row.tags || [])].join(' '),
        ).includes(normalize(q)) &&
        filters.every((name, i) => !choices[i] || choices[i] === name || choices[i] === row.tags?.[i]),
    )
  const per = Math.max(1, pageSize)
  const actions = !!onSelect || rows.some((r) => r.url)
  return (
    <div className="table-wrap">
      {placeholder && (
        <div className="table-controls">
          <SearchBox
            placeholder={placeholder}
            value={q}
            onChange={(s) => {
              query(s)
              setPage(0)
            }}
          />
          {filters.map((f, i) => {
            const options = [...new Set(rows.flatMap((r) => (r.tags?.[i] ? [r.tags[i]] : [])))]
            return (
              <Select
                key={f}
                options={[f, ...options]}
                value={choices[i] || f}
                onChange={(v) => {
                  const next = choices.slice()
                  next[i] = v
                  pick(next)
                  setPage(0)
                }}
              />
            )
          })}
        </div>
      )}
      <div className="admin-table">
        {title && <h3>{title}</h3>}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c}>{c}</th>
                ))}
                {actions && <th aria-label="Thao tác" />}
              </tr>
            </thead>
            <tbody>
              {hits.slice(page * per, page * per + per).map(({ row, index }) => (
                <tr
                  key={index}
                  className={index === selected ? 'current' : ''}
                  onClick={onSelect ? () => onSelect(index) : undefined}
                >
                  {row.cells.map((c, i) => (
                    <td key={columns[i]}>{i === 0 && row.url ? <Link to={row.url}>{c}</Link> : c}</td>
                  ))}
                  {actions && (
                    <td>
                      {row.url ? (
                        <Link to={row.url} aria-label={'Xem dòng ' + (index + 1)}>
                          <ArrowUpRight size={19} />
                        </Link>
                      ) : (
                        <button
                          aria-label={'Chọn dòng ' + (index + 1)}
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelect?.(index)
                          }}
                        >
                          <ArrowUpRight size={19} />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!hits.length && <p>Không có dữ liệu phù hợp.</p>}
        {placeholder && hits.length > 0 && (
          <div className="row pagination">
            <small>Hiển thị {hits.length} dòng</small>
            <div className="actions">
              {Array.from({ length: Math.ceil(hits.length / per) }, (_, i) => (
                <button key={i} className="chip" aria-pressed={i === page} onClick={() => setPage(i)}>
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
export function SummaryCard({
  title,
  lines,
  action,
}: {
  title: string
  lines: [string, ReactNode][]
  action?: ReactNode
}) {
  return (
    <section className="panel">
      <div className="row">
        <h3>{title}</h3>
        {action}
      </div>
      {lines.map(([name, content]) => (
        <div className="row" key={name}>
          <span className="muted">{name}</span>
          <strong>{content}</strong>
        </div>
      ))}
    </section>
  )
}
