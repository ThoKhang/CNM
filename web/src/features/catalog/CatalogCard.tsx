import { ArrowUpRight, Bike, Box, Check, Columns2, Eye } from 'lucide-react'
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { Modal } from '../../components/Modal'
import { choices, gallery, type ProductData } from './productSelection'
import { attribute, bikeSpecs, homeSku } from './bikeSpecs'
import { ColorDot } from './ColorDot'
import { formatPrice, previewBike } from './sample'
import { Favorite } from './ShopPanels'

type HomeCard = {
  selected: boolean
  full: boolean
  skuId?: string
  onColor: (skuId: string) => void
  toggle: () => void
}

export function CatalogCard({ product, single = false, home }: { product: ProductData; single?: boolean; home?: HomeCard }) {
  const [show, setShow] = useState(false)
  const sku = home ? homeSku(product, home.skuId) : product.bien_the[0]
  if (!sku) return null
  const photo = gallery(product, sku)[0]
  const details = new URLSearchParams({ ma_bien_the: sku.ma_bien_the })
  const preview = previewBike(product.duong_dan_tinh)
  const path = '/san-pham/' + product.duong_dan_tinh + '?' + details
  const image = photo
    ? <img className="bike-image" src={photo.duong_dan_anh} alt={product.ten_san_pham} loading={home ? 'lazy' : undefined} />
    : home && <span className="muted"><Bike size={22} /> Chưa có ảnh</span>
  const colors = home ? [...choices(product.bien_the, sku, 0)].filter(([name]) => attribute(name)) : []
  const available = <>{sku.ma_sku} <span className="stock-label">{sku.so_luong_ton > 0 ? 'Còn hàng' : 'Hết hàng'}</span></>
  const spotlight = (
    <article className="spotlight">
      <div className="spotlight-art">
        <Link to={path} className="photo">{image}</Link>
        {preview && <Favorite bike={preview} />}
      </div>
      <div className="spotlight-copy">
        <p className="kicker">{product.thuong_hieu.ten_thuong_hieu} / {product.danh_muc.ten_danh_muc}</p>
        <h2><Link to={path}>{product.ten_san_pham}</Link></h2>
        <div className="spotlight-price"><strong className="price">{formatPrice(sku.gia_ban)}</strong></div>
        <p>{product.mo_ta_chi_tiet}</p>
        <div className="spec">{available}</div>
        <div className="actions">
          <Link className="primary" to={path}>Xem chi tiết <ArrowUpRight size={18} /></Link>
          {preview?.wheel && <Link className="text-link" to={'/xe-3d/' + preview.id}><Box size={17} /> Xem xe 3D</Link>}
        </div>
      </div>
    </article>
  )
  if (single) return spotlight
  return (
    <article className="product-card" data-terrain={home && product.danh_muc.duong_dan_tinh}>
      <Link to={path}>
        <div className="photo">{image}</div>
        <div className="row muted">
          <span>{product.danh_muc.ten_danh_muc}</span>
          {home ? <span className="bike-status" data-available={sku.so_luong_ton > 0}>{sku.so_luong_ton > 0 ? 'Còn hàng' : 'Hết hàng'}</span>
            : <ArrowUpRight size={19} />}
        </div>
        <h3>{product.ten_san_pham}</h3>
        {home ? <span className="bike-specs">{bikeSpecs(product, sku)}</span>
          : <strong className="price">{formatPrice(sku.gia_ban)}</strong>}
      </Link>
      {home && <div className="bike-price">
        <strong className="price">{formatPrice(sku.gia_ban)}</strong>
        {colors.length > 0 && <div className="bike-colors" role="group" aria-label={'Màu ' + product.ten_san_pham}>
          {colors.map(([name, item]) => (
            <button key={name} type="button" aria-label={name} title={name}
              aria-pressed={name === sku.mau_sac} onClick={() => home.onColor(item.ma_bien_the)}>
              <ColorDot name={name} /><span>{name}</span>
            </button>
          ))}
        </div>}
      </div>}
      <div className="card-bottom">
        {home ? <Link className="bike-details" to={path}>Xem chi tiết <ArrowUpRight size={16} /></Link>
          : <div className="spec">{available}</div>}
        {home && <button type="button" className="compare-choice" aria-pressed={home.selected}
          disabled={home.full && !home.selected} aria-label={'So sánh ' + product.ten_san_pham}
          title={home.full && !home.selected ? 'Bỏ bớt xe để chọn mẫu khác' : undefined} onClick={home.toggle}>
          {home.selected ? <Check size={16} /> : <Columns2 size={16} />} {home.selected ? 'Đã chọn' : 'So sánh'}
        </button>}
        <button className="quick-open" aria-label={'Xem nhanh ' + product.ten_san_pham}
          title={home ? 'Xem nhanh' : undefined}
          aria-haspopup="dialog" onClick={() => setShow(true)}>
          <span>Xem nhanh</span><Eye size={16} />
        </button>
      </div>
      {show && createPortal(<Modal title="Xem nhanh" onClose={() => setShow(false)}>{spotlight}</Modal>, document.body)}
      {preview && <Favorite bike={preview} />}
      {preview?.wheel && (
        <Link className="card-view" to={'/xe-3d/' + preview.id} aria-label={'Xem 3D ' + product.ten_san_pham}>
          <Box size={15} /> 3D
        </Link>
      )}
    </article>
  )
}
