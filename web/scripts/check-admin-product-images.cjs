// Sau npm run build, chạy node scripts/check-admin-product-images.cjs với playwright-core và Chrome.
const assert = require('node:assert/strict')
const run = require('./check-admin-images.cjs')

async function responsive(page, origin) {
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const sku = 'VELO7-TEST-' + 'A'.repeat(42)
  const color = 'Xanh ngọc phối đen và bạc'
  const variant = { ma_bien_the: '99', ma_sku: sku, mau_sac: color, kich_thuoc_khung: 'XL', kich_thuoc_banh: '700C' }
  const requests = []
  const release = Promise.withResolvers()
  await page.route('**/api/v1/**', route => {
    const req = route.request()
    const { pathname, searchParams } = new URL(req.url())
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
    const send = (data, meta) => route.fulfill({ headers, json: { data, meta } })
    if (req.method() !== 'GET') {
      errors.push(req.method() + ' ' + pathname)
      return route.abort()
    }
    if (pathname.endsWith('/me')) return send({ ma_nguoi_dung: '1', vai_tro: 'admin',
      ho_ten: 'Admin', ten_dang_nhap: 'admin', email: 'admin@example.test', trang_thai_hoat_dong: true })
    if (pathname.endsWith('/admin/products')) {
      const data = ['8', '9', '10'].map(id => ({ ma_san_pham: id, ten_san_pham: 'Mẫu ' + id, so_bien_the: 1 }))
      return send(data, { page: 1, per_page: 12, total: 3, last_page: 1 })
    }
    const match = pathname.match(/\/admin\/products\/(\d+)(?:\/(variants|images)(?:\/(\d+))?)?$/)
    if (!match) return route.fulfill({ status: 404, headers, json: {} })
    const [, id, group, image] = match
    if (!group) return send({ ma_san_pham: id, ten_san_pham: 'Xe thử ' + id + ' ' + 'VELO'.repeat(30), trang_thai_ban: true })
    const meta = { page: 1, per_page: Number(searchParams.get('per_page')), total: 1, last_page: 1 }
    if (group === 'variants') return send([{ ...variant, ma_san_pham: id }], meta)
    const row = { ma_san_pham: id, ma_hinh_anh: id, ma_bien_the: '99',
      la_anh_chinh: true, thu_tu_hien_thi: 1, duong_dan_anh: '/images/xe2.jpg' }
    if (image) return send(row)
    requests.push(id)
    if (id === '8' || id === '9') return release.promise.then(() => send([row], meta))
    return send([row], meta)
  })
  const base = origin + '/admin/hinh-anh?xe='
  const dialog = page.getByRole('dialog')
  const button = name => page.getByRole('button', { name, exact: true })
  async function checkSize(width, label) {
    await page.evaluate(() => document.fonts.ready)
    assert.ok(await page.evaluate(() => {
      const d = document.querySelector('dialog[open]')
      if (document.documentElement.scrollWidth > innerWidth) return false
      if (!d) return true
      const rect = d.getBoundingClientRect()
      return rect.top >= 0 && rect.bottom <= innerHeight + 1 && d.scrollWidth <= d.clientWidth
    }), width + ' · ' + label)
    if (process.env.A08_OUTPUT) await page.screenshot({
      animations: 'disabled', path: process.env.A08_OUTPUT + '/a08-' + label + '-' + width + '.jpg',
    })
  }
  async function escape() {
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
  }
  await page.goto(base + '7')
  await page.locator('.image-grid article').waitFor()
  const png = await page.evaluate(() => document.createElement('canvas').toDataURL().split(',')[1])
  const files = Array.from({ length: 10 }, (_, i) => ({
    name: i + 'a'.repeat(90) + '.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64'),
  }))
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const filter = page.getByLabel('Phạm vi ảnh')
    await filter.selectOption('')
    await filter.selectOption('99')
    await page.locator('.image-grid article').waitFor()
    const full = sku + ' – ' + color + ' – XL – Bánh 700C'
    assert.equal(await page.locator('.panel .image-scope small').innerText(), full)
    await checkSize(width, 'list')
    await filter.focus()
    await page.keyboard.press('Tab')
    const add = button('Thêm hình ảnh')
    assert.ok(await add.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'))
    await page.keyboard.press('Enter')
    await dialog.locator('input[type=file]').setInputFiles(files)
    await dialog.getByText('Đã chọn 10/10 ảnh').waitFor()
    assert.equal(await dialog.locator('.image-scope small').innerText(), full)
    assert.ok(await dialog.locator('.upload-list').evaluate(el => el.scrollHeight > el.clientHeight))
    await dialog.locator('.upload-file').last().scrollIntoViewIfNeeded()
    await button('Tải ảnh lên').click({ trial: true })
    await checkSize(width, 'upload')
    await escape()
    await button('Chỉnh sửa').click()
    await dialog.getByLabel('Thứ tự hiển thị').fill('2')
    await button('Lưu thay đổi').click({ trial: true })
    await checkSize(width, 'edit')
    await escape()
    await button('Xóa').click()
    await dialog.getByText(/ảnh cuối cùng/).waitFor()
    await button('Xác nhận xóa').click({ trial: true })
    await checkSize(width, 'delete')
    await escape()
    assert.equal(await page.locator('dialog').count(), 0)
    console.log('A08 ' + width + 'x900 · tên dài, bàn phím, lọc, upload 10 ảnh, sửa, xóa OK')
  }
  for (const id of ['8', '9', '10']) {
    await page.getByText('Đổi sản phẩm', { exact: true }).click()
    const started = page.waitForRequest(req => new URL(req.url()).pathname.endsWith('/products/' + id + '/images'), { timeout: 7000 })
    await page.locator('.variant-picker a').filter({ hasText: 'Mẫu ' + id }).click()
    await started
  }
  await page.getByText(/#10 · Thứ tự/).waitFor()
  release.resolve()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.deepEqual(requests.filter(id => id !== '7'), ['8', '9', '10'])
  assert.match(await page.locator('.image-grid').innerText(), /#10 · Thứ tự/)
  assert.deepEqual(errors, [])
  console.log('A08 · đổi liên tục ba sản phẩm, không trùng request và không ghi đè dữ liệu OK')
}

run(responsive).catch(error => { console.error(error); process.exitCode = 1 })
