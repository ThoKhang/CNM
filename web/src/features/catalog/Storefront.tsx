import { useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { Modal } from '../../components/Modal'
import { Crumb, Empty, SearchBox } from '../../components/UI'
import { ProductCard } from './ShopPanels'
import { bikes, categories, filterBikes, formatPrice, variants } from './sample'
import './catalog.css'

export { Storefront } from './Home'

function filterText(key: string, value: string) {
  switch (key) {
    case 'danh_muc':
      return categories.find((c) => c.slug === value)?.name ?? value
    case 'gia':
      return 'Đến ' + formatPrice(Number(value))
    case 'khung':
      return 'Khung ' + value
    case 'banh':
      return 'Bánh ' + value
    case 'con_hang':
      return 'Còn hàng'
    default:
      return value
  }
}

export function Catalog({ accessories = false }: { accessories?: boolean }) {
  const [params, setParams] = useSearchParams()
  const [show, setShow] = useState(false)
  function change(key: string, value: string, multiple = false) {
    const next = new URLSearchParams(params)
    if (multiple) {
      if (next.has(key, value)) next.delete(key, value)
      else next.append(key, value)
    } else if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const filters = new URLSearchParams(params)
  if (accessories) filters.set('danh_muc', 'phu-kien')
  const rows = filterBikes(filters)
  const selected =
    filters.getAll('danh_muc').length === 1
      ? categories.find((c) => c.slug === filters.get('danh_muc'))
      : undefined
  const activeFilters = Array.from(params).filter(
    ([key]) =>
      ['danh_muc', 'hang', 'mau', 'khung', 'banh', 'gia', 'con_hang'].includes(key) &&
      !(accessories && key === 'danh_muc'),
  )
  const chips = (title: string, key: string, options: string[]) => (
    <fieldset>
      <legend>{title}</legend>
      <div className="actions">
        {[...new Set(options)].filter(Boolean).map((v) => (
          <button
            key={v}
            className="chip"
            aria-pressed={params.has(key, v)}
            onClick={() => change(key, v, true)}
          >
            {v}
          </button>
        ))}
      </div>
    </fieldset>
  )
  const groups = (
    <>
      <div className="row">
        <h3>Bộ lọc</h3>
        <button className="link" onClick={() => setParams({})}>
          Xóa lọc
        </button>
      </div>
      {!accessories && (
        <fieldset>
          <legend>Danh mục</legend>
          {categories.map((c) => (
            <label key={c.slug}>
              <input
                type="checkbox"
                checked={params.has('danh_muc', c.slug)}
                onChange={() => change('danh_muc', c.slug, true)}
              />
              {c.name}
            </label>
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend>Thương hiệu</legend>
        {[...new Set((accessories ? bikes.filter((b) => !b.wheel) : bikes).map((b) => b.brand))].map((v) => (
          <label key={v}>
            <input type="checkbox" checked={params.has('hang', v)} onChange={() => change('hang', v, true)} />
            {v}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Khoảng giá</legend>
        <select
          aria-label="Khoảng giá"
          value={params.get('gia') || ''}
          onChange={(e) => change('gia', e.target.value)}
        >
          <option value="">Tất cả mức giá</option>
          {[2000000, 6500000, 15000000, 25000000].map((p) => (
            <option key={p} value={p}>
              Đến {formatPrice(p)}
            </option>
          ))}
        </select>
      </fieldset>
      {!accessories && (
        <>
          <fieldset>
            <legend>Màu sắc</legend>
            <div className="actions">
              {[...new Map(bikes.map((b) => [b.color, b])).values()].map((b) => (
                <button
                  key={b.color}
                  type="button"
                  aria-label={b.color}
                  title={b.color}
                  aria-pressed={params.has('mau', b.color)}
                  className="color"
                  style={{ background: b.swatch }}
                  onClick={() => change('mau', b.color, true)}
                />
              ))}
            </div>
          </fieldset>
          {chips(
            'Khung xe',
            'khung',
            variants.map((v) => v.size),
          )}
          {chips(
            'Bánh xe',
            'banh',
            bikes.map((b) => b.wheel),
          )}
        </>
      )}
      <label className="actions">
        <input
          type="checkbox"
          checked={params.has('con_hang')}
          onChange={() => change('con_hang', params.has('con_hang') ? '' : '1')}
        />
        Chỉ hiện xe còn hàng
      </label>
      <button
        className="primary"
        onClick={() => {
          setShow(false)
          document.getElementById('results')?.scrollIntoView({ block: 'start' })
        }}
      >
        Áp dụng bộ lọc
      </button>
    </>
  )
  return (
    <main className="container page catalog-page">
      <div className="catalog-banner" key={selected?.slug ?? 'all'}>
        <img alt="" className={selected?.slug} src={'/images/' + (selected?.cover ?? 'rider.jpg')} />
        <Crumb>{accessories ? 'Phụ kiện' : 'Xe đạp'}</Crumb>
        <h1 className="display">{selected?.name ?? 'Xe đạp & phụ kiện'}</h1>
      </div>
      <div className="find-row">
        <SearchBox
          placeholder="Tên xe hoặc mã sản phẩm"
          value={params.get('q') || ''}
          onChange={(v) => change('q', v)}
        />
        <strong aria-live="polite">{rows.length} sản phẩm</strong>
        <button className="secondary mobile" onClick={() => setShow(true)}>
          <SlidersHorizontal size={18} />
          Lọc{activeFilters.length > 0 ? ' (' + activeFilters.length + ')' : ''}
        </button>
        <select
          aria-label="Sắp xếp"
          value={params.get('sap_xep') || ''}
          onChange={(e) => change('sap_xep', e.target.value)}
        >
          <option value="">Sắp xếp　/　Mới nhất</option>
          <option value="tang">Giá tăng dần</option>
          <option value="giam">Giá giảm dần</option>
        </select>
      </div>
      <div className="catalog-grid">
        <aside className="filters">{groups}</aside>
        <section id="results">
          {activeFilters.length > 0 && (
            <div className="active-filters" aria-label="Bộ lọc đang dùng" role="group">
              {activeFilters.map(([key, value]) => (
                <button
                  key={key + '-' + value}
                  aria-label={'Bỏ lọc ' + filterText(key, value)}
                  onClick={() => change(key, value, true)}
                >
                  {filterText(key, value)} <X size={15} />
                </button>
              ))}
            </div>
          )}
          {rows.length ? (
            <div className="products">
              {rows.map((r) => (
                <ProductCard
                  key={r.bike.id}
                  {...r}
                  single={rows.length === 1}
                  filtered={params.has('khung') || r.variant !== r.bike.variants[0]}
                />
              ))}
            </div>
          ) : (
            <Empty>
              <h2>Chưa có sản phẩm phù hợp</h2>Thử đổi từ khóa hoặc bỏ bớt điều kiện lọc.
              <button className="primary" onClick={() => setParams({})}>
                Xóa bộ lọc
              </button>
            </Empty>
          )}
        </section>
      </div>
      {show && (
        <Modal title="Lọc sản phẩm" onClose={() => setShow(false)}>
          <div className="filters">{groups}</div>
        </Modal>
      )}
    </main>
  )
}
