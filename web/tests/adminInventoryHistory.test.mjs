import assert from 'node:assert/strict'
import test from 'node:test'
import { filterError, labels, movementTime, validVariant } from '../src/features/admin/inventory/history.ts'

const base = { q: '', loai_bien_dong: '', tu_ngay: '', den_ngay: '' }

test('A09-04 kiểm tra BIGINT theo chuỗi', () => {
  assert.ok(validVariant('18446744073709551615'))
  for (const id of ['18446744073709551616', '0', '0001', '1e2', '-1', '../']) assert.ok(!validVariant(id))
})

test('A09-04 giới hạn mã đơn, loại biến động và ngày lịch', () => {
  assert.ok(filterError({ ...base, q: 'đ'.repeat(41) }))
  assert.ok(filterError({ ...base, loai_bien_dong: 'tat_ca' }))
  for (const tu_ngay of ['2026-02-29', '31-12-2026', '2026-13-01']) assert.ok(filterError({ ...base, tu_ngay }))
  assert.ok(filterError({ ...base, tu_ngay: '2026-02-28', den_ngay: '2026-02-27' }))
  assert.equal(filterError({ ...base, q: 'Đ'.repeat(40), tu_ngay: '2024-02-29', den_ngay: '2024-02-29' }), undefined)
})

test('A09-08 chuyển đúng ngày Việt Nam khi qua nửa đêm', () => {
  assert.match(movementTime('2026-12-31T17:00:00.000000Z'), /00:00:00.*01\/01\/2027/)
})

test('A09-08 phân biệt giữ và trả theo đơn với nhập và điều chỉnh thủ công', () => {
  assert.deepEqual(labels, {
    nhap_hang: 'Nhập hàng', dieu_chinh: 'Điều chỉnh',
    giu_hang: 'Giữ hàng theo đơn', tra_hang: 'Trả hàng khi hủy đơn',
  })
  for (const loai_bien_dong of Object.keys(labels)) {
    assert.equal(filterError({ ...base, loai_bien_dong }), undefined)
  }
})
