import { useState } from 'react'
import { Banknote, CreditCard, Landmark, Smartphone, type LucideIcon } from 'lucide-react'
import './paymentMethods.css'

type Method = { id: string; name: string; note: string; icon: LucideIcon; tags?: string[] }

/** Laravel mới nhận tiền qua Stripe nên chọn cách nào cũng đi tới Stripe. Khi BE hỗ trợ thêm thì gửi lựa chọn khi đặt hàng. */
const methods: Method[] = [
  { id: 'stripe', name: 'Thẻ quốc tế qua Stripe', note: 'Nhập thẻ trên trang bảo mật của Stripe sau khi đặt hàng.', icon: CreditCard, tags: ['Visa', 'Mastercard', 'JCB'] },
  { id: 'cod', name: 'Thanh toán khi nhận hàng', note: 'Trả tiền mặt cho nhân viên giao hàng.', icon: Banknote },
  { id: 'momo', name: 'Ví MoMo', note: 'Quét mã hoặc mở ứng dụng MoMo.', icon: Smartphone },
  { id: 'bank', name: 'Thẻ ATM / Chuyển khoản', note: 'Ngân hàng nội địa, quét mã VietQR.', icon: Landmark },
]

export function PaymentMethods() {
  const [selected, setSelected] = useState('stripe')
  return (
    <div className="pay-methods" role="radiogroup" aria-label="Phương thức thanh toán">
      {methods.map(({ id, name, note, icon: Icon, tags }) => (
        <label key={id} className={`pay-method pay-method-${id}`}>
          <input type="radio" name="payment-method" value={id} checked={selected === id} onChange={() => setSelected(id)} />
          <span className="pay-method-icon" aria-hidden="true"><Icon size={22} /></span>
          <span className="pay-method-text">
            <strong>{name}</strong>
            <small>{note}</small>
            {tags && <span className="pay-method-tags">{tags.map(tag => <b key={tag}>{tag}</b>)}</span>}
          </span>
        </label>
      ))}
      {selected !== 'stripe' && <p className="pay-method-hint" role="status">Đơn này sẽ được thanh toán trực tuyến qua Stripe.</p>}
    </div>
  )
}
