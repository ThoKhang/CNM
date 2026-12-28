import { formatPrice } from '../catalog/sample'
import type { OrderTotals } from './orderApi'

export function OrderTotalsDisplay({ totals }: { totals: OrderTotals }) {
  return (
    <dl>
      <div><dt>Tạm tính</dt><dd>{formatPrice(totals.tam_tinh)}</dd></div>
      <div><dt>Phí giao hàng</dt><dd>{formatPrice(totals.phi_van_chuyen)}</dd></div>
      <div className="cart-summary-total"><dt>Tổng thanh toán</dt><dd>{formatPrice(totals.tong_tien)}</dd></div>
    </dl>
  )
}
