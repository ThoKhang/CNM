import { Banknote, CreditCard, Landmark, Smartphone, type LucideIcon } from 'lucide-react'
import { checkoutMethod, paymentMethods, type PaymentMethod } from './methods.ts'
import './paymentMethods.css'

const icons: Record<PaymentMethod['id'], LucideIcon> = { stripe: CreditCard, cod: Banknote, momo: Smartphone, bank: Landmark }

/** Chỉ Stripe chọn được nên không giữ lựa chọn cục bộ: tải lại hay Back không thể khôi phục cách trả chưa hỗ trợ. */
export function PaymentMethods() {
  return (
    <div className="pay-methods" role="radiogroup" aria-label="Phương thức thanh toán">
      {paymentMethods.map(({ id, name, note, supported, tags }) => {
        const Icon = icons[id]
        return (
          <label key={id} className={`pay-method pay-method-${id}${supported ? '' : ' is-unsupported'}`}>
            <input type="radio" name="payment-method" value={id} checked={id === checkoutMethod.id} disabled={!supported} readOnly autoComplete="off" />
            <span className="pay-method-icon" aria-hidden="true"><Icon size={22} /></span>
            <span className="pay-method-text">
              <strong>{name}</strong>
              <small>{note}</small>
              {tags && <span className="pay-method-tags">{tags.map(tag => <b key={tag}>{tag}</b>)}</span>}
            </span>
            {!supported && <span className="pay-method-off">Chưa hỗ trợ</span>}
          </label>
        )
      })}
    </div>
  )
}
