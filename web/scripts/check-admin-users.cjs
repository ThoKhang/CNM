// Sau npm run build, chạy với Chrome và playwright-core như check-auth.cjs.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const checkActions = require('./check-admin-user-actions.cjs')

function ordersFor(user) {
  return Array.from({ length: user.so_don_hang }, (_, index) => ({
    ma_nguoi_dung: user.ma_nguoi_dung,
    ma_don_hang: user.ma_nguoi_dung + String(index).padStart(2, '0'),
    ma_hien_thi_don_hang: 'DH-' + user.ma_nguoi_dung + '-' + (user.so_don_hang - index),
    trang_thai_don_hang: 'da_giao', trang_thai_thanh_toan: 'da_thanh_toan',
    tong_tien: 100000, ngay_dat: '2026-12-' + (29 - index) + 'T10:00:00Z',
  }))
}

async function checkOrderHistory(page, users, reads, fits) {
  const detail = page.getByRole('dialog', { name: 'Chi tiết người dùng' })
  const button = name => detail.getByRole('button', { name, exact: true })
  const codes = detail.locator('.recent-orders li > div:first-child strong')
  const expected = []
  for (const user of users) {
    const id = user.ma_nguoi_dung
    const orders = ordersFor(user).map(order => order.ma_hien_thi_don_hang)
    await page.getByRole('button', { name: 'Xem chi tiết ' + user.ho_ten, exact: true }).click()
    await detail.getByText(user.ho_ten, { exact: true }).waitFor()
    assert.deepEqual(await codes.allTextContents(), orders.slice(0, 5))
    assert.equal(await detail.locator('.order-pages').count(), 0)
    assert.deepEqual(reads, expected)
    // Đóng A khi còn ở trang 2. B phải mở lại từ trang 1 và chỉ hiện đơn của B.
    const pages = orders.length <= 5 ? [] : user === users[0] ? [1, 2] : [1, 2, 1]
    assert.equal(await button('Xem thêm đơn hàng').count(), pages.length ? 1 : 0)
    for (const [step, number] of pages.entries()) {
      const action = step === 0 ? 'Xem thêm đơn hàng' : number === 2 ? 'Trang sau' : 'Trang trước'
      await button(action).click()
      await detail.getByText(orders.length + ' đơn · Trang ' + number + ' / 2', { exact: true }).waitFor()
      expected.push(['GET', '/api/v1/admin/users/' + id + '/orders', { page: String(number), per_page: '5' }])
      assert.deepEqual(reads, expected)
      assert.deepEqual(await codes.allTextContents(), orders.slice((number - 1) * 5, number * 5))
      assert.equal(await button('Trang trước').isDisabled(), number === 1)
      assert.equal(await button('Trang sau').isDisabled(), number === 2)
      await fits()
    }
    await button('Đóng').click()
    await detail.waitFor({ state: 'detached' })
  }
}

async function check(browser, origin, width) {
  const page = await browser.newPage({ viewport: { width, height: 844 } })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const current = {
    ma_nguoi_dung: '9007199254740993', ho_ten: 'Nguyễn Minh An', vai_tro: 'admin', trang_thai_hoat_dong: true,
    email: 'an@example.test', ten_dang_nhap: 'minh.an', so_don_hang: 5, nha_cung_cap_da_lien_ket: ['google', 'facebook'],
  }
  const other = { ...current, ma_nguoi_dung: '32', ho_ten: 'Lê Anh Thư', ten_dang_nhap: 'anh.thu', email: 'thu@example.test',
    so_don_hang: 7 }
  const customer = { ...current, ma_nguoi_dung: '43', ho_ten: 'Đỗ Hải Nam', ten_dang_nhap: 'nam', email: 'nam@example.test',
    vai_tro: 'user', so_don_hang: 6, trang_thai_hoat_dong: false, nha_cung_cap_da_lien_ket: [] }
  const historyUsers = [other, customer, current]
  const orderReads = []
  let count = 1
  let listError = true
  const writes = []
  const reads = []
  const patch = Promise.withResolvers()
  const path = '/api/v1/admin/users'
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204 }))
  await page.route('**/api/v1/**', async route => {
    const request = route.request()
    const url = new URL(request.url())
    const json = (data, status = 200, headers = {}) => route.fulfill({ json: data, status, headers })
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204 })
    if (url.pathname === '/api/v1/me') return json({ data: current })
    if (request.method() !== 'GET') {
      const body = request.postDataJSON()
      writes.push({ method: request.method(), path: url.pathname, body })
      if (writes.length === 1) return json({ errors: { email: ['Email đã tồn tại.'] } }, 422)
      if (writes.length === 2) return json({ request_id: 'slow-1' }, 429, {
        'Retry-After': '1', 'Access-Control-Expose-Headers': 'Retry-After',
      })
      if (request.method() === 'PATCH') {
        await patch.promise
        customer.ho_ten = body.ho_ten
      }
      return json({ data: customer }, request.method() === 'POST' ? 201 : 200)
    }
    const params = Object.fromEntries(url.searchParams)
    for (const user of historyUsers) {
      const id = user.ma_nguoi_dung
      const detail = path + '/' + id
      const orders = ordersFor(user)
      if (url.pathname === detail) return json({ data: {
        ...user, don_hang_gan_day: orders.slice(0, 5), don_hang_url: detail + '/orders',
        tong_chi_tieu: orders.length * 100000,
      } })
      if (url.pathname === detail + '/orders') {
        orderReads.push([request.method(), url.pathname, params])
        const page = Number(params.page)
        return json({
          data: orders.slice((page - 1) * 5, page * 5),
          meta: { page, per_page: 5, total: orders.length, last_page: Math.ceil(orders.length / 5) },
        })
      }
    }
    if (url.pathname !== path) return route.abort()
    if (params.per_page === '1') {
      assert.deepEqual(params, { page: '1', per_page: '1', vai_tro: 'admin', trang_thai_hoat_dong: '1' })
      return json({ data: [current], meta: { page: 1, per_page: 1, total: count, last_page: count } })
    }
    reads.push(params)
    if (listError) {
      listError = false
      return json({ request_id: 'trace-500', message: 'debug secret' }, 500)
    }
    if (params.q === 'slow') return
    const data = params.q ? [] : [current, other, customer]
    return json({ data, meta: { page: Number(params.page), per_page: 12, total: data.length ? 15 : 0, last_page: data.length ? 2 : 1 } })
  })
  const button = name => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  const input = name => dialog.locator('[name="' + name + '"]')
  const submit = dialog.locator('button[type=submit]')
  const wait = text => page.getByText(text, { exact: false }).first().waitFor()
  const fits = async () => assert.equal(await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('dialog, .table-scroll')].every(e => e.scrollWidth <= e.clientWidth)), true)
  const base = origin + '/admin/nguoi-dung'
  await page.goto(base)
  await wait('trace-500')
  assert.equal(await page.getByText('debug secret').count(), 0)
  await button('Thử lại').click()
  await wait('@minh.an')
  await fits()
  if (process.env.USER_SCREENSHOTS) await page.screenshot({
    path: process.env.USER_SCREENSHOTS + '/users-' + width + '.png', fullPage: true, animations: 'disabled',
  })
  await button('Trang sau').click()
  await wait('Trang 2 / 2')
  await page.getByLabel('Vai trò').selectOption('user')
  await wait('Trang 1 / 2')
  await page.getByLabel('Trạng thái', { exact: true }).selectOption('locked')
  await wait('Trang 1 / 2')
  const search = page.getByRole('searchbox')
  const aborted = page.waitForEvent('requestfailed', req => req.url().includes('q=slow'))
  const slow = page.waitForRequest(req => req.url().includes('q=slow'))
  await search.fill('slow')
  await slow
  await search.fill('k')
  await search.fill(' khongco ')
  await aborted
  await button('Đặt lại bộ lọc').waitFor()
  assert.deepEqual(reads.at(-1), { page: '1', per_page: '12', q: 'khongco', vai_tro: 'user', trang_thai_hoat_dong: '0' })
  assert.equal(reads.some(r => r.q === 'k'), false)
  await button('Đặt lại bộ lọc').click()
  await checkOrderHistory(page, historyUsers, orderReads, fits)
  await button('Sửa Nguyễn Minh An').click()
  await wait('Không thể tự thay đổi')
  assert.ok(await input('vai_tro').isDisabled())
  await button('Hủy').click()
  await button('Sửa Lê Anh Thư').click()
  await wait('Hệ thống phải duy trì')
  assert.ok(await input('vai_tro').isDisabled())
  await page.keyboard.press('Escape')
  assert.deepEqual(writes, [])
  count = 2
  await button('Tạo tài khoản').click()
  await fits()
  if (process.env.USER_SCREENSHOTS) await page.screenshot({
    path: process.env.USER_SCREENSHOTS + '/form-' + width + '.png', animations: 'disabled',
  })
  await input('ho_ten').fill('Mai Anh')
  await input('ten_dang_nhap').fill(' MAI.ANH ')
  await input('email').fill('MAI@EXAMPLE.TEST')
  await input('mat_khau').fill(' abcdef ')
  await submit.click()
  await wait('Xác nhận mật khẩu không khớp')
  assert.equal(writes.length, 0)
  await input('mat_khau_confirmation').fill(' abcdef ')
  await submit.click()
  await wait('Email đã tồn tại.')
  assert.equal(await input('ho_ten').inputValue(), 'Mai Anh')
  await input('email').fill('MAI2@EXAMPLE.TEST')
  await submit.click()
  await wait('slow-1')
  assert.ok(await submit.isDisabled())
  const before = reads.length
  await submit.click()
  await wait('Đã tạo tài khoản.')
  await button('Sửa Đỗ Hải Nam').click()
  assert.equal(reads.length, before + 1)
  assert.equal(writes.at(-1).method, 'POST')
  assert.equal(writes.at(-1).body.email, 'mai2@example.test')
  assert.equal(writes.at(-1).body.ten_dang_nhap, 'mai.anh')
  await input('ho_ten').fill('Đỗ Hải Nam Anh')
  await submit.click()
  await wait('Đang lưu…')
  await page.keyboard.press('Escape')
  assert.ok(await dialog.isVisible())
  assert.ok(await submit.isDisabled())
  await dialog.locator('form').evaluate(form => form.requestSubmit())
  patch.resolve()
  await wait('Đã cập nhật tài khoản.')
  await button('Sửa Đỗ Hải Nam Anh').waitFor()
  assert.equal(reads.length, before + 2)
  assert.equal(writes.length, 4)
  assert.deepEqual(writes.at(-1), { method: 'PATCH', path: path + '/43', body: { ho_ten: 'Đỗ Hải Nam Anh' } })
  await page.goto(base + '/32/sua')
  await page.waitForSelector('dialog select[name=vai_tro]:enabled')
  assert.equal(await input('ho_ten').inputValue(), other.ho_ten)
  await fits()
  assert.deepEqual(errors, [])
  await page.close()
  console.log('Đạt kiểm tra quản trị người dùng với API mô phỏng ở ' + width + 'px.')
}

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: 'localhost', port: 0 } })
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
      const origin = new URL(server.resolvedUrls.local[0]).origin
      for (const width of [360, 768, 1280]) await checkActions(browser, origin, width)
      for (const width of [1440, 390]) await check(browser, origin, width)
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
