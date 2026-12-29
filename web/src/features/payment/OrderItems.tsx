import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Bike } from 'lucide-react'
import { fetchLinePhoto } from './api.ts'
import { itemCount, variantText, type OrderDetail, type OrderLine } from './orderItems.ts'
import { formatMoney } from './status.ts'

export function LinePhoto({ line, size = 'md' }: { line: Pick<OrderLine, 'ten_san_pham_luc_mua' | 'ma_bien_the'>; size?: 'sm' | 'md' }) {
  const photo = useQuery({
    queryKey: ['payments', 'line-photo', line.ten_san_pham_luc_mua, line.ma_bien_the],
    queryFn: () => fetchLinePhoto(line.ten_san_pham_luc_mua, line.ma_bien_the),
    staleTime: Infinity,
    retry: false,
  })
  const [broken, setBroken] = useState(false)
  const src = photo.data && !broken ? photo.data : null
  return (
    <div className={`pay-photo pay-photo-${size}${src ? '' : ' is-empty'}`} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} /> : <Bike size={size === 'sm' ? 26 : 34} />}
    </div>
  )
}

/** Tối đa 3 ảnh chồng nhau cho thẻ đơn ở danh sách, kèm số dòng còn lại. */
export function OrderThumbs({ lines }: { lines: OrderLine[] }) {
  const shown = lines.slice(0, lines.length > 3 ? 2 : 3)
  return (
    <div className="pay-thumbs">
      {shown.map(l => <LinePhoto key={l.ma_chi_tiet_don_hang} line={l} size="sm" />)}
      {lines.length > shown.length && <span className="pay-photo pay-photo-sm pay-more">+{lines.length - shown.length}</span>}
    </div>
  )
}

/** Dòng sản phẩm như trang Kiểm tra đơn hàng: ảnh, tên, biến thể, số lượng, thành tiền. */
export function OrderItemList({ order }: { order: OrderDetail }) {
  return (
    <section className="panel pay-items" aria-labelledby="san-pham">
      <div className="row">
        <h2 id="san-pham">Sản phẩm trong đơn</h2>
        <small>{itemCount(order.dong)} sản phẩm</small>
      </div>
      <ul>
        {order.dong.map(l => (
          <li key={l.ma_chi_tiet_don_hang} className="pay-item">
            <LinePhoto line={l} />
            <div className="pay-item-main">
              <h3>{l.ten_san_pham_luc_mua}</h3>
              {variantText(l.thong_tin_bien_the_luc_mua) && <span className="muted">{variantText(l.thong_tin_bien_the_luc_mua)}</span>}
              <span className="pay-item-qty">Số lượng: <b>{l.so_luong}</b> × {formatMoney(Number(l.don_gia_luc_mua))}</span>
            </div>
            <strong className="pay-item-total">{formatMoney(Number(l.thanh_tien))}</strong>
          </li>
        ))}
      </ul>
      {(order.ten_nguoi_nhan || order.dia_chi_giao_hang) && (
        <div className="pay-ship">
          <span className="pay-eyebrow">Giao đến</span>
          <strong>{[order.ten_nguoi_nhan, order.so_dien_thoai_nhan].filter(Boolean).join(' · ')}</strong>
          {order.dia_chi_giao_hang && <span className="muted">{order.dia_chi_giao_hang}</span>}
        </div>
      )}
    </section>
  )
}
