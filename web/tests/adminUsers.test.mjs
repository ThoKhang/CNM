import assert from 'node:assert/strict'
import { test } from 'node:test'
import axios, { AxiosError } from 'axios'
import { runnerImport } from 'vite'
import { readAdminUserForm } from '../src/features/admin-users/adminUserForm.ts'
import {
  countActiveAdmins, evaluateAdminUserGuard, normalizeAdminUserDetail, normalizeAdminUserItem,
  normalizeAdminUsersQuery, prepareAdminUserAction, validateCreateAdminUser, validateUpdateAdminUser,
} from '../src/features/admin-users/userAdminRules.ts'

const admin = {
  ma_nguoi_dung: '12', vai_tro: 'admin', trang_thai_hoat_dong: true,
  ho_ten: 'Minh An', ten_dang_nhap: 'minh.an', email: 'an@example.test', co_mat_khau: true,
}
const customer = { ...admin, ma_nguoi_dung: '13', vai_tro: 'user' }
const locked = { ...admin, ma_nguoi_dung: '14', trang_thai_hoat_dong: false }

test('FE-MH-4 bỏ bộ lọc trống, giữ trạng thái 0 và kẹp phân trang', () => {
  assert.deepEqual(normalizeAdminUsersQuery({ q: '  ', vai_tro: 'all', trang_thai: 'all' }), { page: 1, per_page: 12 })
  assert.deepEqual(normalizeAdminUsersQuery({
    q: '  Minh An ', vai_tro: 'admin', trang_thai: 'active', page: -2, per_page: 100,
  }), { q: 'Minh An', vai_tro: 'admin', trang_thai_hoat_dong: 1, page: 1, per_page: 50 })
  assert.deepEqual(normalizeAdminUsersQuery({ trang_thai: 'locked', page: 2, per_page: 0 }),
    { trang_thai_hoat_dong: 0, page: 2, per_page: 1 })
  assert.deepEqual(normalizeAdminUsersQuery({ page: NaN, per_page: Infinity }), { page: 1, per_page: 12 })
})

test('UserResource giữ nguyên BIGINT, gộp nhà cung cấp và lấy tối đa 5 đơn theo thứ tự API', () => {
  const raw = {
    ...customer, ma_nguoi_dung: 18446744073709551615n, so_dia_chi: 2, so_don_hang: 21,
    nha_cung_cap_da_lien_ket: [' GOOGLE ', 'unknown', null],
    socialAccounts: [{ nha_cung_cap: 'google' }, { provider: 'Facebook' }, 'facebook'],
    don_hang_gan_day: Array.from({ length: 6 }, (_, i) => ({
      ma_don_hang: 9007199254740993n - BigInt(i), ma_hien_thi_don_hang: 'DH-' + i,
      trang_thai_don_hang: 'da_giao', tong_tien: '1200000', ngay_dat: '2026-12-12T12:00:00Z',
    })),
  }
  const detail = normalizeAdminUserDetail({ data: raw })
  assert.equal(detail.ma_nguoi_dung, '18446744073709551615')
  assert.deepEqual(detail.nha_cung_cap_da_lien_ket, ['google', 'facebook'])
  assert.equal(detail.so_dia_chi, 2)
  assert.equal(detail.tong_don_hang, 21)
  assert.equal(detail.don_hang_gan_day.length, 5)
  assert.deepEqual(detail.don_hang_gan_day[0], {
    ma_don_hang: '9007199254740993', ma_hien_thi: 'DH-0', trang_thai_don_hang: 'da_giao',
    trang_thai_thanh_toan: null, tong_thanh_toan: 1200000, ngay_tao: '2026-12-12T12:00:00Z',
  })
  assert.equal(detail.don_hang_gan_day[4].ma_hien_thi, 'DH-4')
  assert.equal(normalizeAdminUserItem(raw).don_hang_gan_day, undefined)
})

test('Chi tiết đọc recent_orders, giữ tổng tiền bằng 0 và xử lý tài khoản chưa có đơn', () => {
  const order = {
    ma_don_hang: 15, ma_hien_thi: 'DH15', trang_thai_don_hang: 'moi',
    trang_thai_thanh_toan: 'da_thanh_toan', tong_thanh_toan: '0', ngay_tao: '2026-12-12T12:00:00Z',
  }
  const detail = normalizeAdminUserDetail({ ...customer, data: null, recent_orders: [order], tong_don_hang: 8 })
  assert.equal(detail.tong_don_hang, 8)
  assert.deepEqual(detail.don_hang_gan_day, [{ ...order, ma_don_hang: '15', tong_thanh_toan: 0 }])
  assert.deepEqual(normalizeAdminUserDetail(customer).don_hang_gan_day, [])
  assert.equal(normalizeAdminUserItem({ data: customer }).so_don_hang, null)
})

test('B02 chỉ đếm quản trị viên đang hoạt động', () => {
  assert.equal(countActiveAdmins([admin, customer, locked]), 1)
  assert.equal(countActiveAdmins([]), 0)
})

const selfReason = 'Không thể tự thay đổi vai trò, tự khóa hoặc tự vô hiệu hóa chính tài khoản đang đăng nhập.'
const lastReason = 'Hệ thống phải duy trì ít nhất một quản trị viên đang hoạt động.'
for (const [name, target, currentId, count, isSelf, isLastActiveAdmin, reason] of [
  ['chặn tự thao tác dù ID khác kiểu', admin, 12, 2, true, false, selfReason],
  ['chặn quản trị viên hoạt động cuối cùng', admin, '9', 1, false, true, lastReason],
  ['vẫn chặn khi tổng quản trị viên hoạt động bằng 0', admin, '9', 0, false, true, lastReason],
  ['ưu tiên lý do tự thao tác khi cả hai điều kiện đúng', admin, '12', 1, true, true, selfReason],
  ['cho phép với quản trị viên khác khi còn hai người', admin, '9', 2, false, false, null],
  ['cho phép thao tác trên khách hàng', customer, '9', 1, false, false, null],
  ['cho phép mở khóa quản trị viên', locked, '9', 1, false, false, null],
]) {
  test('B02 ' + name, () => {
    assert.deepEqual(evaluateAdminUserGuard(target, currentId, count), {
      isSelf, isLastActiveAdmin,
      canChangeRole: !reason, canToggleLock: !reason, canDeactivate: !reason,
      roleReason: reason, lockReason: reason, deactivateReason: reason,
    })
  })
}

const account = {
  ho_ten: 'Minh An', vai_tro: 'user', ten_dang_nhap: '  Minh.AN ', email: ' AN@Example.Test ',
  mat_khau: ' abcdef ', mat_khau_confirmation: ' abcdef ',
}
for (const [name, validate] of [['Tạo', validateCreateAdminUser], ['Sửa', validateUpdateAdminUser]]) {
  test(name + ' tài khoản chuẩn hóa định danh, giữ mật khẩu và báo lỗi đúng trường', () => {
    const { payload, errors } = validate(Object.freeze({ ...account }))
    assert.deepEqual(payload, { ...account, ten_dang_nhap: 'minh.an', email: 'an@example.test' })
    assert.deepEqual(errors, {})
    for (const username of ['minh@an', 'minh an', 'minh\tan']) {
      assert.ok(validate({ ...account, ten_dang_nhap: username }).errors.ten_dang_nhap)
    }
    const invalid = validate({ ...account, mat_khau: '1234567', mat_khau_confirmation: '12345678' })
    assert.ok(invalid.errors.mat_khau)
    assert.ok(invalid.errors.mat_khau_confirmation)
    assert.ok(validate({ ...account, mat_khau_confirmation: 'abcdef' }).errors.mat_khau_confirmation)
    assert.deepEqual(validate({ ...account, mat_khau_confirmation: undefined }).errors, {})
  })
}

test('PATCH không tự thêm định danh hoặc mật khẩu khi chỉ đổi số điện thoại và trạng thái', () => {
  const payload = { so_dien_thoai: null, trang_thai_hoat_dong: false }
  assert.deepEqual(validateUpdateAdminUser(payload), { payload, errors: {} })
})

function formData(values) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

test('Form tạo tài khoản giữ trạng thái khóa, chuẩn hóa định danh và kiểm tra họ tên, điện thoại', () => {
  const data = formData({ ...account, ho_ten: '  ', so_dien_thoai: '12 345', trang_thai_hoat_dong: '0' })
  assert.deepEqual(Object.keys(readAdminUserForm(data).errors), ['ho_ten', 'so_dien_thoai'])
  data.set('ho_ten', ' Minh An ')
  data.set('so_dien_thoai', ' ')
  assert.deepEqual(readAdminUserForm(data), {
    mode: 'create', errors: {}, payload: {
      ...account, ten_dang_nhap: 'minh.an', email: 'an@example.test', trang_thai_hoat_dong: false, so_dien_thoai: null,
    },
  })
})

test('B02 form sửa bỏ qua vai trò bị chặn kể cả khi có giá trị trong DOM, không PATCH trạng thái', () => {
  const user = { ...admin, so_dien_thoai: '0901234567' }
  const data = formData({ ...user, vai_tro: 'user', so_dien_thoai: '', mat_khau: '', mat_khau_confirmation: '',
    trang_thai_hoat_dong: '0' })
  assert.deepEqual(readAdminUserForm(data, user, false), {
    mode: 'update', id: admin.ma_nguoi_dung, errors: {}, payload: { so_dien_thoai: null },
  })
  assert.deepEqual(readAdminUserForm(data, user, true).payload, { so_dien_thoai: null, vai_tro: 'user' })
})

test('Form sửa mật khẩu chỉ gửi cặp mật khẩu khi nhập mới và giữ nguyên khoảng trắng', () => {
  const user = { ...admin, so_dien_thoai: null }
  const data = formData({ ...admin, mat_khau: ' abcdef ', mat_khau_confirmation: '' })
  assert.ok(readAdminUserForm(data, user).errors.mat_khau_confirmation)
  data.set('mat_khau_confirmation', ' abcdef ')
  assert.deepEqual(readAdminUserForm(data, user).payload, { mat_khau: ' abcdef ', mat_khau_confirmation: ' abcdef ' })
})

// Gắn adapter trước khi Vite khởi tạo client để kiểm tra cả interceptor Sanctum.
const original = axios.defaults.adapter
let respond
axios.defaults.adapter = config => respond(config)
const { module: api } = await runnerImport('./src/features/admin-users/api.ts', { configFile: false })
axios.defaults.adapter = original
const root = '/api/v1/admin/users'
const cookie = '/sanctum/csrf-cookie'

test('Hai GET giữ meta, chuẩn hóa hồ sơ và mã hóa ID trên đường dẫn', async () => {
  const meta = { page: 2, per_page: 12, total: 13, last_page: 2 }
  const calls = []
  respond = async config => {
    calls.push(config)
    const data = config.url === root ? { data: [customer], meta } : { data: { ...customer, ma_nguoi_dung: '1/2', so_dia_chi: 3 } }
    return { config, data, status: 200, headers: {} }
  }
  const list = await api.fetchAdminUsers({ trang_thai: 'locked', page: 2 })
  assert.deepEqual(list, { items: [normalizeAdminUserItem(customer)], meta })
  assert.equal((await api.fetchAdminUserDetail('1/2')).so_dia_chi, 3)
  assert.deepEqual(calls.map(c => [c.method, c.url]), [['get', root], ['get', root + '/1%2F2']])
  assert.deepEqual(calls[0].params, { page: 2, per_page: 12, trang_thai_hoat_dong: 0 })
  await assert.rejects(api.fetchAdminUserDetail('13'), /không khớp/)
})

test('A03-08 chỉ lấy đơn đúng chủ, chuẩn hóa trạng thái và giữ tổng chi tiêu do API cung cấp', () => {
  const order = { ma_don_hang: '1', ma_nguoi_dung: '13', trang_thai_don: 'da_giao', tong_tien: '720000' }
  const raw = { ...customer, don_hang_gan_day: [{ ...order, ma_nguoi_dung: '12' }, order] }
  const detail = normalizeAdminUserDetail({ data: { ...raw, tong_chi_tieu: '9000000' } })
  assert.equal(detail.don_hang_gan_day.length, 1)
  assert.equal(detail.don_hang_gan_day[0].trang_thai_don_hang, 'da_giao')
  assert.equal(detail.don_hang_gan_day[0].tong_thanh_toan, 720000)
  assert.equal(detail.tong_chi_tieu, 9000000)
  assert.equal(normalizeAdminUserDetail({ ...raw, tong_chi_tieu: 0 }).tong_chi_tieu, 0)
  assert.equal(normalizeAdminUserDetail(raw).tong_chi_tieu, null)
})

test('Tổng chi tiêu đọc đủ các trang đơn đã thanh toán, từ chối đơn sai chủ hoặc bị trùng', async () => {
  const order = { ma_nguoi_dung: '13', trang_thai_thanh_toan: 'da_thanh_toan', tong_tien: 300000 }
  const second = { ...order, ma_don_hang: '2' }
  respond = async config => {
    assert.equal(config.url, '/api/v1/admin/orders')
    const { page } = config.params
    assert.deepEqual(config.params, { ma_nguoi_dung: '13', trang_thai_thanh_toan: 'da_thanh_toan', page, per_page: 50 })
    const data = { current_page: page, last_page: 2, total: 2, data: [page === 1 ? { ...order, ma_don_hang: '1' } : second] }
    return { config, status: 200, data, headers: {} }
  }
  assert.equal(await api.fetchAdminUserSpending('13'), 600000)
  second.ma_nguoi_dung = '12'
  await assert.rejects(api.fetchAdminUserSpending('13'), /Không xác nhận/)
  second.ma_nguoi_dung = '13'
  second.ma_don_hang = '1'
  await assert.rejects(api.fetchAdminUserSpending('13'), /Không xác nhận/)
})

test('B02 chuẩn hóa lý do cho khóa, mở khóa và vô hiệu hóa, không gửi lý do trống', () => {
  assert.deepEqual(prepareAdminUserAction('lock', '  Tạm khóa  ').payload, {
    trang_thai_hoat_dong: false, ly_do: 'Tạm khóa',
  })
  assert.deepEqual(prepareAdminUserAction('unlock', '   ').payload, { trang_thai_hoat_dong: true })
  assert.deepEqual(prepareAdminUserAction('deactivate', ' Ngừng sử dụng ').payload, { ly_do: 'Ngừng sử dụng' })
  assert.deepEqual(prepareAdminUserAction('deactivate').payload, {})
  assert.equal(prepareAdminUserAction('lock', 'a'.repeat(255)).payload.ly_do.length, 255)
  assert.throws(() => prepareAdminUserAction('unlock', 'b'.repeat(256)), RangeError)
})

test('A03-06–08 đọc lại trạng thái sau PATCH và DELETE, giữ tài khoản và lịch sử đơn hàng', async () => {
  const order = { ma_don_hang: '100', tong_tien: 650000 }
  const profile = { ...customer, so_don_hang: 1, don_hang_gan_day: [order] }
  respond = async config => {
    const ok = data => ({ config, status: 200, data, headers: {} })
    if (config.url === cookie) return ok('')
    if (config.method === 'get') return ok({ data: profile })
    const body = JSON.parse(config.data)
    assert.equal(body.ly_do, 'Yêu cầu')
    if (config.method === 'delete') {
      assert.equal(config.url, root + '/13')
      assert.deepEqual(body, { ly_do: 'Yêu cầu' })
      profile.trang_thai_hoat_dong = false
      return ok({ message: 'Đã vô hiệu hóa' })
    }
    assert.equal(config.method, 'patch')
    assert.equal(config.url, root + '/13/status')
    profile.trang_thai_hoat_dong = body.trang_thai_hoat_dong
    return ok({ data: profile })
  }
  for (const action of ['lock', 'unlock', 'deactivate']) {
    await api.applyAdminUserAction('13', action, ' Yêu cầu ')
    const detail = await api.fetchAdminUserDetail('13')
    assert.equal(detail.trang_thai_hoat_dong, action === 'unlock')
    assert.equal(detail.don_hang_gan_day[0].ma_don_hang, '100')
  }
})

for (const status of [403, 422]) {
  test('B02 giữ lý do và mã tra cứu khi máy chủ từ chối bằng ' + status, async () => {
    const errors = { trang_thai_hoat_dong: [lastReason] }
    respond = async config => {
      if (config.url === cookie) return { config, status: 204, data: '', headers: {} }
      const data = { message: lastReason, errors, request_id: 'B02-' + status }
      throw new AxiosError('HTTP', undefined, config, null, { config, status, headers: {}, data })
    }
    for (const action of ['lock', 'deactivate']) {
      await assert.rejects(api.applyAdminUserAction('12', action, ''), {
        status, errors, requestId: 'B02-' + status, message: lastReason,
      })
    }
  })
}

test('Bốn API ghi lấy CSRF một lần mỗi lượt, thử lại đúng một lần sau 419 và giữ body', async () => {
  const path = root + '/1%2F2'
  const patch = { so_dien_thoai: null }
  const status = { trang_thai_hoat_dong: false, ly_do: 'Yêu cầu' }
  const reason = { ly_do: 'Ngừng sử dụng' }
  for (const [method, url, payload, write] of [
    ['post', root, account, () => api.createAdminUser(account)],
    ['patch', path, patch, () => api.updateAdminUser('1/2', patch)],
    ['patch', path + '/status', status, () => api.updateAdminUserStatus('1/2', status)],
    ['delete', path, reason, () => api.deactivateAdminUser('1/2', reason)],
  ]) {
    const calls = []
    respond = async config => {
      calls.push(config.url)
      if (config.url === cookie) return { config, status: 204, headers: {} }
      assert.equal(config.method, method)
      assert.deepEqual(JSON.parse(config.data), payload)
      if (calls.length === 2) {
        throw new AxiosError('CSRF', undefined, config, null, { config, status: 419, headers: {}, data: {} })
      }
      assert.equal(config.retryOnCsrfMismatch, false)
      return { config, status: 200, headers: {}, data: { data: customer } }
    }
    assert.deepEqual(await write(), method === 'delete' ? undefined : normalizeAdminUserItem(customer))
    assert.deepEqual(calls, [cookie, url, cookie, url])
  }
})

test('AbortSignal đã hủy ngăn cả sáu API gửi yêu cầu', async () => {
  const signal = AbortSignal.abort()
  respond = () => assert.fail('Không được gửi yêu cầu đã hủy')
  for (const request of [
    () => api.fetchAdminUsers({}, signal), () => api.fetchAdminUserDetail('12', signal),
    () => api.createAdminUser(account, signal), () => api.updateAdminUser('12', {}, signal),
    () => api.updateAdminUserStatus('12', { trang_thai_hoat_dong: true }, signal),
    () => api.deactivateAdminUser('12', undefined, signal),
  ]) await assert.rejects(request(), axios.isCancel)
})
