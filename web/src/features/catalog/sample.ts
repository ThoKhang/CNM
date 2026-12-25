// Dữ liệu chỉ dùng để thử giao diện trong lúc chờ GET /api/v1/products.
export const categories = [
  { slug: 'duong-truong', name: 'Đường trường', use: 'Tập tốc độ, đi xa trên đường nhựa' },
  { slug: 'dia-hinh', name: 'Địa hình', use: 'Đổ dốc và vượt đường mòn nhiều đá' },
  { slug: 'do-thi', name: 'Đô thị', use: 'Đi học, đi làm, dạo phố hằng ngày' },
  { slug: 'gravel', name: 'Gravel', use: 'Kết hợp đường nhựa và đường sỏi' },
] as const

export type Bike = {
  id: string
  name: string
  category: typeof categories[number]
  price: number
  imagePosition: string
  description: string
  badge?: string
}

export const bikes: Bike[] = [
  {
    id: 'aero-r1', name: 'Aero R1 Carbon', category: categories[0], price: 32990000,
    imagePosition: 'left top', badge: 'Mới',
    description: 'Khung carbon màu đỏ, ghi đông cong và vành cao. Phù hợp cho những buổi tập tốc độ trên đường nhựa.',
  },
  {
    id: 'ridge-x3', name: 'Ridge X3 Trail', category: categories[1], price: 24500000,
    imagePosition: 'right top', badge: 'Bán chạy',
    description: 'Phuộc trước và giảm xóc sau giúp xe bám đường trên những lối mòn gồ ghề. Lốp gai rộng, khung màu xanh rêu.',
  },
  {
    id: 'city-s1', name: 'City S1 Classic', category: categories[2], price: 6490000,
    imagePosition: 'left bottom',
    description: 'Khung thấp dễ lên xuống, tay lái cao và baga sau tiện chở đồ. Màu xanh da trời, yên và tay nắm màu nâu.',
  },
  {
    id: 'terra-g2', name: 'Terra G2 Gravel', category: categories[3], price: 18900000,
    imagePosition: 'right bottom', badge: 'Mới',
    description: 'Khung đen cùng bộ lốp hông nâu có gai nhỏ. Dành cho hành trình chuyển từ phố sang đường sỏi ven đô.',
  },
]

export function formatPrice(value: number) {
  return value.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' })
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
}

export function searchBikes(query: string) {
  const keyword = normalize(query.trim())
  return bikes.filter(bike => normalize(bike.name + ' ' + bike.category.name).includes(keyword))
}
