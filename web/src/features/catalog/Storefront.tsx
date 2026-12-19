import { useState } from 'react'
import { ArrowRight, SlidersHorizontal, Expand, ShoppingBag, Zap, Info } from 'lucide-react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import alpine from '../../assets/alpine.webp'
import { Modal } from '../../components/Modal'
import { Crumb, Empty, Quantity, SearchBox, Stars, Status } from '../../components/UI'
import { useDemo } from '../../demo'
import { BikeImage, Categories, Favorite, ProductCard } from './ShopPanels'
import { bikes, categories, filterBikes, formatPrice, setQuantity, spec, variants } from './sample'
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

export function Product() {
  const { slug } = useParams()
  const bike = bikes.find((b) => b.id === slug)
  const [params, set] = useSearchParams()
  const [qty, quantity] = useState(1)
  const [zoom, open] = useState(params.has('zoom'))
  const [stars, filter] = useState('')
  const { bag, setBag, reviews } = useDemo()
  const nav = useNavigate()
  if (!bike) return <Navigate to="/xe-dap" replace />
  const active = bike.wheel ? bike.variants.find((v) => v.size === params.get('khung')) : bike.variants[0]
  const variant = active || bike.variants[0]
  function buy(now: boolean) {
    if (!active?.stock || !bike) return
    if (now) {
      nav('/thanh-toan?sku=' + active.sku + '&sl=' + qty)
      return
    }
    const old = bag.find((l) => l.sku === active.sku)
    setBag(
      setQuantity(bag, active.sku, (old?.quantity || 0) + qty).map((l) =>
        l.sku === active.sku ? { ...l, checked: true } : l,
      ),
    )
    nav('/gio-hang')
  }
  const feedback = [
    ...reviews
      .filter((r) => bike.variants.some((v) => v.sku === r.sku))
      .map((r) => ({ ...r, name: 'Minh An' })),
    {
      stars: 5,
      text: bike.wheel ? 'Xe đúng màu, cỡ khung vừa với mình.' : 'Mũ nhẹ, dây đeo dễ chỉnh.',
      name: 'Hải Nam',
    },
    { stars: 4, text: 'Đóng gói cẩn thận, sản phẩm như hình.', name: 'Trúc Anh' },
  ].filter((r) => !stars || r.stars === Number(stars))
  return (
    <main className="container page">
      <Crumb>
        <Link to={'/xe-dap?danh_muc=' + bike.category.slug}>{bike.category.name}</Link>
        <span>/</span>
        {bike.name}
      </Crumb>
      <div className="detail">
        <div>
          <button className="photo main-image" aria-label="Phóng to ảnh" onClick={() => open(true)}>
            <BikeImage bike={bike} />
            <Expand size={22} />
          </button>
          <div className="actions thumb">
            <button onClick={() => open(true)}>
              <BikeImage bike={bike} />
            </button>
            01　/　01
          </div>
          <p className="muted">Ảnh minh họa　·　{spec(bike, active?.size || '')}</p>
        </div>
        <div className="config">
          <div className="row">
            <h4>
              {bike.brand}　/　{bike.category.name}
            </h4>
            <Favorite bike={bike} />
          </div>
          <h1 className="display">{bike.name}</h1>
          <a href="#danh-gia" className="actions">
            <Stars /> 4,8　·　32 đánh giá
          </a>
          <div className="actions">
            <strong className="price">{formatPrice(variant.price)}</strong>
            <Status>
              {!active
                ? 'Chọn cỡ'
                : active.stock
                  ? 'Còn ' + active.stock + (bike.wheel ? ' xe' : ' sản phẩm')
                  : 'Hết hàng'}
            </Status>
          </div>
          <p className="muted">SKU　{active?.sku || 'Chọn cỡ khung'}</p>
          <hr />
          <strong>Màu sắc　/　{bike.color}</strong>
          <span className="color selected" style={{ background: bike.swatch }} />
          {bike.wheel ? (
            <>
              <div className="row">
                <strong>Kích thước khung</strong>
                <Link className="link" to="/tu-van">
                  Tư vấn chọn cỡ →
                </Link>
              </div>
              <div className="actions">
                {bike.variants.map((v) => (
                  <button
                    className="chip"
                    key={v.sku}
                    aria-pressed={active?.sku === v.sku}
                    onClick={() => {
                      quantity(1)
                      set({ khung: v.size }, { replace: true })
                    }}
                  >
                    {v.size}
                  </button>
                ))}
              </div>
              <strong>Kích thước bánh</strong>
              <span className="chip active">{bike.wheel}</span>
            </>
          ) : (
            <p>Vòng đầu 55–59 cm　/　Dây đeo điều chỉnh được</p>
          )}
          {active?.stock ? (
            <div className="row">
              Số lượng <Quantity qty={qty} max={active.stock} set={quantity} />
            </div>
          ) : (
            <p role="status" className="notice">
              <Info size={18} />
              {active ? 'Khung này đã hết. Chọn cỡ khác để tiếp tục.' : 'Chọn cỡ khung để kiểm tra tồn kho.'}
            </p>
          )}
          <div className="pair">
            <button className="secondary" disabled={!active?.stock} onClick={() => buy(false)}>
              <ShoppingBag size={18} />
              Thêm vào giỏ
            </button>
            <button className="primary" disabled={!active?.stock} onClick={() => buy(true)}>
              <Zap size={18} />
              Mua ngay
            </button>
          </div>
        </div>
      </div>
      <section className="details pair">
        <div>
          <h2>Mô tả</h2>
          <p>{bike.description}</p>
        </div>
        <div>
          <h2>Thông số kỹ thuật</h2>
          {[
            ['Chất liệu', bike.material],
            ['Màu sắc', bike.color],
            bike.wheel ? ['Bánh xe', bike.wheel] : ['Vòng đầu', '55–59 cm'],
          ].map(([k, v]) => (
            <div key={k} className="row">
              {k}
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      </section>
      <section id="danh-gia" className="details">
        <div className="row">
          <h2>Đánh giá (32)</h2>
          <select aria-label="Lọc số sao" value={stars} onChange={(e) => filter(e.target.value)}>
            <option value="">Tất cả số sao</option>
            {[5, 4, 3, 2, 1].map((s) => (
              <option key={s} value={s}>
                {s} sao
              </option>
            ))}
          </select>
        </div>
        {feedback.map((r) => (
          <div className="review" key={r.name}>
            <b>{r.name}</b>
            <Stars value={r.stars} />
            <p>{r.text}</p>
          </div>
        ))}
        {!feedback.length && <p>Chưa có nhận xét phù hợp.</p>}
      </section>
      <section className="details">
        <h2>Có thể bạn cũng thích</h2>
        <div className="related">
          {bikes
            .filter((b) => b.id !== slug)
            .slice(0, 4)
            .map((b) => (
              <Link key={b.id} className="list-item" to={'/san-pham/' + b.id}>
                <BikeImage bike={b} />
                <span>
                  <strong>{b.name}</strong>
                  {formatPrice(b.variants[0].price)}
                </span>
              </Link>
            ))}
        </div>
      </section>
      {zoom && (
        <Modal title={bike.name + ' / ' + bike.color} onClose={() => open(false)}>
          <div className="zoom">
            <BikeImage bike={bike} />
          </div>
        </Modal>
      )}
    </main>
  )
}
