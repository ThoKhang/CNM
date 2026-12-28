import assert from 'node:assert/strict'
import test from 'node:test'
import { catalogRequest, compareSizes, wheelLabel } from '../src/features/catalog/catalogApi.ts'

test('Hai trang cửa hàng mặc định giới hạn theo danh mục gốc và lọc được từng nhóm con', () => {
  const categories = (value, accessories, children) =>
    new URLSearchParams(catalogRequest(new URLSearchParams(value), accessories, children)).getAll('danh_muc[]')
  assert.deepEqual(categories('', false), ['xe-dap'])
  assert.deepEqual(categories('', true), ['phu-kien'])
  assert.deepEqual(categories('danh_muc=binh-nuoc', true, ['binh-nuoc', 'bom-xe']), ['binh-nuoc'])
  assert.deepEqual(categories('danh_muc=binh-nuoc', false, ['gravel']), ['xe-dap'])
})

test('Cỡ xe theo thứ tự và đơn vị hiển thị không làm thay đổi giá trị lọc SKU', () => {
  assert.deepEqual(['XL', 'L', 'M/L', 'S', 'M', '54', '49'].sort(compareSizes), ['S', 'M', 'M/L', 'L', 'XL', '49', '54'])
  assert.equal(wheelLabel('27.5'), '27,5″')
  assert.equal(wheelLabel('700C'), '700C')
  const params = new URLSearchParams({ mau: 'Xanh dương', khung: 'M/L', banh: '27.5' })
  const sent = new URLSearchParams(catalogRequest(params, false))
  assert.equal(sent.get('banh[]'), '27.5')
  assert.equal(sent.get('khung[]'), 'M/L')
  assert.equal(sent.get('mau[]'), 'Xanh dương')
})

test('Catalog gửi bộ lọc lặp, giá, thứ tự và trang theo hợp đồng API', () => {
  const url = new URLSearchParams('danh_muc=gravel&danh_muc=dia-hinh&khung=M&khung=L&gia_tu=500000&gia_den=900000&sort=gia_tang&page=3')
  const query = new URLSearchParams(catalogRequest(url, false))
  assert.deepEqual(query.getAll('danh_muc[]'), ['dia-hinh', 'gravel'])
  assert.deepEqual(query.getAll('khung[]'), ['L', 'M'])
  assert.equal(query.get('gia_tu'), '500000')
  assert.equal(query.get('gia_den'), '900000')
  assert.equal(query.get('sort'), 'gia_tang')
  assert.equal(query.get('page'), '3')
})

test('Đường dẫn cũ vẫn ánh xạ hãng, mức giá và sắp xếp cho trang phụ kiện', () => {
  const url = new URLSearchParams('danh_muc=xe-dap&hang=VELO7&gia=2000000&sap_xep=giam')
  const query = new URLSearchParams(catalogRequest(url, true))
  assert.deepEqual(query.getAll('danh_muc[]'), ['phu-kien'])
  assert.deepEqual(query.getAll('thuong_hieu[]'), ['velo7'])
  assert.equal(query.get('gia_den'), '2000000')
  assert.equal(query.get('sort'), 'gia_giam')
})
