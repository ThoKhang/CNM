import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { InventoryPage } from './types'

type Props = {
  history?: boolean
  meta: InventoryPage['meta']
  go: (page: number) => void
  resize: (size: number) => void
}

export function InventoryPaging({ meta, go, resize, history }: Props) {
  const { page, per_page, last_page: last } = meta
  const pages = [...new Set([1, page - 1, page, page + 1, last])].filter(n => n >= 1 && n <= last)
  const sizes = [...new Set([12, 24, 50, per_page])].sort((a, b) => a - b)
  return <nav className="row pagination" aria-label={history ? 'Phân trang lịch sử' : 'Phân trang tồn kho'}>
    <select aria-label={history ? 'Số dòng mỗi trang' : 'Số SKU mỗi trang'} value={per_page} onChange={e => resize(Number(e.target.value))}>
      {sizes.map(n => <option key={n} value={n}>{n} / trang</option>)}
    </select>
    <div className="actions">
      <button className="chip" aria-label="Trang trước" disabled={page <= 1} onClick={() => go(page - 1)}>
        <ChevronLeft size={16} />
      </button>
      {pages.map((n, index) => <span key={n}>
        {n - pages[index - 1] > 1 && '… '}
        <button className="chip" aria-label={'Trang ' + n} aria-current={page === n ? 'page' : undefined}
          onClick={() => go(n)}>{n}</button>
      </span>)}
      <button className="chip" aria-label="Trang sau" disabled={page >= last} onClick={() => go(page + 1)}>
        <ChevronRight size={16} />
      </button>
    </div>
  </nav>
}
