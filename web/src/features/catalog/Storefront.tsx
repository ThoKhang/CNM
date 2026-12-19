import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowRight, Heart, Menu, Plus, Search, ShoppingBag } from 'lucide-react'
import alpine from '../../assets/alpine.webp'
import { Modal } from '../../components/Modal'
import { bikes, categories, formatPrice, type Bike } from './sample'
import { BikeImage, BikeList, Cart, SearchBikes } from './ShopPanels'
import './catalog.css'

const titles = {
  menu: 'Danh mục',
  search: 'Tìm xe đạp',
  saved: 'Xe yêu thích',
  cart: 'Giỏ hàng',
  guide: 'Bạn thường đạp xe ở đâu?',
  about: 'Về VELO7',
}

type Panel = keyof typeof titles | Bike

export function Storefront() {
  const [params, setParams] = useSearchParams()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [saved, setSaved] = useState<string[]>([])
  const [quantities, setQuantities] = useState<Record<string, number>>({})

  const category = categories.find(item => item.slug === params.get('danh_muc'))
  const visible = bikes.filter(bike => !category || category.slug === bike.category.slug)
  const count = Object.values(quantities).reduce((sum, value) => sum + value, 0)
  const close = () => setPanel(null)

  function selectCategory(slug = '') {
    setParams(slug ? { danh_muc: slug } : {})
    close()
    document.getElementById('xe-dap')?.scrollIntoView()
  }

  function toggleSaved(id: string) {
    setSaved(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id])
  }

  function changeQuantity(id: string, delta: number) {
    setQuantities(items => ({ ...items, [id]: Math.max(0, (items[id] ?? 0) + delta) }))
  }

  const navigation = (
    <nav aria-label="Điều hướng chính">
      <Link to="/" onClick={close} aria-current="page">Trang chủ</Link>
      <button onClick={() => selectCategory()}>Xe đạp</button>
      <button onClick={() => setPanel('guide')}>Tư vấn chọn xe</button>
      <button onClick={() => setPanel('about')}>Về chúng tôi</button>
    </nav>
  )

  return (
    <>
      <header className="container site-header">
        <button className="icon-button mobile-menu" aria-label="Mở menu" onClick={() => setPanel('menu')}>
          <Menu />
        </button>
        <Link className="wordmark" to="/" aria-label="VELO7 trang chủ">
          <img src="/favicon.svg" width="43" height="32" alt="" />VELO<span>7</span>
        </Link>
        {navigation}
        <div className="actions">
          <button className="icon-button" aria-label="Tìm kiếm" onClick={() => setPanel('search')}>
            <Search />
          </button>
          <button className="icon-button" aria-label={`Yêu thích, ${saved.length} xe`} onClick={() => setPanel('saved')}>
            <Heart />
            {saved.length > 0 && <span className="counter">{saved.length}</span>}
          </button>
          <button className="icon-button" aria-label={`Giỏ hàng, ${count} xe`} onClick={() => setPanel('cart')}>
            <ShoppingBag />
            <span className="counter">{count}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="landscape">
            <img src={alpine} alt="Xe đạp Aero R1 Carbon màu đỏ trên đỉnh đèo" fetchPriority="high" />
            <button className="hotspot" aria-label="Xem Aero R1 Carbon" onClick={() => setPanel(bikes[0])}>
              <Plus size={19} />
            </button>
          </div>
          <div className="container hero-content">
            <p className="eyebrow">Bộ sưu tập 2027</p>
            <h1>Vượt mọi<br />giới hạn<span>.</span></h1>
            <p className="intro">Từ phố thị đến đỉnh đèo, tìm chiếc xe đạp<br className="wide" /> đồng hành cùng bạn trên mọi cung đường.</p>
            <button className="primary" onClick={() => selectCategory()}>
              Khám phá ngay <ArrowRight size={21} />
            </button>
          </div>
        </section>

        <section className="container catalog" id="xe-dap">
          <div className="row catalog-head">
            <h2>Xe đạp nổi bật</h2>
            <div className="filters" role="group" aria-label="Loại xe">
              <button aria-pressed={!category} onClick={() => selectCategory()}>Tất cả</button>
              {categories.map(item =>
                <button key={item.slug} aria-pressed={category?.slug === item.slug}
                  onClick={() => selectCategory(item.slug)}>{item.name}</button>
              )}
            </div>
          </div>
          <div className="bike-grid">
            {visible.map(bike => (
              <article className="bike-card" key={bike.id}>
                <button className="product" onClick={() => setPanel(bike)}>
                  <div className="photo">
                    {bike.badge && <span className={bike.badge === 'Mới' ? 'badge' : 'badge dark'}>{bike.badge}</span>}
                    <BikeImage bike={bike} />
                  </div>
                  <span className="category">{bike.category.name}</span>
                  <strong>{bike.name}</strong>
                  <span className="price">{formatPrice(bike.price)}</span>
                </button>
                <button className="icon-button like" aria-label={`Yêu thích ${bike.name}`}
                  aria-pressed={saved.includes(bike.id)} onClick={() => toggleSaved(bike.id)}>
                  <Heart size={19} />
                </button>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="container row">
        <span>VELO7 · Nhóm 7ae · Dữ liệu sản phẩm mẫu</span>
        <Link to="/kiem-tra">Kiểm tra kết nối API <ArrowRight size={16} /></Link>
      </footer>

      {panel && (
        <Modal title={typeof panel === 'string' ? titles[panel] : panel.name} onClose={close}>
          {panel === 'menu' && navigation}
          {panel === 'search' && <SearchBikes onSelect={setPanel} />}
          {panel === 'cart' && <Cart quantities={quantities} onChange={changeQuantity} />}
          {panel === 'saved' && (
            <BikeList items={bikes.filter(bike => saved.includes(bike.id))} onSelect={setPanel}
              empty="Bấm vào trái tim trên thẻ xe để lưu mẫu bạn thích." />
          )}
          {panel === 'guide' && categories.map(item =>
            <button className="list-item" key={item.slug} onClick={() => selectCategory(item.slug)}>
              <span><strong>{item.name}</strong>{item.use}</span><ArrowRight size={20} />
            </button>
          )}
          {panel === 'about' && (
            <p>VELO7 là cửa hàng xe đạp trực tuyến do nhóm 7ae xây dựng. Bạn có thể thử chọn xe theo địa hình, lưu mẫu yêu thích và tính tổng giỏ hàng. Sản phẩm và giá hiện dùng để minh họa.</p>
          )}
          {typeof panel === 'object' && (
            <div className="detail">
              <BikeImage bike={panel} />
              <span className="category">{panel.category.name}</span>
              <p>{panel.description}</p>
              <strong>{formatPrice(panel.price)}</strong>
              <button className="primary" onClick={() => {
                changeQuantity(panel.id, 1)
                setPanel('cart')
              }}>
                <ShoppingBag size={19} /> Thêm vào giỏ
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  )
}
