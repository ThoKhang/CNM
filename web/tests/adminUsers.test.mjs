import assert from 'node:assert/strict'
import { test } from 'node:test'
import { setImmediate as flush, setTimeout as delay } from 'node:timers/promises'
import { QueryClient, QueryClientProvider, QueryObserver } from '@tanstack/react-query'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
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
const { module: { orderHistory } } = await runnerImport('./src/features/admin-users/orderHistory.ts', { configFile: false })
axios.defaults.adapter = original
const { module: { AdminUserDetailModal } } = await runnerImport('./src/features/admin-users/AdminUserDetailModal.tsx', { configFile: false })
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

const orderPath = root + '/13/orders'
const orders = Array.from({ length: 6 }, (_, index) => ({
  ma_don_hang: String(6 - index), ma_hien_thi_don_hang: 'DH-' + (6 - index), ma_nguoi_dung: '13',
  trang_thai_don_hang: 'da_giao', trang_thai_thanh_toan: 'da_thanh_toan',
  tam_tinh: 700000, phi_van_chuyen: 20000, tong_tien: 720000, don_vi_tien_te: 'VND',
  ngay_dat: '2026-12-30T03:00:00Z', han_thanh_toan: '2026-12-30T03:15:00Z',
}))

function orderProfile(id, count) {
  const rows = Array.from({ length: count }, (_, i) => ({
    ...orders[0], ma_nguoi_dung: id, ma_don_hang: String(count - i), ma_hien_thi_don_hang: 'DH-' + id + '-' + (count - i),
  }))
  const detail = normalizeAdminUserDetail({
    ...customer, ma_nguoi_dung: id, so_don_hang: count, tong_chi_tieu: count * 720000,
    don_hang_gan_day: rows.slice(0, 5),
  })
  return { detail, rows }
}

function renderDetail(client, user) {
  return renderToStaticMarkup(h(QueryClientProvider, { client }, h(AdminUserDetailModal, {
    detail: { data: user }, guard: item => evaluateAdminUserGuard(item, admin.ma_nguoi_dung, 2),
  })))
}

for (const count of [0, 5, 6, 7]) {
  test('A03-08 tóm tắt và phân trang đúng với ' + count + ' đơn', async t => {
    const client = new QueryClient()
    t.after(() => client.clear())
    const { detail, rows } = orderProfile('13', count)
    const html = renderDetail(client, detail)
    assert.equal(html.includes('Tài khoản chưa phát sinh đơn hàng.'), count === 0)
    assert.equal(html.includes('Xem thêm đơn hàng'), count > 5)
    assert.equal((html.match(/DH-13-/g) ?? []).length, Math.min(5, count))
    assert.equal(orderHistory(detail).page, 1)
    if (count <= 5) {
      assert.equal(orderHistory(detail, { userId: '13', page: 2 }).expanded, false)
      assert.doesNotMatch(html, /Trang sau/)
      return
    }
    respond = async config => {
      const { page, per_page } = config.params
      assert.equal(config.url, orderPath)
      assert.equal(per_page, 5)
      const data = rows.slice((page - 1) * 5, page * 5)
      return { config, status: 200, headers: {}, data: { data, meta: { page, per_page, total: count, last_page: 2 } } }
    }
    for (const page of [1, 2, 1]) {
      const view = orderHistory(detail, { userId: '13', page })
      assert.ok(view.expanded)
      const result = await client.fetchQuery(view.options)
      assert.equal(result.meta.page, page)
      assert.equal(result.meta.last_page, 2)
      assert.deepEqual(result.items.map(item => item.ma_don_hang),
        rows.slice((page - 1) * 5, page * 5).map(row => row.ma_don_hang))
    }
  })
}

for (const count of [0, 5, 7]) {
  test('A03-08 chuyển từ trang 2 của A sang B có ' + count + ' đơn, bỏ phản hồi muộn của A', async t => {
    const client = new QueryClient()
    const a = orderProfile('13', 7)
    const b = orderProfile('14', count)
    a.detail.tong_chi_tieu = 9876543
    assert.match(renderDetail(client, a.detail), /9\.876\.543/)
    const selection = { userId: '13', page: 2 }
    const previous = orderHistory(a.detail, selection)
    const next = orderHistory(b.detail, selection)
    const gate = Promise.withResolvers()
    const started = Promise.withResolvers()
    let refreshing = false
    respond = async config => {
      if (refreshing) {
        started.resolve(config.signal)
        await gate.promise
      }
      const meta = { page: 2, per_page: 5, total: 7, last_page: 2 }
      return { config, status: 200, headers: {}, data: { data: a.rows.slice(5), meta } }
    }
    await client.fetchQuery(previous.options)
    refreshing = true
    const observer = new QueryObserver(client, previous.options)
    const unsubscribe = observer.subscribe(() => {})
    t.after(() => { unsubscribe(); client.clear() })
    const signal = await started.promise
    assert.equal(observer.getCurrentResult().data.meta.page, 2)
    assert.equal(signal.aborted, false)
    observer.setOptions(next.options)
    assert.ok(signal.aborted)
    assert.equal(next.page, 1)
    assert.equal(next.expanded, false)
    assert.equal(next.hasMore, count > 5)
    assert.equal(observer.getCurrentResult().data, undefined)
    assert.equal(observer.getCurrentResult().error, null)
    gate.resolve()
    await flush()
    await delay(0) // React Query dọn truy vấn hết người theo dõi ở lượt kế tiếp khi gcTime bằng 0.
    assert.equal(client.getQueryState(previous.options.queryKey), undefined)
    assert.equal(observer.getCurrentResult().data, undefined)
    const html = renderDetail(client, b.detail)
    assert.doesNotMatch(html, /DH-13-|Trang 2|9\.876\.543|role="alert"/)
    assert.equal((html.match(/DH-14-/g) ?? []).length, Math.min(count, 5))
  })
}

test('A03-08 hồ sơ có 6 đơn chỉ tóm tắt 5 đơn, lịch sử trả đủ hai trang theo thứ tự API', async () => {
  const calls = []
  respond = async config => {
    calls.push([config.method, config.url, config.params])
    if (config.url === root + '/13') {
      const data = { ...customer, so_don_hang: 6, don_hang_url: orderPath, don_hang_gan_day: orders.slice(0, 5) }
      return { config, status: 200, headers: {}, data: { data } }
    }
    const { page } = config.params
    const meta = { page, per_page: 5, total: 6, last_page: 2 }
    return { config, status: 200, headers: {}, data: { data: page === 1 ? orders.slice(0, 5) : orders.slice(5), meta } }
  }
  const detail = await api.fetchAdminUserDetail('13')
  assert.equal(detail.so_don_hang, 6)
  assert.equal(detail.don_hang_url, orderPath)
  assert.equal(detail.don_hang_gan_day.length, 5)
  const first = await api.fetchAdminUserOrders(detail, 1, 5)
  const last = await api.fetchAdminUserOrders(detail, 2, 5)
  assert.deepEqual(calls, [
    ['get', root + '/13', undefined],
    ['get', orderPath, { page: 1, per_page: 5 }],
    ['get', orderPath, { page: 2, per_page: 5 }],
  ])
  assert.deepEqual(first.meta, { page: 1, per_page: 5, total: 6, last_page: 2 })
  assert.deepEqual(last.meta, { page: 2, per_page: 5, total: 6, last_page: 2 })
  assert.deepEqual(first.items, detail.don_hang_gan_day)
  assert.deepEqual([...first.items, ...last.items].map(item => item.ma_don_hang), ['6', '5', '4', '3', '2', '1'])
  assert.deepEqual(last.items, [{
    ma_don_hang: '1', ma_hien_thi: 'DH-1', trang_thai_don_hang: 'da_giao',
    trang_thai_thanh_toan: 'da_thanh_toan', tong_thanh_toan: 720000, ngay_tao: orders[5].ngay_dat,
  }])
})

test('A03-08 lịch sử rỗng có một trang, hồ sơ cũ thiếu URL vẫn gọi đúng tài khoản', async () => {
  const meta = { page: 1, per_page: 12, total: 0, last_page: 1 }
  respond = async config => {
    assert.equal(config.url, orderPath)
    assert.deepEqual(config.params, { page: 1, per_page: 12 })
    return { config, status: 200, headers: {}, data: { data: [], meta } }
  }
  assert.deepEqual(await api.fetchAdminUserOrders(customer, 1, 12), { items: [], meta })
})

test('A03-08 từ chối đường dẫn sai trước khi gửi, không nhận đơn khác chủ hoặc sai phân trang', async () => {
  respond = () => assert.fail('Không được gửi yêu cầu đến URL khác')
  for (const don_hang_url of [root + '/12/orders', 'https://example.test' + orderPath]) {
    await assert.rejects(api.fetchAdminUserOrders({ ...customer, don_hang_url }, 1, 5), /không khớp/)
  }
  const meta = { page: 1, per_page: 5, total: 1, last_page: 1 }
  for (const data of [
    { data: [{ ...orders[0], ma_nguoi_dung: '12' }], meta },
    { data: [orders[0]], meta: { ...meta, page: 2 } },
    { data: [orders[0]], meta: { ...meta, per_page: 12 } },
    { data: [orders[0]], meta: { ...meta, total: -1 } },
    { data: [orders[0]], meta: { ...meta, last_page: 2 } },
  ]) {
    respond = async config => ({ config, status: 200, headers: {}, data })
    await assert.rejects(api.fetchAdminUserOrders(customer, 1, 5), /Không xác nhận được lịch sử/)
  }
})

test('A03-08 giữ mã tra cứu và lỗi theo trường khi tải lịch sử gặp 404 hoặc 422', async () => {
  const requestId = '164100d4-386e-4b66-9900-6ad849189a89'
  for (const [status, code, message, errors, perPage] of [
    [404, 'KHONG_TIM_THAY', 'Không tìm thấy tài nguyên.', {}, 5],
    [422, 'DU_LIEU_KHONG_HOP_LE', 'Dữ liệu không hợp lệ.', { per_page: ['Tối đa 50 đơn mỗi trang.'] }, 51],
  ]) {
    respond = async config => {
      assert.equal(config.url, orderPath)
      assert.deepEqual(config.params, { page: 1, per_page: perPage })
      const data = { message, code, errors, request_id: requestId }
      throw new AxiosError('HTTP', undefined, config, null, { config, status, data, headers: { 'X-Request-Id': requestId } })
    }
    await assert.rejects(api.fetchAdminUserOrders(customer, 1, perPage), { status, message, code, errors, requestId })
  }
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

test('AbortSignal đã hủy ngăn gửi yêu cầu quản trị tài khoản và lịch sử đơn', async () => {
  const signal = AbortSignal.abort()
  respond = () => assert.fail('Không được gửi yêu cầu đã hủy')
  for (const request of [
    () => api.fetchAdminUsers({}, signal), () => api.fetchAdminUserDetail('12', signal),
    () => api.fetchAdminUserOrders(customer, 1, 5, signal),
    () => api.createAdminUser(account, signal), () => api.updateAdminUser('12', {}, signal),
    () => api.updateAdminUserStatus('12', { trang_thai_hoat_dong: true }, signal),
    () => api.deactivateAdminUser('12', undefined, signal),
  ]) await assert.rejects(request(), axios.isCancel)
})
