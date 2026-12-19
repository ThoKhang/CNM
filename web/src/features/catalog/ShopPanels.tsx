import { useState } from 'react'
import { ArrowRight, Minus, Plus, Trash2 } from 'lucide-react'
import { bikes, formatPrice, searchBikes, type Bike } from './sample'

export function BikeImage({ bike }: { bike: Bike }) {
  return <span className="bike-image" style={{ backgroundPosition: bike.imagePosition }} />
}

type SelectProps = { onSelect: (bike: Bike) => void }

export function BikeList({ items, onSelect, empty }: SelectProps & { items: Bike[]; empty: string }) {
  if (!items.length) return <p>{empty}</p>

  return items.map(bike =>
    <button className="list-item" key={bike.id} onClick={() => onSelect(bike)}>
      <BikeImage bike={bike} />
      <span><strong>{bike.name}</strong>{formatPrice(bike.price)}</span>
      <ArrowRight size={20} />
    </button>
  )
}

export function SearchBikes({ onSelect }: SelectProps) {
  const [query, setQuery] = useState('')
  return (
    <>
      <input type="search" aria-label="Tên hoặc loại xe" placeholder="Nhập tên hoặc loại xe…"
        value={query} onChange={event => setQuery(event.target.value)} />
      <BikeList items={searchBikes(query)} onSelect={onSelect} empty="Không tìm thấy xe phù hợp. Hãy thử từ khóa khác." />
    </>
  )
}

type CartProps = {
  quantities: Record<string, number>
  onChange: (id: string, delta: number) => void
}

export function Cart({ quantities, onChange }: CartProps) {
  const items = bikes.filter(bike => quantities[bike.id] > 0)
  if (!items.length) return <p>Giỏ hàng đang trống. Chọn một mẫu xe để thêm vào giỏ.</p>
  const total = items.reduce((sum, bike) => sum + bike.price * quantities[bike.id], 0)

  return (
    <>
      {items.map(bike =>
        <div className="list-item" key={bike.id}>
          <BikeImage bike={bike} />
          <span><strong>{bike.name}</strong>{formatPrice(bike.price)}</span>
          <div className="quantity">
            <button onClick={() => onChange(bike.id, -1)}
              aria-label={(quantities[bike.id] === 1 ? 'Xóa ' : 'Giảm ') + bike.name}>
              {quantities[bike.id] === 1 ? <Trash2 size={16} /> : <Minus size={16} />}
            </button>
            {quantities[bike.id]}
            <button aria-label={'Tăng ' + bike.name} onClick={() => onChange(bike.id, 1)}>
              <Plus size={16} />
            </button>
          </div>
        </div>
      )}
      <div className="row total"><strong>Tạm tính</strong><strong>{formatPrice(total)}</strong></div>
      <small>Giỏ hàng dùng thử. Chưa hỗ trợ đặt hàng và thanh toán.</small>
    </>
  )
}
