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
  { ...item, ma_bien_the: '9007199254740993', ma_sku: 'TEST-PK-' + 'A'.repeat(56), ten_san_pham: 'Mũ ' + 'A'.repeat(100),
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
  assert.doesNotMatch(await main.innerText(), /khong_ap_dung|Xác nhận/)
  await main.getByLabel('Ảnh không khả dụng').nth(1).waitFor()
  await rows.first().locator('img').evaluate(img => img.decode())
  for (const width of [360, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    for (const action of ['Nhập hàng', 'Điều chỉnh tồn', 'Xem lịch sử']) {
      await rows.first().getByText(action, { exact: true }).click({ trial: true })
    }
    assert.ok(await rows.first().locator('.inventory-count').evaluate(el => el.scrollWidth <= el.clientWidth))
    assert.ok(await rows.last().getByText('TEST-PK-' + 'A'.repeat(56)).isVisible())
    if (process.env.A09_OUTPUT) await page.screenshot({ path: process.env.A09_OUTPUT + '/list-' + width + '.jpg' })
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
    await main.getByText('Hiển thị 1–' + result.data.length + ' trong ' + result.meta.total + ' SKU').waitFor()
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

  result = sample
  await page.goto(url + '/lich-su')
  await main.getByText('Chọn SKU để xem lịch sử').waitFor()
  await main.getByText('Xem lịch sử').first().waitFor()
  assert.equal(calls.at(-1)[1], '/api/v1/admin/inventory')
  const count = calls.length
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
  for (const request of calls) assert.deepEqual(request, ['GET', '/api/v1/admin/inventory', { page: '1', per_page: '12', trang_thai_ton: 'tat_ca' }])
  assert.deepEqual(issues, [])
  role = 'admin'
  failure = undefined
  await checkFilters(page, url, origin)
  assert.deepEqual(issues, [])
  console.log('A09-01 OK · SKU, tồn, trạng thái, ảnh, làm mới, lỗi, quyền và responsive')
}

async function checkFilters(page, url, origin) {
  const rows = Array.from({ length: 61 }, (_, i) => ({
    ...item, ma_bien_the: String(i + 1), ma_sku: 'GCT3-A-' + (i + 1),
    ten_san_pham: i === 60 ? 'Xe thử Đỏ %_!' : 'Giant ' + (i + 1),
    trang_thai_ton: ['con_hang', 'sap_het', 'het_hang'][i % 3],
  }))
  const calls = []
  const slow = Promise.withResolvers()
  let limit = rows.length
  const endpoint = '**/api/v1/admin/inventory?*'
  await page.route(endpoint, async route => {
    const request = route.request()
    const query = new URL(request.url()).searchParams
    const q = query.get('q') ?? ''
    const status = query.get('trang_thai_ton')
    const current = Number(query.get('page'))
    const size = Number(query.get('per_page'))
    calls.push(Object.fromEntries(query))
    const results = rows.slice(0, limit).filter(row =>
      (status === 'tat_ca' || row.trang_thai_ton === status) &&
      [row.ten_san_pham, row.ma_sku].some(value => value.toLowerCase().includes(q.toLowerCase())))
    if (q === 'GCT3-A-2') await slow.promise
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
    if (q === 'invalid') return route.fulfill({ status: 422, headers, json: {} })
    return route.fulfill({ headers, json: {
      data: results.slice((current - 1) * size, current * size),
      meta: { page: current, per_page: size, total: results.length, last_page: Math.max(1, Math.ceil(results.length / size)) },
    } })
  })
  const search = page.getByRole('searchbox')
  const status = page.getByLabel('Trạng thái tồn kho')
  const size = page.getByLabel('Số SKU mỗi trang')
  const button = name => page.getByRole('button', { name, exact: true })
  const next = button('Trang sau')
  const previous = button('Trang trước')
  const reset = button('Xóa bộ lọc')
  const wait = text => page.getByText(text, { exact: true }).waitFor()
  async function submit(q) {
    await search.fill(q)
    await search.press('Enter')
  }
  await page.setViewportSize({ width: 360, height: 900 })
  const defaults = { page: '1', per_page: '12', trang_thai_ton: 'tat_ca' }
  await page.goto(url + '?page=-1&per_page=51&trang_thai_ton=bad&unexpected=x')
  await wait('Hiển thị 1–12 trong 61 SKU')
  assert.deepEqual(calls, [defaults])
  assert.ok(await previous.isDisabled())
  await next.click()
  await wait('Hiển thị 13–24 trong 61 SKU')
  await size.selectOption('24')
  await wait('Hiển thị 1–24 trong 61 SKU')
  await button('Trang 3').click()
  await wait('Hiển thị 49–61 trong 61 SKU')
  assert.ok(await next.isDisabled())
  await previous.click()
  await wait('Trang 2 / 3')
  await size.selectOption('50')
  await wait('Hiển thị 1–50 trong 61 SKU')
  await reset.click()
  await wait('Trang 1 / 6')
  await next.click()
  await wait('Trang 2 / 6')
  await submit('  gct3-A-61  ')
  await wait('GCT3-A-61')
  assert.deepEqual(calls.at(-1), { ...defaults, q: 'gct3-A-61' })
  assert.ok(await next.isDisabled() && await previous.isDisabled())
  const count = calls.length
  await submit(' gct3-A-61 ')
  await search.fill('x'.repeat(281))
  await wait('Từ khóa tối đa 280 ký tự.')
  assert.equal(calls.length, count)
  await search.fill('Xe thử')
  await search.fill('Xe thử Đỏ %_!')
  await wait('Hiển thị 1–1 trong 1 SKU')
  assert.equal(calls.length, count + 1)
  assert.equal(calls.at(-1).q, 'Xe thử Đỏ %_!')
  await button('Xóa từ khóa').click()
  await wait('Trang 1 / 6')
  await next.click()
  await wait('Trang 2 / 6')
  for (const [value, total] of [['het_hang', 20], ['sap_het', 20], ['con_hang', 21]]) {
    await status.selectOption(value)
    await wait('Hiển thị 1–12 trong ' + total + ' SKU')
    assert.deepEqual(calls.at(-1), { ...defaults, trang_thai_ton: value })
  }
  await submit('Giant')
  await wait('Hiển thị 1–12 trong 20 SKU')
  await next.click()
  await wait('Hiển thị 13–20 trong 20 SKU')
  await page.reload()
  await wait('Trang 2 / 2')
  assert.equal(await search.inputValue(), 'Giant')
  assert.equal(await status.inputValue(), 'con_hang')
  assert.deepEqual(calls.at(-1), { q: 'Giant', page: '2', per_page: '12', trang_thai_ton: 'con_hang' })
  await status.selectOption('sap_het')
  await wait('Trang 1 / 2')
  await page.goBack()
  await wait('Trang 2 / 2')
  assert.equal(await status.inputValue(), 'con_hang')
  await page.goForward()
  await wait('Trang 1 / 2')
  assert.equal(await status.inputValue(), 'sap_het')
  await submit('Không khớp')
  await wait('Không tìm thấy SKU phù hợp.')
  await reset.click()
  await wait('Trang 1 / 6')
  assert.equal(new URL(page.url()).search, '')
  await submit('invalid')
  await wait('Tham số truy vấn tồn kho không hợp lệ.')
  await submit('   ')
  await wait('Trang 1 / 6')
  const started = page.waitForRequest(req => new URL(req.url()).searchParams.get('q') === 'GCT3-A-2', { timeout: 6000 })
  await submit('GCT3-A-2')
  await started
  await submit('GCT3-A-61')
  await wait('GCT3-A-61')
  slow.resolve()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await page.locator('tbody tr').count(), 1)
  await wait('GCT3-A-61')

  await page.goto(url + '?page=99')
  await wait('Hiển thị 61–61 trong 61 SKU')
  assert.equal(new URL(page.url()).searchParams.get('page'), '6')
  limit = 25
  await button('Làm mới').click()
  await wait('Hiển thị 25–25 trong 25 SKU')
  assert.equal(new URL(page.url()).searchParams.get('page'), '3')
  limit = 1
  await status.selectOption('het_hang')
  await wait('Không có sản phẩm thuộc trạng thái đã chọn.')
  for (const query of calls) {
    assert.ok(Object.keys(query).every(key => ['q', 'trang_thai_ton', 'page', 'per_page'].includes(key)))
    assert.ok(Number(query.page) >= 1 && Number(query.per_page) <= 50)
  }
  console.log('A09-05/06/07 OK · tìm kiếm, trạng thái, phân trang, URL, debounce, phản hồi chậm')
}

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
      const origin = 'http://127.0.0.1:' + server.httpServer.address().port
      await check(await browser.newPage(), origin)
      await require('./check-inventory-history.cjs')(await browser.newPage(), origin, sample.data)
      await require('./check-inventory-movements.cjs')(await browser.newPage(), origin, item)
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
