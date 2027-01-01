import { HistoryLink } from './HistoryLink'
import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { API_ORIGIN } from '../../../lib/http'
import { ColorDot } from '../../catalog/ColorDot'
import { imageUrl } from '../product-images/imageSupport'
import type { MovementTarget } from './MovementModal'
import { stockStates, type InventoryItem } from './types'

function Thumbnail({ path }: { path: string | null }) {
  const [failed, setFailed] = useState(false)
  const src = imageUrl(path, API_ORIGIN)
  return <div className="inventory-thumb">
    {src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> :
      <ImageOff size={18} role="img" aria-label="Ảnh không khả dụng" />}
  </div>
}

function size(value: string) {
  return value === 'khong_ap_dung' ? '—' : value
}

export function InventoryProduct({ item, details }: { item: InventoryItem; details?: boolean }) {
  return <div className="inventory-product">
    <Thumbnail key={item.anh_dai_dien} path={item.anh_dai_dien} />
    <div>{item.ten_san_pham}<small>{item.ma_sku}</small>
      {details && <div>{item.mau_sac} · Khung {size(item.kich_thuoc_khung)} · Bánh {size(item.kich_thuoc_banh)}</div>}
    </div>
  </div>
}

export function InventoryTable({ items, open, refreshing }: { refreshing: boolean; items: InventoryItem[]; open: (target: MovementTarget, button: HTMLButtonElement) => void }) {
  return <table aria-label="Tồn kho theo SKU">
    <thead><tr>
      <th scope="col">Sản phẩm / SKU</th>
      <th scope="col">Màu sắc và kích thước</th>
      <th scope="col">Tồn kho</th>
      <th scope="col">Trạng thái tồn</th>
      <th scope="col">Kinh doanh</th>
      <th scope="col">Thao tác</th>
    </tr></thead>
    <tbody>{items.map(item => {
      const state = stockStates[item.trang_thai_ton]
      return <tr key={item.ma_bien_the} data-variant-id={item.ma_bien_the}>
        <td><InventoryProduct item={item} /></td>
        <td>
          <ColorDot name={item.mau_sac} />{item.mau_sac}
          <small>Khung {size(item.kich_thuoc_khung)} · Bánh {size(item.kich_thuoc_banh)}</small>
        </td>
        <td className="inventory-count"><span>Tồn kho </span>{item.so_luong_ton}</td>
        <td><span className={'status ' + state.tone}>{state.label}</span></td>
        <td>
          {item.trang_thai_ban && item.trang_thai_ban_san_pham && 'Đang bán'}
          {!item.trang_thai_ban && <div>SKU ngừng bán</div>}
          {!item.trang_thai_ban_san_pham && <div>Sản phẩm ngừng bán</div>}
        </td>
        <td><div className="inventory-actions" role="group" aria-label={'Thao tác cho ' + item.ma_sku}>
          <button className="link" disabled={refreshing} onClick={e => open({ item, type: 'nhap_hang' }, e.currentTarget)}>Nhập hàng</button>
          <button className="link" disabled={refreshing} onClick={e => open({ item, type: 'dieu_chinh' }, e.currentTarget)}>Điều chỉnh tồn</button>
          <HistoryLink item={item} />
        </div></td>
      </tr>
    })}</tbody>
  </table>
}
