import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  normalizeRegistration, usernameError, validateRegistration,
  verificationContext, verificationFailure, verificationPath,
} from '../src/features/auth/registration.ts'
import { retryDeadline, secondsRemaining } from '../src/features/auth/retryAfter.ts'

const account = {
  ho_ten: 'Minh An',
  ten_dang_nhap: 'an.nguyen_7',
  email: 'an+velo@example.com',
  mat_khau: ' abcdef ',
  mat_khau_confirmation: ' abcdef ',
}

test('FE-MH-3 chuẩn hóa định danh, bỏ điện thoại trống và giữ nguyên mật khẩu', () => {
  const normalized = normalizeRegistration({
    ...account, ho_ten: ' Minh An ', ten_dang_nhap: '  An.NGUYEN_7 ', email: ' AN+Velo@Example.COM ', so_dien_thoai: ' ',
  })
  assert.deepEqual(normalized, account)
  assert.deepEqual(validateRegistration(normalized), {})
  assert.ok(validateRegistration({ ...normalized, mat_khau_confirmation: 'abcdef' }).mat_khau_confirmation)
})

test('Tên đăng nhập kiểm tra ngay @, khoảng trắng, ký tự ngoài danh sách và độ dài', () => {
  for (const name of ['a@b', 'a b', 'a\tb', 'đẹp', 'minh-an', '', 'ab', 'x'.repeat(51)]) {
    assert.ok(usernameError(name), name)
    assert.ok(validateRegistration({ ...account, ten_dang_nhap: name }).ten_dang_nhap)
  }
  for (const name of [' AbC ', 'x'.repeat(50), 'a.0_b']) assert.equal(usernameError(name), undefined)
})

test('Thông báo đúng trường và kiểm tra các giới hạn đăng ký', () => {
  const invalid = validateRegistration({
    ho_ten: '', ten_dang_nhap: '', email: 'name@', so_dien_thoai: '01234567',
    mat_khau: '1234567', mat_khau_confirmation: '',
  })
  assert.deepEqual(Object.keys(invalid).sort(), [...Object.keys(account), 'so_dien_thoai'].sort())
  assert.ok(validateRegistration({ ...account, ho_ten: 'a'.repeat(151) }).ho_ten)
  for (const phone of ['+123456789', '1'.repeat(15)]) {
    assert.deepEqual(validateRegistration({ ...account, ho_ten: 'a'.repeat(150), so_dien_thoai: phone }), {})
  }
  for (const phone of ['1'.repeat(16), '123 456 789', '++123456789', 'a123456789']) {
    assert.ok(validateRegistration({ ...account, so_dien_thoai: phone }).so_dien_thoai)
  }
})

test('Sau đăng ký ưu tiên email từ state, sau đó query có dấu + và hồ sơ', () => {
  const url = new URL(verificationPath(account.email), 'https://example.com')
  assert.equal(url.pathname, '/xac-minh-email')
  const location = { search: url.search, hash: '', state: null }
  const state = { email: 'other@example.com', resendAt: 61000 }
  assert.deepEqual(verificationContext({ ...location, state }, 'profile'), { ...state, token: '' })
  assert.deepEqual(verificationContext(location, 'profile'), { email: account.email, token: '', resendAt: 0 })
  assert.equal(verificationContext({ ...location, search: '' }, 'profile').email, 'profile')
})

test('FE-MH-T3 nhận mã từ query hoặc thư Laravel, phân biệt lỗi mã với lỗi máy chủ', () => {
  const location = { search: '?token=one%2Btwo', hash: '#token=from-mail', state: null }
  assert.equal(verificationContext(location).token, 'one+two')
  assert.equal(verificationContext({ ...location, search: '' }).token, 'from-mail')
  for (const status of [400, 404, 410, 422]) {
    assert.match(verificationFailure(status, 'invalid'), /đã được sử dụng hoặc đã hết hạn/)
  }
  assert.equal(verificationFailure(503, 'Thử lại sau'), 'Thử lại sau')
})

test('FE-MH-6 chờ 60 giây sau đăng ký hoặc gửi lại, dùng Retry-After và bắt kịp khi tab ngủ', () => {
  const start = 1000
  const deadline = retryDeadline(start)
  assert.equal(secondsRemaining(0, start), 0)
  assert.equal(secondsRemaining(deadline, start), 60)
  assert.equal(secondsRemaining(deadline, start + 1000), 59)
  assert.equal(secondsRemaining(deadline, start + 59999), 1)
  assert.equal(secondsRemaining(deadline, start + 60000), 0)
  assert.equal(secondsRemaining(deadline, start + 90000), 0)
  assert.equal(secondsRemaining(retryDeadline(start, 12), start + 4000), 8)
  assert.equal(secondsRemaining(retryDeadline(start, 0), start), 0)
})
