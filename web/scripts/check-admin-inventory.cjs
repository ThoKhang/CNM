// Chạy sau npm run build với playwright-core và Chrome. A09_FIXTURE là JSON tùy chọn từ Laravel.
const assert = require('node:assert/strict')
const { readFile } = require('node:fs/promises')
const { chromium } = require('playwright-core')

const id = '18446744073709551615'
const item = {
  ma_bien_the: id, ma_san_pham: '9007199254740993', ma_sku: 'TEST-S', ten_san_pham: 'Xe thử',
  mau_sac: 'Đen', kich_thuoc_khung: 'S', kich_thuoc_banh: '700C', anh_dai_dien: '/images/xe3.jpg',
  so_luong_ton: 7, trang_thai_ton: 'sap_het', trang_thai_ban: true, trang_thai_ban_san_pham: true,
}
const sample = {
  data: [item, { ...item, ma_bien_the: '9007199254740992', ma_sku: 'TEST-M', kich_thuoc_khung: 'M',
    so_luong_ton: 0, trang_thai_ton: 'het_hang', trang_thai_ban: false, anh_dai_dien: null },
  { ...item, ma_bien_the: '9007199254740993', ma_sku: 'TEST-PK', ten_san_pham: 'Mũ ' + 'A'.repeat(100),
    kich_thuoc_khung: 'khong_ap_dung', kich_thuoc_banh: 'khong_ap_dung', anh_dai_dien: '/images/missing-a09.jpg',
    so_luong_ton: 25, trang_thai_ton: 'con_hang', trang_thai_ban_san_pham: false }],
  meta: { page: 1, per_page: 12, total: 3, last_page: 1 },
}

async function check(page, origin) {
  page.setDefaultTimeout(6500)
  const url = origin + '/admin/kho'
  const issues = []
  const calls = []
  let role = 'admin'
  let result = sample
  let failure
  let pending = Promise.withResolvers()
  page.on('pageerror', error => issues.push(error.message))
  await page.route('**/api/v1/**', async route => {
    const req = route.request()
    const { pathname, searchParams } = new URL(req.url())
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
    const send = (json, status = 200) => route.fulfill({ json, headers, status })
    if (pathname.endsWith('/me')) return role ? send({ data: {
      ma_nguoi_dung: '1', ho_ten: 'Admin', ten_dang_nhap: 'admin', vai_tro: role,
      email: 'admin@example.test', trang_thai_hoat_dong: true,
    } }) : send({}, 401)
    if (!pathname.startsWith('/api/v1/admin/inventory')) return send({}, 404)
    calls.push([req.method(), pathname, Object.fromEntries(searchParams)])
    if (pending) await pending.promise
    if (failure === 'network') return route.abort()
    if (failure) return send({ code: 'KHONG_CO_QUYEN' }, failure)
    return send(result)
  })

  const main = page.locator('main')
  const rows = main.locator('tbody tr')
  const refresh = page.getByRole('button', { name: 'Làm mới' })
  await page.goto(url)
  await main.getByText('Đang tải tồn kho…').waitFor()
  pending.resolve()
  pending = null
  await rows.last().waitFor()
  assert.equal(calls.length, 1)
  assert.equal(await rows.count(), 3)
  assert.equal(await rows.first().getAttribute('data-variant-id'), id)
  assert.match(await rows.first().innerText(), /Sắp hết hàng/)
  assert.match(await rows.nth(1).innerText(), /Hết hàng/)
  assert.match(await rows.nth(1).innerText(), /SKU ngừng bán/)
  assert.match(await rows.last().innerText(), /Sản phẩm ngừng bán/)
  assert.match(await rows.last().innerText(), /Còn hàng/)
  assert.doesNotMatch(await main.innerText(), /khong_ap_dung|Nhập hàng|Xác nhận/)
  await main.getByLabel('Ảnh không khả dụng').nth(1).waitFor()
  await rows.first().locator('img').evaluate(img => img.decode())
  for (const width of [360, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    assert.ok(await rows.evaluateAll(items => items.every(row => row.getBoundingClientRect().right <= innerWidth)))
  }

  pending = Promise.withResolvers()
  result = { data: [], meta: { page: 1, per_page: 12, total: 0, last_page: 1 } }
  await refresh.click()
  await main.getByText('Đang làm mới…').waitFor()
  assert.ok(await refresh.isDisabled())
  pending.resolve()
  pending = null
  await main.getByText('Chưa có SKU trong kho.').waitFor()
  result = sample
  for (const status of ['network', 500, 503, 403, 422]) {
    failure = status
    await page.goto(url)
    await main.getByRole('alert').waitFor()
    assert.equal(await rows.count(), 0)
    assert.doesNotMatch(await main.innerText(), /Chưa có SKU/)
    const retry = page.getByRole('button', { name: 'Thử lại' })
    if (status === 403 || status === 422) assert.equal(await retry.count(), 0)
    else {
      failure = undefined
      await retry.click()
      await rows.last().waitFor()
    }
  }

  failure = undefined
  result = { ...sample, data: [{ ...item, so_luong_ton: undefined }] }
  await page.goto(url)
  await main.getByRole('alert').waitFor()
  assert.equal(await rows.count(), 0)
  if (process.env.A09_FIXTURE) {
    result = JSON.parse(await readFile(process.env.A09_FIXTURE, 'utf8'))
    await page.goto(url)
    await rows.last().waitFor()
    assert.equal(await rows.count(), result.data.length)
    await main.getByText('Hiển thị ' + result.data.length + ' / ' + result.meta.total + ' SKU').waitFor()
    for (const [index, row] of result.data.entries()) {
      assert.equal(await rows.nth(index).getAttribute('data-variant-id'), row.ma_bien_the)
      assert.equal(await rows.nth(index).locator('td').nth(2).evaluate(el => el.lastChild.textContent), String(row.so_luong_ton))
      assert.ok((await rows.nth(index).innerText()).includes(row.ma_sku))
    }
    for (const width of [360, 768, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => document.fonts.ready)
      if (process.env.A09_OUTPUT) await page.screenshot({ path: process.env.A09_OUTPUT + '/a09-' + width + '.jpg' })
    }
    console.log('A09 · đối chiếu JSON Laravel', result.data.length, result.meta)
  }

  const count = calls.length
  await page.goto(url + '/lich-su')
  await main.getByText(/chưa khả dụng/).waitFor()
  assert.equal(await rows.count(), 0)
  role = 'user'
  await page.goto(url)
  await page.getByText(/403 — Không có quyền truy cập/).waitFor()
  role = null
  await page.goto(url)
  await page.waitForURL('**/dang-nhap?**', { timeout: 6500 })
  assert.equal(new URL(page.url()).searchParams.get('returnTo'), '/admin/kho')
  assert.equal(calls.length, count)
  role = 'admin'
  failure = 401
  await page.goto(url)
  await page.waitForURL('**/dang-nhap?**', { timeout: 6500 })
  assert.equal(calls.length, count + 1)
  for (const request of calls) assert.deepEqual(request, ['GET', '/api/v1/admin/inventory', { page: '1', per_page: '12' }])
  assert.deepEqual(issues, [])
  console.log('A09-01 OK · SKU, tồn, trạng thái, ảnh, làm mới, lỗi, quyền và responsive')
}

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
      await check(await browser.newPage(), 'http://127.0.0.1:' + server.httpServer.address().port)
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
