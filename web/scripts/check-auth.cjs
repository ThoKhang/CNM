// Chạy sau npm run build. Dùng Chrome và playwright-core như check-product.cjs.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function check(browser, origin, storage) {
  const context = await browser.newContext()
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
  let addressStatus = 200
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
      meCalls++
      if (slow && route.request().frame().page() === b) return
      if (role === 'guest') return route.fulfill({ status: 401, json: {} })
      return route.fulfill({ json: { data: {
        ma_nguoi_dung: '42', vai_tro: role, trang_thai_hoat_dong: true,
      } } })
    }
    if (path === '/api/v1/me/addresses') {
      return route.fulfill({ status: addressStatus, json: { data: [], code: 'KHONG_CO_QUYEN' } })
    }
    if (path === '/api/v1/auth/logout') {
      writes.push(route.request().method())
      role = 'guest'
      return route.fulfill({ json: {} })
    }
    return route.abort()
  })

  async function redirected(page, path) {
    await page.waitForURL(url => url.pathname === '/dang-nhap')
    assert.equal(new URL(page.url()).searchParams.get('returnTo'), path)
    assert.equal(await page.evaluate(() => history.state.usr.from), path)
  }

  try {
    const path = '/don-hang?sku=105&next=a%2Bb'
    await a.goto(origin + path)
    await redirected(a, path)
    await a.goto(origin + '/admin/payments?sku=105')
    await redirected(a, '/admin/payments?sku=105')
    role = 'user'
    await a.goto(origin + '/admin')
    await a.getByRole('heading', { name: /403/ }).waitFor()
    await a.getByRole('link', { name: 'Về trang chủ' }).click()
    await a.waitForURL(origin + '/')

    for (const status of [401, 403]) {
      addressStatus = status
      const before = meCalls
      await a.goto(origin + '/tai-khoan')
      await a.getByRole('link', { name: 'Địa chỉ giao hàng' }).click()
      await redirected(a, '/tai-khoan/dia-chi')
      await a.getByText(status === 401 ? /Phiên đã hết hạn/ : /Tài khoản đã bị khóa/).waitFor()
      assert.equal(meCalls, before + 1)
    }

    role = 'admin'
    await a.goto(origin + '/admin')
    const logout = a.getByRole('button', { name: 'Đăng xuất' })
    await logout.waitFor()
    slow = true
    const pending = b.waitForRequest('**/api/v1/me')
    await b.goto(origin + path)
    await pending
    await b.getByText('Đang kiểm tra phiên…').waitFor()
    const aborted = b.waitForEvent('requestfailed', req => req.url().endsWith('/api/v1/me'))
    await logout.click()
    await Promise.all([redirected(a, '/admin'), redirected(b, path)])
    assert.match((await aborted).failure().errorText, /ABORTED/)
    assert.deepEqual(writes, ['csrf', 'POST'])
    const events = await b.evaluate(() => window.events)
    assert.equal(events.length, 1)
    assert.deepEqual(Object.keys(events[0]).sort(), ['at', 'type'])
    assert.equal(events[0].type, 'LOGOUT')
    assert.equal(typeof events[0].at, 'number')
    assert.equal(await b.evaluate(() => localStorage.getItem('cnm_auth_sync')), null)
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
      calls.push('me')
      return authenticated ? route.fulfill({ json: { data: profile } }) : route.fulfill({ status: 401, json: {} })
    }
    if (path === '/api/v1/auth/login') {
      calls.push('login')
      assert.deepEqual(req.postDataJSON(), { dinh_danh: 'minhan', mat_khau: ' test ' })
      if (status !== 200) return route.fulfill({
        status, headers: { 'Retry-After': '2', 'Access-Control-Expose-Headers': 'Retry-After' },
        json: { request_id: 'test-' + status, errors: { dinh_danh: ['Lỗi định danh'], mat_khau: ['Lỗi mật khẩu'] } },
      })
      await loginGate
      authenticated = true
      return route.fulfill({ json: { data: profile.vai_tro === 'admin' ? profile : { ma_nguoi_dung: '42' } } })
    }
    if (path === '/api/v1/auth/logout') {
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
    await submit.click()
    await page.getByText('Lỗi định danh').waitFor()
    await page.getByText('Lỗi mật khẩu').waitFor()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth))
    for (status of [401, 403, 500, 503, 429]) {
      await submit.click()
      await page.getByText('Mã tra cứu: test-' + status).waitFor()
    }
    assert.ok(await submit.isDisabled())
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).waitFor()
    assert.ok(await submit.isEnabled())

    await page.setViewportSize({ width: 1440, height: 900 })
    const target = '/don-hang?sku=105&size=M'
    await page.goto(origin + target)
    await fill()
    calls.length = 0
    status = 200
    await submit.dblclick()
    assert.ok(await submit.isDisabled())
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
    await page.waitForURL(url => url.pathname === '/dang-nhap')
    await page.goBack()
    await page.waitForURL(url => url.searchParams.get('returnTo') === target)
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
    assert.deepEqual(calls, ['csrf', 'login'])
    await page.locator('.rail-bottom').getByText(profile.ho_ten).waitFor()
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

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: 'localhost', port: 0 } })
  const origin = new URL(server.resolvedUrls.local[0]).origin
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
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
