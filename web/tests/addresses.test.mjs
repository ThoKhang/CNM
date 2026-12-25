import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  applyDefaultAddress,
  formatAddressLine,
  fromApiAddress,
  mapApiFieldErrors,
  removeAddressFromList,
  resolveDefaultAddress,
  toApiAddressPayload,
  upsertAddressList,
  validateAddressInput,
} from '../src/features/account/addressModel.ts'

test('FE-NC-1: validateAddressInput kiểm tra lỗi trường và cho phép quan_huyen rỗng', () => {
  const invalid = validateAddressInput({
    name: '   ',
    phone: 'abc123',
    city: '',
    district: 'Quận 1',
    area: '',
    street: '',
    isDefault: true,
  })

  assert.ok(invalid.name)
  assert.ok(invalid.phone)
  assert.ok(invalid.city)
  assert.equal(invalid.district, undefined)
  assert.ok(invalid.area)
  assert.ok(invalid.street)

  const valid = validateAddressInput({
    name: 'Nguyễn Văn A',
    phone: '+84901234567',
    city: 'TP. Hồ Chí Minh',
    district: '   ',
    area: 'Phường Bến Nghé',
    street: '12 Lê Lợi',
    isDefault: false,
  })
  assert.deepEqual(valid, {})
})

test('FE-NC-1: toApiAddressPayload & fromApiAddress khớp hợp đồng chung (quan_huyen)', () => {
  const payload = toApiAddressPayload({
    name: '  Nguyễn Văn A  ',
    phone: '0901234567',
    city: 'Đà Nẵng',
    district: '   ',
    area: 'Phường Hải Châu 1',
    street: '12 Bạch Đằng',
    isDefault: true,
  })

  assert.deepEqual(payload, {
    ten_nguoi_nhan: 'Nguyễn Văn A',
    so_dien_thoai_nhan: '0901234567',
    tinh_thanh: 'Đà Nẵng',
    quan_huyen: null,
    phuong_xa: 'Phường Hải Châu 1',
    dia_chi_chi_tiet: '12 Bạch Đằng',
    la_dia_chi_mac_dinh: true,
  })

  const mapped = fromApiAddress({
    ma_dia_chi: '31',
    ten_nguoi_nhan: 'Trần Thị B',
    so_dien_thoai_nhan: '0912345678',
    tinh_thanh: 'TP. Hồ Chí Minh',
    quan_huyen: null,
    phuong_xa: 'Phường Bến Nghé',
    dia_chi_chi_tiet: '88 Nguyễn Huệ',
    la_dia_chi_mac_dinh: true,
  })

  assert.equal(mapped.id, '31')
  assert.equal(mapped.district, '')
  assert.equal(mapped.isDefault, true)
  assert.equal(
    formatAddressLine(mapped),
    '88 Nguyễn Huệ, Phường Bến Nghé, TP. Hồ Chí Minh',
  )
})

test('FE-NC-1: mapApiFieldErrors ánh xạ lỗi 422 từ Laravel về đúng trường form', () => {
  const errors = mapApiFieldErrors({
    so_dien_thoai_nhan: ['Số điện thoại gồm 9–15 chữ số.'],
    quan_huyen: ['Quận/huyện tối đa 100 ký tự.'],
    la_dia_chi_mac_dinh: ['Vui lòng chọn một địa chỉ khác làm mặc định trước khi bỏ chọn.'],
  })

  assert.deepEqual(errors, {
    phone: 'Số điện thoại gồm 9–15 chữ số.',
    district: 'Quận/huyện tối đa 100 ký tự.',
    isDefault: 'Vui lòng chọn một địa chỉ khác làm mặc định trước khi bỏ chọn.',
  })
})

test('FE-NC-T1: đặt mặc định địa chỉ thứ hai → checkout chọn đúng địa chỉ đó', () => {
  const initial = [
    {
      id: '1',
      name: 'A',
      phone: '0901234567',
      city: 'Đà Nẵng',
      district: 'Quận Hải Châu',
      area: 'Phường 1',
      street: 'Số 1',
      isDefault: true,
    },
    {
      id: '2',
      name: 'B',
      phone: '0907654321',
      city: 'Đà Nẵng',
      district: 'Quận Sơn Trà',
      area: 'Phường 2',
      street: 'Số 2',
      isDefault: false,
    },
  ]

  const switched = applyDefaultAddress(initial, '2')
  assert.equal(resolveDefaultAddress(switched)?.id, '2')
  assert.equal(switched.filter((a) => a.isDefault).length, 1)

  const added = upsertAddressList(switched, {
    id: '3',
    name: 'C',
    phone: '0911222333',
    city: 'Hà Nội',
    district: 'Quận Hoàn Kiếm',
    area: 'Phường Hàng Trống',
    street: 'Số 3',
    isDefault: false,
  })
  assert.equal(resolveDefaultAddress(added)?.id, '2')

  const afterDelete = removeAddressFromList(added, '2')
  assert.equal(resolveDefaultAddress(afterDelete)?.isDefault, true)
})
