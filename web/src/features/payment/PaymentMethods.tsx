import { CreditCard } from 'lucide-react'
import './paymentMethods.css'

export function PaymentMethods() {
  return (
    <div className="pay-method">
      <span className="pay-method-icon" aria-hidden="true"><CreditCard size={22} /></span>
      <span className="pay-method-text">
        <strong>Thẻ quốc tế qua Stripe</strong>
        <small>Nhập thẻ trên trang bảo mật của Stripe sau khi đặt hàng.</small>
        <span className="pay-method-tags"><b>Visa</b><b>Mastercard</b><b>JCB</b></span>
      </span>
    </div>
  )
}
