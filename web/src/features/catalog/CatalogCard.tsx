import { Box } from 'lucide-react'
import { Link } from 'react-router'
import { gallery, type ProductData } from './productSelection'
import { formatPrice, previewBike } from './sample'
import { Favorite } from './ShopPanels'

export function CatalogCard({ product }: { product: ProductData }) {
  const sku = product.bien_the[0]
  const photo = gallery(product, sku)[0]
  const details = new URLSearchParams({ ma_bien_the: sku.ma_bien_the })
  const preview = previewBike(product.duong_dan_tinh)
  return (
    <article className="product-card">
      <Link to={'/san-pham/' + product.duong_dan_tinh + '?' + details}>
        <div className="photo">
          {photo && <img className="bike-image" src={photo.duong_dan_anh} alt={product.ten_san_pham} />}
        </div>
        <div className="row muted"><span>{product.danh_muc.ten_danh_muc}</span></div>
        <h3>{product.ten_san_pham}</h3>
        <strong className="price">{formatPrice(sku.gia_ban)}</strong>
        <div className="spec">{sku.ma_sku} · {sku.so_luong_ton > 0 ? 'Còn hàng' : 'Hết hàng'}</div>
      </Link>
      {preview && <Favorite bike={preview} />}
      {preview?.wheel && (
        <Link className="card-view" to={'/xe-3d/' + preview.id} aria-label={'Xem 3D ' + product.ten_san_pham}>
          <Box size={15} /> 3D
        </Link>
      )}
    </article>
  )
}
