import { test } from 'node:test'
import assert from 'node:assert/strict'
import { filterBikes, itemCount, setQuantity, shipping, subtotal } from '../src/features/catalog/sample.ts'

const filter = (query) => filterBikes(new URLSearchParams(query))
const sku = 'DH01-DEN-M-275'
const soldOut = 'DH01-DEN-L-275'

test('K05f chỉ hiện cấu hình đúng danh mục, cỡ khung và mức giá', () => {
  const rows = filter('danh_muc=do-thi&gia=6500000&khung=M')
  assert.deepEqual(
    rows.map((row) => row.variant.sku),
    [sku],
  )
  assert.deepEqual(filter('danh_muc=do-thi&gia=6500000&khung=L'), [])
})

test('K06b tìm theo SKU trả về đúng giá và tồn của cỡ L', () => {
  const [row] = filter('q=dh01-den-l-275')
  assert.equal(row.variant.price, 7200000)
  assert.equal(row.variant.stock, 0)
  assert.deepEqual(filter('q=dh01-den-l-275&con_hang=1'), [])
  assert.deepEqual(setQuantity([], soldOut, 1), [])
})

test('Lọc nhiều danh mục rồi sắp xếp theo giá giảm dần', () => {
  const rows = filter('danh_muc=do-thi&danh_muc=dia-hinh&sap_xep=giam')
  assert.deepEqual(
    rows.map((r) => r.bike.id),
    ['ridge-x3', 'city-s1', 'di-hoc-01'],
  )
})

test('K07 không gộp các SKU khác nhau hoặc cho đặt quá tồn', () => {
  const original = setQuantity([], sku, 1)
  const bag = setQuantity(setQuantity(original, sku, 5), 'V1-DEN', 2)
  assert.equal(original.length, 1)
  assert.deepEqual(
    bag.map((l) => l.quantity),
    [1, 2],
  )
  assert.equal(subtotal(bag), 7180000)
  const remaining = setQuantity(bag, 'V1-DEN', 0)
  assert.deepEqual(remaining, original)
  assert.equal(subtotal(remaining) + shipping, 6430000)
})

test('Số trên giỏ hàng tính đủ từng món, còn tóm tắt chỉ tính các món đã chọn', () => {
  const bag = [
    { sku, quantity: 1, checked: true },
    { sku: 'V1-DEN', quantity: 9, checked: false },
  ]
  assert.equal(itemCount(bag), 10)
  assert.equal(itemCount(bag.filter((item) => item.checked)), 1)
  assert.equal(itemCount(setQuantity(bag, 'V1-DEN', 0)), 1)
  assert.equal(itemCount([]), 0)
})
