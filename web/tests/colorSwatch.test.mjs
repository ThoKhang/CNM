import { test } from 'node:test'
import assert from 'node:assert/strict'
import { colorSwatch } from '../src/features/catalog/colorSwatch.ts'

test('Chấm màu cho 31 màu đang bán trong danh mục mẫu', () => {
  const single = [
    'Bạc', 'Be', 'Đen', 'Đen ánh đồng', 'Đen carbon', 'Đỏ', 'Đỏ đất', 'Tím mận đậm',
    'Trắng', 'Trắng kem', 'Trắng ngà', 'Vàng cát', 'Xám bạc', 'Xám đậm', 'Xám than',
    'Xám xanh', 'Xanh bạc', 'Xanh bạc hà', 'Xanh cổ vịt', 'Xanh da trời', 'Xanh đậm',
    'Xanh lá', 'Xanh ngọc', 'Xanh nhạt', 'Xanh rêu', 'Xanh rêu nhạt',
  ]
  for (const name of single) assert.match(colorSwatch(name), /^#[0-9a-f]{6}$/, name)
  for (const name of ['Đen phối bạc', 'Đen phối đỏ', 'Đen phối kem', 'Đen phối xanh dương', 'Hồng phối kem']) {
    const [a, b] = name.split(' phối ')
    assert.equal(colorSwatch(name), `linear-gradient(135deg, ${colorSwatch(a)} 50%, ${colorSwatch(b)} 50%)`)
  }
})

test('Chấp nhận tên màu khác kiểu chữ và không đoán màu chưa biết', () => {
  assert.equal(colorSwatch('  ĐEN PHỐI ĐỎ '.normalize('NFD')), colorSwatch('Đen phối đỏ'))
  for (const name of ['', 'Màu mới', 'Đen phối màu mới', 'Đen phối đỏ phối kem']) {
    assert.equal(colorSwatch(name), undefined)
  }
})
