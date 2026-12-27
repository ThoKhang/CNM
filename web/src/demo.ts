import { createContext, useContext, useState } from 'react'
import { useAuth } from './features/auth/useAuth'
import { type BagItem, shipping, subtotal } from './features/catalog/sample'

export type Address = {
  id: string
  name: string
  phone: string
  city: string
  district: string
  area: string
  street: string
  isDefault?: boolean
}
export const addressLine = (a: Address) =>
  [a.street, a.area, a.district, a.city].filter(Boolean).join(', ')
export const initialAddresses: Address[] = [
  {
    id: '1',
    name: 'Minh An',
    phone: '0901234582',
    city: 'Đà Nẵng',
    district: '',
    area: 'Phường Thạch Thang',
    street: '12 đường Mẫu',
    isDefault: true,
  },
  {
    id: '2',
    name: 'Minh An',
    phone: '0901234582',
    city: 'Đà Nẵng',
    district: '',
    area: 'Phường An Hải Bắc',
    street: '08 đường Minh Họa',
    isDefault: false,
  },
]
export const states = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao', 'Đã hủy']
export type Order = {
  id: string
  date: string
  status: number
  items: BagItem[]
  address: Address
  note: string
  payment: string
}
export const orderTotal = (o: Order) => subtotal(o.items) + shipping
const student: BagItem = { sku: 'DH01-DEN-M-275', quantity: 1, checked: true }
const samples: Order[] = ['20261226-0001', '20261212-0008', '20261203-0002'].map((id, i) => ({
  id: 'XD-' + id,
  date: id.slice(6, 8) + '/12/2026',
  status: [0, 3, 4][i],
  items: [student],
  address: initialAddresses[0],
  note: 'Gọi trước khi giao.',
  payment: i === 2 ? 'Đã hoàn' : 'Đã thu',
}))
export type Review = { id: string; sku: string; stars: number; text: string; date: string }
export type Message = { from: 'customer' | 'staff' | 'bot'; text: string; product?: string }
export type Thread = { id: number; title: string; messages: Message[]; staff: boolean }
const chats: Thread[] = [
  {
    id: 1,
    title: 'Xe đi học dưới 7 triệu',
    staff: false,
    messages: [
      { from: 'customer', text: 'Mình cần xe đi học, ngân sách dưới 7 triệu.' },
      {
        from: 'bot',
        text: 'Bạn có thể tham khảo Đi Học 01 giá 6.400.000 ₫ [S1].\nBạn cao bao nhiêu để mình kiểm tra cỡ khung phù hợp?',
        product: 'di-hoc-01',
      },
    ],
  },
  ...['Chọn cỡ khung xe', 'Kiểm tra đơn của tôi', 'Phụ kiện đi đường dài'].map((title, i): Thread => ({
    id: i + 2,
    title,
    staff: false,
    messages: [
      { from: 'customer', text: title },
      {
        from: 'bot',
        text: ['Bạn cao bao nhiêu?', 'Bạn có thể theo dõi tại mục Đơn hàng.', 'Bạn đã có mũ bảo hiểm chưa?'][
          i
        ],
      },
    ],
  })),
]
// Trạng thái chỉ tồn tại trong cây React. Không lưu mật khẩu hay thông tin thanh toán.
export function useDemoState() {
  const { user } = useAuth()
  const [bag, setBag] = useState<BagItem[]>([student, { sku: 'V1-DEN', quantity: 1, checked: false }])
  const [saved, setSaved] = useState<string[]>([])
  const [addresses, setAddresses] = useState(initialAddresses)
  const [orders, setOrders] = useState(samples)
  const [profile, setProfile] = useState({
    name: user?.ho_ten || user?.ten_dang_nhap || '',
    username: user?.ten_dang_nhap ?? '',
    email: user?.email ?? '',
    phone: user?.so_dien_thoai ?? '',
  })
  const [reviews, setReviews] = useState<Review[]>([
    {
      id: 'old',
      sku: 'CITY-S1-S',
      stars: 4,
      text: 'Giỏ xe tiện khi đi chợ, yên dễ điều chỉnh.',
      date: '11/11/2026',
    },
  ])
  const [threads, setThreads] = useState(chats)
  const [toast, notify] = useState('')
  const [changes, update] = useState<Record<string, string>>({})
  return {
    bag,
    setBag,
    saved,
    setSaved,
    addresses,
    setAddresses,
    orders,
    setOrders,
    profile,
    setProfile,
    reviews,
    setReviews,
    threads,
    setThreads,
    toast,
    notify,
    changes,
    update,
  }
}
export const Demo = createContext<ReturnType<typeof useDemoState> | null>(null)
export function useDemo() {
  const state = useContext(Demo)
  if (!state) throw Error('Thiếu dữ liệu mẫu')
  return state
}
