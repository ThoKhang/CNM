import { ArrowUpRight, Columns2, X } from 'lucide-react'
import { Link } from 'react-router'
import { useState, type ReactNode } from 'react'
import { Modal } from '../../components/Modal'
import { formatPrice } from './sample'
import { gallery } from './productSelection'
import { wheelLabel } from './catalogApi'
import { attribute, type Selection } from './bikeSpecs'
import { ColorDot } from './ColorDot'
import './comparison.css'

export const comparisonLimit = 3

type Props = { bikes: Selection[]; remove: (id: string) => void; clear: () => void }

export function BikeComparison({ bikes, remove, clear }: Props) {
  const [open, setOpen] = useState(false)
  if (!bikes.length) return null
  return (
    <>
      <div className="compare-bar">
        <button aria-haspopup="dialog" onClick={() => setOpen(true)}>
          <Columns2 size={17} /> So sánh ({bikes.length}/{comparisonLimit})
        </button>
        <button aria-label="Bỏ tất cả xe so sánh" onClick={clear}><X size={17} /></button>
      </div>
      {open && <Modal title="So sánh xe" className="compare-dialog" onClose={() => setOpen(false)}>
        {bikes.length === 1 && <p>Chọn thêm một xe ở danh sách để đối chiếu thông số.</p>}
        <div className="compare-scroll" tabIndex={0} role="region" aria-label="Bảng so sánh, cuộn ngang để xem thêm">
          <table aria-label="Thông số các xe đang chọn">
            <thead><tr>
              <th scope="col">Mẫu xe</th>
              {bikes.map(({ product, sku }) => {
                const photo = gallery(product, sku)[0]
                return <th key={product.ma_san_pham} scope="col">
                  <button aria-label={'Bỏ so sánh ' + product.ten_san_pham} onClick={() => remove(product.ma_san_pham)}>
                    <X size={17} />
                  </button>
                  {photo && <img src={photo.duong_dan_anh} alt="" />}
                  <Link to={'/san-pham/' + product.duong_dan_tinh + '?ma_bien_the=' + sku.ma_bien_the}>
                    {product.ten_san_pham} <ArrowUpRight size={15} />
                  </Link>
                </th>
              })}
            </tr></thead>
            <tbody>
              {row('Giá bán', ({ sku }) => <strong>{formatPrice(sku.gia_ban)}</strong>)}
              {row('Dòng xe', ({ product }) => product.danh_muc.ten_danh_muc)}
              {row('Chất liệu', ({ product }) => attribute(product.thong_so_ky_thuat?.['Chất liệu']))}
              {row('Cỡ khung', ({ sku }) => attribute(sku.kich_thuoc_khung))}
              {row('Bánh xe', ({ sku }) => wheelLabel(attribute(sku.kich_thuoc_banh)))}
              {row('Màu', ({ sku }) => attribute(sku.mau_sac) && <><ColorDot name={sku.mau_sac} /> {sku.mau_sac}</>)}
              {row('Tình trạng', ({ sku }) => sku.so_luong_ton > 0 ? 'Còn hàng' : 'Hết hàng')}
              {row('Mã SKU', ({ sku }) => sku.ma_sku)}
            </tbody>
          </table>
        </div>
      </Modal>}
    </>
  )

  function row(title: string, read: (bike: Selection) => ReactNode) {
    return <tr><th scope="row">{title}</th>
      {bikes.map(bike => <td key={bike.product.ma_san_pham}>{read(bike) || 'Chưa có thông tin'}</td>)}
    </tr>
  }
}
