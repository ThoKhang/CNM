import { useState } from 'react'
import { ArrowRight, SlidersHorizontal } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import alpine from '../../assets/alpine.webp'
import { Modal } from '../../components/Modal'
import { Crumb, Empty, SearchBox } from '../../components/UI'
import { Categories, ProductCard } from './ShopPanels'
import { bikes, categories, filterBikes, formatPrice, variants } from './sample'
import './catalog.css'

export function Storefront() {
  const [params] = useSearchParams()
  if (params.has('danh_muc')) return <Navigate replace to={'/xe-dap?' + params} />
  return (
    <main className="home">
      <section className="hero">
        <div className="hero-art">
          <img src="/images/rider.jpg" alt="Tay đua xe địa hình trên đường núi" />
        </div>
        <div className="container">
          <h1 className="display">
            Bứt phá
            <br />
            <em>Giới hạn</em>
          </h1>
          <Link to="/xe-dap" className="primary">
            Khám phá xe <ArrowRight size={21} />
          </Link>
        </div>
      </section>
      <div className="container">
        <section className="by-type">
          <h2 className="display">Chọn dòng xe</h2>
          <Categories />
        </section>
        <section className="featured">
          <div className="row">
            <h2 className="display">Xe nổi bật</h2>
            <Link className="link" to="/xe-dap">
              Xem tất cả xe <ArrowRight size={17} />
            </Link>
          </div>
          <div className="products">
            {[bikes[0], bikes[3], bikes[2], bikes[1]].map((b) => (
              <ProductCard key={b.id} bike={b} />
            ))}
          </div>
        </section>
        <section className="guide">
          <img src={alpine} alt="Xe đạp đua trên cung đường núi" />
          <h2 className="display">
            Bạn thường đạp xe
            <br />
            <em>ở đâu?</em>
          </h2>
          <Link to="/tu-van" className="primary">
            Tư vấn chọn xe <ArrowRight size={20} />
          </Link>
        </section>
      </div>
    </main>
  )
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
  const selected = categories.find((c) => c.slug === filters.get('danh_muc'))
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
    <main className="container page">
      <Crumb>{accessories ? 'Phụ kiện' : 'Xe đạp'}</Crumb>
      <h1 className="display">
        {filters.getAll('danh_muc').length === 1 ? selected?.name : 'Xe đạp & phụ kiện'}
      </h1>
      <div className="find-row">
        <SearchBox
          placeholder="Tên xe hoặc mã sản phẩm"
          value={params.get('q') || ''}
          onChange={(v) => change('q', v)}
        />
        <strong aria-live="polite">{rows.length} sản phẩm</strong>
        <button className="secondary mobile" onClick={() => setShow(true)}>
          <SlidersHorizontal size={18} />
          Lọc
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
          {rows.length ? (
            <div className="products">
              {rows.map((r) => (
                <ProductCard
                  key={r.bike.id}
                  {...r}
                  filtered={params.has('khung') || r.variant !== r.bike.variants[0]}
                />
              ))}
            </div>
          ) : (
            <Empty>
              <h2>Chưa tìm thấy xe phù hợp</h2>Hãy tăng mức giá hoặc bỏ bớt điều kiện lọc.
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
