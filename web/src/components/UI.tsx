import { Link } from 'react-router'
import { ChevronDown, Minus, Plus, Search, Star } from 'lucide-react'
import type { ReactNode } from 'react'

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="VELO7 - Trang chủ">
      <img src="/favicon.svg" alt="" />
      <span>VELO7</span>
    </Link>
  )
}
export function Initials({ name }: { name: string }) {
  const initials = name.trim().split(/\s+/).slice(-2).map(word => word[0]).join('').toUpperCase()
  return <div className="avatar" aria-hidden="true">{initials}</div>
}

export function Field({ title, children }: { title: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{title}</span>
      {children}
    </label>
  )
}
export function Select({
  value,
  options,
  onChange,
  label,
}: {
  value: string
  options: string[]
  onChange: (value: string) => void
  label?: string
}) {
  return (
    <label className="select">
      <select aria-label={label || options[0]} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  )
}
export function SearchBox({
  value,
  placeholder,
  onChange,
}: {
  value: string
  placeholder: string
  onChange: (v: string) => void
}) {
  return (
    <label className="search">
      <Search size={19} />
      <input
        type="search"
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}
export function Stars({ value = 5, change }: { value?: number; change?: (v: number) => void }) {
  return (
    <span className="stars" aria-label={value + ' trên 5 sao'}>
      {[1, 2, 3, 4, 5].map((n) => {
        const star = (
          <Star
            size={change ? 30 : 16}
            fill={n <= value ? 'currentColor' : 'none'}
            className={n > value ? 'dim' : ''}
          />
        )
        return change ? (
          <button type="button" key={n} onClick={() => change(n)} aria-label={n + ' sao'}>
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        )
      })}
    </span>
  )
}
export function Quantity({
  qty, max, set, disabled = false,
}: { qty: number; max: number; set: (n: number) => void; disabled?: boolean }) {
  return (
    <div className="quantity">
      <button aria-label="Giảm số lượng" disabled={disabled || qty <= 1} onClick={() => set(qty - 1)}>
        <Minus size={16} />
      </button>
      <strong>{qty}</strong>
      <button aria-label="Tăng số lượng" disabled={disabled || qty >= max} onClick={() => set(qty + 1)}>
        <Plus size={16} />
      </button>
    </div>
  )
}
export function Status({ children }: { children: string }) {
  const tone = /hủy|thất bại|hết hàng|khóa|bất thường/i.test(children)
    ? 'danger'
    : /chờ|sắp hết|hết hạn/i.test(children)
      ? 'warn'
      : /thành công|đã |còn |hoạt động|hiển thị|đang bán|mặc định/i.test(children)
        ? 'good'
        : ''
  return <span className={'status ' + tone}>{children}</span>
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
export function Crumb({ children }: { children: ReactNode }) {
  return (
    <div className="crumb">
      <Link to="/">Trang chủ</Link>
      <span>/</span>
      {children}
    </div>
  )
}
