// Chrome, API mô phỏng. Chạy cùng scripts/check-admin-users.cjs.
const assert = require('node:assert/strict')

const users = '/api/v1/admin/users'
const self = {
  ma_nguoi_dung: '9007199254740993', ho_ten: 'Lê Minh An', ten_dang_nhap: 'minh.an',
  email: 'an@example.test', trang_thai_hoat_dong: true, vai_tro: 'admin', co_mat_khau: true, so_don_hang: 0,
}
const other = { ...self, ma_nguoi_dung: '21', ho_ten: 'Lê Anh Thư', ten_dang_nhap: 'thu', email: 'thu@example.test' }
const placed = '2026-12-26T10:00:00Z'
const orders = Array.from({ length: 6 }, (_, i) => ({
  ma_nguoi_dung: '32', ma_don_hang: String(200 - i), ma_hien_thi_don_hang: 'XD-00' + (6 - i),
  trang_thai_don_hang: 'da_giao', trang_thai_thanh_toan: 'da_thanh_toan', tong_tien: 1200000, ngay_dat: placed,
}))

async function check(browser, origin, width) {
  const context = await browser.newContext({ viewport: { width, height: 900 } })
  context.setDefaultTimeout(6000)
  const errors = []
  context.on('weberror', event => errors.push(event.error().message))
  const page = await context.newPage()
  const customer = {
    ...self, ma_nguoi_dung: '32', ho_ten: 'Nguyễn Minh Hà', ten_dang_nhap: 'minh.ha', email: 'ha@example.test',
    vai_tro: 'user', so_don_hang: 6, so_dia_chi: 2, so_dien_thoai: '0900000000', nha_cung_cap_da_lien_ket: ['google', 'facebook'],
    thoi_gian_xac_thuc_email: placed, ngay_tao: placed, ngay_cap_nhat: placed, don_hang_gan_day: orders,
  }
  let profile = self
  let slow = true
  let missing = true
  let failure = 0
  let meCalls = 0
  let lists = 0
  let details = 0
  const writes = []
  const pending = Promise.withResolvers()
  await context.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204 }))
  await context.route('**/api/v1/**', async route => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
    const json = (data, status = 200) => route.fulfill({ json: data, status })
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204 })
    if (path === '/api/v1/me') {
      meCalls++
      return json({ data: profile })
    }
    if (path === '/api/v1/auth/logout') return json({})
    if (path === users) {
      const count = url.searchParams.get('per_page') === '1'
      if (!count) lists++
      return json({ data: count ? [self] : [self, other, customer],
        meta: { page: 1, per_page: count ? 1 : 12, total: count ? 1 : 3, last_page: 1 } })
    }
    if (path === users + '/21') {
      if (missing) return json({ request_id: 'missing-21' }, 404)
      return json({ data: other })
    }
    if (path === users + '/32' && req.method() === 'GET') {
      details++
      if (slow) return
      return json({ data: customer })
    }
    if (path === '/api/v1/admin/orders') {
      assert.equal(url.searchParams.get('ma_nguoi_dung'), '32')
      return json({ data: orders, total: 6, current_page: 1, last_page: 1 })
    }
    if (path === users + '/32/status' || (path === users + '/32' && req.method() === 'DELETE')) {
      const body = req.postDataJSON()
      writes.push({ method: req.method(), path, body })
      if (failure) return json({
        // Sau khi hạ quyền, 403 thiếu mã buộc FE đối chiếu lại vai trò bằng /me.
        code: failure === 401 ? 'CHUA_DANG_NHAP' : failure === 403 && profile === self ? 'KHONG_CO_QUYEN' : undefined,
        request_id: 'trace-' + failure, message: 'Thao tác bị từ chối.',
        errors: { trang_thai_hoat_dong: ['Phải giữ ít nhất một quản trị viên đang hoạt động.'] },
      }, failure)
      await pending.promise
      customer.trang_thai_hoat_dong = req.method() === 'PATCH' && body.trang_thai_hoat_dong
      return json(req.method() === 'DELETE' ? { message: 'Đã vô hiệu hóa.' } : { data: customer })
    }
    return json({}, 404)
  })

  const base = origin + '/admin/nguoi-dung'
  const button = name => page.getByRole('button', { name, exact: true })
  const detail = page.getByRole('dialog', { name: 'Chi tiết người dùng' })
  const escape = () => page.keyboard.press('Escape')
  async function expectSignedOut(target) {
    await target.waitForURL('**/dang-nhap?**')
    await target.locator('#dinh_danh').waitFor()
    // Trang đăng nhập có sẵn hộp thoại tư vấn đóng. Không cho phép sót hộp thoại quản trị.
    assert.equal(await target.locator('dialog:not(#home-chat), dialog[open], .admin-users').count(), 0)
  }
  const wait = text => page.getByText(text, { exact: false }).first().waitFor()
  const show = () => button('Xem chi tiết ' + customer.ho_ten).click()
  const fits = async () => {
    assert.ok(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('dialog, .table-scroll')]
      .every(el => el.scrollWidth <= el.clientWidth)))
    for (const dialog of await page.locator('dialog[open]').all()) {
      assert.equal(await dialog.getAttribute('aria-modal'), 'true')
      assert.ok(await dialog.evaluate(el => document.getElementById(el.getAttribute('aria-labelledby'))?.textContent))
    }
  }
  const screenshot = async name => {
    if (process.env.USER_SCREENSHOTS) await page.screenshot({
      path: process.env.USER_SCREENSHOTS + '/' + name + '-' + width + '.png', animations: 'disabled',
    })
  }

  await page.goto(base)
  const lastAdminHint = 'Đây là quản trị viên hoạt động cuối cùng.'
  await page.locator('.user-row-actions button[title="' + lastAdminHint + '"]').first().waitFor()
  await fits()
  assert.equal(await page.locator('.user-row-actions .user-guard').count(), 0)
  const tooltip = page.getByRole('tooltip')
  for (const user of [self, other]) {
    const edit = button('Sửa ' + user.ho_ten)
    assert.ok(await edit.isEnabled())
    for (const action of ['Khóa tài khoản', 'Vô hiệu hóa tài khoản']) {
      const control = button(action + ' ' + user.ho_ten)
      assert.ok(await control.isDisabled())
      assert.equal(await control.getAttribute('aria-disabled'), 'true')
      const reason = user === self ? 'Không thể tự ' + action.toLowerCase() + '.' : lastAdminHint
      assert.equal(await control.getAttribute('title'), reason)
      const rowHeight = () => control.evaluate(node => node.closest('tr').offsetHeight)
      const height = await rowHeight()
      await control.locator('..').hover()
      await tooltip.waitFor()
      assert.equal(await tooltip.textContent(), reason)
      assert.equal(await rowHeight(), height)
      await fits()
      if (user === self && action === 'Khóa tài khoản') await screenshot('tooltip')
      await edit.hover()
      await tooltip.waitFor({ state: 'hidden' })
    }
    await edit.focus()
    await page.keyboard.press('Tab')
    await tooltip.waitFor()
    await page.keyboard.press('Shift+Tab')
    await tooltip.waitFor({ state: 'hidden' })
  }
  const aborted = page.waitForEvent('requestfailed', req => req.url().endsWith(users + '/32'))
  const started = page.waitForRequest(req => req.url().endsWith(users + '/32'))
  await show()
  await started
  await detail.getByText('Đang tải hồ sơ…').waitFor()
  await escape()
  await aborted
  slow = false
  await button('Xem chi tiết ' + other.ho_ten).click()
  await wait('missing-21')
  await detail.getByText('Không tìm thấy tài khoản.').waitFor()
  missing = false
  await button('Thử lại').click()
  await detail.getByText('Tài khoản chưa phát sinh đơn hàng.').waitFor()
  await detail.getByText(/Hệ thống phải duy trì/).waitFor()
  assert.ok(await detail.getByRole('button', { name: /Khóa tài khoản/ }).isDisabled())
  await escape()
  await show()
  await detail.getByText(/7\.200\.000/).waitFor()
  assert.equal(await detail.locator('li').count(), 5)
  await detail.getByText('XD-006').waitFor()
  await fits()
  await screenshot('detail')
  await detail.getByRole('button', { name: /Khóa tài khoản/ }).click()
  await wait('thu hồi ngay phiên')
  await fits()
  await screenshot('confirm')
  const reason = page.locator('dialog textarea')
  await reason.fill('  Tạm khóa  ')
  const submit = button('Xác nhận khóa tài khoản')
  for (const code of [403, 422]) {
    failure = code
    const beforeCheck = meCalls
    await submit.click()
    await wait('trace-' + code)
    await wait('Phải giữ ít nhất')
    assert.equal(meCalls, beforeCheck)
    assert.ok(await detail.isVisible())
    assert.equal(customer.trang_thai_hoat_dong, true)
  }
  failure = 0
  const before = { lists, details }
  await submit.click()
  await wait('Đang xử lý…')
  await page.locator('.user-confirm').evaluate(form => form.requestSubmit())
  pending.resolve()
  await detail.getByText('Đã khóa tài khoản.').waitFor()
  await detail.getByText('Đã khóa', { exact: true }).waitFor()
  assert.equal(lists, before.lists + 1)
  assert.equal(details, before.details + 1)
  assert.equal(writes.length, 3)
  assert.deepEqual(writes.at(-1), { method: 'PATCH', path: users + '/32/status', body: { trang_thai_hoat_dong: false, ly_do: 'Tạm khóa' } })
  await escape()
  await button('Mở khóa ' + customer.ho_ten).click()
  await button('Xác nhận mở khóa').click()
  await button('Khóa tài khoản ' + customer.ho_ten).waitFor()
  assert.deepEqual(writes.at(-1).body, { trang_thai_hoat_dong: true })
  await button('Vô hiệu hóa tài khoản ' + customer.ho_ten).click()
  await reason.fill(' Ngừng sử dụng ')
  await button('Xác nhận vô hiệu hóa tài khoản').click()
  await button('Mở khóa ' + customer.ho_ten).waitFor()
  assert.deepEqual(writes.at(-1), { method: 'DELETE', path: users + '/32', body: { ly_do: 'Ngừng sử dụng' } })
  await page.goto(base + '/32')
  await detail.getByText('XD-006').waitFor()
  await detail.getByText('Đã khóa', { exact: true }).waitFor()
  await escape()

  if (width === 1280) {
    const tab = await context.newPage()
    slow = true
    const started = tab.waitForRequest(req => req.url().endsWith(users + '/32'))
    const cancelled = tab.waitForEvent('requestfailed', req => req.url().endsWith(users + '/32'))
    await tab.goto(base + '/32')
    await started
    await button('Đăng xuất').click()
    await cancelled
    await expectSignedOut(tab)
    await tab.close()
  } else {
    failure = width === 360 ? 401 : 403
    if (failure === 403) profile = { ...self, vai_tro: 'user' }
    const beforeCheck = meCalls
    await button('Mở khóa ' + customer.ho_ten).click()
    await button('Xác nhận mở khóa').click()
    await expectSignedOut(page)
    await wait('trace-' + failure)
    assert.equal(meCalls - beforeCheck, failure === 403 ? 1 : 0)
  }
  assert.deepEqual(errors, [])
  await context.close()
  console.log('Đạt chi tiết, B02, trạng thái và dọn phiên với API mô phỏng ở ' + width + 'px.')
}

module.exports = check
