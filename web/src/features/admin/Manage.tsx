import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Plus, Upload, Check, History, ArrowLeft, Trash2 } from 'lucide-react'
import { Heading, Table } from './Layout'
import { Field, Status } from '../../components/UI'
import { useDemo } from '../../demo'
import { bikes, variants, formatPrice } from '../catalog/sample'
import { AdminUsersSection } from '../admin-users/AdminUsersSection'

const visibility = ['Hiển thị', 'Đang ẩn']
function Input({ title, value = '', options }: { title: string; value?: string; options?: string[] }) {
  return (
    <Field title={title}>
      {options ? (
        <select defaultValue={value} name={title}>
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      ) : (
        <input name={title} required defaultValue={value} />
      )}
    </Field>
  )
}
function useSave() {
  const { notify } = useDemo()
  const nav = useNavigate()
  return (back?: string) => {
    notify('Đã thử thao tác trên giao diện mẫu.')
    if (back) nav(back)
  }
}
export function Users({ edit = false }: { edit?: boolean }) {
  return <AdminUsersSection edit={edit} />
}
const productPath = '/admin/san-pham'
export function DemoProductImages() {
  const [params] = useSearchParams()
  const slug = params.get('xe')
  const bike = slug === null ? bikes[0] : bikes.find(b => b.id === slug)
  if (!bike) return <Link to={productPath}>Không tìm thấy sản phẩm. Quay lại danh sách</Link>
  return <ImageEditor key={bike.id} bike={bike} />
}

function ImageEditor({ bike }: { bike: typeof bikes[number] }) {
  const [images, setImages] = useState(['/images/' + bike.image + '.jpg'])
  const [current, setCurrent] = useState(0)
  const save = useSave()
  const tabs = [
    ['Thông tin', productPath + '?q=' + encodeURIComponent(bike.name)],
    ['Biến thể', '/admin/bien-the?q=' + encodeURIComponent(bike.name)],
    ['Hình ảnh', '/admin/hinh-anh?xe=' + encodeURIComponent(bike.id)],
    ['Tồn kho', '/admin/kho'],
  ]
  return (
    <>
      <Heading action={
        <button className="primary" type="submit" form="edit-product">
          <Check size={16} /> Lưu thứ tự
        </button>
      }>
        {bike.name} / Thư viện ảnh
      </Heading>
      <div className="actions">
        {tabs.map(([s, path], i) => (
          <Link className={'chip ' + (i === 2 ? 'active' : '')} key={s} to={path}>
            {s}
          </Link>
        ))}
      </div>
      <form
        className="stack"
        id="edit-product"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="panel">
          <div className="row">
            <h3>Thêm ảnh sản phẩm</h3>
            <label className="secondary upload">
              <Upload size={18} />
              Chọn nhiều ảnh
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => {
                  for (const f of Array.from(e.target.files || [])) {
                    const reader = new FileReader()
                    reader.onload = () => setImages((old) => [...old, String(reader.result)])
                    reader.readAsDataURL(f)
                  }
                }}
              />
            </label>
          </div>
        </div>
        <div className="admin-split">
          <div className="panel">
            <h3>Ảnh sản phẩm</h3>
            <img className="gallery-image" src={images[current]} alt={bike.name} />
            <div className="actions">
              {images.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  className="chip"
                  aria-pressed={current === i}
                  onClick={() => setCurrent(i)}
                >
                  <img width={62} src={src} alt={'Ảnh ' + (i + 1)} />
                </button>
              ))}
            </div>
          </div>
          <section className="panel">
            <h3>Thiết lập ảnh</h3>
            <Input title="Gán cho biến thể" options={bike.variants.map((l) => l.sku)} />
            <p>
              Thứ tự hiển thị　{current + 1} / {images.length}
            </p>
            <button
              type="button"
              className="secondary"
              disabled={!current}
              onClick={() => {
                setImages([images[current], ...images.filter((_, i) => i !== current)])
                setCurrent(0)
              }}
            >
              {current ? 'Đặt làm ảnh chính' : 'Ảnh chính'}
            </button>
            <button
              className="secondary danger"
              type="button"
              disabled={images.length === 1}
              onClick={() => {
                setImages(images.filter((_, i) => i !== current))
                setCurrent(0)
              }}
            >
              <Trash2 size={17} />
              Xóa ảnh
            </button>
          </section>
        </div>
      </form>
    </>
  )
}

export function Stock({ history = false }: { history?: boolean }) {
  const [i, select] = useState(0),
    { changes, update, notify } = useDemo()
  const variant = variants[i]
  const qty = (id: string, v: number) => Number(changes['stock' + id] ?? v)
  const [direction, choose] = useState('Nhập hàng')
  const [number, change] = useState(10)
  const amount = qty(variant.sku, variant.stock) + (direction === 'Nhập hàng' ? number : -number)
  const events = [
    ['26/12 10:02', 'Giữ hàng', '−1', '2 → 1', 'XD-20261226-0001', 'Hệ thống'],
    ['12/12 09:50', 'Xuất bán', '0', '2 → 2', 'XD-20261212-0008', 'Hệ thống'],
    ['12/12 09:31', 'Giữ hàng', '−1', '3 → 2', 'XD-20261212-0008', 'Hệ thống'],
    ['03/12 15:12', 'Trả do hủy', '+1', '2 → 3', 'XD-20261203-0002', 'Hệ thống'],
  ]
  if (history)
    return (
      <>
        <Heading
          action={
            <Link to="/admin/kho" className="primary">
              <ArrowLeft size={17} />
              Quay lại kho
            </Link>
          }
        >
          Lịch sử biến động kho
        </Heading>
        <Table
          placeholder="Tìm theo mã SKU"
          columns={['Thời điểm', 'Thao tác', 'Thay đổi', 'Khả dụng', 'Tham chiếu', 'Thực hiện']}
          filters={['Mọi biến động']}
          rows={events.map((row) => ({ cells: row, tags: [row[1]], query: variants[0].sku }))}
        />
      </>
    )
  return (
    <>
      <Heading
        action={
          <Link className="primary" to="/admin/kho/lich-su">
            <History size={18} />
            Lịch sử kho
          </Link>
        }
      >
        Kho hàng
      </Heading>
      <Table
        placeholder="Tìm theo mã SKU"
        columns={['Mã SKU', 'Tồn thực', 'Đang giữ', 'Khả dụng', 'Trạng thái', 'Cập nhật']}
        selected={i}
        onSelect={select}
        filters={['Mọi sản phẩm', 'Mọi mức tồn']}
        rows={variants.map((v, j) => {
          const stock = qty(v.sku, v.stock),
            status = !stock ? 'Hết hàng' : stock <= 2 ? 'Sắp hết' : 'Còn hàng',
            hold = !j ? 1 : 0
          return {
            cells: [v.sku, stock + hold, hold, stock, <Status key="status">{status}</Status>, '26/12 10:02'],
            tags: [v.bike.name, status],
          }
        })}
      />
      <section className="panel">
        <h3>Cập nhật kho　/　{variant.sku}</h3>
        <div className="triple">
          <Field title="Thao tác">
            <select value={direction} onChange={(e) => choose(e.target.value)}>
              <option>Nhập hàng</option>
              <option>Điều chỉnh giảm</option>
            </select>
          </Field>
          <Field title="Số lượng">
            <input
              type="number"
              min={1}
              value={number || ''}
              onChange={(e) => change(Number(e.target.value))}
            />
          </Field>
          <Input title="Lý do" value="Nhập lô hàng tháng 12" />
        </div>
        <div className="row">
          Khả dụng sau điều chỉnh　{amount}
          <button
            className="primary"
            disabled={amount < 0 || number <= 0 || !Number.isInteger(number)}
            onClick={() => {
              update({ ...changes, ['stock' + variant.sku]: String(amount) })
              notify('Đã cập nhật bảng kho mẫu.')
            }}
          >
            Xác nhận
          </button>
        </div>
      </section>
    </>
  )
}
