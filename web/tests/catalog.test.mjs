import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bikes, searchBikes } from '../src/features/catalog/sample.ts'

test('Tìm theo loại xe khi gõ không dấu, viết hoa hoặc có khoảng trắng', () => {
  const results = searchBikes('  DIA HINH ')
  assert.ok(results.length > 0)
  assert.deepEqual(results, bikes.filter(bike => bike.category.name === 'Địa hình'))
})

test('Tìm một phần tên và trả về danh sách trống nếu không có xe phù hợp', () => {
  assert.ok(searchBikes('aero').some(bike => bike.name.includes('Aero')))
  assert.deepEqual(searchBikes('xe-khong-ton-tai'), [])
})

test('Xóa từ khóa để xem lại toàn bộ xe', () => {
  assert.deepEqual(searchBikes('  '), bikes)
})
