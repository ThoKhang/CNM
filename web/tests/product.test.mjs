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
  hinh_anh: ['private'],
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

test('K06 ưu tiên ảnh SKU và ẩn kích thước phụ kiện', () => {
  const product = { hinh_anh: ['common'] }
  assert.deepEqual(gallery(product, m), ['private', 'common'])
  assert.deepEqual(gallery(product, l), ['common'])
  const hat = { ...m, kich_thuoc_khung: 'khong_ap_dung', kich_thuoc_banh: 'khong_ap_dung' }
  for (const field of [1, 2]) assert.equal(choices([hat], hat, field).size, 0)
})
