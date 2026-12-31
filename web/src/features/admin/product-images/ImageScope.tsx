import { useId, type ReactNode } from 'react'
import type { ProductVariant } from '../products/types'
import { variantLabel } from './imageSupport'

type Props = {
  label: string
  variants: Map<string, ProductVariant>
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  children?: ReactNode
}

export function ImageScope({ label, variants, value, onChange, disabled, children }: Props) {
  const id = useId()
  const selected = variants.get(value)
  const unknown = value && !selected && value !== 'sku' && value !== 'chung'
  return <div className="field image-scope">
    <label htmlFor={id}>{label}</label>
    <select id={id} value={value} disabled={disabled} onChange={event => onChange(event.target.value)}
      aria-describedby={selected ? id + '-sku' : undefined}>
      {children ?? <option value="">Ảnh chung của sản phẩm</option>}
      {unknown && <option disabled value={value}>Biến thể không còn khả dụng</option>}
      <optgroup label="Theo mã SKU">
        {Array.from(variants.values(), item =>
          <option key={item.ma_bien_the} value={item.ma_bien_the}>{variantLabel(item)}
            {item.trang_thai_ban === false ? ' · Ngừng bán' : ''}</option>)}
      </optgroup>
    </select>
    {selected && <small id={id + '-sku'}>{variantLabel(selected)}</small>}
  </div>
}
