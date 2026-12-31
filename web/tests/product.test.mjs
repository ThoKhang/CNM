import { test } from 'node:test'
import assert from 'node:assert/strict'
import { choices, gallery, purchase, selectSku } from '../src/features/catalog/productSelection.ts'

const m = {
  ma_bien_the: '101',
  mau_sac: 'Đen',
  kich_thuoc_khung: 'M',
  kich_thuoc_banh: '27.5',
  gia_ban: 6400000,
  so_luong_ton: 1,
  trang_thai_ban: true,
  hinh_anh: [],
}
const l = { ...m, ma_bien_the: '102', kich_thuoc_khung: 'L', gia_ban: 7200000, so_luong_ton: 0, hinh_anh: [] }
const red = { ...m, ma_bien_the: '103', mau_sac: 'Đỏ', kich_thuoc_banh: '29', so_luong_ton: 3 }
const hidden = { ...red, ma_bien_the: '104', kich_thuoc_khung: 'L', trang_thai_ban: false }
const rows = [m, l, red, hidden]

test('K06 chỉ chọn tổ hợp đang bán, kể cả khi hết hàng', () => {
  assert.deepEqual([...choices(rows, m, 0).keys()], ['Đen', 'Đỏ'])
  assert.equal(choices(rows, m, 1).get('L'), l)
  assert.deepEqual([...choices(rows, red, 1).keys()], ['M'])
  assert.deepEqual([...choices(rows, red, 2).keys()], ['29'])
  assert.equal(selectSku(rows, new URLSearchParams('khung=L')), l)
  assert.equal(selectSku(rows, new URLSearchParams('ma_bien_the=104')), undefined)
  assert.equal(selectSku(rows, new URLSearchParams('khung=XL')), undefined)
})

test('K06 không gửi SKU ẩn, sai ID, hết hàng hoặc quá tồn', () => {
  for (const id of ['102', '104', '999']) assert.equal(purchase(rows, id, 1), null)
  for (const qty of [0, -1, 1.5, 2, NaN]) assert.equal(purchase(rows, '101', qty), null)
  assert.deepEqual(purchase(rows, '103', 2), { ma_bien_the: '103', so_luong: 2 })
})

test('K06 đổi đen → đỏ → đen không lặp ảnh bìa hoặc ghép ảnh khác màu', () => {
  const cover = { ma_hinh_anh: '1', duong_dan_anh: '/img1.jpg' }
  const blackMain = { ...cover, ma_hinh_anh: '2' }
  const detail = { ma_hinh_anh: '3', duong_dan_anh: '/img2.jpg' }
  const redMain = { ma_hinh_anh: '4', duong_dan_anh: '/img3.jpg' }
  const black = { ...m, hinh_anh: [blackMain, detail, detail] }
  const scarlet = { ...red, hinh_anh: [redMain] }
  const product = { bien_the: [black, scarlet, l], hinh_anh: [cover] }

  assert.deepEqual(gallery(product, black), [blackMain, detail])
  assert.deepEqual(gallery(product, scarlet), [redMain])
  assert.deepEqual(gallery(product, black), [blackMain, detail])
  assert.deepEqual(gallery(product, l), [cover])
  assert.deepEqual(product.hinh_anh, [cover])
})

test('K06 giữ ảnh chung phù hợp theo thứ tự và dùng ảnh chung khi SKU thiếu ảnh', () => {
  const main = { duong_dan_anh: '/red.jpg' }
  const shared = { duong_dan_anh: '/spec.jpg' }
  const side = { duong_dan_anh: '/side.jpg' }
  const sku = { ...red, hinh_anh: [main] }
  const product = { bien_the: [sku, m], hinh_anh: [main, shared, shared, side] }
  assert.deepEqual(gallery(product, sku), [main, shared, side])
  assert.deepEqual(gallery(product, m), [shared, side])
  assert.deepEqual(gallery({ ...product, hinh_anh: [] }, m), [])
})

test('K06 ẩn kích thước phụ kiện', () => {
  const hat = { ...m, kich_thuoc_khung: 'khong_ap_dung', kich_thuoc_banh: 'khong_ap_dung' }
  for (const field of [1, 2]) assert.equal(choices([hat], hat, field).size, 0)
})
