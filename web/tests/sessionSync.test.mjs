import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { setImmediate as flush } from 'node:timers/promises'
import { QueryClient } from '@tanstack/react-query'
import { AxiosError, isCancel } from 'axios'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { createServer } from 'vite'
import { createSessionSync } from '../src/features/auth/sessionSync.ts'

const vite = await createServer({
  configFile: false, envDir: false, appType: 'custom',
  optimizeDeps: { noDiscovery: true },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
})
after(() => vite.close())
const { createSessionManager } = await vite.ssrLoadModule('/src/features/auth/sessionManager.ts')
const { getMe, unlinkSocialProvider } = await vite.ssrLoadModule('/src/features/auth/api.ts')
const { http, getSessionEpoch } = await vite.ssrLoadModule('/src/lib/http.ts')
const customer = { ma_nguoi_dung: '42', vai_tro: 'user', trang_thai_hoat_dong: true }
const key = 'cnm_auth_sync'
globalThis.window = new EventTarget()
after(() => { delete globalThis.window })

function mockGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { configurable: true, value })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original)
    else delete globalThis[name]
  })
}

function storageEvent(value) {
  window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: JSON.stringify(value) }))
}

function setup(t, respond, fallback = true) {
  const client = new QueryClient()
  const messages = []
  const states = [{ status: 'unknown', user: null }]
  const redirects = []
  if (fallback) mockGlobal(t, 'BroadcastChannel', undefined)
  mockGlobal(t, 'localStorage', {
    setItem(name, value) {
      messages.push({ name, value: JSON.parse(value) })
    },
    removeItem(name) { messages.push({ removed: name }) },
  })
  const old = http.defaults.adapter
  http.defaults.adapter = async config => {
    const { status = 200, data = { data: customer } } = await respond(config)
    const response = { status, config, data, headers: {} }
    if (status >= 400) throw new AxiosError('HTTP error', undefined, config, null, response)
    return response
  }
  const manager = createSessionManager(client, {
    setSession: state => states.push(state),
    setFailure: failure => assert.equal(failure, null),
    setLoggingOut() {},
  })
  const stop = manager.start(false, () => redirects.push(states.at(-1).status))
  t.after(() => {
    stop()
    client.clear()
    http.defaults.adapter = old
  })
  return { client, manager, states, redirects, messages }
}

function expectMessage(messages, type) {
  const at = messages[0]?.value.at
  assert.ok(Number.isFinite(at))
  assert.deepEqual(messages, [{ name: key, value: { type, at } }, { removed: key }])
}

test('Tab A đăng xuất qua BroadcastChannel trong lúc /me của B đang chờ, 200 muộn không khôi phục hồ sơ', async t => {
  const gate = Promise.withResolvers()
  const started = Promise.withResolvers()
  const { manager, states, redirects, messages } = setup(t, config => {
    started.resolve(config)
    return gate.promise
  }, false)
  const other = createSessionSync(() => assert.fail('Không phát ngược lại tab gửi'))
  t.after(() => other.close())
  const read = manager.refreshMe()
  const { signal, url } = await started.promise
  assert.equal(url, '/api/v1/me')
  const aborted = new Promise(resolve => signal.addEventListener('abort', resolve, { once: true }))
  other.send('LOGOUT')
  await aborted
  gate.resolve({ data: { data: customer } })
  await read
  assert.deepEqual(states.map(s => s.status), ['unknown', 'checking', 'expired'])
  assert.equal(states.at(-1).user, null)
  assert.deepEqual(redirects, ['expired'])
  assert.deepEqual(messages, [])
})

for (const [type, status] of [['LOGOUT', 'expired'], ['LOCKED', 'locked']]) {
  test(type + ' qua storage hủy Axios, Query và xóa dữ liệu riêng kể cả khi đơn trả về muộn', async t => {
    const gate = Promise.withResolvers()
    const started = Promise.withResolvers()
    const { manager, client, states, redirects, messages } = setup(t, config => {
      if (config.url === '/api/v1/me') return {}
      started.resolve(config.signal)
      return gate.promise
    })
    await manager.refreshMe()
    assert.deepEqual(states.map(s => s.status), ['unknown', 'checking', 'authenticated'])
    for (const name of ['me', 'addresses', 'cart', 'cart-summary', 'orders', 'payments']) {
      client.setQueryData([name], customer)
    }
    client.setQueryData(['admin', 'users', 'list'], [customer])
    client.setQueryData(['admin', 'users', 'detail', '42'], customer)
    client.setQueryData(['products'], 'public')
    client.getMutationCache().build(client, { mutationKey: ['cart'] })
    const epoch = getSessionEpoch()
    const pending = http.get('/api/v1/me/addresses')
    const signal = await started.promise
    let querySignal
    const order = client.fetchQuery({
      queryKey: ['orders', 42],
      queryFn: ({ signal }) => {
        querySignal = signal
        return gate.promise
      },
    })
    storageEvent({ type, at: Date.now() })
    assert.ok(getSessionEpoch() > epoch)
    assert.ok(signal.aborted && querySignal.aborted)
    gate.resolve({ data: { data: customer } })
    await Promise.all([assert.rejects(pending, isCancel), assert.rejects(order)])
    assert.deepEqual(client.getQueriesData({}), [[['products'], 'public']])
    assert.equal(client.getMutationCache().getAll().length, 0)
    assert.equal(states.at(-1).status, status)
    assert.equal(states.at(-1).user, null)
    assert.deepEqual(redirects, [status])
    assert.deepEqual(messages, [])
  })
}

test('Bấm đăng xuất đổi thế hệ ngay trước POST, chỉ phát loại sự kiện và thời điểm', async t => {
  const gate = Promise.withResolvers()
  const calls = []
  const { manager, states, messages } = setup(t, config => {
    calls.push(config)
    return config.url === '/sanctum/csrf-cookie' ? {} : gate.promise
  })
  manager.setAuthenticatedUser(customer)
  messages.length = 0
  const read = manager.refreshMe()
  await flush()
  const epoch = getSessionEpoch()
  const logout = manager.logout()
  assert.ok(getSessionEpoch() > epoch)
  assert.equal(calls[0].signal.aborted, true)
  gate.resolve({})
  await Promise.all([read, logout])
  assert.deepEqual(calls.map(c => c.url), ['/api/v1/me', '/sanctum/csrf-cookie', '/api/v1/auth/logout'])
  assert.deepEqual(states.map(s => s.status), ['unknown', 'authenticated', 'expired'])
  expectMessage(messages, 'LOGOUT')
})

const requestId = '7a2b4af9-faca-4423-a67f-8824e5c313b0'
const expired = { message: 'Vui lòng đăng nhập.', code: 'CHUA_DANG_NHAP', errors: {}, request_id: requestId }
const locked = { message: 'Tài khoản đã bị khóa.', code: 'TAI_KHOAN_BI_KHOA', errors: {}, request_id: requestId }

for (const [status, data, reason, type] of [
  [401, expired, 'expired', 'EXPIRED'],
  [403, locked, 'locked', 'LOCKED'],
]) {
  test('H04 ' + data.code + ' xóa cache riêng, chỉ phát ' + type + ' và thời điểm qua storage', async t => {
    const { manager, client, states, messages, redirects } = setup(t, () => ({ status, data }))
    manager.setAuthenticatedUser(customer)
    messages.length = 0
    client.setQueryData(['admin', 'users', 'orders', '42', 1, 5], ['DH-1'])
    client.setQueryData(['cart'], ['A'])
    client.setQueryData(['products'], 'public')
    const epoch = getSessionEpoch()
    await assert.rejects(http.get('/api/v1/orders'), {
      status, code: data.code, message: data.message, errors: {}, requestId, sessionIssue: reason,
    })
    assert.ok(getSessionEpoch() > epoch)
    assert.deepEqual(client.getQueriesData({}), [[['products'], 'public']])
    assert.equal(states.at(-1).status, reason)
    assert.equal(states.at(-1).user, null)
    assert.equal(states.at(-1).requestId, requestId)
    assert.equal(states.at(-1).message, reason === 'locked' ? locked.message : undefined)
    assert.deepEqual(redirects, [reason])
    expectMessage(messages, type)
  })
}

test('H04 sau 403 khóa rồi mở lại, phiên cũ nhận 401 trên /me và /orders, không khôi phục hồ sơ', async t => {
  const calls = []
  const { manager, states, messages, redirects } = setup(t, config => {
    calls.push(config.url)
    return calls.length === 1 ? { status: 403, data: locked } : { status: 401, data: expired }
  })
  manager.setAuthenticatedUser(customer)
  messages.length = 0
  await assert.rejects(getMe(), { status: 403, code: locked.code, sessionIssue: 'locked', requestId })
  // BE đã mở khóa nhưng vẫn từ chối thông tin xác thực cũ.
  for (const url of ['/api/v1/me', '/api/v1/orders']) {
    await assert.rejects(http.get(url), { status: 401, code: expired.code, sessionIssue: 'expired', requestId })
    assert.equal(states.at(-1).user, null)
  }
  assert.deepEqual(calls, ['/api/v1/me', '/api/v1/me', '/api/v1/orders'])
  assert.deepEqual(redirects, ['locked'])
  expectMessage(messages, 'LOCKED')
})

test('H04 403 KHONG_CO_QUYEN ở /admin/users giữ phiên, không tự gọi /me hay xóa cache', async t => {
  const calls = []
  const data = { message: 'Bạn không có quyền thực hiện thao tác này.', code: 'KHONG_CO_QUYEN', errors: {}, request_id: requestId }
  const { manager, client, states, messages, redirects } = setup(t, config => {
    calls.push(config.url)
    return config.url === '/api/v1/me' ? {} : { status: 403, data }
  })
  manager.setAuthenticatedUser(customer)
  messages.length = 0
  client.setQueryData(['cart'], ['A'])
  const epoch = getSessionEpoch()
  await assert.rejects(http.get('/api/v1/admin/users'), {
    status: 403, code: data.code, message: data.message, errors: {}, requestId, sessionIssue: null,
  })
  await flush()
  assert.deepEqual(calls, ['/api/v1/admin/users'])
  assert.deepEqual(await getMe(), customer)
  assert.equal(states.length, 2)
  assert.deepEqual(states.at(-1), { status: 'authenticated', user: customer })
  assert.deepEqual(client.getQueryData(['cart']), ['A'])
  assert.equal(getSessionEpoch(), epoch)
  assert.deepEqual(redirects, [])
  assert.deepEqual(messages, [])
})

test('K02-05 hồ sơ chỉ khóa nút gỡ liên kết duy nhất khi chưa có mật khẩu', async () => {
  const { SocialConnectionsCard } = await vite.ssrLoadModule('/src/features/auth/SocialConnectionsCard.tsx')
  const { AuthContext } = await vite.ssrLoadModule('/src/features/auth/useAuth.ts')
  function render(co_mat_khau) {
    const user = { ...customer, co_mat_khau, nha_cung_cap_da_lien_ket: ['google'] }
    const card = h(AuthContext.Provider, { value: { user } }, h(SocialConnectionsCard))
    return renderToStaticMarkup(h(MemoryRouter, null, card))
  }
  const only = render(false)
  assert.match(only, /<button[^>]*disabled=""[^>]*>Gỡ liên kết<\/button>/)
  assert.match(only, /phương thức đăng nhập duy nhất/)
  const withPassword = render(true)
  assert.match(withPassword, /<button[^>]*>Gỡ liên kết<\/button>/)
  assert.doesNotMatch(withPassword, /disabled=""|phương thức đăng nhập duy nhất/)
})

test('K02-05 gỡ liên kết cuối trả 409 cùng mã tra cứu, /me vẫn giữ phiên và Google', async t => {
  const user = { ...customer, co_mat_khau: false, nha_cung_cap_da_lien_ket: ['google'] }
  const code = 'KHONG_THE_GO_PHUONG_THUC_CUOI'
  const message = 'Không thể gỡ phương thức đăng nhập cuối cùng.'
  const calls = []
  const { manager, states, messages, redirects } = setup(t, config => {
    calls.push([config.method, config.url])
    if (config.url === '/sanctum/csrf-cookie') return { status: 204, data: '' }
    if (config.url === '/api/v1/me') return { data: { data: user } }
    return { status: 409, data: { message, code, errors: {}, request_id: requestId } }
  })
  manager.setAuthenticatedUser(user)
  messages.length = 0
  const epoch = getSessionEpoch()
  await assert.rejects(unlinkSocialProvider('google'), {
    status: 409, code, message, errors: {}, requestId, sessionIssue: null,
  })
  assert.deepEqual(await getMe(), user)
  assert.deepEqual(calls, [
    ['get', '/sanctum/csrf-cookie'], ['delete', '/api/v1/me/social/google'], ['get', '/api/v1/me'],
  ])
  assert.deepEqual(states.at(-1), { status: 'authenticated', user })
  assert.equal(getSessionEpoch(), epoch)
  assert.deepEqual(messages, [])
  assert.deepEqual(redirects, [])
})

test('Đổi tài khoản ngay sau khi gọi Axios chặn yêu cầu cũ trước interceptor bất đồng bộ', async t => {
  const calls = []
  const { manager, states } = setup(t, config => {
    calls.push(config.url)
    return {}
  })
  manager.setAuthenticatedUser(customer)
  const pending = http.get('/api/v1/admin/users')
  const catalog = http.get('/api/v1/products')
  manager.setAuthenticatedUser({ ...customer, ma_nguoi_dung: '99' })
  await assert.rejects(pending, isCancel)
  await catalog
  assert.deepEqual(calls, ['/api/v1/products'])
  assert.equal(states.at(-1).user.ma_nguoi_dung, '99')
})

test('Khóa sau khi Axios nhận 200 nhưng trước khi /me cập nhật React vẫn giữ trạng thái locked', async t => {
  const { manager, states, redirects } = setup(t, () => ({}))
  const received = Promise.withResolvers()
  const gate = Promise.withResolvers()
  const interceptor = http.interceptors.response.use(async response => {
    received.resolve()
    await gate.promise
    return response
  })
  t.after(() => http.interceptors.response.eject(interceptor))
  const pending = manager.refreshMe()
  await received.promise
  storageEvent({ type: 'LOCKED', at: Date.now() })
  gate.resolve()
  await pending
  assert.deepEqual(states.map(s => s.status), ['unknown', 'checking', 'locked'])
  assert.equal(states.at(-1).user, null)
  assert.deepEqual(redirects, ['locked'])
})

test('401 trả muộn từ đơn hàng cũ không đăng xuất tài khoản mới', async t => {
  const gate = Promise.withResolvers()
  const { manager, states, messages, redirects } = setup(t, () => gate.promise)
  manager.setAuthenticatedUser(customer)
  const previous = http.get('/api/v1/orders/42')
  await flush()
  manager.setAuthenticatedUser({ ...customer, ma_nguoi_dung: '99' })
  messages.length = 0
  gate.resolve({ status: 401 })
  await assert.rejects(previous, isCancel)
  assert.equal(states.at(-1).user.ma_nguoi_dung, '99')
  assert.deepEqual(redirects, [])
  assert.deepEqual(messages, [])
})

test('Đổi chủ A sang B lúc đang đặt hàng hủy yêu cầu chờ, xóa sạch cache của A và không ghi đè phiên B', async t => {
  const gate = Promise.withResolvers()
  const started = Promise.withResolvers()
  const accountB = { ...customer, ma_nguoi_dung: '99', ho_ten: 'Khách B' }
  const { manager, client, states, messages } = setup(t, config => {
    if (config.url === '/sanctum/csrf-cookie') return {}
    if (config.url === '/api/v1/me') return { data: { data: accountB } }
    if (config.url === '/api/v1/orders') {
      started.resolve(config.signal)
      return gate.promise
    }
    return {}
  })

  manager.setAuthenticatedUser(customer)
  for (const [keyName, value] of [
    ['cart', { owner: '42', items: ['DH01-DEN-M-275'] }],
    ['cart-summary', { owner: '42', total: 6400000 }],
    ['orders', { owner: '42', list: ['DON-A'] }],
    ['addresses', { owner: '42', list: ['Quận 1'] }],
    ['payments', { owner: '42', list: ['PAY-A'] }],
  ]) {
    client.setQueryData([keyName], value)
  }
  client.setQueryData(['products'], 'public')
  messages.length = 0

  const orderPost = http.post('/api/v1/orders', { ma_dia_chi: 'A-1' })
  const requestSignal = await started.promise
  let querySignal
  const orderQuery = client.fetchQuery({
    queryKey: ['orders', 'checkout-A'],
    queryFn: ({ signal }) => {
      querySignal = signal
      return gate.promise
    },
  })

  const rejectedPost = assert.rejects(orderPost, isCancel)
  const rejectedQuery = assert.rejects(orderQuery)

  const epoch = getSessionEpoch()
  storageEvent({ type: 'SESSION_UPDATED', at: Date.now() })
  assert.ok(getSessionEpoch() > epoch)
  assert.ok(requestSignal.aborted && querySignal.aborted)
  assert.deepEqual(client.getQueriesData({}), [[['products'], 'public']])

  await flush()
  assert.equal(states.at(-1).status, 'authenticated')
  assert.equal(states.at(-1).user.ma_nguoi_dung, '99')
  client.setQueryData(['cart'], { owner: '99', items: [] })

  gate.resolve({ data: { data: { ma_don_hang: 'DON-A-MUON' } } })
  await Promise.all([rejectedPost, rejectedQuery])

  assert.equal(states.at(-1).status, 'authenticated')
  assert.equal(states.at(-1).user.ma_nguoi_dung, '99')
  assert.deepEqual(client.getQueryData(['cart']), { owner: '99', items: [] })
  assert.equal(client.getQueryData(['cart-summary']), undefined)
  assert.equal(client.getQueryData(['orders']), undefined)
  assert.equal(client.getQueryData(['addresses']), undefined)
  assert.equal(client.getQueryData(['payments']), undefined)
  assert.equal(client.getQueryData(['products']), 'public')
  assert.deepEqual(messages, [])
})
