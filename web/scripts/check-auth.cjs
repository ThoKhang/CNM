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

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: 'localhost', port: 0 } })
  const origin = new URL(server.resolvedUrls.local[0]).origin
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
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
