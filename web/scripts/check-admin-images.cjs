// Chạy sau npm run build với playwright-core và Chrome.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

const root = '/api/v1/admin/products'
const id = '18446744073709551615'
const products = Array.from({ length: 13 }, (_, index) => ({
  ma_san_pham: index === 12 ? id : String(index + 1),
  ten_san_pham: index === 12 ? 'Giant TCR Advanced' : 'Xe ' + (index + 1),
  so_bien_the: index === 12 ? 51 : 0, trang_thai_ban: true,
}))
const variants = Array.from({ length: 51 }, (_, index) => ({
  ma_san_pham: id, ma_bien_the: index === 50 ? id : String(index + 1), ma_sku: 'SKU-' + (index + 1),
  mau_sac: 'Xanh ngọc', kich_thuoc_khung: 'M', kich_thuoc_banh: '700C',
}))
const images = Array.from({ length: 14 }, (_, index) => ({
  ma_hinh_anh: String(index + 1), ma_san_pham: id,
  ma_bien_the: index === 0 ? null : index === 1 ? id : String(index),
  duong_dan_anh: index === 2 ? null : index === 3 ? '/images/absent.jpg' : '/images/xe3.jpg',
  la_anh_chinh: index < 2, thu_tu_hien_thi: index,
}))

async function check(page, origin) {
  const url = origin + '/admin/hinh-anh'
  const calls = []
  const errors = []
  let failure
  let role = 'admin'
  const gate = Promise.withResolvers()
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(6000)
  await page.route('**/api/v1/**', route => {
    const { pathname, searchParams: params } = new URL(route.request().url())
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
    const send = (json, status = 200) => route.fulfill({ json, status, headers })
    if (pathname.endsWith('/me') && !role) return send({}, 401)
    if (pathname.endsWith('/me')) return send({ data: {
      ma_nguoi_dung: '1', ho_ten: 'Admin', ten_dang_nhap: 'admin', vai_tro: role,
      email: 'admin@example.test', trang_thai_hoat_dong: true,
    } })
    if (!pathname.startsWith(root)) return send({}, 404)
    if (route.request().method() !== 'GET') errors.push('Unexpected write')
    const list = rows => {
      const page = Number(params.get('page'))
      const size = Number(params.get('per_page'))
      return send({ data: rows.slice((page - 1) * size, page * size), meta: {
        page, per_page: size, total: rows.length, last_page: Math.max(1, Math.ceil(rows.length / size)),
      } })
    }
    if (pathname === root) return list(products.filter(p => p.ten_san_pham.includes(params.get('q') || '')))
    const [key, resource] = pathname.slice(root.length + 1).split('/')
    const product = products.find(p => p.ma_san_pham === key)
    if (!product) return send({}, 404)
    if (!resource) return send({ data: product })
    if (resource === 'variants') return list(key === id ? variants : [])
    if (resource !== 'images') return send({}, 404)
    calls.push(Object.fromEntries(params))
    if (key !== id) return list([])
    if (failure === 'network') return route.abort()
    if (failure === 'delay') return gate.promise.then(() => list(images))
    if (failure) return send({ code: 'KHONG_CO_QUYEN' }, failure)
    const sku = params.get('ma_bien_the')
    const scope = params.get('pham_vi')
    return list(images.filter(i => sku ? i.ma_bien_the === sku :
      scope === 'chung' ? i.ma_bien_the === null : scope === 'sku' ? i.ma_bien_the !== null : true))
  })

  const cards = page.locator('.image-grid article')
  const filter = page.getByRole('combobox', { name: 'Phạm vi ảnh' })
  const picker = page.locator('.variant-picker')
  const next = page.getByLabel('Trang sau')
  const change = page.getByText('Đổi sản phẩm', { exact: true })
  await page.goto(url)
  await picker.getByRole('link').first().waitFor()
  assert.equal(calls.length, 0)
  await next.click()
  await picker.getByText(/Giant TCR/).waitFor()
  const search = page.getByRole('searchbox')
  await search.fill('Giant')
  await search.press('Enter')
  await page.waitForURL(url + '?q=Giant')
  await picker.getByText(/Giant TCR/).click()
  await cards.first().waitFor()
  assert.equal(page.url(), url + '?xe=' + id)
  assert.equal(await cards.count(), 12)
  assert.deepEqual(calls.at(-1), { page: '1', per_page: '12' })
  await page.getByText('Ảnh không khả dụng').nth(1).waitFor()
  assert.equal(await cards.getByText('Ảnh chính', { exact: true }).count(), 2)
  await page.locator('.image-preview img').first().evaluate(i => i.decode())
  for (const width of [1280, 768, 360]) {
    await page.setViewportSize({ width, height: 900 })
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    if (process.env.A08_OUTPUT) await page.screenshot({ path: process.env.A08_OUTPUT + '/a08-' + width + '.jpg' })
  }
  await cards.first().getByRole('button', { name: /Phóng to/ }).click()
  await page.locator('dialog img').evaluate(i => i.decode())
  await page.keyboard.press('Escape')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await next.click()
  await page.getByText('Trang 2 / 2').waitFor()
  assert.equal(await cards.count(), 2)
  for (const [value, total, params] of [
    ['chung', 1, { pham_vi: 'chung' }],
    ['sku', 13, { pham_vi: 'sku' }],
    [id, 1, { ma_bien_the: id }],
  ]) {
    await filter.selectOption(value)
    await page.getByText('Tổng cộng ' + total, { exact: true }).waitFor()
    assert.deepEqual(calls.at(-1), { page: '1', per_page: '12', ...params })
  }
  await page.reload()
  await cards.first().waitFor()
  assert.equal(await filter.inputValue(), id)
  assert.match(await cards.first().innerText(), /SKU-51 – Xanh ngọc – M – Bánh 700C/)
  await filter.selectOption('50')
  await page.getByText('Không có ảnh phù hợp với bộ lọc.').waitFor()
  failure = 'delay'
  const pending = page.waitForRequest(req => req.url().includes('/images?'))
  await filter.selectOption('')
  await pending
  await change.click()
  await picker.getByRole('link').first().click()
  gate.resolve()
  await page.getByText('Sản phẩm chưa có ảnh.').waitFor()
  assert.equal(await filter.inputValue(), '')
  assert.equal(await cards.count(), 0)
  assert.deepEqual(calls.at(-1), { page: '1', per_page: '12' })
  for (const status of ['network', 500, 503, 403, 422]) {
    failure = status
    await page.goto(url + '?xe=' + id)
    await page.locator('main [role=alert]').waitFor()
    assert.equal(await cards.count(), 0)
    if (status === 403 || status === 422) continue
    failure = undefined
    await page.getByRole('button', { name: 'Thử lại' }).click()
    await cards.first().waitFor()
  }
  failure = undefined
  await checkEdit(page, url, origin)
  await require('./check-image-actions.cjs')(page, url, origin)
  await checkUpload(page, url, origin)
  await page.goto(url + '?xe=999')
  await page.getByText(/Không tìm thấy sản phẩm/).waitFor()
  role = 'user'
  await page.goto(url)
  await page.getByText(/403 — Không có quyền truy cập/).waitFor()
  role = null
  await page.goto(url + '?xe=' + id)
  await page.waitForURL('**/dang-nhap?**', { timeout: 6000 })
  assert.equal(new URL(page.url()).searchParams.get('returnTo'), '/admin/hinh-anh?xe=' + id)
  assert.deepEqual(errors, [])
  console.log('A08 OK · chọn sản phẩm, ảnh, SKU, phân trang, modal, đổi sản phẩm, lỗi, thử lại, phân quyền')
}

async function checkEdit(page, url, origin) {
  const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, headers }))
  const product = '12'
  const choices = variants.map((row, i) => ({ ...row, ma_san_pham: product,
    kich_thuoc_khung: i === 0 ? 'S' : 'M', trang_thai_ban: true, gia_ban: 100000, so_luong_ton: 2 }))
  const rows = [null, null, '1', id, '1'].map((sku, i) => ({
    ...images[0], ma_hinh_anh: String(i + 1), ma_san_pham: product, ma_bien_the: sku,
    la_anh_chinh: [0, 2, 3].includes(i), duong_dan_anh: '/images/xe' + (i % 4) + '.jpg',
  }))
  const patches = []
  let failure
  await page.route('**/products/12/**', route => {
    const req = route.request()
    const { pathname, searchParams } = new URL(req.url())
    const send = (json, status = 200) => route.fulfill({ json, headers, status })
    const list = data => {
      const page = Number(searchParams.get('page'))
      const size = Number(searchParams.get('per_page'))
      return send({ data: data.slice((page - 1) * size, page * size),
        meta: { page, per_page: size, total: data.length, last_page: Math.ceil(data.length / size) } })
    }
    if (pathname.endsWith('/variants')) return list(choices)
    if (pathname.endsWith('/images')) return list(rows)
    const row = rows.find(item => item.ma_hinh_anh === pathname.split('/').at(-1))
    if (!row || failure === 404) return send({}, 404)
    if (req.method() === 'GET') return send({ data: row })
    if (req.method() !== 'PATCH') return send({}, 405)
    const patch = req.postDataJSON()
    patches.push(patch)
    if (failure === 'network') return route.abort()
    if (failure) return send({ errors: { ma_bien_the: ['Ảnh đã có trong phạm vi đích.'] } }, failure)
    const next = 'ma_bien_the' in patch ? patch.ma_bien_the : row.ma_bien_the
    const others = rows.filter(item => item !== row && item.ma_bien_the === next)
    if (patch.la_anh_chinh) others.forEach(item => { item.la_anh_chinh = false })
    if (row.ma_bien_the !== next && others.some(item => item.la_anh_chinh)) row.la_anh_chinh = false
    Object.assign(row, patch)
    return send({ data: row })
  })
  await page.goto(url + '?xe=' + product)
  const modal = page.getByRole('dialog')
  const scope = modal.getByLabel('Phạm vi mới')
  const cover = modal.getByLabel('Ảnh chính trong phạm vi đã chọn')
  const save = modal.getByText('Lưu thay đổi')
  const card = n => page.locator('.image-grid article').filter({ hasText: '#' + n + ' ·' })
  async function open(n, star = false) {
    await card(n).getByText(star ? 'Đặt làm ảnh chính' : 'Chỉnh sửa', { exact: true }).click()
    await scope.waitFor()
  }
  async function submit(expected) {
    const before = patches.length
    await save.click()
    await modal.waitFor({ state: 'hidden' })
    assert.equal(patches.length, before + 1)
    assert.deepEqual(patches.at(-1), expected)
  }
  await open(2)
  assert.ok(await save.isDisabled())
  assert.equal(await scope.locator('option').count(), 52)
  assert.match(await scope.locator('option').nth(1).textContent(), /Xanh ngọc – S/)
  assert.match(await scope.locator('option').last().textContent(), /Xanh ngọc – M/)
  await scope.selectOption(id)
  await page.keyboard.press('Escape')
  await open(3)
  assert.equal(await scope.inputValue(), '1')
  await modal.getByText('Hủy').click()
  assert.equal(patches.length, 0)
  await open(2)
  await scope.selectOption(id)
  if (process.env.A08_OUTPUT) await page.screenshot({ animations: 'disabled', path: process.env.A08_OUTPUT + '/a08-edit.jpg' })
  await submit({ ma_bien_the: id })
  await open(2)
  await scope.selectOption('1')
  await submit({ ma_bien_the: '1' })
  await open(2)
  await scope.selectOption('')
  await submit({ ma_bien_the: null })
  await open(2, true)
  await submit({ la_anh_chinh: true })
  await card(2).getByText('Ảnh chính', { exact: true }).waitFor()
  await open(1, true)
  await submit({ la_anh_chinh: true })
  await open(5, true)
  await submit({ la_anh_chinh: true })
  assert.deepEqual(rows.map(r => r.la_anh_chinh), [true, false, false, true, true])
  await open(5)
  await scope.selectOption(id)
  await submit({ ma_bien_the: id })
  await card(5).getByText('Đặt làm ảnh chính').waitFor()
  await open(2)
  await scope.selectOption(id)
  await cover.selectOption('primary')
  await submit({ ma_bien_the: id, la_anh_chinh: true })
  await page.reload()
  await card(2).getByText('Ảnh chính', { exact: true }).waitFor()
  assert.match(await card(2).innerText(), /SKU-51/)
  await open(3)
  await scope.evaluate(el => el.add(new Option('Ngoài sản phẩm', '9999')))
  await scope.selectOption('9999')
  assert.ok(await save.isDisabled())
  await scope.selectOption(id)
  for (const [code, pattern] of [[422, /Ảnh đã có/], [500, /Máy chủ/], ['network', /Mất kết nối/], [409, /Xung đột/]]) {
    failure = code
    await save.click()
    await modal.getByText(pattern).waitFor()
    assert.equal(await scope.inputValue(), id)
  }
  failure = undefined
  await modal.getByText('Tải lại ảnh').click()
  await scope.selectOption(id)
  const before = patches.length
  rows[2].thu_tu_hien_thi++
  await save.click()
  await modal.getByText(/Dữ liệu ảnh đã thay đổi/).waitFor()
  assert.equal(patches.length, before)
  await modal.getByText('Hủy').click()
  failure = 404
  await card(3).getByText('Chỉnh sửa').click()
  await modal.getByText(/Không tìm thấy ảnh/).waitFor()
  await page.keyboard.press('Escape')

  const photos = sku => rows.filter(row => row.ma_bien_the === sku)
    .sort((a, b) => Number(b.la_anh_chinh) - Number(a.la_anh_chinh))
  await page.route('**/api/v1/products/xe-thu-a08', route => route.fulfill({ headers, json: { data: {
    ...products[11], duong_dan_tinh: 'xe-thu-a08', danh_muc: { ten_danh_muc: 'Xe', duong_dan_tinh: 'xe' },
    thuong_hieu: { ten_thuong_hieu: 'Xe thử' }, hinh_anh: photos(null),
    bien_the: [{ ...choices.at(-1), hinh_anh: photos(id) }],
  } } }))
  await page.goto(origin + '/san-pham/xe-thu-a08')
  assert.equal(await page.locator('.main-image img').getAttribute('src'), rows[1].duong_dan_anh)
  console.log('A08 OK · chi tiết, PATCH, đổi SKU, ảnh chính, xung đột, F5 và K06')
}

async function checkUpload(page, url, origin) {
  const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
  await page.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204, headers }))
  const requests = []
  let status = 201
  let hold
  await page.route('**/products/' + id + '/images', async route => {
    const req = route.request()
    if (req.method() !== 'POST') return route.fallback()
    const fields = await page.evaluate(() => window.sent)
    requests.push({ fields, type: req.headers()['content-type'] })
    if (hold) await hold.promise
    if (!status) return route.abort()
    if (status !== 201) return route.fulfill({ status, headers, json: {
      code: 'KHONG_CO_QUYEN', message: 'Không có quyền tải ảnh.', errors: { 'hinh_anh.1': ['Ảnh thứ hai bị lỗi.'] },
    } })
    const sku = fields.find(([key]) => key === 'ma_bien_the')?.[1] ?? null
    const data = fields.filter(([key]) => key === 'hinh_anh[]').map((_, i) => ({
      ...images[0], ma_hinh_anh: String(images.length + i + 1), ma_bien_the: sku,
      la_anh_chinh: false, thu_tu_hien_thi: images.length + i,
    }))
    images.push(...data)
    return route.fulfill({ status, headers, json: { data } })
  })
  await page.goto(url + '?xe=' + id + '&pham_vi=sku&page=2')
  await page.getByText('Trang 2 / 2').waitFor()
  // Chrome bỏ phần file khỏi postData của Playwright. Quan sát FormData ngay trước khi XHR gửi.
  const fixture = await page.evaluate(() => {
    window.previews = new Set()
    const create = URL.createObjectURL
    const revoke = URL.revokeObjectURL
    URL.createObjectURL = blob => {
      const href = create(blob)
      window.previews.add(href)
      return href
    }
    URL.revokeObjectURL = href => {
      window.previews.delete(href)
      revoke(href)
    }
    const send = XMLHttpRequest.prototype.send
    XMLHttpRequest.prototype.send = function (body) {
      if (body instanceof FormData) window.sent = Array.from(body, ([k, v]) => [k, v instanceof File ? v.name : v])
      return send.call(this, body)
    }
    function picture(type, size = 10) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      return canvas.toDataURL(type).split(',')[1]
    }
    return [picture('image/jpeg'), picture('image/png'), picture('image/webp'),
      picture('image/png', 3500), picture('image/png', 11)]
  })
  const file = (name, mimeType, i) => ({ name, mimeType, buffer: Buffer.from(fixture[i], 'base64') })
  const jpg = file('a.jpg', 'image/jpeg', 0)
  const png = file('b.png', 'image/png', 1)
  const webp = file('c.webp', 'image/webp', 2)
  const ten = Array.from({ length: 10 }, (_, i) => ({ ...jpg, name: i + '.jpeg' }))
  const open = () => page.getByRole('button', { name: 'Thêm hình ảnh' }).click()
  const modal = page.getByRole('dialog')
  const input = modal.locator('input[type=file]')
  const count = n => modal.getByText('Đã chọn ' + n + '/10 ảnh').waitFor()
  const button = modal.getByRole('button', { name: 'Tải ảnh lên' })
  const alert = modal.getByRole('alert')
  await open()
  assert.ok(await button.isDisabled())
  await input.setInputFiles([...ten, png])
  await alert.getByText(/tối đa 10/).waitFor()
  await input.setInputFiles([
    { ...jpg, buffer: Buffer.alloc(5 * 1024 * 1024 + 1) }, file('big.png', 'image/png', 3),
    { ...jpg, name: 'fake.gif' }, { ...png, buffer: Buffer.from('abc') }, { ...webp, buffer: Buffer.alloc(0) },
    { ...png, name: 'mime.png', mimeType: 'image/jpeg' },
  ])
  for (const msg of ['5 MiB', '12 triệu', 'fake.gif', 'bị hỏng', 'Tệp rỗng', 'mime.png']) {
    await alert.getByText(msg).first().waitFor()
  }
  await count(0)
  await input.setInputFiles([png, file('b.png', 'image/png', 4)])
  await count(2)
  await input.setInputFiles(png)
  await alert.getByText(/Đã chọn ảnh này/).waitFor()
  await modal.getByLabel('Loại bỏ b.png').first().click()
  await count(1)
  await modal.locator('img').evaluate(img => img.decode())
  assert.equal(await page.evaluate(() => window.previews.size), 1)
  await modal.getByText('Hủy').click()
  await page.waitForFunction(() => window.previews.size === 0, null, { timeout: 3000 })
  await open()
  await count(0)
  await input.setInputFiles(jpg)
  await count(1)
  hold = Promise.withResolvers()
  const sent = page.waitForRequest(req => req.method() === 'POST', { timeout: 6000 })
  await button.evaluate(el => { el.click(); el.click() })
  await sent
  await page.keyboard.press('Escape')
  assert.ok(await button.isDisabled())
  hold.resolve()
  await modal.waitFor({ state: 'hidden' })
  assert.equal(requests.length, 1)
  assert.match(requests[0].type, /^multipart\/form-data; boundary=/)
  assert.deepEqual(requests[0].fields, [['hinh_anh[]', 'a.jpg']])
  await page.getByText('Tổng cộng 2', { exact: true }).waitFor()
  await open()
  await modal.getByRole('combobox').selectOption(id)
  await input.setInputFiles([jpg, png])
  await count(2)
  await modal.locator('.upload-drop').evaluate((drop, base64) => {
    const dataTransfer = new DataTransfer()
    const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0))
    dataTransfer.items.add(new File([bytes], 'c.webp', { type: 'image/webp' }))
    drop.dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true }))
  }, fixture[2])
  await count(3)
  if (process.env.A08_OUTPUT) await page.screenshot({ path: process.env.A08_OUTPUT + '/a08-upload.jpg' })
  assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth))
  for (const [code, message] of [[422, /b.png.*Ảnh thứ hai/], [413, /52 MiB/], [403, /Không có quyền/],
    [404, /Không tìm thấy/], [500, /Máy chủ/], [0, /tránh tạo ảnh trùng/]]) {
    status = code
    const before = requests.length
    await button.click()
    await alert.getByText(message).waitFor()
    assert.equal(requests.length, before + 1)
    await count(3)
  }
  status = 201
  await button.click()
  await modal.waitFor({ state: 'hidden' })
  assert.deepEqual(requests.at(-1).fields, [
    ['hinh_anh[]', 'a.jpg'], ['hinh_anh[]', 'b.png'], ['hinh_anh[]', 'c.webp'], ['ma_bien_the', id],
  ])
  await page.getByText('Tổng cộng 4', { exact: true }).waitFor()
  await open()
  await input.setInputFiles(ten)
  await count(10)
  await button.click()
  await modal.waitFor({ state: 'hidden' })
  await page.getByText('Trang 2 / 2').waitFor()
  assert.equal(await page.evaluate(() => window.previews.size), 0)
  await page.reload()
  await page.getByText('Tổng cộng 14', { exact: true }).waitFor()
  await page.getByText(/#28 · Thứ tự/).waitFor()
  status = 401
  await open()
  await input.setInputFiles(jpg)
  await count(1)
  await button.click()
  await page.waitForURL('**/dang-nhap?**', { timeout: 6000 })
  console.log('A08-01 OK · kiểm tra tệp, preview, multipart, ảnh chung, SKU, lỗi, gửi một lần, F5')
}

async function run(extra) {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
      const origin = 'http://127.0.0.1:' + server.httpServer.address().port
      await check(await browser.newPage(), origin)
      if (extra) await extra(await browser.newPage(), origin)
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

module.exports = run
if (require.main === module) run().catch(error => { console.error(error); process.exitCode = 1 })
