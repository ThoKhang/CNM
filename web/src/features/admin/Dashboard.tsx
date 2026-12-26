import { useState } from 'react'
import { Link } from 'react-router'
import { Wallet, Package, Users, Bike, ShoppingBag, Check } from 'lucide-react'
import { Field, Initials, Select, Status } from '../../components/UI'
import { Password } from '../account/Account'
import { BikeImage } from '../catalog/ShopPanels'
import { bikes, formatPrice } from '../catalog/sample'
import { useDemo, orderTotal } from '../../demo'
import { Heading, Table } from './Layout'

export function AdminProfile() {
  const { notify, profile } = useDemo()
  return (
    <>
      <Heading>Hồ sơ quản trị</Heading>
      <div className="panel">
        <div className="actions">
          <Initials name={profile.name} />
          <div>
            <h3>{profile.name}</h3>
            <small>Quản trị viên　/　@{profile.username}</small>
          </div>
        </div>
      </div>
      <div className="pair">
        {['Thông tin cá nhân', 'Đổi mật khẩu'].map((title, i) => (
          <form
            key={title}
            className="panel"
            onSubmit={(e) => {
              e.preventDefault()
              notify('Đã thử lưu thay đổi trên mẫu giao diện.')
            }}
          >
            <h3>{title}</h3>
            {i === 0 ? (
              <>
                <Field title="Họ và tên">
                  <input defaultValue={profile.name} />
                </Field>
                <Field title="Email">
                  <input defaultValue={profile.email} />
                </Field>
                <Field title="Số điện thoại">
                  <input defaultValue={profile.phone} />
                </Field>
              </>
            ) : (
              <>
                {['Mật khẩu hiện tại', 'Mật khẩu mới', 'Xác nhận mật khẩu mới'].map((n) => (
                  <Password key={n} name={n} />
                ))}
                <small>Chỉ sử dụng mật khẩu mẫu.</small>
              </>
            )}
            <button className={i ? 'secondary' : 'primary'}>
              <Check size={17} />
              {i ? title : 'Lưu thông tin'}
            </button>
          </form>
        ))}
      </div>
    </>
  )
}
const periods = ['20/12 – 26/12/2026', '13/12 – 19/12/2026']
export function Dashboard() {
  const { orders } = useDemo()
  const [period, select] = useState(periods[0])
  const now = period === periods[0]
  const points = now ? [18, 27, 21, 34, 32, 28, 38.4] : [24, 18, 30, 19, 32, 26, 27.5]
  const numbers = now ? [18, 7, 8, 3] : [15, 8, 6, 2]
  const metrics = [
    [
      'Doanh thu',
      now ? '198,4 triệu ₫' : '176,5 triệu ₫',
      now ? '+12,4% so với tuần trước' : '13/12 – 19/12',
      Wallet,
    ],
    ['Đơn hàng', now ? 36 : 31, numbers[2] + ' cần xử lý', Package],
    ['Khách hàng', now ? 32 : 26, now ? '9 khách hàng mới' : '6 khách hàng mới', Users],
    ['Mẫu đang bán', 64, '5 SKU sắp hết', Bike],
    ['Đã bán', now ? 42 : 38, 'Xe và phụ kiện', ShoppingBag],
  ] as const
  const colors = ['#1754DC', '#679DFA', '#8BB8D3', '#C4D8FB']
  const pending = orders
    .filter((o) => o.status === 0)
    .map((o) => ({
      cells: [
        o.id,
        o.address.name,
        '10:02',
        formatPrice(orderTotal(o)),
        <Status key="status">Chờ xác nhận</Status>,
      ],
      url: '/admin/don-hang/' + o.id,
    }))
  return (
    <>
      <Heading action={<Select options={periods} value={period} onChange={select} />}>Tổng quan</Heading>
      <section className="metrics">
        {metrics.map(([k, n, desc, Icon]) => (
          <article key={k} className="panel">
            <div className="row">
              {k}
              <Icon size={20} />
            </div>
            <strong>{n}</strong>
            <small>{desc}</small>
          </article>
        ))}
      </section>
      <section className="graphs">
        <div className="panel">
          <div className="row">
            <h3>Doanh thu theo ngày</h3>
            <small>Triệu ₫</small>
          </div>
          <div className="chart">
            <div className="axis">
              {[40, 30, 20, 10, 0].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
            {points.map((n, i) => (
              <div key={i} className="bar">
                <b title={n + ' triệu ₫'} style={{ height: n * 2.5 + '%' }} />
                <span>{(now ? 20 : 13) + i}/12</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <h3>Đơn theo trạng thái</h3>
          <div className="breakdown">
            {numbers.map((n, i) => (
              <i key={i} style={{ background: colors[i], flex: n }} />
            ))}
          </div>
          {['Đã giao', 'Đang giao', 'Chờ xác nhận', 'Đã hủy'].map((s, i) => (
            <div className="row" key={s}>
              <span className="actions">
                <i className="dot" style={{ background: colors[i] }} />
                {s}
              </span>
              <b>{numbers[i]}</b>
            </div>
          ))}
        </div>
      </section>
      <section className="pair">
        <Table
          title="Bán chạy trong tuần"
          columns={['Sản phẩm', 'Đã bán', 'Tổng tiền']}
          rows={[0, 5, 1].map((n, i) => {
            const bike = bikes[n],
              sold = (now ? [8, 7, 5] : [6, 5, 3])[i]
            return {
              cells: [
                <span key="product" className="product-cell">
                  <BikeImage bike={bike} />
                  {bike.name}
                </span>,
                sold,
                formatPrice(bike.variants[0].price * sold),
              ],
              url: '/admin/san-pham/' + bike.id,
            }
          })}
        />
        <Table
          title="Cảnh báo tồn kho"
          columns={['SKU', 'Khả dụng', 'Trạng thái']}
          rows={['DH01-DEN-M-275', 'DH01-DEN-L-275', 'RIDGE-X3-M'].map((sku, i) => ({
            cells: [
              <Link key="sku" to="/admin/kho">
                {sku}
              </Link>,
              [1, 0, 2][i],
              <Status key="status">{i === 1 ? 'Hết hàng' : 'Sắp hết'}</Status>,
            ],
          }))}
        />
      </section>
      <Table
        title="Đơn cần xử lý"
        columns={['Mã đơn', 'Khách hàng', 'Đặt lúc', 'Tổng tiền', 'Trạng thái']}
        rows={pending}
      />
    </>
  )
}
