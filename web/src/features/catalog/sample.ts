// Các màn hình đọc cùng một bộ dữ liệu mẫu, không gọi máy chủ.
export const categories = [
  { slug: 'duong-truong', name: 'Đường trường', title: 'Xe đua', cover: 'race.jpg' },
  { slug: 'dia-hinh', name: 'Địa hình', title: 'Địa hình', cover: 'trail.jpg' },
  { slug: 'do-thi', name: 'Đường phố', title: 'Đường phố', cover: 'urban.jpg' },
  { slug: 'gravel', name: 'Gravel', title: 'Gravel', cover: 'expedition.webp' },
  { slug: 'phu-kien', name: 'Phụ kiện', title: 'Phụ kiện', cover: 'summit.webp' },
] as const

export type Variant = { sku: string; size: string; price: number; stock: number }
export type Bike = {
  id: string
  name: string
  brand: string
  category: (typeof categories)[number]
  image: string
  material: string
  wheel: string
  color: string
  swatch: string
  description: string
  variants: Variant[]
}

export const bikes: Bike[] = [
  {
    id: 'di-hoc-01',
    name: 'Đi Học 01',
    brand: 'VELO7',
    category: categories[2],
    image: 'xe3',
    material: 'Nhôm',
    wheel: '27.5″',
    color: 'Đen',
    swatch: '#10141b',
    description:
      'Mẫu xe dùng cho quãng đường đi học hằng ngày. Khung gọn, tay lái cong và lốp có gai nhỏ cho những đoạn đường thay đổi mặt nền.',
    variants: [
      { sku: 'DH01-DEN-M-275', size: 'M', price: 6400000, stock: 1 },
      { sku: 'DH01-DEN-L-275', size: 'L', price: 7200000, stock: 0 },
    ],
  },
  {
    id: 'city-s1',
    name: 'City S1 Classic',
    brand: 'City',
    category: categories[2],
    image: 'xe2',
    material: 'Thép',
    wheel: '26″',
    color: 'Xanh nhạt',
    swatch: '#afd4ea',
    description:
      'Khung thấp dễ lên xuống, tay lái cao và baga sau tiện chở đồ. Màu xanh da trời, yên và tay nắm màu nâu.',
    variants: [{ sku: 'CITY-S1-S', size: 'S', price: 6490000, stock: 4 }],
  },
  {
    id: 'ridge-x3',
    name: 'Ridge X3 Trail',
    brand: 'Ridge',
    category: categories[1],
    image: 'xe1',
    material: 'Nhôm',
    wheel: '29″',
    color: 'Xanh rêu',
    swatch: '#78804a',
    description:
      'Phuộc trước và giảm xóc sau giúp xe bám đường trên những lối mòn gồ ghề. Lốp gai rộng, khung màu xanh rêu.',
    variants: [{ sku: 'RIDGE-X3-M', size: 'M', price: 24500000, stock: 2 }],
  },
  {
    id: 'aero-r1',
    name: 'Aero R1 Carbon',
    brand: 'Aero',
    category: categories[0],
    image: 'xe0',
    material: 'Carbon',
    wheel: '700C',
    color: 'Đỏ',
    swatch: '#ca2d23',
    description:
      'Khung carbon màu đỏ, ghi đông cong và vành cao. Phù hợp cho những buổi tập tốc độ trên đường nhựa.',
    variants: [{ sku: 'AERO-R1-54', size: '54', price: 32990000, stock: 5 }],
  },
  {
    id: 'terra-g2',
    name: 'Terra G2 Gravel',
    brand: 'Terra',
    category: categories[3],
    image: 'terra',
    material: 'Titan',
    wheel: '700C',
    color: 'Bạc',
    swatch: '#92918c',
    description:
      'Khung titan cùng bộ lốp hông nâu có gai nhỏ. Dành cho hành trình chuyển từ phố sang đường sỏi ven đô.',
    variants: [{ sku: 'TERRA-G2-L', size: 'L', price: 18900000, stock: 3 }],
  },
  {
    id: 'mu-v1',
    name: 'Mũ bảo hiểm V1',
    brand: 'VELO7',
    category: categories[4],
    image: 'hat',
    material: 'Vỏ polycarbonate',
    wheel: '',
    color: 'Đen',
    swatch: '#10141b',
    description: 'Mũ bảo hiểm thể thao màu đen. Dây đai có thể điều chỉnh cho vừa đầu. Vòng đầu 55–59 cm.',
    variants: [{ sku: 'V1-DEN', size: '', price: 390000, stock: 12 }],
  },
]

// Order shared by the featured rail and the 3D showroom.
export const featuredBikes = ['aero-r1', 'ridge-x3', 'terra-g2', 'city-s1', 'di-hoc-01']
  .map(id => bikes.find(bike => bike.id === id))
  .filter((bike): bike is Bike => Boolean(bike?.wheel))

export function previewBike(slug: string) {
  const id = slug === 'xe-mau-di-hoc-01' ? 'di-hoc-01' : slug
  return bikes.find(bike => bike.id === id)
}

export const variants = bikes.flatMap((bike) => bike.variants.map((v) => ({ ...v, bike })))
export const skuInfo = (sku: string) => variants.find((v) => v.sku === sku)!
export const spec = (bike: Bike, size: string) => [bike.color, size, bike.wheel].filter(Boolean).join(' / ')
export const formatPrice = (value: number | bigint) =>
  value.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' })
export function normalize(text: string) {
  return text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
}
function matches(bike: Bike, variant: Variant, key: string) {
  return normalize(
    [bike.name, bike.category.name, bike.category.title, bike.brand, variant.sku].join(' '),
  ).includes(key)
}
export function searchBikes(query: string) {
  const key = normalize(query)
  return bikes.filter((b) => b.variants.some((v) => matches(b, v, key)))
}
export function filterBikes(params: URLSearchParams) {
  const selected = (name: string, value: string) => !params.has(name) || params.getAll(name).includes(value)
  const limit = Number(params.get('gia')) || Infinity
  const key = normalize(params.get('q') || '')
  const rows = bikes.flatMap((bike) => {
    if (
      !selected('danh_muc', bike.category.slug) ||
      !selected('mau', bike.color) ||
      !selected('hang', bike.brand) ||
      !selected('banh', bike.wheel)
    )
      return []
    const variant = bike.variants.find(
      (v) =>
        matches(bike, v, key) &&
        selected('khung', v.size) &&
        v.price <= limit &&
        (!params.has('con_hang') || v.stock > 0),
    )
    return variant ? [{ bike, variant }] : []
  })
  const order = params.get('sap_xep')
  if (order === 'tang' || order === 'giam')
    rows.sort((a, b) => (a.variant.price - b.variant.price) * (order === 'tang' ? 1 : -1))
  return rows
}
export type BagItem = { ma_bien_the?: string; sku: string; quantity: number; checked: boolean }
export function setQuantity(bag: BagItem[], sku: string, qty: number): BagItem[] {
  if (qty <= 0) return bag.filter((l) => l.sku !== sku)
  const quantity = Math.min(skuInfo(sku).stock, qty)
  if (!quantity) return bag
  if (bag.some((l) => l.sku === sku)) return bag.map((l) => (l.sku === sku ? { ...l, quantity } : l))
  return [...bag, { sku, quantity, checked: true }]
}
export const itemCount = (items: BagItem[]) => items.reduce((sum, item) => sum + item.quantity, 0)
export const subtotal = (items: BagItem[]) =>
  items.reduce((total, l) => total + skuInfo(l.sku).price * l.quantity, 0)
export const shipping = 30000
