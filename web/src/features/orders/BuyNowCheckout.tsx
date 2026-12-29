import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { Crumb, Empty } from '../../components/UI'
import { http } from '../../lib/http'
import { purchase, type ProductData } from '../catalog/productSelection'
import { formatPrice } from '../catalog/sample'
import { OrderCheckout } from './OrderCheckout'

export function BuyNowCheckout() {
  const { slug = '' } = useParams()
  const [params] = useSearchParams()
  const id = params.get('ma_bien_the') ?? ''
  const quantity = Number(params.get('sl'))
  const valid = /^[1-9][0-9]{0,19}$/.test(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 2_147_483_647
  const product = useQuery({
    queryKey: ['products', slug, ''],
    queryFn: async ({ signal }) => (await http.get<{ data: ProductData }>(`/api/v1/products/${encodeURIComponent(slug)}`, { signal })).data.data,
    enabled: valid,
    retry: false,
  })
  const variant = product.data?.bien_the.find((sku) => sku.ma_bien_the === id)
  const line = valid && !product.isError && product.data ? purchase(product.data.bien_the, id, quantity) : null
  const back = { to: `/san-pham/${encodeURIComponent(slug)}?ma_bien_the=${encodeURIComponent(id)}`, label: 'Về sản phẩm' }
  return (
    <main className="container page cart-page">
      <Crumb><Link to={back.to}>Sản phẩm</Link><span>/</span>Mua ngay</Crumb>
      <h1 className="display">Mua ngay</h1>
      <OrderCheckout selection={line ? { nguon: 'mua_ngay', dong: [line] } : null} back={back}>
        {(quote) => {
          if (valid && product.isPending) return <p className="panel" role="status">Đang tải sản phẩm…</p>
          if (product.isError) return (
            <Empty><p role="alert">Không tải được sản phẩm.</p><button className="secondary" onClick={() => void product.refetch()}>Thử lại</button></Empty>
          )
          if (!line || !variant) return <Empty><p>Phiên bản hoặc số lượng đã chọn hiện không mua được.</p><Link className="primary" to={back.to}>{back.label}</Link></Empty>
          const priced = quote?.dong[0]
          return (
            <section className="panel">
              <h2>Sản phẩm đã chọn</h2>
              <div className="row checkout-actions">
                <div><strong>{product.data?.ten_san_pham}</strong><p>{variant.ma_sku} · Số lượng {quantity}</p></div>
                <strong>{formatPrice(priced?.thanh_tien ?? variant.gia_ban * quantity)}</strong>
              </div>
            </section>
          )
        }}
      </OrderCheckout>
    </main>
  )
}
