// Chạy sau npm run build. Dùng Chrome và playwright-core như check-product.cjs.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

const forbidden = 'Bạn không có quyền thực hiện thao tác này.'
const locked = 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.'
const expired = 'Phiên đã hết hạn. Vui lòng đăng nhập lại.'

async function expectLogin(page, origin, target) {
  await page.waitForURL(url => url.origin === origin && url.pathname === '/dang-nhap' &&
    url.searchParams.get('returnTo') === target)
  await page.locator('#dinh_danh').waitFor()
  assert.equal(await page.evaluate(() => history.state.usr?.from), target)
}

async function check(browser, origin, storage) {
  const context = await browser.newContext({ viewport: { width: storage ? 390 : 1280, height: 844 } })
  context.setDefaultTimeout(6000)
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  await context.addInitScript(fallback => {
    window.events = []
    if (fallback) {
      window.BroadcastChannel = undefined
      window.addEventListener('storage', e => {
        if (e.key === 'cnm_auth_sync' && e.newValue) window.events.push(JSON.parse(e.newValue))
      })
    } else {
      const observer = new BroadcastChannel('cnm_auth_sync')
      observer.onmessage = e => window.events.push(e.data)
    }
  }, storage)

  const a = await context.newPage()
  const b = await context.newPage()
  let role = 'guest'
  let addressError
  let slow = false
  const writes = []
  let meCalls = 0
  await context.route('**/sanctum/csrf-cookie', route => {
    writes.push('csrf')
    return route.fulfill({ status: 204 })
  })
  await context.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/v1/me') {
      assert.equal(route.request().method(), 'GET')
      meCalls++
      if (slow && route.request().frame().page() === b) return
      if (role === 'guest') return route.fulfill({ status: 401, json: {} })
      return route.fulfill({ json: { data: {
        ma_nguoi_dung: '42', vai_tro: role, trang_thai_hoat_dong: true,
      } } })
    }
    if (path === '/api/v1/me/addresses') {
      const { status, code, message } = addressError
      return route.fulfill({ status, json: { code, message, errors: {}, request_id: 'address-' + code } })
    }
    if (path === '/api/v1/auth/logout') {
      writes.push(route.request().method())
      role = 'guest'
      return route.fulfill({ json: {} })
    }
    return route.abort()
  })

  async function expectSync(type) {
    await b.waitForFunction(() => window.events.length > 0)
    const events = await b.evaluate(() => window.events)
    assert.equal(events.length, 1)
    assert.deepEqual(Object.keys(events[0]).sort(), ['at', 'type'])
    assert.equal(events[0].type, type)
    assert.ok(Number.isFinite(events[0].at))
    assert.equal(await b.evaluate(() => localStorage.getItem('cnm_auth_sync')), null)
  }

  try {
    const path = '/don-hang?sku=105&next=a%2Bb'
    await a.goto(origin + path)
    await expectLogin(a, origin, path)
    await a.goto(origin + '/admin/payments?sku=105')
    await expectLogin(a, origin, '/admin/payments?sku=105')
    role = 'user'
    await a.goto(origin + '/admin')
    await a.getByRole('heading', { name: /403/ }).waitFor()
    await a.getByRole('link', { name: 'Về trang chủ' }).click()
    await a.waitForURL(origin + '/')

    const addressPath = '/tai-khoan/dia-chi'
    for (const scenario of [
      { status: 403, code: 'KHONG_CO_QUYEN', message: forbidden },
      { status: 401, code: 'CHUA_DANG_NHAP', message: 'Vui lòng đăng nhập.', event: 'EXPIRED' },
      { status: 403, code: 'TAI_KHOAN_BI_KHOA', message: locked, event: 'LOCKED' },
    ]) {
      addressError = scenario
      await Promise.all([a, b].map(async page => {
        await page.goto(origin + '/tai-khoan')
        await page.getByRole('heading', { name: 'Hồ sơ cá nhân' }).waitFor()
      }))
      const before = meCalls
      await a.getByRole('link', { name: 'Địa chỉ giao hàng', exact: true }).click()
      if (!scenario.event) {
        await a.getByRole('alert').filter({ hasText: forbidden }).waitFor()
        assert.equal(a.url(), origin + addressPath)
        assert.equal(b.url(), origin + '/tai-khoan')
        assert.ok(await a.locator('.account-grid').getByRole('button', { name: 'Đăng xuất' }).isVisible())
        assert.deepEqual(await b.evaluate(() => window.events), [])
      } else {
        await Promise.all([expectLogin(a, origin, addressPath), expectLogin(b, origin, '/tai-khoan')])
        for (const page of [a, b]) {
          await page.getByText(scenario.event === 'LOCKED' ? locked : expired, { exact: true }).waitFor()
          assert.equal(await page.locator('.account-grid').count(), 0)
        }
        await a.getByText('Mã tra cứu: address-' + scenario.code).waitFor()
        await expectSync(scenario.event)
      }
      assert.equal(meCalls, before, scenario.code)
    }

    role = 'admin'
    await a.goto(origin + '/admin')
    await a.locator('.rail-bottom').waitFor({ state: 'attached' })
    const menu = a.getByRole('button', { name: 'Mở menu quản trị' })
    if (await menu.isVisible()) await menu.click()
    const logout = a.getByRole('button', { name: 'Đăng xuất' })
    await logout.waitFor()
    slow = true
    const pending = b.waitForRequest('**/api/v1/me')
    await b.goto(origin + path)
    await pending
    await b.getByText('Đang kiểm tra phiên…').waitFor()
    const aborted = b.waitForEvent('requestfailed', req => req.url().endsWith('/api/v1/me'))
    await logout.click()
    await Promise.all([expectLogin(a, origin, '/admin'), expectLogin(b, origin, path)])
    assert.match((await aborted).failure().errorText, /ABORTED/)
    assert.deepEqual(writes, ['csrf', 'POST'])
    await expectSync('LOGOUT')
    assert.deepEqual(errors, [])
    console.log(storage ? 'storage OK' : 'BroadcastChannel OK')
  } finally {
    await context.close()
  }
}

async function checkLogin(browser, origin) {
  const context = await browser.newContext()
  context.setDefaultTimeout(6000)
  const page = await context.newPage()
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  const profile = {
    ma_nguoi_dung: '42', ho_ten: 'Nguyễn Minh An', ten_dang_nhap: 'minhan',
    email: 'minhan@example.test', vai_tro: 'user', trang_thai_hoat_dong: true,
    nha_cung_cap_da_lien_ket: [], socialAccounts: [], so_dien_thoai: null,
    ngay_tao: null, ngay_cap_nhat: null, anh_dai_dien: null, thoi_gian_xac_thuc_email: null,
  }
  const calls = []
  let authenticated = false
  let status = 422
  const loginErrors = {
    401: { code: 'SAI_THONG_TIN_DANG_NHAP', message: 'Định danh hoặc mật khẩu không đúng.' },
    403: { code: 'TAI_KHOAN_BI_KHOA', message: locked },
    419: { code: 'CSRF_KHONG_HOP_LE', message: 'Phiên xác thực đã hết hạn.' },
    422: { code: 'DU_LIEU_KHONG_HOP_LE', errors: { dinh_danh: ['Lỗi định danh'], mat_khau: ['Lỗi mật khẩu'] } },
    429: { code: 'QUA_NHIEU_YEU_CAU', message: 'Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau.' },
  }
  let releaseLogin
  let releaseLogout
  const loginGate = new Promise(resolve => { releaseLogin = resolve })
  const logoutGate = new Promise(resolve => { releaseLogout = resolve })
  await context.route('**/sanctum/csrf-cookie', route => {
    calls.push('csrf')
    return route.fulfill({ status: 204 })
  })
  await context.route('**/api/v1/**', async route => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    if (path === '/api/v1/me') {
      assert.equal(req.method(), 'GET')
      calls.push('me')
      return authenticated ? route.fulfill({ json: { data: profile } }) : route.fulfill({ status: 401, json: {} })
    }
    if (path === '/api/v1/auth/login') {
      assert.equal(req.method(), 'POST')
      calls.push('login')
      assert.deepEqual(req.postDataJSON(), { dinh_danh: 'minhan', mat_khau: ' test ' })
      if (status !== 200) return route.fulfill({
        status, headers: { 'Retry-After': '2', 'Access-Control-Expose-Headers': 'Retry-After' },
        json: { request_id: 'test-' + status, errors: {}, ...loginErrors[status] },
      })
      await loginGate
      authenticated = true
      return route.fulfill({ json: { data: profile.vai_tro === 'admin' ? profile : { ma_nguoi_dung: '42' } } })
    }
    if (path === '/api/v1/auth/logout') {
      assert.equal(req.method(), 'POST')
      calls.push('logout')
      await logoutGate
      authenticated = false
      return route.fulfill({ json: {} })
    }
    return route.abort()
  })
  const fill = async () => {
    await page.getByLabel('Tên đăng nhập hoặc Email').fill(' minhan ')
    await page.getByLabel('Mật khẩu', { exact: true }).fill(' test ')
  }
  const submit = page.locator('button[type=submit]')
  try {
    await page.setViewportSize({ width: 320, height: 680 })
    await page.goto(origin + '/dang-nhap?reason=expired')
    await page.getByText(/Phiên đã hết hạn/).waitFor()
    await fill()
    await page.getByRole('button', { name: 'Hiện mật khẩu' }).click()
    assert.equal(await page.locator('#mat_khau').getAttribute('type'), 'text')
    for (const width of [320, 360, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 })
      for (status of [422, 401, 403, 419, 500, 503, 429]) {
        calls.length = 0
        await submit.click()
        if (status === 422) {
          await page.getByText('Lỗi định danh').waitFor()
          await page.getByText('Lỗi mật khẩu').waitFor()
        } else {
          const alert = page.locator('.login-form [role=alert]')
          await alert.getByText('Mã tra cứu: test-' + status, { exact: true }).waitFor()
          const message = loginErrors[status]?.message ?? {
            500: 'Máy chủ gặp sự cố.',
            503: 'Dịch vụ tạm thời không khả dụng.',
          }[status]
          assert.ok((await alert.innerText()).includes(message))
        }
        // Chỉ 419 được lấy lại CSRF và gửi lại đúng một lần.
        assert.deepEqual(calls, status === 419 ? ['csrf', 'login', 'csrf', 'login'] : ['csrf', 'login'])
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + 'px HTTP ' + status)
      }
      assert.ok(await submit.isDisabled())
      await page.getByRole('button', { name: 'Đăng nhập', exact: true }).waitFor()
      assert.ok(await submit.isEnabled())
    }

    await page.setViewportSize({ width: 1440, height: 900 })
    const target = '/don-hang?sku=105&size=M'
    await page.goto(origin + target)
    await expectLogin(page, origin, target)
    await fill()
    calls.length = 0
    status = 200
    await submit.dblclick()
    assert.ok(await submit.isDisabled())
    for (const provider of ['Google', 'Facebook']) {
      assert.ok(await page.getByRole('button', { name: 'Tiếp tục với ' + provider }).isDisabled())
    }
    releaseLogin()
    await page.waitForURL(origin + target)
    assert.deepEqual(calls, ['csrf', 'login', 'me'])
    const header = page.locator('.shop-header')
    assert.equal(await header.getByText('Quản trị').count(), 0)
    await header.getByText(profile.ho_ten).click()
    await page.waitForURL(origin + '/tai-khoan')
    const logout = header.getByRole('button', { name: 'Đăng xuất' })
    await logout.click()
    assert.ok(await page.getByRole('button', { name: 'Đang đăng xuất…' }).first().isDisabled())
    releaseLogout()
    await expectLogin(page, origin, '/tai-khoan')
    await page.goBack()
    await expectLogin(page, origin, target)
    assert.deepEqual(calls, ['csrf', 'login', 'me', 'csrf', 'logout'])
    assert.equal(await page.getByText(profile.ho_ten).count(), 0)

    await page.goto(origin + '/dang-nhap')
    await fill()
    await submit.click()
    await page.waitForURL(origin + '/')
    await page.goto(origin + '/dang-nhap?returnTo=' + encodeURIComponent('/san-pham/xe-road-01?sku=105'))
    await page.waitForURL(origin + '/san-pham/xe-road-01?sku=105')
    await header.getByRole('button', { name: 'Đăng xuất' }).click()
    await page.waitForURL(url => url.pathname === '/dang-nhap')

    profile.vai_tro = 'admin'
    await page.goto(origin + '/admin/dang-nhap')
    await fill()
    calls.length = 0
    await submit.click()
    await page.waitForURL(origin + '/admin')
    await page.locator('.rail-bottom').getByText(profile.ho_ten).waitFor()
    assert.deepEqual(calls, ['csrf', 'login', 'me'])
    await page.getByText('Xem cửa hàng').click()
    await header.getByRole('link', { name: 'Quản trị' }).click()
    await page.waitForURL(origin + '/admin')
    await page.goto(origin + '/dang-nhap?returnTo=//example.org')
    await page.waitForURL(origin + '/admin')
    assert.deepEqual(errors, [])
    console.log('Login, roles, Back OK')
  } finally {
    await context.close()
  }
}

async function checkSocialAndPassword(browser, origin) {
  const context = await browser.newContext()
  context.setDefaultTimeout(6000)
  const page = await context.newPage()
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  const profile = {
    ma_nguoi_dung: '7', ho_ten: 'Test OAuth', ten_dang_nhap: 'testoauth', email: 'oauth@example.test',
    vai_tro: 'user', trang_thai_hoat_dong: true, co_mat_khau: false, nha_cung_cap_da_lien_ket: ['google'],
  }
  let signedIn = false
  let callback = '/?oauth_success=1'
  let passwordStatus = 422
  const requests = []
  const payloads = []
  await page.route('**/api/v1/**', route => route.abort())
  await page.route('**/oauth/*/redirect', route => {
    requests.push(new URL(route.request().url()).pathname)
    signedIn = callback.includes('oauth_success')
    return route.fulfill({ status: 302, headers: { location: origin + callback } })
  })
  await page.route('**/api/v1/me', route => {
    requests.push('me')
    return signedIn ? route.fulfill({ json: { data: profile } }) : route.fulfill({ status: 401, json: {} })
  })
  await page.route('**/sanctum/csrf-cookie', route => {
    requests.push('csrf')
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/v1/me/password', route => {
    requests.push(route.request().method())
    payloads.push(route.request().postDataJSON())
    const status = passwordStatus
    if (status === 419) passwordStatus = 200
    if (status === 200) profile.co_mat_khau = true
    return route.fulfill({
      status, headers: { 'Retry-After': '2', 'Access-Control-Expose-Headers': 'Retry-After' },
      json: { request_id: 'pw-' + status, errors: {
        mat_khau_hien_tai: ['Mật khẩu hiện tại không đúng.'],
        mat_khau_moi: ['Mật khẩu mới quá ngắn.'],
        mat_khau_moi_confirmation: ['Mật khẩu xác nhận không khớp.'],
      } },
    })
  })
  try {
    const target = '/don-hang?sku=105&size=M'
    const login = origin + '/dang-nhap?returnTo=' + encodeURIComponent(target + '&token=discard#fragment')
    await page.goto(login)
    await page.getByRole('button', { name: 'Tiếp tục với Google' }).click()
    await page.waitForURL(origin + target)
    assert.deepEqual(requests, ['me', '/oauth/google/redirect', 'me'])
    assert.equal(await page.evaluate(() => sessionStorage.getItem('cnm_oauth_return')), null)

    await page.setViewportSize({ width: 360, height: 760 })
    await page.goto(origin + '/tai-khoan')
    const card = page.locator('form.change-password')
    const current = card.locator('#mat_khau_hien_tai')
    const password = card.locator('#mat_khau_moi')
    const confirmation = card.locator('#mat_khau_moi_confirmation')
    const submit = card.locator('button[type=submit]')
    await card.getByText(/Tạo mật khẩu lần đầu/).waitFor()
    assert.equal(await current.count(), 0)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
    await password.fill(' new password ')
    await confirmation.fill(' new password ')
    await card.getByRole('button', { name: 'Hiện mật khẩu mới', exact: true }).click()
    assert.equal(await password.getAttribute('type'), 'text')
    requests.length = 0
    passwordStatus = 419
    await submit.click()
    await card.getByText('Đã thiết lập mật khẩu.').waitFor()
    await current.waitFor()
    await page.waitForFunction(() => !document.querySelector('.change-password [type=submit]').disabled)
    assert.deepEqual(requests, ['csrf', 'PATCH', 'csrf', 'PATCH', 'me'])
    assert.deepEqual(payloads[0], { mat_khau_moi: ' new password ', mat_khau_moi_confirmation: ' new password ' })
    assert.equal(await password.inputValue(), '')
    assert.equal(await confirmation.inputValue(), '')
    assert.equal(await password.getAttribute('type'), 'password')

    await current.fill(' first password ')
    await password.fill('second password')
    await confirmation.fill('second password')
    passwordStatus = 422
    await submit.click()
    await card.getByText('Mật khẩu hiện tại không đúng.').waitFor()
    assert.equal(await card.locator('.field-error').count(), 3)
    assert.equal(payloads.at(-1).mat_khau_hien_tai, ' first password ')
    passwordStatus = 429
    await submit.click()
    await card.getByText(/Thử lại sau/).waitFor()
    assert.ok(await submit.isDisabled())
    passwordStatus = 503
    await submit.click()
    await card.getByText('Mã tra cứu: pw-503').waitFor()

    signedIn = false
    callback = '/dang-nhap?oauth_error=email_da_ton_tai'
    await page.goto(login)
    await page.getByRole('button', { name: 'Tiếp tục với Facebook' }).click()
    await page.getByText(/Email từ tài khoản mạng xã hội này/).waitFor()
    assert.ok(requests.includes('/oauth/facebook/redirect'))
    assert.equal(new URL(page.url()).searchParams.get('returnTo'), target)
    assert.equal(await page.evaluate(() => sessionStorage.getItem('cnm_oauth_return')), null)
    assert.ok(!page.url().includes('oauth_error'))
    await page.reload()
    await page.locator('#dinh_danh').waitFor()
    assert.equal(new URL(page.url()).searchParams.get('returnTo'), target)
    assert.equal(await page.getByRole('alert').count(), 0)

    await page.setViewportSize({ width: 1280, height: 800 })
    profile.vai_tro = 'admin'
    signedIn = true
    await page.goto(origin + '/dang-nhap?oauth_success=1')
    await page.waitForURL(origin + '/admin')
    await page.goto(origin + '/admin/ho-so')
    await current.fill('second password')
    await password.fill('third password')
    await confirmation.fill('third password')
    passwordStatus = 200
    await submit.click()
    await card.getByText('Đổi mật khẩu thành công.').waitFor()
    assert.equal(await current.inputValue(), '')
    assert.deepEqual(errors, [])
    console.log('OAuth, first password, password errors and admin OK')
  } finally {
    await context.close()
  }
}

async function checkRegistration(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 360, height: 800 } })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const writes = []
  const email = 'an+velo@example.com'
  let signedIn = false
  let meCalls = 0
  let registration = 422
  let resend = 429
  const tokens = []
  await context.route('**/sanctum/csrf-cookie', route => {
    writes.push('csrf')
    return route.fulfill({ status: 204 })
  })
  await context.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/v1/me') {
      meCalls++
      if (!signedIn) return route.fulfill({ status: 401, json: {} })
      return route.fulfill({ json: { data: {
        ma_nguoi_dung: '42', ho_ten: 'Minh An', email, vai_tro: 'user', trang_thai_hoat_dong: true,
        thoi_gian_xac_thuc_email: tokens.includes('from-mail') ? '2026-01-01' : null,
      } } })
    }
    if (!path.startsWith('/api/v1/auth/')) return route.abort()
    const action = path.split('/').pop()
    writes.push(action)
    const body = route.request().postDataJSON()
    const headers = { 'Retry-After': '2', 'Access-Control-Expose-Headers': 'Retry-After' }
    if (action === 'register') {
      assert.equal(body.ten_dang_nhap, 'minh.an')
      assert.equal(body.email, email)
      assert.ok(!('so_dien_thoai' in body))
      return route.fulfill({ status: registration, headers, json: {
        errors: { email: ['Email đã được đăng ký.'] }, request_id: 'register-503',
      } })
    }
    if (action === 'verify') {
      tokens.push(body.token)
      return route.fulfill({ status: body.token === 'expired' ? 422 : 200, json: { request_id: 'verify-422' } })
    }
    if (action === 'resend') {
      assert.equal(body.email, email)
      return route.fulfill({ status: resend, headers, json: {} })
    }
    return route.abort()
  })
  try {
    await page.goto(origin + '/dang-nhap')
    await page.getByText('Đăng ký ngay').click()
    await page.locator('#ho_ten').fill('Minh An')
    await page.locator('#ten_dang_nhap').fill('a@b')
    await page.getByText(/không được chứa @/).waitFor()
    await page.locator('#ten_dang_nhap').fill(' Minh.An ')
    await page.locator('#email').fill('An+Velo@Example.com')
    await page.locator('#mat_khau').fill('password example')
    await page.locator('#mat_khau_confirmation').fill('password example')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    const submit = page.locator('button[type=submit]').first()
    await submit.click()
    await page.locator('#email-error').waitFor()
    registration = 503
    await submit.click()
    await page.getByText(/register-503/).waitFor()
    registration = 429
    await submit.click()
    await page.getByText(/Thử lại sau [12] giây/).waitFor()
    assert.ok(await submit.isDisabled())
    registration = 201
    await submit.click()
    await page.waitForURL(url => url.pathname === '/xac-minh-email')
    assert.equal(new URL(page.url()).searchParams.get('email'), email)
    assert.equal(await page.locator('.verification #email').inputValue(), email)
    await page.getByText(/Gửi lại sau 59s/).waitFor()
    assert.ok(await submit.isDisabled())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await page.goto(origin + '/xac-minh-email?token=expired&email=' + encodeURIComponent(email))
    await page.getByText(/đã được sử dụng hoặc đã hết hạn/).waitFor()
    await page.getByText(/verify-422/).waitFor()
    assert.deepEqual(tokens, ['expired'])
    assert.ok(!page.url().includes('token'))
    await submit.click()
    await page.getByText(/Gửi lại sau [12]s/).waitFor()
    assert.ok(await submit.isDisabled())
    resend = 200
    await submit.click()
    await page.getByText(/Nếu tài khoản cần xác thực/).waitFor()
    assert.ok(await submit.isDisabled())
    await page.reload()
    await page.getByText(/Gửi lại sau \d+s/).waitFor()
    assert.ok(await submit.isDisabled())
    await page.locator('summary').click()
    await page.locator('#token').fill(' manual ')
    await page.getByText('Xác minh mã').click()
    await page.getByText('Xác minh email thành công.').waitFor()
    await page.locator('a[href="/dang-nhap"]').waitFor()
    await page.setViewportSize({ width: 1366, height: 768 })
    signedIn = true
    await page.goto(origin + '/dang-ky')
    await page.waitForURL(origin + '/')
    await page.goto(origin + '/tai-khoan')
    await page.getByText('Xác minh email', { exact: true }).click()
    assert.equal(await page.locator('.verification #email').inputValue(), email)
    const before = meCalls
    await page.goto(origin + '/xac-thuc#token=from-mail')
    await page.getByText('Xác minh email thành công.').waitFor()
    await page.locator('.verification a[href="/"]').waitFor()
    assert.equal(meCalls, before + 2)
    assert.deepEqual(tokens, ['expired', 'manual', 'from-mail'])
    assert.ok(!page.url().includes('token'))
    assert.deepEqual(writes, ['register', 'register', 'register', 'register', 'verify', 'resend', 'resend',
      'verify', 'verify'].flatMap(action => ['csrf', action]))
    assert.deepEqual(errors, [])
    console.log('Registration, verification, resend and profile OK')
  } finally {
    await context.close()
  }
}

async function checkRecovery(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 320, height: 740 } })
  context.setDefaultTimeout(8000)
  const page = await context.newPage()
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  const email = 'an+velo@example.com'
  let signedIn = false
  const calls = []
  const payloads = []
  const forgotResponses = [
    { status: 422, json: { errors: { email: ['Email cần kiểm tra.'] } } },
    { status: 503, json: { request_id: 'forgot-503' } },
    { status: 429 },
    { status: 200, json: { message: 'Backend message' } },
  ]
  const resetResponses = [
    { status: 422, json: { code: 'TOKEN_DA_HET_HAN' } },
    { status: 422, json: { errors: { mat_khau: ['Mật khẩu không phù hợp.'] } } },
    { status: 500, json: { request_id: 'reset-500' } },
    { status: 429 },
    { status: 200 },
    { status: 200 },
  ]
  await context.route('**/sanctum/csrf-cookie', route => {
    calls.push('csrf')
    return route.fulfill({ status: 204 })
  })
  await context.route('**/api/v1/**', route => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/v1/me') {
      return signedIn
        ? route.fulfill({ json: { data: { ma_nguoi_dung: '42', vai_tro: 'user', email, trang_thai_hoat_dong: true } } })
        : route.fulfill({ status: 401, json: {} })
    }
    const forgot = path === '/api/v1/auth/forgot-password'
    if (!forgot && path !== '/api/v1/auth/reset-password') return route.abort()
    calls.push(route.request().method())
    payloads.push(route.request().postDataJSON())
    const response = (forgot ? forgotResponses : resetResponses).shift()
    if (!forgot && response.status === 200) signedIn = false
    return route.fulfill({
      headers: { 'Retry-After': '2', 'Access-Control-Expose-Headers': 'Retry-After' }, json: {}, ...response,
    })
  })
  const submit = page.locator('form button[type="submit"]')
  const token = page.locator('#token')
  const password = page.locator('#mat_khau')
  const confirmation = page.locator('#mat_khau_confirmation')
  try {
    await page.goto(origin + '/dang-nhap')
    await page.getByText('Quên mật khẩu?').click()
    await page.locator('#email').fill('abc')
    await submit.click()
    await page.getByText('Vui lòng nhập email hợp lệ.').waitFor()
    assert.deepEqual(calls, [])
    await page.locator('#email').fill(' An+Velo@Example.com ')
    await submit.click()
    await page.getByText('Email cần kiểm tra.').waitFor()
    await submit.click()
    await page.getByText(/forgot-503/).waitFor()
    await submit.click()
    await page.getByText(/Gửi lại sau [12] giây/).waitFor()
    assert.ok(await submit.isDisabled())
    await submit.click()
    await page.getByText(/Nếu địa chỉ email tồn tại trong hệ thống/).waitFor()
    assert.equal(await page.getByText('Backend message').count(), 0)
    assert.ok(await submit.isDisabled())
    assert.deepEqual(payloads, Array(4).fill({ email }))
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await page.getByText('Nhập mã đặt lại mật khẩu').click()
    assert.equal(await token.inputValue(), '')
    await token.fill(' manual ')
    await password.fill(' abcdef ')
    await confirmation.fill('abcdef')
    await submit.click()
    await page.locator('#mat_khau_confirmation-error').waitFor()
    await confirmation.fill(' abcdef ')
    await submit.click()
    await page.getByText(/đã được sử dụng hoặc đã hết hạn/).waitFor()
    await page.getByRole('link', { name: 'Yêu cầu liên kết mới' }).waitFor()
    await submit.click()
    await page.locator('#mat_khau-error').waitFor()
    await submit.click()
    await page.getByText(/reset-500/).waitFor()
    await submit.click()
    await page.getByText(/Thử lại sau [12] giây/).waitFor()
    assert.ok(await submit.isDisabled())
    await submit.click()
    await page.getByText('Đăng nhập ngay').waitFor()
    assert.deepEqual(payloads.at(-1), { token: 'manual', mat_khau: ' abcdef ', mat_khau_confirmation: ' abcdef ' })
    await page.goto(origin + '/dat-lai-mat-khau#token=FromLaravel')
    assert.equal(await token.inputValue(), 'FromLaravel')
    await page.waitForURL(origin + '/dat-lai-mat-khau')
    await password.fill('old draft')
    await page.goto(origin + '/dat-lai-mat-khau#token=SecondCode')
    await page.waitForURL(origin + '/dat-lai-mat-khau')
    assert.equal(await token.inputValue(), 'SecondCode')
    assert.equal(await password.inputValue(), '')
    signedIn = true
    const profile = await context.newPage()
    await profile.goto(origin + '/tai-khoan')
    await profile.getByRole('heading', { name: 'Hồ sơ cá nhân' }).waitFor()
    await page.goto(origin + '/dat-lai-mat-khau?token=Code%2B1&email=' + encodeURIComponent(email))
    await page.waitForURL(origin + '/dat-lai-mat-khau')
    assert.equal(await token.inputValue(), 'Code+1')
    assert.equal(await page.locator('#email').inputValue(), email)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await token.fill('edited-token')
    await password.fill('new password')
    await confirmation.fill('new password')
    await page.getByRole('button', { name: 'Hiện mật khẩu mới' }).click()
    assert.equal(await password.getAttribute('type'), 'text')
    assert.equal(await confirmation.getAttribute('type'), 'password')
    await submit.click()
    await page.getByText('Đặt lại mật khẩu thành công').waitFor()
    await profile.waitForURL(url => url.pathname === '/dang-nhap')
    assert.deepEqual(payloads.at(-1), {
      token: 'edited-token', email, mat_khau: 'new password', mat_khau_confirmation: 'new password',
    })
    const saved = await page.evaluate(() => JSON.stringify([history.state, localStorage, sessionStorage]))
    assert.doesNotMatch(saved, /Code\+1|edited-token|new password|FromLaravel/)
    await page.getByText('Đăng nhập ngay').click()
    await page.waitForURL(origin + '/dang-nhap')
    assert.deepEqual(calls, Array(10).fill(['csrf', 'POST']).flat())
    assert.deepEqual(errors, [])
    console.log('Forgot and reset password, cooldown and session revocation OK')
  } finally {
    await context.close()
  }
}

async function checkConnections(browser, origin) {
  const context = await browser.newContext({ viewport: { width: 360, height: 760 } })
  context.setDefaultTimeout(6500)
  const page = await context.newPage()
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  const profile = {
    ma_nguoi_dung: '72', vai_tro: 'user', trang_thai_hoat_dong: true,
    co_mat_khau: false, social_providers: ['google'],
  }
  const calls = []
  let linkStatus = 200
  let unlinkStatus = 200
  let unlinkCode
  let meStatus = 200
  let meCode
  let callback = '/?oauth_linked=1'
  await page.route('**/api/v1/**', route => route.abort())
  await page.route('**/api/v1/me', route => {
    assert.equal(route.request().method(), 'GET')
    calls.push('me')
    if (meStatus === 0) return route.abort('failed')
    if (meStatus === 200) return route.fulfill({ json: { data: profile } })
    return route.fulfill({ status: meStatus, json: {
      code: meStatus === 401 ? 'CHUA_DANG_NHAP' : meCode, errors: {}, request_id: 'session-check',
    } })
  })
  await page.route('**/sanctum/csrf-cookie', route => {
    calls.push('csrf')
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/v1/me/social/**', route => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    calls.push(request.method() + ' ' + path)
    if (request.method() === 'DELETE') {
      if (unlinkStatus === 200) profile.social_providers = profile.social_providers.filter(p => !path.endsWith(p))
      return route.fulfill({ status: unlinkStatus, json: {
        request_id: 'unlink-' + unlinkStatus,
        code: unlinkStatus === 409 ? 'KHONG_THE_GO_PHUONG_THUC_CUOI' : unlinkCode,
        errors: unlinkStatus === 422 ? { provider: ['Không thể gỡ liên kết này.'] } : {},
      } })
    }
    if (linkStatus === 422 && request.postDataJSON().mat_khau_hien_tai === 'current password') linkStatus = 200
    return route.fulfill({ status: linkStatus, json: {
      errors: { mat_khau_hien_tai: ['Hãy xác nhận mật khẩu.'] },
      data: { redirect_url: '/oauth/facebook/redirect' },
    } })
  })
  await page.route('**/oauth/facebook/redirect*', route => {
    const url = new URL(route.request().url())
    calls.push(url.pathname + url.search)
    if (callback.includes('oauth_linked')) profile.social_providers.push('facebook')
    return route.fulfill({ status: 302, headers: { location: origin + callback } })
  })
  const account = origin + '/tai-khoan'
  const card = page.locator('.social-connections')
  const google = card.getByRole('group', { name: 'Google' })
  const facebook = card.getByRole('group', { name: 'Facebook' })
  const link = facebook.getByRole('button', { name: 'Liên kết Facebook' })
  const unlink = facebook.getByRole('button', { name: 'Gỡ liên kết', exact: true })
  const confirm = card.getByText('Xác nhận gỡ liên kết')
  const removeGoogle = google.getByRole('button', { name: 'Gỡ liên kết', exact: true })
  const googleDelete = ['csrf', 'DELETE /api/v1/me/social/google']
  async function confirmGoogleRemoval() {
    await removeGoogle.click()
    calls.length = 0
    await confirm.click()
  }
  try {
    await page.goto(account)
    await card.getByText(/phương thức đăng nhập duy nhất/).waitFor()
    assert.ok(await google.getByRole('button').isDisabled())
    calls.length = 0
    await link.click()
    await card.getByText(/Liên kết tài khoản mạng xã hội thành công/).waitFor()
    assert.equal(page.url(), account)
    await page.waitForFunction(() => {
      const notice = document.querySelector('.social-connections [role="status"]')?.getBoundingClientRect()
      return notice && notice.top >= 0 && notice.bottom <= innerHeight
    })
    assert.deepEqual(calls, ['me', 'csrf', 'POST /api/v1/me/social/facebook/link', '/oauth/facebook/redirect', 'me'])
    await unlink.click()
    await card.getByText('Hủy').click()
    assert.ok(!calls.some(call => call.startsWith('DELETE')))
    unlinkStatus = 422
    await unlink.click()
    await confirm.click()
    await card.getByText(/unlink-422/).waitFor()
    await card.getByText(/Không thể gỡ liên kết này/).waitFor()
    unlinkStatus = 200
    await unlink.click()
    await confirm.click()
    await card.getByText('Đã gỡ liên kết Facebook.').waitFor()
    assert.deepEqual(calls.slice(-3), ['csrf', 'DELETE /api/v1/me/social/facebook', 'me'])
    assert.ok(await google.getByRole('button').isDisabled())
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    delete profile.co_mat_khau
    await page.reload()
    unlinkStatus = 409
    await confirmGoogleRemoval()
    await card.getByText(/unlink-409/).waitFor()
    await card.getByRole('alert').filter({ hasText: 'Không thể gỡ phương thức đăng nhập cuối cùng.' }).waitFor()
    assert.ok(await removeGoogle.isDisabled())
    assert.equal(page.url(), account)
    assert.deepEqual(calls, googleDelete)
    linkStatus = 422
    callback = '/?oauth_error=tai_khoan_mxh_da_lien_ket_khac'
    await link.click()
    await card.locator('[name=mat_khau_hien_tai]').fill('current password')
    await card.getByText('Tiếp tục với Facebook').click()
    await card.getByText(/đã được liên kết với người dùng khác/).waitFor()
    assert.equal(page.url(), account)
    assert.deepEqual(await page.evaluate(() => [
      sessionStorage.getItem('cnm_oauth_return'), sessionStorage.getItem('cnm_oauth_link_provider'),
    ]), [null, null])
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, history.state])), /current password/)
    linkStatus = 404
    callback = '/?oauth_error=xac_thuc_mxh_that_bai'
    await link.click()
    await card.getByText(/đã bị hủy hoặc hết hạn/).waitFor()
    assert.ok(calls.includes('/oauth/facebook/redirect?intent=link'))
    await page.reload()
    await link.waitFor()
    assert.equal(await card.getByRole('alert').count(), 0)
    calls.length = 0
    meStatus = 401
    await link.click()
    await expectLogin(page, origin, '/tai-khoan')
    assert.deepEqual(calls, ['me'])
    await page.getByText(/session-check/).waitFor()
    profile.co_mat_khau = true
    unlinkStatus = 403
    for (const scenario of [
      { code: 'KHONG_CO_QUYEN' },
      { check: 200 },
      { code: 'MA_CHUA_XAC_DINH', check: 200 },
      { check: 403 },
      { check: 0 },
      { check: 401, notice: expired },
      { check: 403, meCode: 'TAI_KHOAN_BI_KHOA', notice: locked },
    ]) {
      meStatus = 200
      await page.goto(account)
      await removeGoogle.waitFor()
      unlinkCode = scenario.code
      meStatus = scenario.check ?? 200
      meCode = scenario.meCode
      await confirmGoogleRemoval()
      if (scenario.notice) {
        await expectLogin(page, origin, '/tai-khoan')
        await page.getByText(scenario.notice, { exact: true }).waitFor()
        await page.getByText('Mã tra cứu: session-check').waitFor()
        assert.equal(await card.count(), 0)
      } else if (scenario.check === 0) {
        await page.getByRole('alert').filter({ hasText: 'Không thể kiểm tra phiên.' }).waitFor()
        assert.equal(page.url(), account)
        assert.ok(await removeGoogle.isDisabled())
      } else {
        const alert = card.getByRole('alert')
        await alert.getByText('Mã tra cứu: unlink-403', { exact: true }).waitFor()
        assert.ok((await alert.innerText()).includes(forbidden))
        assert.equal(page.url(), account)
        assert.ok(await removeGoogle.isEnabled())
      }
      // Bộ đếm bắt đầu sau khi hồ sơ đã tải, chỉ tính GET phát sinh từ thao tác gỡ.
      assert.deepEqual(calls, scenario.check === undefined ? googleDelete : [...googleDelete, 'me'])
    }
    assert.deepEqual(errors, [])
    console.log('Social linking, confirmation, last method, OAuth callbacks and session check OK')
  } finally {
    await context.close()
  }
}

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: 'localhost', port: 0 } })
  const origin = new URL(server.resolvedUrls.local[0]).origin
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
      await checkConnections(browser, origin)
      await checkRecovery(browser, origin)
      await checkRegistration(browser, origin)
      await checkSocialAndPassword(browser, origin)
      await checkLogin(browser, origin)
      await check(browser, origin, false)
      await check(browser, origin, true)
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
