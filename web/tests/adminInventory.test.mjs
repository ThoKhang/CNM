import assert from 'node:assert/strict'
import test from 'node:test'
import { stockStates, validateInventory } from '../src/features/admin/inventory/types.ts'

const product = {
  ma_san_pham: '18446744073709551614', ma_bien_the: '18446744073709551615', ma_sku: 'DH-S',
  ten_san_pham: 'Xe thử', mau_sac: 'Đỏ', kich_thuoc_khung: 'S', kich_thuoc_banh: '700C',
  anh_dai_dien: null, so_luong_ton: 7, trang_thai_ton: 'sap_het',
  trang_thai_ban: false, trang_thai_ban_san_pham: true,
}
const meta = { page: 1, per_page: 12, total: 1, last_page: 1 }

test('A09-01 giữ ID chuỗi, SKU ngừng bán và trạng thái do API trả về', () => {
  const [row] = validateInventory({ data: [product], meta }).data
  assert.deepEqual(row, product)
  assert.equal(stockStates[row.trang_thai_ton].label, 'Sắp hết hàng')
})

test('A09-01 chỉ hiển thị kho trống khi dữ liệu và tổng số phù hợp', () => {
  const empty = { data: [], meta: { ...meta, total: 0 } }
  assert.deepEqual(validateInventory(empty), empty)
  for (const response of [null, {}, { data: [], meta }, { data: [product], meta: empty.meta }]) {
    assert.throws(() => validateInventory(response), /Dữ liệu kho không hợp lệ/)
  }
})

test('A09-01 từ chối dữ liệu thiếu hoặc sai kiểu, chấp nhận tồn bằng 0', () => {
  const check = change => validateInventory({ data: [{ ...product, ...change }], meta })
  assert.equal(check({ so_luong_ton: 0, trang_thai_ton: 'het_hang' }).data[0].so_luong_ton, 0)
  for (const change of [{ so_luong_ton: undefined }, { so_luong_ton: '0' }, { so_luong_ton: -1 },
    { trang_thai_ton: 'khac' }, { ma_bien_the: 12 }, { trang_thai_ban_san_pham: undefined }]) {
    assert.throws(() => check(change), /Dữ liệu kho không hợp lệ/)
  }
})
