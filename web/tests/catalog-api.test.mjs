import assert from 'node:assert/strict'
import test from 'node:test'
import { catalogRequest } from '../src/features/catalog/catalogApi.ts'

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
