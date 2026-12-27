import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runnerImport } from 'vite'

const { module: { draftOf, prepareProduct, slugify, validId } } =
  await runnerImport('./src/features/admin/products/form.ts', { configFile: false })

const product = {
  ten_san_pham: 'Xe đạp', duong_dan_tinh: 'xe-dap', ma_danh_muc: '18446744073709551615',
  ma_thuong_hieu: '4', gia_co_ban: 0, mo_ta_chi_tiet: null, noi_bat: false, trang_thai_ban: true,
  thong_so_ky_thuat: { khung: 'Nhôm', phanh: { dia: true, loai: [1, null, {}] }, size: 27.5 },
  ma_san_pham: '7', so_bien_the: 3, anh_dai_dien: '/xe.jpg',
}

test('A06 tạo slug tiếng Việt và kiểm tra ID không làm tròn BIGINT', () => {
  assert.equal(slugify('  Đường phố / Đà Nẵng 01!'), 'duong-pho-da-nang-01')
  assert.equal(validId(product.ma_danh_muc), product.ma_danh_muc)
  for (const id of ['0', '01', '1e2', '-2', '18446744073709551616']) assert.equal(validId(id), undefined)
})

test('A06 kiểm tra tên, slug, giá nguyên và độ dài mô tả theo byte', () => {
  const draft = draftOf(product)
  for (const gia_co_ban of ['', '-1', '1.5', '1e4', '100000000000000']) {
    assert.ok(prepareProduct({ ...draft, gia_co_ban }).errors.gia_co_ban)
  }
  const { errors } = prepareProduct({ ...draft, ten_san_pham: '   ', duong_dan_tinh: 'Xe--01',
    mo_ta_chi_tiet: 'ế'.repeat(21846) })
  assert.deepEqual(Object.keys(errors).sort(), ['duong_dan_tinh', 'mo_ta_chi_tiet', 'ten_san_pham'])
})

test('A06 chỉ gửi thuộc tính mẫu, giữ boolean, giá 0 và các kiểu JSON', () => {
  const { body, errors, patch } = prepareProduct(draftOf(product), product)
  assert.deepEqual(errors, {})
  assert.deepEqual(patch, {})
  assert.equal(body.gia_co_ban, 0)
  assert.equal(body.noi_bat, false)
  assert.deepEqual(body.thong_so_ky_thuat, product.thong_so_ky_thuat)
  for (const key of ['ma_san_pham', 'so_bien_the', 'anh_dai_dien', 'specs']) assert.ok(!(key in body))
})

test('A06 PATCH giữ thông số lồng nhau, phân biệt xóa hết, null và object rỗng', () => {
  const draft = draftOf(product)
  draft.specs[0].value = 'Thép'
  assert.deepEqual(prepareProduct(draft, product).patch, {
    thong_so_ky_thuat: { ...product.thong_so_ky_thuat, khung: 'Thép' },
  })
  draft.specs = []
  assert.deepEqual(prepareProduct(draft, product).patch, { thong_so_ky_thuat: null })
  for (const thong_so_ky_thuat of [null, {}]) {
    const original = { ...product, thong_so_ky_thuat, mo_ta_chi_tiet: '' }
    assert.deepEqual(prepareProduct({ ...draftOf(original), trang_thai_ban: false }, original).patch,
      { trang_thai_ban: false })
  }
})

test('A06 chặn tên thông số trùng và JSON hỏng', () => {
  const draft = draftOf(product)
  draft.specs[1].value = '{'
  assert.ok(prepareProduct(draft, product).errors.thong_so_ky_thuat)
  draft.specs[1].value = '{}'
  draft.specs[1].name = ' khung '
  assert.ok(prepareProduct(draft, product).errors.thong_so_ky_thuat)
})
