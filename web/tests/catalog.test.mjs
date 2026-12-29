import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bikes, searchBikes } from '../src/features/catalog/sample.ts'
import {
  brandLabel,
  catalogBrandGroups,
  fallbackDemoBrands,
  groupBrands,
  homeBrandSections,
} from '../src/features/catalog/brands.ts'
import { brandParams, catalogRequest } from '../src/features/catalog/catalogApi.ts'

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

test('groupBrands phân tách đúng thương hiệu chính hãng và xe minh họa 3D, lọc dữ liệu ẩn hoặc trùng', () => {
  const mixed = [
    { ma_thuong_hieu: '1', ten_thuong_hieu: 'Giant', duong_dan_tinh: 'giant', trang_thai_hien_thi: true },
    { ma_thuong_hieu: '2', ten_thuong_hieu: 'Trek', duong_dan_tinh: 'TREK', trang_thai_hien_thi: 1 },
    { ma_thuong_hieu: '3', ten_thuong_hieu: 'Specialized', duong_dan_tinh: 'specialized' },
    { ma_thuong_hieu: '4', ten_thuong_hieu: 'Cannondale', duong_dan_tinh: 'cannondale' },
    { ma_thuong_hieu: '5', ten_thuong_hieu: 'Aero', duong_dan_tinh: 'aero' },
    { ma_thuong_hieu: '6', ten_thuong_hieu: 'City', duong_dan_tinh: 'city' },
    { ma_thuong_hieu: '7', ten_thuong_hieu: 'Ridge', duong_dan_tinh: 'ridge' },
    { ma_thuong_hieu: '8', ten_thuong_hieu: 'Terra', duong_dan_tinh: 'terra' },
    { ma_thuong_hieu: '9', ten_thuong_hieu: 'VELO7', duong_dan_tinh: 'velo7' },
    { ma_thuong_hieu: '10', ten_thuong_hieu: 'Hidden Brand', duong_dan_tinh: 'hidden-brand', trang_thai_hien_thi: 0 },
    { ma_thuong_hieu: '11', ten_thuong_hieu: 'Giant Trùng', duong_dan_tinh: 'giant' },
    { ma_thuong_hieu: '12', ten_thuong_hieu: 'Slug Sai', duong_dan_tinh: 'slug sai!' },
  ]
  const { catalog, demo } = groupBrands(mixed)
  assert.deepEqual(catalog.map((b) => b.duong_dan_tinh), ['giant', 'trek', 'specialized', 'cannondale'])
  assert.deepEqual(demo.map((b) => b.duong_dan_tinh), ['aero', 'city', 'ridge', 'terra', 'velo7'])
})

test('homeBrandSections giữ cả 2 nhóm khi DB có đủ và fallback sample.ts khi DB trống', () => {
  const fromEmpty = homeBrandSections([])
  assert.deepEqual(fromEmpty.catalog, [])
  assert.deepEqual(
    fromEmpty.demo.map((b) => b.duong_dan_tinh),
    fallbackDemoBrands().map((b) => b.duong_dan_tinh),
  )

  const both = homeBrandSections([
    { ma_thuong_hieu: '1', ten_thuong_hieu: 'Giant', duong_dan_tinh: 'giant' },
    { ma_thuong_hieu: '2', ten_thuong_hieu: 'Aero', duong_dan_tinh: 'aero' },
  ])
  assert.deepEqual(both.catalog.map((b) => b.duong_dan_tinh), ['giant'])
  assert.deepEqual(both.demo.map((b) => b.duong_dan_tinh), ['aero'])
})

test('catalogBrandGroups lọc theo bo_loc nhưng vẫn giữ thương hiệu đang chọn dù chưa có sản phẩm', () => {
  const options = [
    { ma_thuong_hieu: '1', ten_thuong_hieu: 'Giant', duong_dan_tinh: 'giant' },
    { ma_thuong_hieu: '2', ten_thuong_hieu: 'CamelBak', duong_dan_tinh: 'camelbak' },
    { ma_thuong_hieu: '3', ten_thuong_hieu: 'Aero', duong_dan_tinh: 'aero' },
  ]
  const { catalog, demo } = catalogBrandGroups(options, ['1', '3'], ['camelbak'])
  assert.deepEqual(catalog.map((b) => b.duong_dan_tinh), ['giant', 'camelbak'])
  assert.deepEqual(demo.map((b) => b.duong_dan_tinh), ['aero'])
  assert.equal(brandLabel('CAMELBAK', options), 'CamelBak')
  assert.equal(brandLabel('velo7', []), 'VELO7')
  assert.equal(brandLabel('hang-moi', options), 'hang-moi')
})

test('brandParams và catalogRequest chuẩn hóa tham số thuong_hieu, thuong_hieu[] và hang', () => {
  const normalized = brandParams(new URLSearchParams('thuong_hieu=Giant&thuong_hieu[]=trek&hang=GIANT&q=road'))
  assert.deepEqual(normalized.getAll('thuong_hieu'), ['giant', 'trek'])
  assert.equal(normalized.get('q'), 'road')
  assert.equal(normalized.has('hang'), false)
  assert.equal(normalized.has('thuong_hieu[]'), false)

  const query = new URLSearchParams(catalogRequest(new URLSearchParams('thuong_hieu=Trek&hang=giant'), false))
  assert.deepEqual(query.getAll('thuong_hieu[]'), ['giant', 'trek'])
})
