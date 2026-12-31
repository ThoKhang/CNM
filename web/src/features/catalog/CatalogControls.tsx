import { ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

type FilterGroupProps = {
  title: string
  count: number
  children: ReactNode
}

export function FilterGroup({ title, count, children }: FilterGroupProps) {
  return (
    <details className="catalog-filter" onKeyDown={e => {
      if (e.key !== 'Escape' || !e.currentTarget.open) return
      e.preventDefault()
      e.currentTarget.open = false
      e.currentTarget.querySelector('summary')?.focus()
    }}>
      <summary>
        {title}
        {count > 0 && <span aria-label={count + ' lựa chọn'}>{count}</span>}
        <ChevronDown size={17} aria-hidden="true" />
      </summary>
      <div className="catalog-options" role="group" aria-label={title}>
        {children}
      </div>
    </details>
  )
}

type FilterChoiceProps = {
  selected: boolean
  toggle: () => void
  children: ReactNode
}

export function FilterChoice({ selected, toggle, children }: FilterChoiceProps) {
  return (
    <button type="button" aria-pressed={selected} onClick={toggle}>
      {children}
      {selected && <Check size={16} aria-hidden="true" />}
    </button>
  )
}

type PaginationProps = { page: number; lastPage: number; go: (page: number) => void }

export function CatalogPagination({ page, lastPage, go }: PaginationProps) {
  if (lastPage <= 1 && page <= 1) return null
  // Luôn giữ trang đầu và cuối, chỉ hiện tối đa ba trang liền nhau ở giữa.
  const last = Math.max(1, lastPage)
  const start = Math.max(1, Math.min(page - 1, last - 2))
  const pages = new Set([1, start, start + 1, start + 2, last])
  const visible = [...pages].filter(value => value <= last)
  return (
    <nav className="catalog-pagination" aria-label="Phân trang sản phẩm">
      <button type="button" aria-label="Trang trước" disabled={page <= 1} onClick={() => go(Math.min(page - 1, last))}>
        <ArrowLeft size={18} /><span>Trang trước</span>
      </button>
      <div className="catalog-numbers">
        {visible.map((number, index) => (
          <span key={number}>
            {index > 0 && number > visible[index - 1] + 1 && <i aria-hidden="true">…</i>}
            <button type="button" aria-label={'Trang ' + number} aria-current={number === page ? 'page' : undefined}
              onClick={() => { if (number !== page) go(number) }}>
              {number}
            </button>
          </span>
        ))}
      </div>
      <small>Trang {page} / {last}</small>
      <button type="button" aria-label="Trang sau" disabled={page >= last} onClick={() => go(page + 1)}>
        <span>Trang sau</span><ArrowRight size={18} />
      </button>
    </nav>
  )
}
