import assert from 'node:assert/strict'
import test from 'node:test'
import { imageUrl, variantLabel } from '../src/features/admin/product-images/imageSupport.ts'

const origin = 'https://api.example.test'

test('A08 phân biệt ảnh tĩnh và ảnh từ kho backend', () => {
  assert.equal(imageUrl('/images/a.jpg', origin), '/images/a.jpg')
  for (const path of ['/catalog/a.jpg', '/storage/products/a.jpg']) {
    assert.equal(imageUrl(path, origin), origin + path)
    assert.equal(imageUrl(origin + path, origin), origin + path)
  }
})

test('A08 bỏ qua ảnh thiếu, đường dẫn nội bộ và giao thức không hợp lệ', () => {
  for (const path of [null, '', '/var/private/a.jpg', 'file:///images/a.jpg', '/images/../a', 'javascript:void(0)'])
    assert.equal(imageUrl(path, origin), null)
})

test('A08 chỉ ghi kích thước áp dụng cho SKU', () => {
  const item = { ma_sku: 'GDF2-A-M', mau_sac: 'Đen', kich_thuoc_khung: 'M', kich_thuoc_banh: 'khong_ap_dung' }
  assert.equal(variantLabel(item), 'GDF2-A-M – Đen – M')
  assert.equal(variantLabel({ ...item, kich_thuoc_khung: 'khong_ap_dung', kich_thuoc_banh: '700C' }),
    'GDF2-A-M – Đen – Bánh 700C')
})
