import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AxiosError, isAxiosError, isCancel } from 'axios'
import { runnerImport } from 'vite'

const { module: { http, ApiError, setUnauthorizedHandler, onSessionError, abortSessionRequests } } =
  await runnerImport('./src/lib/http.ts', { configFile: false })

const cookie = '/sanctum/csrf-cookie'
function simulate(t, respond) {
  const previous = http.defaults.adapter
  const calls = []
  http.defaults.adapter = async config => {
    calls.push(config.url)
    const { status, data = {}, headers = {} } = respond(config)
    const response = { config, status, data, headers }
    if (status >= 400) throw new AxiosError('HTTP error', undefined, config, null, response)
    return response
  }
  t.after(() => { http.defaults.adapter = previous })
  return calls
}

test('Đổi phiên trong khi tải trang chủ giữ GET công khai và hủy truy vấn chat', async t => {
  simulate(t, () => {
    abortSessionRequests()
    return { status: 200 }
  })
  assert.equal((await http.get('/api/v1/home')).status, 200)
  await assert.rejects(http.get('/api/v1/chat/sessions'), { isCanceled: true })
  await assert.rejects(http.get('/api/v1/home/private'), { isCanceled: true })
})

test('419 chỉ thử lại một lần khi bật cờ, mỗi lượt lấy cookie mới', async t => {
  const calls = simulate(t, ({ url }) => ({ status: url === cookie ? 204 : 419 }))
  const path = '/api/v1/me/password'
  await assert.rejects(http.patch(path, {}, { retryOnCsrfMismatch: true }), { status: 419 })
  assert.deepEqual(calls, [cookie, path, cookie, path])
  calls.length = 0
  await assert.rejects(http.post('/api/v1/orders'), { status: 419 })
  await assert.rejects(http.delete(path), { status: 419 })
  await assert.rejects(http.get(path, { retryOnCsrfMismatch: true }), { status: 419 })
  assert.deepEqual(calls, [cookie, '/api/v1/orders', cookie, path, path])
})

test('Hủy lúc lấy cookie ngăn POST và giữ dấu hiệu hủy của Axios', async t => {
  const controller = new AbortController()
  const calls = simulate(t, () => {
    controller.abort()
    return { status: 204 }
  })
  await assert.rejects(http.post('/orders', {}, { signal: controller.signal }), error =>
    error instanceof ApiError && isCancel(error) && error.isCanceled && error.status === 0)
  assert.deepEqual(calls, [cookie])
})

test('Callback chỉ nhận lỗi phiên, không báo hai lần khi GET cookie lỗi', async t => {
  const events = []
  const clear = setUnauthorizedHandler(error => events.push(error.status))
  t.after(clear)
  simulate(t, ({ url }) => ({
    status: url === cookie ? 401 : 403,
    data: { code: url === '/locked' ? 'TAI_KHOAN_BI_KHOA' : 'KHONG_CO_QUYEN' },
  }))
  await assert.rejects(http.post('/orders'), { status: 401 })
  await assert.rejects(http.get('/api/v1/admin/payments'), { status: 403 })
  await assert.rejects(http.get('/locked'), { status: 403 })
  await assert.rejects(http.get('/api/v1/me'), { status: 403 })
  clear()
  await assert.rejects(http.get('/locked'), { status: 403 })
  assert.deepEqual(events, [401, 403])
})

test('H04 mã nghiệp vụ quyết định phiên khi nội dung thông báo 403 mâu thuẫn', async t => {
  const requestId = '6151bdf1-1afd-499a-8a62-ad0d3c7d70d3'
  const forbidden = 'Bạn không có quyền thực hiện thao tác này.'
  const events = []
  t.after(setUnauthorizedHandler(error => events.push(error.sessionIssue)))
  simulate(t, ({ url }) => {
    const issue = url === '/api/v1/admin/users'
      ? { code: 'KHONG_CO_QUYEN', message: 'Tài khoản đã bị khóa.' }
      : { code: 'TAI_KHOAN_BI_KHOA', message: forbidden }
    return { status: 403, data: { ...issue, errors: {}, request_id: requestId } }
  })
  await assert.rejects(http.get('/api/v1/admin/users'), {
    status: 403, code: 'KHONG_CO_QUYEN', message: forbidden, requestId, sessionIssue: null,
  })
  await assert.rejects(http.get('/api/v1/me'), {
    status: 403, code: 'TAI_KHOAN_BI_KHOA', message: ApiError.lockedMessage, requestId, sessionIssue: 'locked',
  })
  assert.deepEqual(events, ['locked'])
})

test('H04 chỉ 401 và 403 TAI_KHOAN_BI_KHOA báo kết thúc phiên', async t => {
  const handled = []
  const ended = []
  t.after(setUnauthorizedHandler(error => handled.push(error.sessionIssue)))
  t.after(onSessionError(error => ended.push(error.sessionIssue)))
  const cases = [
    [401, 'CHUA_DANG_NHAP', 'expired'],
    [403, 'TAI_KHOAN_BI_KHOA', 'locked'],
    [403, 'KHONG_CO_QUYEN', null],
    [403, undefined, 'check'],
    [403, '  ', 'check'],
    [403, 'TAI_KHOAN_BI_VO_HIEU_HOA', 'check'],
  ]
  let response
  simulate(t, () => response)
  for (const [status, code, issue] of cases) {
    response = { status, data: { code, message: 'Tài khoản đã bị khóa.', errors: {}, request_id: 'req-auth' } }
    await assert.rejects(http.get('/api/v1/admin/users'), error => {
      assert.ok(error instanceof ApiError)
      assert.equal(error.status, status)
      assert.equal(error.sessionIssue, issue)
      assert.equal(error.requestId, 'req-auth')
      if (issue !== 'locked') assert.doesNotMatch(error.message, /bị khóa/)
      return true
    })
  }
  assert.deepEqual(handled, ['expired', 'locked', 'check', 'check', 'check'])
  assert.deepEqual(ended, ['expired', 'locked'])
})

test('H04 GET /me trả 403 thiếu mã không tự kiểm lại, kể cả khi URL có tham số', async t => {
  const checks = []
  t.after(setUnauthorizedHandler(error => checks.push(error.response.config.url)))
  const calls = simulate(t, () => ({ status: 403 }))
  const paths = ['/api/v1/me', '/api/v1/me/?profile=1', '/api/v1/me/addresses']
  for (const path of paths) {
    await assert.rejects(http.get(path), { status: 403, sessionIssue: 'check' })
  }
  assert.deepEqual(calls, paths)
  assert.deepEqual(checks, ['/api/v1/me/addresses'])
})

test('Lỗi HTTP giữ thông tin hỗ trợ và tương thích với isAxiosError', async t => {
  const data = { code: 'VALIDATION', message: 'Email sai.', errors: { email: ['Sai định dạng'] }, request_id: 'body' }
  simulate(t, ({ url }) => ({
    status: Number(url), data: url === '422' ? data : {},
    headers: { 'X-Request-Id': 'header', 'Retry-After': '45' },
  }))
  await assert.rejects(http.get('422'), error => {
    assert.ok(error instanceof ApiError && isAxiosError(error))
    assert.equal(error.response.status, 422)
    assert.equal(error.message, data.message)
    assert.equal(error.code, data.code)
    assert.deepEqual(error.errors, data.errors)
    assert.equal(error.requestId, 'body')
    assert.equal(error.retryAfterSeconds, null)
    return true
  })
  await assert.rejects(http.get('429'), { status: 429, requestId: 'header', retryAfterSeconds: 45, code: null })
  const offline = new ApiError(new AxiosError('Network Error', 'ERR_NETWORK'))
  assert.equal(offline.status, 0)
  assert.equal(offline.isCanceled, false)
  assert.equal(offline.requestId, null)
})
