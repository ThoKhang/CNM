const assert = require('node:assert/strict')

module.exports = async function checkHistory(page, origin, items) {
  page.setDefaultTimeout(6000)
  const url = origin + '/admin/kho'
  const id = items[0].ma_bien_the
  const direct = url + '/lich-su?ma_bien_the=' + id
  const root = '/api/v1/admin/inventory'
  const order = 'XD-20261229-ABC123'
  const records = ['tra_hang', 'giu_hang', 'dieu_chinh', 'nhap_hang'].map((type, i) => ({
    ma_bien_the: id, ma_sku: items[0].ma_sku, ten_san_pham: items[0].ten_san_pham,
    ma_lich_su_ton_kho: String(BigInt(id) - BigInt(i)), loai_bien_dong: type,
    so_luong_truoc: [12, 13, 15, 10][i], so_luong_thay_doi: [1, -1, -2, 5][i],
    so_luong_sau: [13, 12, 13, 15][i], ngay_tao: '2026-12-28T18:15:00.000000Z',
    ma_don_hang: i < 2 ? '9007199254740993' : null, ma_hien_thi_don_hang: i < 2 ? order : null,
    ten_nguoi_thuc_hien: i < 2 ? null : 'Quản trị viên', ghi_chu: i < 2 ? null : 'Kiểm kê',
  }))
  const calls = []
  const errors = []
  let failure
  page.on('pageerror', err => errors.push(err.message))
  await page.route('**/api/v1/**', route => {
    const req = route.request()
    const { pathname, searchParams } = new URL(req.url())
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
    const send = (json, status = 200) => route.fulfill({ json, status, headers })
    if (pathname.endsWith('/me')) return send({ data: {
      ma_nguoi_dung: '1', ho_ten: 'Admin', ten_dang_nhap: 'admin', vai_tro: 'admin',
      email: 'admin@example.test', trang_thai_hoat_dong: true,
    } })
    const params = Object.fromEntries(searchParams)
    const current = Number(params.page), size = Number(params.per_page)
    const list = rows => send({ data: rows.slice((current - 1) * size, current * size),
      meta: { page: current, per_page: size, total: rows.length, last_page: Math.ceil(rows.length / size) || 1 } })
    if (pathname === root) return list(items.filter(x => !params.q || x.ma_sku.includes(params.q)))
    if (!pathname.endsWith('/history')) return send({}, 404)
    calls.push({ pathname, params, method: req.method() })
    if (failure === 'network') return route.abort()
    if (failure === 'wrong') return list([{ ...records[0], ma_bien_the: '999' }])
    if (failure) return send({}, failure)
    return list(records.filter(x => pathname === root + '/' + id + '/history' &&
      (!params.q || x.ma_hien_thi_don_hang?.includes(params.q)) &&
      (!params.loai_bien_dong || x.loai_bien_dong === params.loai_bien_dong)))
  })
  const main = page.locator('main')
  const rows = main.locator('tbody tr')
  const apply = () => main.getByText('Áp dụng', { exact: true }).click()
  const ready = async n => {
    await rows.nth(n - 1).waitFor()
    await main.locator('.history-table[aria-busy=false]').waitFor()
    assert.equal(await rows.count(), n)
  }
  await page.goto(url + '?q=TEST-S&trang_thai_ton=sap_het')
  await main.getByText('Xem lịch sử').click()
  await ready(4)
  assert.equal(page.url(), direct)
  await main.getByText('Quay lại kho').click()
  assert.equal(new URL(page.url()).searchParams.get('trang_thai_ton'), 'sap_het')
  assert.equal(new URL(page.url()).searchParams.get('q'), 'TEST-S')
  await page.goto(direct)
  await ready(4)
  await page.reload()
  await ready(4)
  await main.getByText('Tồn hiện tại: 7').waitFor()
  assert.match(await rows.first().innerText(), /01:15:00.*29\/12\/2026/)
  assert.equal(await rows.first().locator('td').nth(6).innerText(), '—')
  assert.equal(await rows.last().locator('td').nth(5).innerText(), '—')
  assert.ok((await rows.first().innerText()).includes(id))
  for (const width of [360, 768, 1280, 1366]) {
    await page.setViewportSize({ width, height: 900 })
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    await main.getByRole('button', { name: 'Áp dụng' }).click({ trial: true })
    assert.ok(await main.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    if (process.env.A09_OUTPUT) await page.screenshot({ path: process.env.A09_OUTPUT + '/history-' + width + '.jpg' })
  }
  for (const [i, label] of ['Trả hàng khi hủy đơn', 'Giữ hàng theo đơn', 'Điều chỉnh', 'Nhập hàng'].entries()) {
    await main.getByLabel('Loại biến động').selectOption(records[i].loai_bien_dong)
    await apply()
    await ready(1)
    assert.ok((await rows.innerText()).includes(label))
    assert.equal(await rows.locator('strong').innerText(), ['+1', '-1', '-2', '+5'][i])
  }
  await main.getByLabel('Loại biến động').selectOption('')
  await main.getByLabel('Mã đơn hàng').fill('X'.repeat(41))
  await main.getByRole('alert').waitFor()
  await main.getByLabel('Mã đơn hàng').fill(order)
  await main.getByLabel('Từ ngày').fill('2026-12-29')
  await main.getByLabel('Đến ngày').fill('2026-12-28')
  await main.getByText(/Ngày kết thúc/).waitFor()
  assert.ok(await main.getByText('Áp dụng').isDisabled())
  await main.getByLabel('Đến ngày').fill('2026-12-29')
  await apply()
  await ready(2)
  assert.deepEqual(calls.at(-1).params, { page: '1', per_page: '12', q: order, tu_ngay: '2026-12-29', den_ngay: '2026-12-29' })
  await main.getByLabel('Mã đơn hàng').fill('XYZ')
  await apply()
  await main.getByText('Không tìm thấy giao dịch theo bộ lọc.').waitFor()
  await page.goto(direct + '&per_page=2')
  await ready(2)
  await page.setViewportSize({ width: 360, height: 900 })
  await main.getByLabel('Trang sau').click()
  await main.getByText('Trang 2 / 2').waitFor()
  await main.getByLabel('Số dòng mỗi trang').selectOption('24')
  await page.waitForURL('**per_page=24')
  await ready(4)
  assert.equal(calls.at(-1).params.page, '1')
  await main.getByText('Chọn SKU khác').click()
  await main.getByPlaceholder('Tìm SKU hoặc tên sản phẩm').fill('TEST-M')
  await main.getByRole('button', { name: 'Tìm SKU' }).click()
  await main.locator('.history-choice').filter({ hasText: 'TEST-M' }).click()
  await main.getByText('SKU chưa có biến động.').waitFor()
  assert.equal(await rows.count(), 0)
  assert.equal(calls.at(-1).pathname, root + '/' + items[1].ma_bien_the + '/history')
  // Đổi SKU trong lúc lịch sử cũ đang chờ phản hồi.
  const delayed = Promise.withResolvers()
  const started = Promise.withResolvers()
  await page.route('**/inventory/' + id + '/history?*', async route => {
    started.resolve()
    await delayed.promise
    await route.fallback()
  }, { times: 1 })
  await page.goto(direct)
  await started.promise
  await main.getByText('Chọn SKU khác').click()
  await main.locator('.history-choice').filter({ hasText: 'TEST-M' }).click()
  await main.getByText('SKU chưa có biến động.').waitFor()
  delayed.resolve()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.equal(await rows.count(), 0)
  assert.ok(page.url().endsWith(items[1].ma_bien_the))
  for (failure of [403, 404, 422, 503, 'network', 'wrong', 401]) {
    await page.goto(direct)
    if (failure === 401) await page.waitForURL('**/dang-nhap?**')
    else await main.getByRole('alert').first().waitFor()
    assert.equal(await rows.count(), 0)
  }
  for (const { method, params } of calls) {
    assert.equal(method, 'GET')
    assert.ok(Object.keys(params).every(k => ['page', 'per_page', 'loai_bien_dong', 'q', 'tu_ngay', 'den_ngay'].includes(k)))
  }
  assert.deepEqual(errors, [])
  console.log('A09-04/08 OK · SKU, đối soát, lọc, phân trang, múi giờ, quyền, lỗi')
}
