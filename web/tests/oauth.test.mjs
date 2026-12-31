import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runnerImport } from 'vite'

const { module: {
  evaluateSignInMethods, oauthMessage, oauthResult, redirectToSocialLink, socialLinkError,
  socialRedirectUrl, startOAuth, takeLinkProvider, takeOAuthTarget,
} } =
  await runnerImport('./src/features/auth/oauth.ts', { configFile: false })

test('FE-MH-3 có mật khẩu và một liên kết thì được gỡ', () => {
  const methods = evaluateSignInMethods({ co_mat_khau: true, nha_cung_cap_da_lien_ket: ['google'] })
  assert.equal(methods.hasPassword, true)
  assert.equal(methods.totalMethods, 2)
  assert.equal(methods.isLastSignInMethod('google'), false)
})

test('FE-MH-3 không có mật khẩu và có hai nhà cung cấp thì gỡ được một', () => {
  const methods = evaluateSignInMethods({ co_mat_khau: false, social_providers: ['facebook', 'google'] })
  assert.equal(methods.hasPassword, false)
  assert.equal(methods.totalMethods, 2)
  assert.equal(methods.isLastSignInMethod('facebook'), false)
  assert.equal(methods.isLastSignInMethod('google'), false)
})

test('FE-MH-3 chỉ chặn gỡ phương thức cuối cùng đang liên kết', () => {
  const methods = evaluateSignInMethods({
    co_mat_khau: false, tai_khoan_mang_xa_hoi: [{ nha_cung_cap: 'facebook' }, 'Facebook'],
  })
  assert.equal(methods.totalMethods, 1)
  assert.equal(methods.isLastSignInMethod('facebook'), true)
  assert.equal(methods.isLastSignInMethod('google'), false)
  assert.equal(evaluateSignInMethods({ co_mat_khau: false }).isLastSignInMethod('google'), false)
})

test('K02-05 ưu tiên danh sách liên kết từ /me khi dữ liệu cũ còn nhà cung cấp đã gỡ', () => {
  const user = {
    co_mat_khau: false, nha_cung_cap_da_lien_ket: ['google'],
    socialAccounts: [{ nha_cung_cap: 'google' }, { nha_cung_cap: 'facebook' }],
  }
  const only = evaluateSignInMethods(user)
  assert.deepEqual(only.linkedProviders, ['google'])
  assert.equal(only.isLastSignInMethod('google'), true)
  assert.equal(only.isLastSignInMethod('facebook'), false)
  const both = evaluateSignInMethods({ ...user, nha_cung_cap_da_lien_ket: ['google', 'facebook'] })
  assert.equal(both.isLastSignInMethod('google'), false)
  assert.equal(both.isLastSignInMethod('facebook'), false)
  const none = evaluateSignInMethods({ ...user, nha_cung_cap_da_lien_ket: [] })
  assert.deepEqual(none.linkedProviders, [])
  assert.equal(none.totalMethods, 0)
})

test('UserResource hợp nhất danh sách cũ, bỏ trùng và bỏ giá trị lạ, mặc định có mật khẩu', () => {
  const methods = evaluateSignInMethods({
    nha_cung_cap_da_lien_ket: [' GOOGLE ', 'unknown', null, {}],
    socialAccounts: [{ nha_cung_cap: 'google' }],
    social_providers: [{ provider: 'Facebook' }, { provider: false }],
    tai_khoan_mang_xa_hoi: [{ nha_cung_cap: 'FACEBOOK' }],
  })
  assert.deepEqual(methods.linkedProviders, ['google', 'facebook'])
  assert.equal(methods.totalMethods, 3)
  assert.equal(methods.hasPassword, true)
  assert.deepEqual(evaluateSignInMethods(null).linkedProviders, [])
  assert.deepEqual(evaluateSignInMethods({ socialAccounts: [{ nha_cung_cap: 'google' }] }).linkedProviders, ['google'])
})

test('K02-04 chỉ mở đúng điểm chuyển hướng của nhà cung cấp đã chọn', () => {
  const fallback = socialRedirectUrl('facebook')
  assert.equal(fallback.pathname + fallback.search, '/oauth/facebook/redirect?intent=link')
  assert.equal(socialRedirectUrl('google', '/oauth/google/redirect').origin, fallback.origin)
  for (const url of ['//other.test/oauth/google/redirect', 'javascript:alert(1)', '/oauth/facebook/redirect',
    'https://accounts.google.com.other.test/o/oauth2/v2/auth', 'https://www.facebook.com/dialog/oauth',
    'https://user@accounts.google.com/o/oauth2/v2/auth', '/other']) {
    assert.throws(() => socialRedirectUrl('google', url))
  }
})

test('K02-04 chỉ lưu đích và tên nhà cung cấp dùng một lần, không lưu URL OAuth', t => {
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
  redirectToSocialLink('google', 'https://accounts.google.com/o/oauth2/v2/auth?state=private')
  assert.equal(destinations[0].origin, 'https://accounts.google.com')
  assert.deepEqual([...values.values()].sort(), ['/tai-khoan', 'google'])
  assert.equal(takeOAuthTarget(), '/tai-khoan')
  assert.equal(takeLinkProvider(), 'google')
  assert.equal(values.size, 0)
  for (const code of ['tai_khoan_mxh_da_lien_ket_khac', 'da_lien_ket_tai_khoan_khac', 'email_da_ton_tai']) {
    assert.match(socialLinkError(code), /khác/)
  }
  assert.match(socialLinkError('xac_thuc_mxh_that_bai'), /hủy/)
})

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
  assert.equal(oauthResult({ pathname: '/tai-khoan/dia-chi', search: '?oauth_success=1' }), null)
  assert.equal(oauthResult({ pathname: '/tai-khoan', search: '?oauth_success=1' }).linking, true)
  assert.equal(oauthResult({ pathname: '/', search: '?oauth_linked=1' }).linking, true)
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
