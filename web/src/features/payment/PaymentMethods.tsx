import { Banknote, CreditCard, Landmark, Smartphone, type LucideIcon } from 'lucide-react'
import './paymentMethods.css'

type Method = { id: string; name: string; note: string; icon: LucideIcon; tags?: string[]; ready?: boolean }

/** Laravel mới nhận tiền qua Stripe. Khi BE hỗ trợ thêm cách trả nào thì bật `ready` và gửi lựa chọn đó khi đặt hàng. */
const methods: Method[] = [
  { id: 'stripe', name: 'Thẻ quốc tế qua Stripe', note: 'Nhập thẻ trên trang bảo mật của Stripe sau khi đặt hàng.', icon: CreditCard, tags: ['Visa', 'Mastercard', 'JCB'], ready: true },
  { id: 'cod', name: 'Thanh toán khi nhận hàng', note: 'Trả tiền mặt cho nhân viên giao hàng.', icon: Banknote },
  { id: 'momo', name: 'Ví MoMo', note: 'Quét mã hoặc mở ứng dụng MoMo.', icon: Smartphone },
  { id: 'bank', name: 'Thẻ ATM / Chuyển khoản', note: 'Ngân hàng nội địa, quét mã VietQR.', icon: Landmark },
]

export function PaymentMethods() {
  return (
    <div className="pay-methods" role="radiogroup" aria-label="Phương thức thanh toán">
      {methods.map(({ id, name, note, icon: Icon, tags, ready }) => (
        <label key={id} className={`pay-method pay-method-${id}`}>
          <input type="radio" name="payment-method" value={id} defaultChecked={id === 'stripe'} disabled={!ready} />
          <span className="pay-method-icon" aria-hidden="true"><Icon size={22} /></span>
          <span className="pay-method-text">
            <strong>{name}</strong>
            <small>{note}</small>
            {tags && <span className="pay-method-tags">{tags.map(tag => <b key={tag}>{tag}</b>)}</span>}
          </span>
          {!ready && <span className="pay-method-soon">Sắp có</span>}
        </label>
      ))}
    </div>
  )
}
