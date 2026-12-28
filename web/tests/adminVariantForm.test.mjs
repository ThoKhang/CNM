import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const { module: { prepareVariant, variantDraft } } =
  await runnerImport('./src/features/admin/products/variantForm.ts', { configFile: false })

const item = {
  ma_bien_the: '8', ma_san_pham: '2', ma_sku: 'DH-08', mau_sac: 'Đỏ', so_luong_ton: 7,
  kich_thuoc_khung: 'M', kich_thuoc_banh: '27.5', gia_ban: 1000, trang_thai_ban: true,
}

test('A07 chỉ ghi sáu trường, giữ giá 0 và cờ false, phụ kiện không có kích thước', () => {
  const { body, errors } = prepareVariant({
    ...variantDraft(), ma_sku: ' DH ', mau_sac: ' Đen ', gia_ban: '0', trang_thai_ban: false,
    so_luong_ton: 123, ma_san_pham: '12', ma_bien_the: '1',
  })
  assert.deepEqual(errors, {})
  assert.deepEqual(body, {
    ma_sku: 'DH', mau_sac: 'Đen', kich_thuoc_khung: 'khong_ap_dung',
    kich_thuoc_banh: 'khong_ap_dung', gia_ban: 0, trang_thai_ban: false,
  })
})

test('A07 PATCH so sánh từng trường và giữ kích thước cũ khi chỉ sửa màu', () => {
  const draft = variantDraft(item)
  const change = values => prepareVariant({ ...draft, ...values }, item).patch
  assert.deepEqual(change({ gia_ban: '01000' }), {})
  assert.deepEqual(change({ mau_sac: 'Xanh' }), { mau_sac: 'Xanh' })
  assert.deepEqual(change({ kich_thuoc_khung: '' }), { kich_thuoc_khung: 'khong_ap_dung' })
  assert.deepEqual(change({ trang_thai_ban: false }), { trang_thai_ban: false })
  const accessory = { ...item, kich_thuoc_banh: 'khong_ap_dung' }
  assert.deepEqual(prepareVariant(variantDraft(accessory), accessory).patch, {})
})

test('A07 kiểm tra giới hạn số nguyên VND và độ dài theo ký tự', () => {
  const draft = variantDraft(item)
  const check = values => prepareVariant({ ...draft, ...values }).errors
  assert.deepEqual(check({ ma_sku: 'A'.repeat(80), mau_sac: 'Đ'.repeat(60), gia_ban: '99999999999999' }), {})
  for (const gia_ban of ['', '-1', '1.2', '1e2', '100000000000000']) assert.ok(check({ gia_ban }).gia_ban)
  for (const ma_sku of ['  ', 'A'.repeat(81)]) assert.ok(check({ ma_sku }).ma_sku)
  for (const mau_sac of ['  ', 'Đ'.repeat(61)]) assert.ok(check({ mau_sac }).mau_sac)
  for (const value of ['-1', '−2', '0 cm', '0,0', 'A'.repeat(31)]) {
    for (const key of ['kich_thuoc_khung', 'kich_thuoc_banh']) assert.ok(check({ [key]: value })[key])
  }
})
