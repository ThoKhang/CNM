import assert from 'node:assert/strict'
import { test } from 'node:test'
import { emailError, normalizeEmail } from '../src/features/auth/credentials.ts'
import {
  readResetLink, recoveryError, resetPayload, validateReset,
} from '../src/features/auth/passwordRecovery.ts'

function fields(values) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

const credentials = { mat_khau: ' abcdef ', mat_khau_confirmation: ' abcdef ' }
const validation = { status: 422, code: null, message: 'Dữ liệu chưa hợp lệ.', errors: {}, requestId: 'req-1' }

test('K01-08 chuẩn hóa email, từ chối địa chỉ trống hoặc sai định dạng', () => {
  assert.equal(normalizeEmail('  AN+Velo@Example.COM '), 'an+velo@example.com')
  assert.equal(emailError('an+velo@example.com'), undefined)
  for (const email of ['', 'a b@example.com', 'a@@example.com', 'a@', 'a.example.com']) {
    assert.ok(emailError(email))
  }
  const errors = { email: ['Email không hợp lệ.'] }
  assert.deepEqual(recoveryError('forgot', { ...validation, errors }), { errors })
})

test('K01-09 đọc query đã mã hóa, giữ nguyên chữ hoa và dấu + trong mã', () => {
  const link = readResetLink('?token=%20X%2By%2FZ%3D%20&email=An%2BTest%40Example.COM', '#token=other')
  assert.deepEqual(link, { token: 'X+y/Z=', email: 'an+test@example.com' })
  assert.deepEqual(readResetLink('', '#token=FromLaravel'), { token: 'FromLaravel', email: '' })
  assert.deepEqual(readResetLink(''), { token: '', email: '' })
})

test('Nhập mã thủ công bỏ email trống, chỉ cắt khoảng trắng quanh mã và email', () => {
  const data = fields({ token: '  AbCd ', ...credentials })
  const payload = resetPayload(data)
  assert.deepEqual(payload, { token: 'AbCd', ...credentials })
  assert.deepEqual(validateReset(payload), {})
  data.set('email', ' An@Example.COM ')
  data.set('token', 'edited')
  assert.deepEqual(resetPayload(data), { ...payload, email: 'an@example.com', token: 'edited' })
})

test('Chặn mã trống, email sai, mật khẩu dưới 8 ký tự và xác nhận không khớp', () => {
  const invalid = resetPayload(fields({
    token: '   ', email: 'bad', mat_khau: '1234567', mat_khau_confirmation: '12345678',
  }))
  assert.deepEqual(Object.keys(validateReset(invalid)).sort(), Object.keys(invalid).sort())
  const mismatch = { ...credentials, token: 'abc', mat_khau_confirmation: 'abcdef' }
  assert.deepEqual(Object.keys(validateReset(mismatch)), ['mat_khau_confirmation'])
})

test('422 giữ lỗi của cả bốn trường, không gán lỗi mật khẩu cho mã', () => {
  const errors = { mat_khau: ['Mật khẩu quá ngắn.'], mat_khau_confirmation: ['Không khớp.'] }
  assert.deepEqual(recoveryError('reset', { ...validation, errors }), { errors })
  const all = { ...errors, token: ['Mã sai.'], email: ['Email sai.'] }
  const result = recoveryError('reset', { ...validation, errors: all })
  assert.deepEqual(result.errors, all)
  assert.ok(result.invalidToken)
})

test('FE-MH-T3 mã sai mục đích, đã dùng hoặc hết hạn có hướng dẫn xin lại, giữ mã tra cứu', () => {
  for (const code of ['TOKEN_KHONG_HOP_LE_HOAC_DA_DUNG', 'TOKEN_DA_HET_HAN']) {
    const result = recoveryError('reset', { ...validation, code })
    assert.ok(result.invalidToken)
    assert.match(result.message, /đã được sử dụng hoặc đã hết hạn/)
    assert.equal(result.requestId, 'req-1')
  }
  const system = recoveryError('reset', { ...validation, status: 503, message: 'Lỗi hệ thống.' })
  assert.deepEqual(system, { message: 'Lỗi hệ thống.', requestId: 'req-1' })
})
