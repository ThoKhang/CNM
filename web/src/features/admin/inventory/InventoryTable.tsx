import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import { API_ORIGIN } from '../../../lib/http'
import { ColorDot } from '../../catalog/ColorDot'
import { imageUrl } from '../product-images/imageSupport'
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

export function InventoryTable({ items }: { items: InventoryItem[] }) {
  return <table aria-label="Tồn kho theo SKU">
    <thead><tr>
      <th scope="col">Sản phẩm / SKU</th>
      <th scope="col">Màu sắc và kích thước</th>
      <th scope="col">Tồn kho</th>
      <th scope="col">Trạng thái tồn</th>
      <th scope="col">Kinh doanh</th>
    </tr></thead>
    <tbody>{items.map(item => {
      const state = stockStates[item.trang_thai_ton]
      return <tr key={item.ma_bien_the} data-variant-id={item.ma_bien_the}>
        <td><div className="inventory-product">
          <Thumbnail key={item.anh_dai_dien} path={item.anh_dai_dien} />
          <div>{item.ten_san_pham}<small>{item.ma_sku}</small></div>
        </div></td>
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
      </tr>
    })}</tbody>
  </table>
}
