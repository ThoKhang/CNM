import { useState } from 'react'
import { Link } from 'react-router'
import { History, ArrowLeft } from 'lucide-react'
import { Heading, Table } from './Layout'
import { Field, Status } from '../../components/UI'
import { useDemo } from '../../demo'
import { variants } from '../catalog/sample'
import { AdminUsersSection } from '../admin-users/AdminUsersSection'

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
export function Users({ edit = false }: { edit?: boolean }) {
  return <AdminUsersSection edit={edit} />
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
