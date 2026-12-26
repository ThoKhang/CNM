import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import {
  ChevronDown,
  Box,
  ArrowUpRight,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  ArrowRight,
} from 'lucide-react'
import { Logo, SearchBox, Empty } from '../../components/UI'
import { Modal } from '../../components/Modal'
import { ThemeToggle } from '../../components/Theme'
import { useDemo } from '../../demo'
import { categories, formatPrice, filterBikes, type Bike, type Variant } from './sample'
import { gallery } from './productSelection'
import { useProductListing, useSettledSearch } from './useCatalog'

export function BikeImage({ bike }: { bike: Bike }) {
  return (
    <img
      className={'bike-image ' + (!bike.wheel ? 'helmet' : '')}
      src={'/images/' + bike.image + '.jpg'}
      alt={bike.name}
    />
  )
}
export function Favorite({ bike }: { bike: Bike }) {
  const { saved, setSaved } = useDemo()
  const liked = saved.includes(bike.id)
  return (
    <button
      className="icon-button like"
      aria-label={'Yêu thích ' + bike.name}
      aria-pressed={liked}
      onClick={() => setSaved(liked ? saved.filter((id) => id !== bike.id) : [...saved, bike.id])}
    >
      <Heart size={19} fill={liked ? 'currentColor' : 'none'} />
    </button>
  )
}
export function ProductCard({
  bike,
  variant = bike.variants[0],
  filtered = false,
}: {
  bike: Bike
  variant?: Variant
  filtered?: boolean
}) {
  return (
    <article className="product-card">
      <Link to={'/san-pham/' + bike.id + (filtered && variant.size ? '?khung=' + variant.size : '')}>
        <div className="photo">
          <BikeImage bike={bike} />
        </div>
        <div className="row muted">
          <span>{bike.category.name}</span>
          <ArrowUpRight size={19} />
        </div>
        <h3>{bike.name}</h3>
        <strong className="price">{formatPrice(variant.price)}</strong>
        <div className="spec">
          <i style={{ background: bike.swatch }} />
          {bike.material}
          {bike.wheel && ' / ' + bike.wheel}
        </div>
      </Link>
      <Favorite bike={bike} />
      {bike.wheel && (
        <Link className="card-view" to={'/xe-3d/' + bike.id} aria-label={'Xem 3D ' + bike.name}>
          <Box size={15} /> 3D
        </Link>
      )}
    </article>
  )
}
export function Header() {
  const [panel, open] = useState('')
  const [q, setQ] = useState('')
  const { bag, saved } = useDemo()
  const count = bag.reduce((sum, l) => sum + l.quantity, 0)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const home = pathname === '/'
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    if (!home) return
    const update = () => setScrolled(window.scrollY > 32)
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [home])
  const favorites = panel === 'Xe yêu thích'
  const list = favorites ? filterBikes(new URLSearchParams()).filter(({ bike }) => saved.includes(bike.id)) : []
  const searching = panel === 'Tìm xe đạp'
  const term = searching ? q.trim() : ''
  const settled = useSettledSearch(term)
  const request = new URLSearchParams({ q: term, per_page: '5' }).toString()
  const matches = useProductListing(request, Boolean(term) && settled)
  const navigation = (
    <>
      <div className="nav-bikes">
        <NavLink to="/xe-dap">
          Xe đạp <ChevronDown size={15} />
        </NavLink>
        <div className="nav-collection">
          {categories
            .filter((c) => c.slug !== 'phu-kien')
            .map((c) => (
              <Link key={c.slug} to={'/xe-dap?danh_muc=' + c.slug}>
                {c.name}
                <ArrowUpRight size={16} />
              </Link>
            ))}
        </div>
      </div>
      <NavLink to="/phu-kien">Phụ kiện</NavLink>
      <NavLink to="/xe-3d">Trải nghiệm 3D</NavLink>
      <NavLink to="/tu-van">Tư vấn</NavLink>
      <NavLink to="/gioi-thieu">Về VELO7</NavLink>
    </>
  )
  return (
    <header className={'shop-header' + (home ? ' home-header' : '') + (scrolled ? ' scrolled' : '')}>
      <div className="container row">
        <button className="mobile icon-button" aria-label="Menu" onClick={() => open('Danh mục')}>
          <Menu />
        </button>
        <Logo />
        <nav aria-label="Điều hướng chính">{navigation}</nav>
        <div className="actions">
          <ThemeToggle />
          <button className="icon-button" aria-label="Tìm kiếm" onClick={() => open('Tìm xe đạp')}>
            <Search />
          </button>
          <Link to="/tai-khoan" className="icon-button account-icon" aria-label="Tài khoản">
            <UserRound />
          </Link>
          <Link to="/gio-hang" className="icon-button" aria-label={'Giỏ hàng, ' + count + ' sản phẩm'}>
            <ShoppingBag />
            {count > 0 && <b>{count}</b>}
          </Link>
        </div>
      </div>
      {panel && (
        <Modal title={panel} onClose={() => open('')}>
          {panel === 'Danh mục' ? (
            <div className="stack menu-list" onClick={() => open('')}>
              {navigation}
              <Link to="/tai-khoan/yeu-thich">Xe yêu thích</Link>
              <Link to="/tai-khoan">Tài khoản</Link>
              <Link to="/don-hang">Đơn hàng</Link>
              <Link to="/dang-nhap">Đăng nhập</Link>
            </div>
          ) : (
            <>
              {panel === 'Tìm xe đạp' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    navigate('/xe-dap?q=' + encodeURIComponent(q))
                    open('')
                  }}
                >
                  <SearchBox value={q} onChange={setQ} placeholder="Tên xe, loại xe hoặc SKU" />
                </form>
              )}
              {favorites && !list.length && <Empty>Bấm vào trái tim trên thẻ xe để lưu mẫu yêu thích.</Empty>}
              {searching && term && (
                !settled || matches.isPending || matches.isPlaceholderData ? <p role="status">Đang tìm xe…</p>
                  : matches.isError ? (
                    <div role="alert">
                      Không tải được kết quả. <button className="link" onClick={() => matches.refetch()}>Thử lại</button>
                    </div>
                  ) : !matches.data?.data.length ? <Empty>Không tìm thấy xe phù hợp.</Empty>
                    : matches.data.data.map((product) => {
                      const sku = product.bien_the[0]
                      const photo = gallery(product, sku)[0]
                      return (
                        <Link className="list-item" key={product.ma_san_pham} onClick={() => open('')}
                          to={'/san-pham/' + product.duong_dan_tinh + '?ma_bien_the=' + sku.ma_bien_the}>
                          {photo && <img className="bike-image" src={photo.duong_dan_anh} alt="" />}
                          <span><strong>{product.ten_san_pham}</strong>{formatPrice(sku.gia_ban)}</span>
                          <ArrowRight size={19} />
                        </Link>
                      )
                    })
              )}
              {list.map(({ bike: b, variant }) => (
                <Link
                  onClick={() => open('')}
                  className="list-item"
                  key={b.id}
                  to={'/san-pham/' + b.id + (variant !== b.variants[0] ? '?khung=' + variant.size : '')}
                >
                  <BikeImage bike={b} />
                  <span>
                    <strong>{b.name}</strong>
                    {formatPrice(variant.price)}
                  </span>
                  <ArrowRight size={19} />
                </Link>
              ))}
              <div className="row">
                <button
                  className="link"
                  onClick={() => open(panel === 'Tìm xe đạp' ? 'Xe yêu thích' : 'Tìm xe đạp')}
                >
                  {panel === 'Tìm xe đạp' ? 'Xe yêu thích (' + saved.length + ')' : 'Tìm xe đạp'}
                </button>
                <Link className="link" to={'/xe-dap?q=' + encodeURIComponent(q)} onClick={() => open('')}>
                  Xem danh sách →
                </Link>
              </div>
            </>
          )}
        </Modal>
      )}
    </header>
  )
}
export function Footer() {
  return (
    <footer className="store-footer">
      <div className="container footer-grid">
        <Logo />
        <div>
          <h4>Mua sắm</h4>
          <Link to="/xe-dap">Xe đạp</Link>
          <Link to="/phu-kien">Phụ kiện</Link>
          <Link to="/xe-3d">Trải nghiệm 3D</Link>
        </div>
        <div>
          <h4>Tài khoản</h4>
          <Link to="/dang-nhap">Đăng nhập</Link>
          <Link to="/don-hang">Đơn hàng</Link>
          <Link to="/tai-khoan/yeu-thich">Xe yêu thích</Link>
        </div>
        <div>
          <h4>Hỗ trợ</h4>
          <Link to="/tu-van">Hỏi trợ lý VELO7</Link>
          <Link to="/tai-khoan/tu-van">Lịch sử tư vấn</Link>
        </div>
      </div>
      <div className="container footer-last row">
        <small>© 2026 VELO7</small>
        <Link to="/gioi-thieu">
          Về VELO7 <ArrowUpRight size={17} />
        </Link>
      </div>
    </footer>
  )
}
export function ShopLayout() {
  const { pathname } = useLocation()
  return (
    <>
      <Header key={pathname} />
      <Outlet />
      {['/', '/xe-dap', '/phu-kien', '/gioi-thieu', '/xe-3d'].includes(pathname) ||
      pathname.startsWith('/san-pham/') ||
      pathname.startsWith('/xe-3d/') ? (
        <Footer />
      ) : null}
    </>
  )
}
