import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Plus, Pencil, Upload, Check, History, ArrowLeft, Trash2 } from 'lucide-react'
import { Heading, Table, SummaryCard } from './Layout'
import { Field, Status } from '../../components/UI'
import { useDemo, orderTotal, states } from '../../demo'
import { bikes, variants, formatPrice, categories } from '../catalog/sample'
import { BikeImage } from '../catalog/ShopPanels'

const people = ['Minh An', 'Đức Lâm', 'Linh Chi', 'Hoàng Nam', 'Khánh Vy', 'Quỳnh Anh']
const email = ['minh.an', 'lam', 'chi', 'nam', 'vy', 'qa']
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
  const { id } = useParams(),
    { orders, changes, update } = useDemo()
  const save = useSave()
  const base = '/admin/nguoi-dung'
  const users = people.map((name, i) => ({
    name: changes['name' + i] || name,
    email: email[i] + '@example.com',
    role: i === 5 ? 'Quản trị viên' : 'Khách hàng',
    state: changes['lock' + i] || (i === 2 ? 'Đã khóa' : 'Hoạt động'),
  }))
  const person = users[Number(id)]
  if (edit)
    return (
      <>
        <Heading>Thông tin người dùng</Heading>
        <form
          className="admin-split"
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            if (person)
              update({
                ...changes,
                ['name' + id]: String(data.get('Họ và tên')),
                ['lock' + id]: String(data.get('Trạng thái')),
              })
            save(person ? base + '/' + id : base)
          }}
        >
          <section className="panel">
            <h3>Tài khoản</h3>
            <div className="pair">
              <Input title="Họ và tên" value={person?.name} />
              <Input title="Tên đăng nhập" value={person?.email.split('@')[0]} />
              <Input title="Email" value={person?.email} />
              <Input title="Số điện thoại" value={person ? '09•• ••• 582' : ''} />
              <Input title="Vai trò" value={person?.role} options={['Khách hàng', 'Quản trị viên']} />
              <Input title="Trạng thái" value={person?.state} options={['Hoạt động', 'Đã khóa']} />
            </div>
            <div className="row">
              <Link to={base}>Hủy</Link>
              <button className="primary">
                <Check size={17} />
                Lưu thay đổi
              </button>
            </div>
          </section>
          <SummaryCard
            title="Thông tin hiện tại"
            lines={
              person
                ? [
                    ['Mã người dùng', 'KH-00' + (Number(id) + 1)],
                    ['Ngày tạo', '13/12/2026'],
                    ['Xác thực email', 'Đã xác thực'],
                  ]
                : [['Trạng thái', 'Tài khoản mới']]
            }
          />
        </form>
      </>
    )
  if (person)
    return (
      <>
        <Heading
          action={
            <Link to={base + '/' + id + '/sua'} className="primary">
              <Pencil size={17} />
              Chỉnh sửa
            </Link>
          }
        >
          Chi tiết người dùng
        </Heading>
        <section className="panel">
          <div className="row">
            <div>
              <h3>{person.name}</h3>
              {person.role}　/　{person.email}
            </div>
            <Status>{person.state}</Status>
            <button
              className="secondary"
              onClick={() =>
                update({ ...changes, ['lock' + id]: person.state === 'Đã khóa' ? 'Hoạt động' : 'Đã khóa' })
              }
            >
              {person.state === 'Đã khóa' ? 'Mở khóa' : 'Khóa tài khoản'}
            </button>
          </div>
        </section>
        <Table
          title="Lịch sử đơn hàng"
          columns={['Mã đơn', 'Ngày đặt', 'Tổng tiền', 'Đơn hàng', 'Thanh toán']}
          rows={
            id === '0'
              ? orders.map((o) => ({
                  cells: [
                    o.id,
                    o.date,
                    formatPrice(orderTotal(o)),
                    <Status key="status">{states[o.status]}</Status>,
                    <Status key="payment">{o.payment}</Status>,
                  ],
                  url: '/admin/don-hang/' + o.id,
                }))
              : []
          }
        />
        <Link className="link" to={base}>
          ← Quay lại danh sách
        </Link>
      </>
    )
  return (
    <>
      <Heading
        action={
          <Link className="primary" to={base + '/them'}>
            <Plus size={18} />
            Thêm người dùng
          </Link>
        }
      >
        Người dùng
      </Heading>
      <Table
        placeholder="Tìm theo tên hoặc email"
        filters={['Tất cả vai trò', 'Tất cả trạng thái']}
        columns={['Người dùng', 'Email', 'Vai trò', 'Trạng thái', 'Ngày tạo']}
        rows={users.map((u, i) => ({
          cells: [u.name, u.email, u.role, <Status key="status">{u.state}</Status>, 13 + i + '/12/2026'],
          tags: [u.role, u.state],
          url: base + '/' + i,
        }))}
      />
    </>
  )
}
export function Taxonomy({ brand = false }: { brand?: boolean }) {
  const word = brand ? 'thương hiệu' : 'danh mục'
  const [items, list] = useState(
    (brand
      ? ['VELO7', 'Aero', 'Ridge', 'Terra', 'City']
      : ['Xe đạp', 'Địa hình', 'Đường trường', 'Đường phố', 'Phụ kiện', 'Mũ bảo hiểm']
    ).map((name, i) => ({
      name,
      count: [35, 12, 8, 15, 29, 7][i],
      state: brand && i === 3 ? 'Đang ẩn' : 'Hiển thị',
      parent: brand || i === 0 || i === 4 ? 'Không có' : i === 5 ? 'Phụ kiện' : 'Xe đạp',
    })),
  )
  const [index, pick] = useState(brand ? 0 : 1)
  const item = items[index]
  return (
    <>
      <Heading
        action={
          <button className="primary" onClick={() => pick(items.length)}>
            <Plus size={18} />
            Thêm {word}
          </button>
        }
      >
        {brand ? 'Thương hiệu' : 'Danh mục sản phẩm'}
      </Heading>
      <div className="admin-split">
        <Table
          placeholder={'Tìm ' + word}
          columns={[brand ? 'Tên và logo' : 'Tên danh mục', 'Sản phẩm', 'Trạng thái']}
          rows={items.map((o) => ({
            cells: [
              (o.parent !== 'Không có' ? '　↳　' : '') + o.name,
              o.count,
              <Status key="status">{o.state}</Status>,
            ],
          }))}
          selected={index}
          onSelect={pick}
        />
        <form
          className="panel"
          key={index}
          onSubmit={(e) => {
            e.preventDefault()
            const d = new FormData(e.currentTarget),
              next = items.slice()
            next[index] = {
              name: String(d.get('Tên ' + word)),
              count: item?.count || 0,
              state: String(d.get('Trạng thái')),
              parent: String(d.get('Danh mục cha') || 'Không có'),
            }
            list(next)
          }}
        >
          <h3>
            {item ? 'Sửa' : 'Thêm'} {word}
          </h3>
          <Input title={'Tên ' + word} value={item?.name} />
          {brand ? (
            <Field title="Logo thương hiệu">
              <input type="file" accept="image/*" />
            </Field>
          ) : (
            <Input
              title="Danh mục cha"
              value={item?.parent}
              options={['Không có', ...items.filter((o) => o !== item).map((o) => o.name)]}
            />
          )}
          <Input title="Trạng thái" value={item?.state} options={visibility} />
          {!!item?.count && <p className="notice warn">Đã có sản phẩm liên kết. Không thể xóa.</p>}
          <div className="row">
            <button
              type="button"
              className="secondary"
              disabled={!item || !!item.count}
              onClick={() => {
                list(items.filter((o) => o !== item))
                pick(0)
              }}
            >
              Xóa
            </button>
            <button className="primary">Lưu thay đổi</button>
          </div>
        </form>
      </div>
    </>
  )
}
const productPath = '/admin/san-pham'
export function Products() {
  return (
    <>
      <Heading
        action={
          <Link className="primary" to={productPath + '/them'}>
            <Plus size={18} />
            Thêm sản phẩm
          </Link>
        }
      >
        Sản phẩm
      </Heading>
      <Table
        columns={['Tên sản phẩm', 'Danh mục', 'Thương hiệu', 'Giá cơ bản', 'Biến thể', 'Trạng thái bán']}
        placeholder="Tên sản phẩm hoặc SKU"
        filters={['Danh mục', 'Thương hiệu', 'Trạng thái bán']}
        rows={bikes.map((b) => ({
          cells: [
            <span key="product" className="product-cell">
              <BikeImage bike={b} />
              {b.name}
            </span>,
            b.category.name,
            b.brand,
            formatPrice(b.variants[0].price),
            b.variants.length,
            <Status key="status">Đang bán</Status>,
          ],
          query: [b.name, ...b.variants.map((v) => v.sku)].join(' '),
          tags: [b.category.name, b.brand, 'Đang bán'],
          url: productPath + '/' + b.id,
        }))}
      />
    </>
  )
}
export function ProductEditor({ mode = 'info' }: { mode?: 'info' | 'images' | 'variants' }) {
  const { id } = useParams()
  const [params] = useSearchParams()
  const add = id === 'them'
  const bike = bikes.find((b) => b.id === (id || params.get('xe'))) || bikes[0]
  const [idx, select] = useState(0)
  const [images, setImages] = useState(['/images/' + bike.image + '.jpg'])
  const [current, setCurrent] = useState(0)
  const save = useSave()
  const v = bike.variants[idx],
    key = '?xe=' + bike.id
  const tabs = [
    ['Thông tin', productPath + '/' + bike.id],
    ['Biến thể', '/admin/bien-the' + key],
    ['Hình ảnh', '/admin/hinh-anh' + key],
    ['Tồn kho', '/admin/kho'],
  ]
  const sales = ['Đang bán', 'Tạm dừng']
  return (
    <>
      <Heading
        action={
          mode === 'variants' ? (
            <button className="primary" onClick={() => select(-1)}>
              ＋ Thêm biến thể
            </button>
          ) : (
            <button className="primary" type="submit" form="edit-product">
              <Check size={16} />
              {mode === 'images' ? 'Lưu thứ tự' : 'Lưu sản phẩm'}
            </button>
          )
        }
      >
        {mode === 'info'
          ? add
            ? 'Thêm sản phẩm'
            : 'Chỉnh sửa sản phẩm'
          : bike.name + ' / ' + (mode === 'images' ? 'Thư viện ảnh' : 'Biến thể')}
      </Heading>
      {!add && (
        <div className="actions">
          {tabs.map(([s, path], i) => (
            <Link
              className={'chip ' + (['info', 'variants', 'images'][i] === mode ? 'active' : '')}
              key={s}
              to={path}
            >
              {s}
            </Link>
          ))}
        </div>
      )}
      {mode === 'info' && (
        <form
          id="edit-product"
          className="admin-split"
          onSubmit={(e) => {
            e.preventDefault()
            save(productPath)
          }}
        >
          <div className="stack">
            <div className="panel">
              <h3>Thông tin chung</h3>
              <div className="pair">
                <Input title="Tên xe" value={add ? '' : bike.name} />
                <Input title="Giá cơ bản" value={add ? '' : formatPrice(v.price)} />
                <Input title="Danh mục" options={categories.map((c) => c.name)} value={bike.category.name} />
                <Input
                  title="Thương hiệu"
                  value={bike.brand}
                  options={[...new Set(bikes.map((b) => b.brand))]}
                />
              </div>
              <Field title="Mô tả">
                <textarea defaultValue={add ? '' : bike.description} />
              </Field>
            </div>
            <div className="panel">
              <h3>Thông số kỹ thuật</h3>
              <div className="pair">
                <Input title="Chất liệu" value={add ? '' : bike.material} />
                <Input
                  title={bike.wheel ? 'Kích thước bánh' : 'Vòng đầu'}
                  value={add ? '' : bike.wheel || '55–59 cm'}
                />
              </div>
            </div>
          </div>
          <div className="panel">
            <div className="row">
              <h3>Ảnh đại diện</h3>
              {!add && (
                <Link className="link" to={tabs[2][1]}>
                  Thư viện
                </Link>
              )}
            </div>
            {add ? <input type="file" accept="image/*" /> : <BikeImage bike={bike} />}
            <Input title="Trạng thái bán" options={sales} />
            {!add && (
              <Link className="link" to={'/san-pham/' + bike.id}>
                Xem trên cửa hàng →
              </Link>
            )}
          </div>
        </form>
      )}
      {mode === 'variants' && (
        <>
          <Table
            columns={['Mã SKU', 'Màu', 'Khung', 'Bánh', 'Giá bán', 'Trạng thái']}
            rows={bike.variants.map((row) => ({
              cells: [
                row.sku,
                bike.color,
                row.size || '–',
                bike.wheel || '–',
                formatPrice(row.price),
                <Status key="status">Đang bán</Status>,
              ],
            }))}
            selected={idx}
            onSelect={select}
          />
          <form
            className="panel"
            key={idx}
            onSubmit={(e) => {
              e.preventDefault()
              save()
            }}
          >
            <h3>{v ? 'Chỉnh sửa' : 'Thêm'} biến thể</h3>
            <div className="triple">
              <Input title="SKU" value={v?.sku} />
              <Input title="Màu sắc" value={bike.color} />
              {bike.wheel && (
                <>
                  <Input title="Cỡ khung" value={v?.size} />
                  <Input title="Cỡ bánh" value={bike.wheel} />
                </>
              )}
              <Input title="Giá bán" value={v ? formatPrice(v.price) : ''} />
              <Input title="Trạng thái bán" options={sales} />
            </div>
            <button className="primary end">Lưu biến thể</button>
          </form>
        </>
      )}
      {mode === 'images' && (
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
      )}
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
