import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveReviewOrderLine } from '../src/features/orders/reviewModel.ts'

const sampleLines = [
  { ma_chi_tiet_don_hang: '101', ten_san_pham_luc_mua: 'Xe A' },
  { ma_chi_tiet_don_hang: '102', ten_san_pham_luc_mua: 'Xe B' },
]

test('K11: ?item=999999 không khớp trả về lỗi và không tự chọn dong[0]', () => {
  const result = resolveReviewOrderLine(sampleLines, '999999')
  assert.equal(result.line, null)
  assert.ok(result.error)
})

test('K11: thiếu ?item= khi đơn có nhiều dòng yêu cầu chọn rõ dòng', () => {
  const unselected = resolveReviewOrderLine(sampleLines, null)
  assert.equal(unselected.line, null)
  assert.equal(unselected.error, null)

  const selected = resolveReviewOrderLine(sampleLines, null, '102')
  assert.equal(selected.line?.ma_chi_tiet_don_hang, '102')
  assert.equal(selected.error, null)
})

test('K11: ?item=102 khớp đúng dòng thứ hai', () => {
  const result = resolveReviewOrderLine(sampleLines, '102')
  assert.equal(result.line?.ma_chi_tiet_don_hang, '102')
  assert.equal(result.error, null)
})
