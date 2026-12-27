import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const { module: { oauthMessage, oauthResult, startOAuth, takeOAuthTarget } } =
  await runnerImport('./src/features/auth/oauth.ts', { configFile: false })

test('FE-MH-T2: lỗi OAuth được ưu tiên và không hiển thị mã tùy ý từ URL', () => {
  for (const [code, expected] of [
    ['email_da_ton_tai', /đăng nhập bằng mật khẩu/],
    ['tai_khoan_bi_khoa', /liên hệ quản trị viên/],
    ['thieu_email_mxh', /cấp quyền email/],
    ['xac_thuc_mxh_that_bai', /đã bị hủy hoặc hết hạn/],
    ['chua_cau_hinh_oauth', /chưa được cấu hình/],
    ['unknown', /^Đăng nhập mạng xã hội không thành công\. Vui lòng thử lại\.$/],
  ]) {
    const result = oauthResult({ pathname: '/', search: '?oauth_success=1&oauth_error=' + code })
    assert.match(oauthMessage(result.error), expected)
  }
  assert.equal(oauthResult({ pathname: '/tai-khoan', search: '?oauth_success=1' }), null)
})

test('OAuth chỉ lưu đích nội bộ, dùng một lần và kiểm tra lại sau khi quay về', t => {
  const values = new Map()
  const destinations = []
  globalThis.window = { location: { origin: 'http://localhost:5173', assign: url => destinations.push(url) } }
  globalThis.sessionStorage = {
    setItem: (key, value) => values.set(key, value),
    getItem: key => values.get(key) ?? null,
    removeItem: key => values.delete(key),
  }
  t.after(() => {
    delete globalThis.window
    delete globalThis.sessionStorage
  })
  const path = '/san-pham/xe-road?sku=105&khung=M'
  const target = path + '&session_id=private&token=secret&code=private#token=discard'
  startOAuth('google', null, '?returnTo=' + encodeURIComponent(target))
  assert.equal(destinations[0].pathname, '/oauth/google/redirect')
  assert.deepEqual([...values.values()], [path])
  assert.equal(takeOAuthTarget(), path)
  assert.equal(takeOAuthTarget(), undefined)

  for (const invalid of ['//example.com', '/%2fexample.com', '/\\example.com', '/dang-nhap', '/mock-stripe/session']) {
    startOAuth('facebook', path, '')
    startOAuth('facebook', invalid, '')
    assert.equal(values.size, 0)
    values.set('cnm_oauth_return', invalid)
    assert.equal(takeOAuthTarget(), undefined)
  }
  assert.equal(destinations.at(-1).pathname, '/oauth/facebook/redirect')
})
