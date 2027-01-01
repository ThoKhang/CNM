import assert from 'node:assert/strict'
import test from 'node:test'
import { matchesMovement, prepareMovement } from '../src/features/admin/inventory/movement.ts'

const note = 'Kiểm kê tại cửa hàng'
const add = (value, stock = 0, reason = note) => prepareMovement('nhap_hang', 'increase', value, reason, stock)
const adjust = (value, direction = 'decrease', stock = 5, reason = note) =>
  prepareMovement('dieu_chinh', direction, value, reason, stock)

test('A09-02 nhập kho từ 0, đúng ba trường JSON, không vượt INT', () => {
  assert.deepEqual(add('5').body, { loai_bien_dong: 'nhap_hang', so_luong_thay_doi: 5, ghi_chu: note })
  assert.equal(add('2147483647').after, 2147483647)
  assert.equal(add('2147483647', 1).body, undefined)
  assert.equal(adjust('2147483647', 'increase').body, undefined)
})

test('A09-02/03 chỉ nhận số lượng nguyên dương trước khi đổi dấu', () => {
  for (const value of ['', ' ', '0', '00', '-3', '1.5', '1.0', '1e2', 'NaN', 'Infinity', '2147483648']) {
    for (const result of [add(value), adjust(value), adjust(value, 'increase')]) {
      assert.ok(result.errors.so_luong_thay_doi, value)
      assert.equal(result.body, undefined)
    }
  }
})

test('A09-03 gửi chênh lệch có dấu, cho phép giảm về 0 nhưng không âm', () => {
  assert.deepEqual(adjust('3').body, { loai_bien_dong: 'dieu_chinh', so_luong_thay_doi: -3, ghi_chu: note })
  assert.equal(adjust('3', 'increase').body.so_luong_thay_doi, 3)
  assert.equal(adjust('5').after, 0)
  assert.equal(adjust('6').body, undefined)
})

test('A09-02/03 xác thực lý do theo byte UTF-8, giữ nguyên nội dung', () => {
  for (const reason of ['', '  \n\t', 'Đ'.repeat(32768)]) {
    assert.ok(add('1', 0, reason).errors.ghi_chu)
    assert.ok(adjust('1', 'decrease', 5, reason).errors.ghi_chu)
  }
  const reason = 'Đ'.repeat(32767) + 'a'
  assert.equal(add('1', 0, reason).body.ghi_chu, reason)
})

test('A09 đối chiếu phản hồi với SKU và mức thay đổi, không yêu cầu tồn cũ trùng dự kiến', () => {
  const body = add('5').body
  const row = { ...body, ma_lich_su_ton_kho: '9', ma_bien_the: '20', so_luong_truoc: 2, so_luong_sau: 7 }
  assert.ok(matchesMovement(row, '20', body))
  assert.ok(!matchesMovement(row, '21', body))
  assert.ok(!matchesMovement({ ...row, so_luong_sau: 8 }, '20', body))
  assert.ok(!matchesMovement({ ...row, loai_bien_dong: 'giu_hang' }, '20', body))
})

test('A09-02/03 kiểm kê 6 → 8 → 7 và chặn giảm 8 khi chỉ còn 7', () => {
  const receipt = add('2', 6)
  assert.equal(receipt.after, 8)
  const correction = adjust('1', 'decrease', receipt.after)
  assert.equal(correction.after, 7)
  assert.deepEqual(correction.body, { loai_bien_dong: 'dieu_chinh', so_luong_thay_doi: -1, ghi_chu: note })
  const invalid = adjust('8', 'decrease', correction.after)
  assert.equal(invalid.body, undefined)
  assert.match(invalid.errors.so_luong_thay_doi, /vượt quá tồn/)
})
