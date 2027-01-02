import assert from 'node:assert/strict'
import { once } from 'node:events'
import { after, test } from 'node:test'
import { setImmediate as flush } from 'node:timers/promises'
import { QueryClient } from '@tanstack/react-query'
import { AxiosError, isCancel } from 'axios'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { createServer } from 'vite'
import { createSessionSync } from '../src/features/auth/sessionSync.ts'
import { paymentKey, pendingOrderKey, reconcileKey } from '../src/features/auth/privateStorage.ts'

function createTabServer() {
  return createServer({
    configFile: false, envDir: false, appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
  })
}

const vite = await createTabServer()
after(() => vite.close())
const { createSessionManager } = await vite.ssrLoadModule('/src/features/auth/sessionManager.ts')
const { RequireAuth, RequireAdmin } = await vite.ssrLoadModule('/src/features/auth/RouteGuards.tsx')
const { AuthContext } = await vite.ssrLoadModule('/src/features/auth/useAuth.ts')
const { getMe, unlinkSocialProvider } = await vite.ssrLoadModule('/src/features/auth/api.ts')
const { http, ApiError, getSessionEpoch } = await vite.ssrLoadModule('/src/lib/http.ts')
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

function mockStorage(t, area, messages) {
  const entries = new Map()
  mockGlobal(t, area, {
    get length() { return entries.size },
    key(index) { return [...entries.keys()][index] ?? null },
    getItem(name) { return entries.get(name) ?? null },
    setItem(name, value) {
      entries.set(name, value)
      // Ghi nhận cả lần ghi ngoài kênh đồng bộ, kể cả khi ứng dụng xóa ngay sau đó.
      if (area === 'localStorage' && name === key) messages.push({ name, value: JSON.parse(value) })
      else messages.push({ area, name, value })
    },
    removeItem(name) {
      entries.delete(name)
      if (name === key) messages.push({ removed: name })
    },
  })
  return entries
}

function setup(t, respond, fallback = true) {
  const messages = []
  if (fallback) mockGlobal(t, 'BroadcastChannel', undefined)
  const local = mockStorage(t, 'localStorage', messages)
  const session = mockStorage(t, 'sessionStorage', messages)
  return { ...startTab(t, respond, http, createSessionManager), messages, local, session }
}

function startTab(t, respond, http, createSessionManager) {
  const client = new QueryClient()
  const states = [{ status: 'unknown', user: null }]
  const redirects = []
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
  return { client, manager, states, redirects }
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

function renderPrivateRoute(session, guard = RequireAuth) {
  const value = { ...session, isCheckingSession: ['unknown', 'checking'].includes(session.status) }
  return renderToStaticMarkup(h(MemoryRouter, { initialEntries: ['/tai-khoan'] },
    h(AuthContext.Provider, { value }, h(guard, null, 'Hồ sơ riêng'))))
}

test('FE-MH-T1 Back chỉ vẽ hồ sơ khi phiên và tài khoản đều hợp lệ', () => {
  const valid = { status: 'authenticated', user: customer }
  assert.match(renderPrivateRoute(valid), /Hồ sơ riêng/)
  assert.doesNotMatch(renderPrivateRoute(valid, RequireAdmin), /Hồ sơ riêng/)
  for (const status of ['unknown', 'checking', 'guest', 'expired', 'locked']) {
    assert.doesNotMatch(renderPrivateRoute({ status, user: customer }), /Hồ sơ riêng/)
  }
  for (const user of [null, { ...customer, ma_nguoi_dung: ' ' }, { ...customer, trang_thai_hoat_dong: false }]) {
    assert.doesNotMatch(renderPrivateRoute({ ...valid, user }), /Hồ sơ riêng/)
  }
  assert.doesNotMatch(renderPrivateRoute({ ...valid, isLoggingOut: true }), /Hồ sơ riêng/)
})

test('FE-MH-T1 đăng xuất dọn ngay hồ sơ, đơn và bản nháp, Back không gửi lại POST', async t => {
  const gate = Promise.withResolvers()
  const calls = []
  const { manager, states, client, session, local, messages } = setup(t, ({ method, url }) => {
    calls.push([method, url])
    if (url === '/sanctum/csrf-cookie') return { status: 204 }
    return gate.promise
  })
  session.set('velo7.pending-order.42', 'intent-A')
  session.set('velo7.pending-order.420', 'intent-B')
  manager.setAuthenticatedUser(customer)
  assert.deepEqual([...session], [['velo7.pending-order.42', 'intent-A']])
  messages.length = 0
  session.set(reconcileKey('DH1'), 'draft')
  session.set('cnm_oauth_link_provider', 'google')
  local.set(paymentKey('DH1'), 'private')
  local.set('velo7-theme', 'dark')
  client.setQueryData(['me'], customer)
  client.setQueryData(['admin', 'users', 'orders', '42', 2, 5], ['DH1'])
  client.setQueryData(['orders', '42'], ['DH1'])
  client.setQueryData(['products'], 'public')
  client.getMutationCache().build(client, { mutationKey: ['profile'] })
  const logout = manager.logout()
  await manager.logout()
  assert.equal(states.at(-1).user, null)
  assert.doesNotMatch(renderPrivateRoute(states.at(-1)), /Hồ sơ riêng/)
  assert.deepEqual(client.getQueriesData({}), [[['products'], 'public']])
  assert.equal(client.getMutationCache().getAll().length, 0)
  assert.deepEqual([...session], [])
  assert.deepEqual([...local], [['velo7-theme', 'dark']])
  gate.resolve({ status: 200 })
  await logout
  assert.equal(states.at(-1).status, 'expired')
  assert.doesNotMatch(renderPrivateRoute(states.at(-1)), /Hồ sơ riêng/)
  await manager.logout()
  assert.deepEqual(calls, [['get', '/sanctum/csrf-cookie'], ['post', '/api/v1/auth/logout']])
  expectMessage(messages, 'LOGOUT')
})

test('FE-MH-T1 trang lưu trong bộ nhớ Back/Forward ẩn hồ sơ trước khi kiểm tra lại /me', async t => {
  const calls = []
  const { manager, states, client } = setup(t, ({ method, url }) => {
    calls.push([method, url])
    return { status: 401 }
  })
  manager.setAuthenticatedUser(customer)
  client.setQueryData(['me'], customer)
  const epoch = getSessionEpoch()
  assert.ok(manager.suspendForHistory() > epoch)
  assert.equal(client.getQueryData(['me']), undefined)
  assert.deepEqual(states.at(-1), { status: 'checking', user: null })
  assert.doesNotMatch(renderPrivateRoute(states.at(-1)), /Hồ sơ riêng/)
  await manager.refreshMe()
  assert.deepEqual(states.at(-1), { status: 'guest', user: null })
  assert.deepEqual(calls, [['get', '/api/v1/me']])
})

const requestId = '7a2b4af9-faca-4423-a67f-8824e5c313b0'
const expired = { message: 'Vui lòng đăng nhập.', code: 'CHUA_DANG_NHAP', errors: {}, request_id: requestId }
const locked = { message: 'Tài khoản đã bị khóa.', code: 'TAI_KHOAN_BI_KHOA', errors: {}, request_id: requestId }

test('FE-MH-T1 POST đăng xuất nhận 401 vẫn kết thúc phiên và không tự thử lại', async t => {
  const calls = []
  const { manager, messages, states, redirects } = setup(t, ({ method, url }) => {
    calls.push([method, url])
    return url === '/sanctum/csrf-cookie' ? { status: 204 } : { status: 401, data: expired }
  })
  manager.setAuthenticatedUser(customer)
  messages.length = 0
  await manager.logout()
  assert.deepEqual(calls, [['get', '/sanctum/csrf-cookie'], ['post', '/api/v1/auth/logout']])
  assert.equal(states.at(-1).user, null)
  assert.deepEqual(redirects, ['expired'])
  expectMessage(messages, 'LOGOUT')
})

const sessionErrors = [
  [401, expired, 'expired', 'EXPIRED'],
  [403, locked, 'locked', 'LOCKED'],
]

for (const [status, data, reason, type] of sessionErrors) {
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

  test('H04 ' + data.code + ' hủy yêu cầu đang chờ và dọn hai kho lưu trữ', async t => {
    const gate = Promise.withResolvers()
    const started = Promise.withResolvers()
    const calls = []
    const { manager, states, messages, local, session } = setup(t, config => {
      calls.push(config.url)
      if (config.url === '/api/v1/me/addresses') {
        started.resolve(config.signal)
        return gate.promise
      }
      return { status, data }
    })
    manager.setAuthenticatedUser(customer)
    expectMessage(messages, 'SESSION_UPDATED')
    messages.length = 0
    const saved = JSON.stringify({ ownerUserId: customer.ma_nguoi_dung })
    local.set(paymentKey('DH1'), saved)
    local.set('theme', 'dark')
    session.set(pendingOrderKey, saved)
    session.set('velo7.pending-order.42', 'intent-A')
    session.set(reconcileKey('DH1'), saved)
    session.set('cnm_oauth_return', '/tai-khoan')
    session.set('public', 'keep')
    const epoch = getSessionEpoch()
    const pending = assert.rejects(http.get('/api/v1/me/addresses'), isCancel)
    const signal = await started.promise
    await assert.rejects(http.get('/api/v1/orders'), { status, code: data.code })
    assert.ok(signal.aborted)
    assert.ok(getSessionEpoch() > epoch)
    gate.resolve({})
    await pending
    assert.deepEqual(calls, ['/api/v1/me/addresses', '/api/v1/orders'])
    assert.deepEqual([...local], [['theme', 'dark']])
    assert.deepEqual([...session], [['public', 'keep']])
    assert.equal(states.at(-1).status, reason)
    assert.equal(states.at(-1).user, null)
    expectMessage(messages, type)
  })
}

for (const [status, data, reason, type] of [[200, null, 'expired', 'LOGOUT'], ...sessionErrors]) {
  test('FE-MH-T4 tab A phát ' + type + ', /me trả 200 muộn không khôi phục tab B', { timeout: 5000 }, async t => {
    const gate = Promise.withResolvers()
    const started = Promise.withResolvers()
    const b = setup(t, config => {
      started.resolve(config)
      return gate.promise
    }, false)
    b.manager.setAuthenticatedUser(customer)

    // Mỗi tab có Axios, sessionEpoch và bộ quản lý riêng. Chỉ đồng bộ qua BroadcastChannel.
    const server = await createTabServer()
    t.after(() => server.close())
    const { http: httpA } = await server.ssrLoadModule('/src/lib/http.ts')
    const { createSessionManager: createManagerA } = await server.ssrLoadModule('/src/features/auth/sessionManager.ts')
    const callsA = []
    const a = startTab(t, ({ method, url }) => {
      callsA.push([method, url])
      if (url === '/api/v1/me') return {}
      if (url === '/sanctum/csrf-cookie') return { status: 204 }
      return { status, data }
    }, httpA, createManagerA)
    await a.manager.refreshMe()
    assert.equal(a.states.at(-1).status, 'authenticated')
    const pending = b.manager.refreshMe()
    const { method, url, signal } = await started.promise
    assert.deepEqual([method, url], ['get', '/api/v1/me'])
    const aborted = once(signal, 'abort')
    if (type === 'LOGOUT') {
      await a.manager.logout()
      assert.deepEqual(callsA.at(-1), ['post', '/api/v1/auth/logout'])
    } else {
      await assert.rejects(httpA.get('/api/v1/orders'), { status, code: data.code })
    }
    assert.equal(a.states.at(-1).status, reason)
    if (type === 'LOCKED') assert.equal(a.states.at(-1).message, locked.message)
    await aborted
    assert.equal(b.states.at(-1).status, reason)
    assert.equal(b.states.at(-1).silent, type === 'LOGOUT')
    gate.resolve({ status: 200, data: { data: customer } })
    await pending
    assert.deepEqual(b.states.map(s => s.status), ['unknown', 'authenticated', reason])
    assert.equal(b.states.at(-1).user, null)
    assert.deepEqual(b.redirects, [reason])
    assert.deepEqual(b.messages, [])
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

const deniedAction = { message: 'Không thể gỡ liên kết.', errors: {}, request_id: 'unlink-403' }
for (const { name, code, check, reason, type } of [
  { name: 'KHONG_CO_QUYEN giữ phiên, không gọi /me', code: 'KHONG_CO_QUYEN' },
  { name: 'thiếu mã, /me 200 giữ phiên và trả lỗi gốc', check: { status: 200 } },
  { name: 'mã lạ, /me 200 giữ phiên và trả lỗi gốc', code: 'MA_LA', check: { status: 200 } },
  { name: 'thiếu mã, /me 403 thiếu mã dừng sau một lần', check: { status: 403, data: {} } },
  { name: 'thiếu mã, /me 401 phát EXPIRED', check: { status: 401, data: expired }, reason: 'expired', type: 'EXPIRED' },
  { name: 'thiếu mã, /me 403 khóa phát LOCKED', check: { status: 403, data: locked }, reason: 'locked', type: 'LOCKED' },
]) {
  test('H04 gỡ Google gặp 403 ' + name, { timeout: 3000 }, async t => {
    const calls = []
    const { manager, client, states, messages, redirects } = setup(t, ({ method, url }) => {
      calls.push([method, url])
      if (url === '/sanctum/csrf-cookie') return { status: 204 }
      if (url === '/api/v1/me') return check ?? { status: 200 }
      return { status: 403, data: { ...deniedAction, code } }
    })
    const profile = { ...customer, nha_cung_cap_da_lien_ket: ['google'] }
    manager.setAuthenticatedUser(profile)
    messages.length = 0
    client.setQueryData(['cart'], ['A'])
    const epoch = getSessionEpoch()
    const action = unlinkSocialProvider('google')
    if (reason) {
      // Khi /me thu hồi phiên, Axios hủy thao tác thuộc phiên cũ.
      await assert.rejects(action, isCancel)
      assert.ok(getSessionEpoch() > epoch)
      assert.equal(client.getQueryData(['cart']), undefined)
      assert.equal(states.at(-1).status, reason)
      assert.equal(states.at(-1).user, null)
      assert.equal(states.at(-1).requestId, requestId)
      if (reason === 'locked') assert.equal(states.at(-1).message, locked.message)
      assert.deepEqual(redirects, [reason])
      expectMessage(messages, type)
    } else {
      await assert.rejects(action, error => {
        assert.ok(error instanceof ApiError)
        assert.equal(error.status, 403)
        assert.equal(error.code, code ?? null)
        assert.equal(error.message, deniedAction.message)
        assert.equal(error.requestId, deniedAction.request_id)
        return true
      })
      assert.equal(getSessionEpoch(), epoch)
      assert.equal(states.length, 2)
      assert.equal(states.at(-1).user, profile)
      assert.deepEqual(client.getQueryData(['cart']), ['A'])
      assert.deepEqual(redirects, [])
      assert.deepEqual(messages, [])
    }
    const expected = [['get', '/sanctum/csrf-cookie'], ['delete', '/api/v1/me/social/google']]
    if (check) expected.push(['get', '/api/v1/me'])
    assert.deepEqual(calls, expected)
  })
}

test('H04 hai thao tác gặp 403 thiếu mã cùng chờ một GET /me', async t => {
  const gate = Promise.withResolvers()
  const calls = []
  const { manager, states, messages } = setup(t, ({ method, url }) => {
    calls.push([method, url])
    if (url === '/api/v1/me') return gate.promise
    return { status: 403, data: { request_id: url } }
  })
  manager.setAuthenticatedUser(customer)
  messages.length = 0
  const paths = ['/api/v1/orders', '/api/v1/me/addresses']
  let completed = 0
  const actions = paths.map(url => assert.rejects(http.get(url), { status: 403, requestId: url })
    .then(() => { completed++ }))
  await flush()
  assert.equal(completed, 0)
  gate.resolve({ status: 200 })
  await Promise.all(actions)
  assert.deepEqual(calls, [...paths.map(url => ['get', url]), ['get', '/api/v1/me']])
  assert.equal(states.at(-1).user, customer)
  assert.deepEqual(messages, [])
})

test('K02-05 hồ sơ chỉ khóa nút gỡ liên kết duy nhất khi chưa có mật khẩu', async () => {
  const { SocialConnectionsCard } = await vite.ssrLoadModule('/src/features/auth/SocialConnectionsCard.tsx')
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
