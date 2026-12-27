// Sau npm run build, chạy node scripts/check-admin-variants.cjs với playwright-core có sẵn.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

const root = '/api/v1/admin/products'
const products = ['giant-contend-3', 'mu-bao-hiem', 'xe-moi'].map((slug, i) => ({
  ma_san_pham: String(11 + i), ten_san_pham: slug, duong_dan_tinh: slug, so_bien_the: [13, 1, 0][i],
  ma_danh_muc: '1', ma_thuong_hieu: '2', danh_muc: { ten_danh_muc: 'Nhóm' },
  thuong_hieu: { ten_thuong_hieu: 'Hãng' }, gia_co_ban: 3000000, thong_so_ky_thuat: null,
}))
function variants(item) {
  const id = item.ma_san_pham
  return Array.from({ length: item.so_bien_the }, (_, i) => ({
    ma_san_pham: id, ma_bien_the: id + i, ma_sku: 'SKU-' + id + '-' + i, mau_sac: 'Đen',
    kich_thuoc_khung: id === '12' ? 'khong_ap_dung' : 'M',
    kich_thuoc_banh: id === '12' ? 'khong_ap_dung' : '27.5',
    gia_ban: 1250000, so_luong_ton: i === 1 ? 0 : 3, trang_thai_ban: i !== 2,
  }))
}

async function check(page, origin) {
  const calls = []
  const errors = []
  let failure
  const url = origin + '/admin/bien-the'
  const rows = page.locator('.variant-list tbody tr')
  const picker = page.locator('.variant-picker')
  const dialog = page.locator('dialog')
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/api/v1/**', async route => {
    const { pathname, searchParams } = new URL(route.request().url())
    const send = (json, status = 200) => route.fulfill({ json, status, headers: {
      'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true',
    } })
    if (pathname.endsWith('/me')) return send({ data: {
      ma_nguoi_dung: '1', ho_ten: 'Admin', ten_dang_nhap: 'admin', vai_tro: 'admin',
      email: 'admin@example.test', trang_thai_hoat_dong: true,
    } })
    if (!pathname.startsWith(root)) return send({}, 404)
    calls.push(pathname)
    const list = items => {
      const n = Number(searchParams.get('page'))
      const size = Number(searchParams.get('per_page'))
      return send({ data: items.slice((n - 1) * size, n * size), meta: {
        page: n, per_page: size, total: items.length, last_page: Math.max(1, Math.ceil(items.length / size)),
      } })
    }
    if (pathname === root) return list(products.filter(x => x.duong_dan_tinh.includes(searchParams.get('q') || '')))
    const [id, resource, sku] = pathname.slice(root.length + 1).split('/')
    const item = products.find(x => x.ma_san_pham === id)
    if (!item) return send({}, 404)
    if (!resource) return send({ data: item })
    if (failure === 'network') return route.abort()
    if (failure === 'denied') return send({}, 403)
    if (failure === 'delay') await gate.promise
    if (!sku) return list(variants(item))
    const data = variants(item).find(v => v.ma_bien_the === sku)
    if (!data) return send({}, 404)
    if (failure === 'mismatch') data.ma_san_pham = '999'
    return send({ data })
  })
  const gate = Promise.withResolvers()
  await page.goto(origin + '/admin/san-pham/11')
  await page.getByText('Xem biến thể', { exact: true }).click()
  await rows.first().waitFor()
  assert.equal(page.url(), url + '?xe=11')
  assert.equal(await rows.count(), 12)
  assert.deepEqual(calls.filter(path => path.includes('/variants')), [root + '/11/variants'])
  assert.match(await rows.nth(0).innerText(), /Đang bán/)
  assert.match(await rows.nth(1).innerText(), /Hết hàng/)
  assert.match(await rows.nth(2).innerText(), /Ngừng bán/)
  await rows.nth(1).locator('button').click()
  await dialog.getByText('SKU-11-1').waitFor()
  assert.equal(calls.at(-1), root + '/11/variants/111')
  await page.reload()
  await dialog.getByText('SKU-11-1').waitFor()
  await dialog.getByLabel('Đóng').click()
  await page.getByLabel('Trang sau').click()
  await rows.getByText('SKU-11-12').waitFor()
  assert.equal(await rows.count(), 1)

  await page.goto(url + '?xe=giant-contend-3')
  await page.waitForURL(url + '?xe=11')
  await rows.first().waitFor()
  for (const width of [1280, 768, 390, 360]) {
    await page.setViewportSize({ width, height: 850 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  }
  await page.goto(url)
  await picker.locator('a').first().waitFor()
  assert.equal(await rows.count(), 0)
  await picker.locator('input').fill('mu-bao')
  await picker.locator('button').first().click()
  await picker.locator('a').filter({ hasText: 'mu-bao-hiem' }).click()
  await rows.first().waitFor()
  assert.match(await rows.first().innerText(), /Không áp dụng/)
  assert.equal(await page.locator('.variant-list input').count(), 0)
  await page.getByText('Đổi sản phẩm').click()
  failure = 'delay'
  const waiting = page.waitForRequest(r => r.url().includes('/11/variants?'))
  await picker.locator('a').first().click()
  await waiting
  assert.equal(await rows.count(), 0)
  await page.getByText('Đổi sản phẩm').click()
  failure = undefined
  await picker.locator('a').last().click()
  gate.resolve()
  await page.getByText('Sản phẩm chưa có biến thể.').waitFor()
  assert.equal(await rows.count(), 0)
  for (const invalid of ['0', 'undefined', 'giant-contend', '18446744073709551616']) {
    await page.goto(url + '?xe=' + invalid)
    await picker.locator('.notice').waitFor()
    assert.equal(await rows.count(), 0)
  }
  assert(calls.every(path => path === root || /^\/\d+(\/variants(\/\d+)?)?$/.test(path.slice(root.length))))
  await page.goto(url + '?xe=999')
  await page.getByText(/Không tìm thấy sản phẩm/).waitFor()
  await page.goto(url + '?xe=11&bien_the=120')
  await dialog.getByText(/Không tìm thấy biến thể/).waitFor()
  failure = 'mismatch'
  await page.goto(url + '?xe=11&bien_the=110')
  await dialog.getByText(/không khớp/).waitFor()
  failure = 'denied'
  await page.goto(url + '?xe=11')
  await page.getByText(/không có quyền/).waitFor()
  failure = 'network'
  await page.goto(url + '?xe=11')
  await page.getByText(/Không thể kết nối/).waitFor()
  failure = undefined
  await page.getByRole('button', { name: 'Thử lại' }).click()
  await rows.first().waitFor()
  await page.goto(origin + '/admin/hinh-anh')
  await page.locator('.gallery-image').waitFor()
  await page.goto(origin + '/admin/san-pham')
  await page.locator('.product-list tbody tr').first().waitFor()
  assert.deepEqual(errors, [])
  console.log('A07 OK · routing, phân trang, chi tiết, đổi sản phẩm, lỗi, responsive, A06 và ảnh')
}

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  try {
    const browser = await chromium.launch()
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
