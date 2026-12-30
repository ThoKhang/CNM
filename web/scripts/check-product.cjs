// Run against a dedicated seeded API and Vite dev server with VITE_CART_MODE=mock.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { variants, spec } = require('../src/features/catalog/sample.ts')

const url = 'http://localhost:5173/san-pham/'
const buttonsOn = (page) => (name) => page.getByRole('button', { name, exact: true })

async function openProduct(page, slug, name) {
  const [response] = await Promise.all([
    page.waitForResponse((res) =>
      res.request().method() === 'GET' && new URL(res.url()).pathname === '/api/v1/products/' + slug
    ),
    page.goto(url + slug),
  ])
  assert.equal(response.status(), 200, slug + ' requires a seeded test API, got HTTP ' + response.status())
  const { data } = await response.json()
  validateProduct(data, slug)
  assert.equal(data.ten_san_pham, name)
  await page.getByRole('heading', { level: 1, name, exact: true }).waitFor()
  await page.locator('.related a').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  return { product: data, api: new URL('.', response.url()).href.slice(0, -1) }
}

function gallery(product, sku) {
  const variant = product.bien_the.find((item) => item.ma_sku === sku)
  assert(variant, 'Missing test SKU ' + sku)
  return [...variant.hinh_anh, ...product.hinh_anh].map((photo) => photo.duong_dan_anh)
}

async function checkImage(image, expected) {
  await image.waitFor({ state: 'visible' })
  const src = await image.evaluate(async (img) => {
    await img.decode()
    return img.getAttribute('src')
  })
  assert.equal(src, expected)
}

async function checkWidth(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width, page.url())
}

async function checkSingleImageProduct(page, output) {
  const button = buttonsOn(page)
  const fixture = await openProduct(page, 'di-hoc-01', 'Đi Học 01')
  const { product } = fixture
  const width = page.viewportSize().width
  const config = page.locator('.config')
  async function checkVariant(size) {
    const sku = 'DH01-DEN-' + size + '-275'
    await config.getByText(sku, { exact: false }).waitFor()
    assert.equal(await button(size).getAttribute('aria-pressed'), 'true')
    const photos = gallery(product, sku)
    assert.deepEqual(photos, ['/images/xe3.jpg'], sku + ' must have one shared image')
    await checkImage(button('Phóng to ảnh').locator('img'), photos[0])
    assert.equal(await button('Xem ảnh 2').count(), 0)
    await checkWidth(page)
  }

  await checkVariant('M')
  assert.match(await config.innerText(), /6\.400\.000.*\s+Còn 1 sản phẩm/i)
  assert(await button('Tăng số lượng').isDisabled())
  assert(await button('Mua ngay').isEnabled())
  await page.screenshot({ path: path.join(output, width + '.jpg'), fullPage: true })

  await button('L').click()
  await page.getByText('Hết hàng', { exact: true }).waitFor()
  await checkVariant('L')
  assert.match(await config.locator('.price').innerText(), /7\.200\.000/)
  assert(await button('Thêm vào giỏ').isDisabled())
  assert(await button('Mua ngay').isDisabled())
  if (width === 1280) await page.screenshot({ path: path.join(output, '102.jpg'), fullPage: true })
  return fixture
}

async function checkMultipleImageProduct(page) {
  const name = 'Giant Escape 3'
  const button = buttonsOn(page)
  const { product } = await openProduct(page, 'giant-escape-3', name)
  await page.locator('.config').getByText('GES3-A-M').waitFor()
  const photos = gallery(product, 'GES3-A-M')
  assert(photos[0] && photos[1] && photos[0] !== photos[1], name + ' needs two distinct images')
  const zoom = button('Phóng to ảnh')
  const main = zoom.locator('img')
  await checkImage(main, photos[0])
  assert.equal(await page.getByRole('button', { name: /^Xem ảnh \d+$/ }).count(), photos.length)
  for (const [index, src] of photos.entries()) {
    await checkImage(button('Xem ảnh ' + (index + 1)).locator('img'), src)
  }
  await checkWidth(page)
  const second = button('Xem ảnh 2')
  await second.click()
  assert.equal(await second.getAttribute('aria-pressed'), 'true')
  await checkImage(main, photos[1])
  await checkWidth(page)

  await zoom.press('Enter')
  const dialog = page.getByRole('dialog', { name, exact: true })
  await dialog.waitFor()
  await checkImage(dialog.getByRole('img', { name, exact: true }), photos[1])
  await checkWidth(page)
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  await checkImage(main, photos[1])
  await button('Xem ảnh 1').press('Space')
  await checkImage(main, photos[0])
  await checkWidth(page)
}

function validateProduct(product, slug) {
  assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  assert.equal(product?.duong_dan_tinh, slug)
  assert(product.ten_san_pham && Array.isArray(product.bien_the) && product.bien_the.length, 'Invalid product ' + slug)
  for (const row of product.bien_the) {
    assert.match(row.ma_bien_the, /^[1-9]\d*$/)
    assert(row.ma_sku && Number.isInteger(row.gia_ban) && Number.isInteger(row.so_luong_ton)
      && typeof row.trang_thai_ban === 'boolean', 'Invalid SKU in ' + slug)
  }
}

async function readCatalog(page, endpoint) {
  const response = await page.request.get(endpoint)
  assert.equal(response.status(), 200, endpoint + ' returned HTTP ' + response.status())
  const body = await response.json()
  assert(body.data, 'Missing data at ' + endpoint)
  return body
}

function available(product) {
  return product.bien_the.find((row) => row.trang_thai_ban && row.so_luong_ton > 0)
}

// DemoPurchase only accepts an exact match, even when the API reports stock.
function demoVariant(row) {
  return variants.find((v) => v.sku === row.ma_sku && v.price === row.gia_ban && v.stock === row.so_luong_ton)
}

async function confirmProduct(page, api, item, row) {
  const slug = item.duong_dan_tinh
  const { data } = await readCatalog(page, api + '/' + slug)
  validateProduct(data, slug)
  assert.equal(data.ma_san_pham, item.ma_san_pham)
  const sku = data.bien_the.find((v) => v.ma_bien_the === row.ma_bien_the)
  assert(sku?.trang_thai_ban && sku.so_luong_ton > 0 && sku.ma_sku === row.ma_sku, 'Unavailable SKU ' + row.ma_sku)
  return { product: data, sku }
}

async function findAccessory(page, api) {
  for (let n = 1; ; n++) {
    const { data, meta } = await readCatalog(page, api + '?danh_muc[]=phu-kien&con_hang=1&sort=gia_tang&page=' + n)
    assert(Array.isArray(data) && Number.isInteger(meta?.last_page), 'Invalid accessory list')
    for (const item of data) {
      validateProduct(item, item.duong_dan_tinh)
      const row = available(item)
      // The mock bag starts with one accessory, so leave room for one more.
      if (!row || (demoVariant(row) && row.so_luong_ton < 2)) continue
      const fixture = await confirmProduct(page, api, item, row)
      if (fixture.product.bien_the.every((v) =>
        v.kich_thuoc_khung === 'khong_ap_dung' && v.kich_thuoc_banh === 'khong_ap_dung'
      )) return fixture
    }
    if (n >= meta.last_page) break
  }
  assert.fail('No in-stock accessory without frame and wheel sizes under phu-kien')
}

async function checkAccessory(page, api) {
  const { product, sku } = await findAccessory(page, api)
  const button = buttonsOn(page)
  const address = url + product.duong_dan_tinh + '?ma_bien_the=' + sku.ma_bien_the
  await page.goto(address)
  await page.getByRole('heading', { level: 1, name: product.ten_san_pham, exact: true }).waitFor()
  assert.equal(page.url(), address)
  const config = page.locator('.config')
  await config.getByText('SKU ' + sku.ma_sku, { exact: true }).waitFor()
  assert.equal(await config.locator('.price').innerText(), sku.gia_ban.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' }))
  await config.getByText('Còn ' + sku.so_luong_ton + ' sản phẩm', { exact: true }).waitFor()
  assert.doesNotMatch(await page.locator('main').innerText(), /khong_ap_dung|Kích thước/)
  const supported = Boolean(demoVariant(sku))
  if (!supported) await config.getByText('Cấu hình này chưa hỗ trợ mua thử.').waitFor()
  assert.equal(await button('Mua ngay').isEnabled(), supported)
  assert.equal(await button('Thêm vào giỏ').isEnabled(), supported)
  console.log('Accessory OK', product.duong_dan_tinh, sku.ma_sku, 'mock supported', supported)
  return sku
}

async function checkInvalidSku(page, bike, foreignSku) {
  const button = buttonsOn(page)
  const id = foreignSku.ma_bien_the
  assert(!bike.bien_the.some((v) => v.ma_bien_the === id), 'Expected an ID outside ' + bike.duong_dan_tinh)
  const address = url + bike.duong_dan_tinh
  const invalid = address + '?ma_bien_the=' + id
  await page.goto(invalid)
  await page.getByRole('heading', { level: 1, name: bike.ten_san_pham, exact: true }).waitFor()
  assert.equal(page.url(), invalid)
  assert.equal(await page.getByText('Không tìm thấy sản phẩm').count(), 0)
  await page.getByRole('alert').getByText('Cấu hình này không còn được bán.').waitFor()
  const reset = button('Chọn lại cấu hình')
  await reset.waitFor()
  assert.equal(await button('Mua ngay').count(), 0)
  assert.equal(await button('Thêm vào giỏ').count(), 0)
  await reset.click()
  await page.waitForURL(address)
  await reset.waitFor({ state: 'hidden' })
  await page.locator('.config').getByText('SKU ' + available(bike).ma_sku, { exact: true }).waitFor()
  assert(await button('Mua ngay').isEnabled())
  console.log('Invalid SKU and reset OK', bike.duong_dan_tinh, id)
}

async function checkRelatedAndCart(page, api, bike) {
  const { data } = await readCatalog(page, api + '/' + bike.duong_dan_tinh + '/related')
  assert(Array.isArray(data), 'Expected related products')
  const item = data.find((candidate) => {
    validateProduct(candidate, candidate.duong_dan_tinh)
    const row = available(candidate)
    return candidate.ma_san_pham !== bike.ma_san_pham && row?.so_luong_ton >= 2 && demoVariant(row)
  })
  assert(item, 'No related product with a default mock-compatible SKU and at least two units')
  const { product, sku } = await confirmProduct(page, api, item, available(item))
  const demo = demoVariant(sku)
  assert(demo && sku.so_luong_ton >= 2 && available(product) === sku, 'Related default SKU changed')
  const slug = product.duong_dan_tinh
  const link = page.locator('.related a[href="/san-pham/' + slug + '"]')
  const endpoint = api + '/' + slug
  const previous = page.url()
  const button = buttonsOn(page)
  const hold = () => {} // Keep the detail request pending until navigation cancels it.
  await page.route(endpoint, hold)
  try {
    const [request] = await Promise.all([page.waitForRequest(endpoint), link.click()])
    await page.getByText('Đang tải sản phẩm…').waitFor()
    const [failed] = await Promise.all([
      page.waitForEvent('requestfailed', (req) => req === request),
      page.goBack(),
    ])
    assert.match(failed.failure().errorText, /ABORTED/)
    await page.waitForURL(previous)
    await page.getByRole('heading', { level: 1, name: bike.ten_san_pham, exact: true }).waitFor()
    await page.getByText('Hết hàng', { exact: true }).waitFor()
    assert.equal(await button('L').getAttribute('aria-pressed'), 'true')
  } finally {
    await page.unroute(endpoint, hold)
  }

  await link.click()
  await page.waitForURL(url + slug)
  await page.getByRole('heading', { level: 1, name: product.ten_san_pham, exact: true }).waitFor()
  const config = page.locator('.config')
  await config.getByText('SKU ' + sku.ma_sku, { exact: true }).waitFor()
  assert.match(await config.innerText(), /Giỏ hàng và mua ngay chỉ là bản thử/, 'Start Vite with VITE_CART_MODE=mock')
  const quantity = config.locator('.quantity strong')
  assert.equal(await quantity.innerText(), '1')
  await button('Tăng số lượng').click()
  assert.equal(await quantity.innerText(), '2')
  await button('Thêm vào giỏ').click()
  await page.waitForURL('**/gio-hang')
  const line = page.getByRole('article').filter({
    has: page.getByRole('heading', { name: product.ten_san_pham, exact: true }),
  })
  assert.equal(await line.locator('small').innerText(), spec(demo.bike, demo.size))
  assert.equal(await line.locator('.quantity strong').innerText(), '2')
  assert(await line.getByRole('checkbox').isChecked())
  console.log('Related, abort, back and cart OK', slug, sku.ma_sku)
}

async function checkDetailResponse(page, endpoint, status, action) {
  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url() === endpoint && res.request().method() === 'GET'),
    action(),
  ])
  assert.equal(response.status(), status, endpoint + ' returned HTTP ' + response.status())
  return response
}

async function checkMissingProduct(page, api, previous) {
  const slug = 'velo7-qa-product-not-found'
  const endpoint = api + '/' + slug
  const probe = await page.request.get(endpoint)
  assert.equal(probe.status(), 404, 'Expected a missing product at ' + endpoint)
  await checkDetailResponse(page, endpoint, 404, () => page.goto(url + slug))
  const main = page.locator('main')
  await main.getByRole('heading', { name: 'Không tìm thấy sản phẩm', exact: true }).waitFor()
  assert.equal(await main.getByText(previous.ten_san_pham).count(), 0)
  assert.equal(await main.locator('.config, .main-image, .price').count(), 0)
  for (const name of ['Chọn lại cấu hình', 'Thử lại', 'Mua ngay', 'Thêm vào giỏ']) {
    assert.equal(await buttonsOn(page)(name).count(), 0, name + ' on missing product')
  }
  console.log('Missing product OK', slug, 'HTTP 404')
}

async function checkRetryAndBuyNow(page, api, bike) {
  const slug = bike.duong_dan_tinh
  const endpoint = api + '/' + slug
  const { data: product } = await readCatalog(page, endpoint)
  validateProduct(product, slug)
  const sku = available(product)
  assert(sku && demoVariant(sku), 'Expected a purchasable default mock SKU for ' + slug)
  const button = buttonsOn(page)
  const retry = button('Thử lại')
  const alert = page.getByRole('alert').filter({ hasText: 'Không tải được dữ liệu sản phẩm.' })
  const unavailable = (route) => route.fulfill({
    status: 503,
    headers: { 'x-velo7-test': 'unavailable' },
    json: { message: 'Dịch vụ tạm thời không khả dụng.' },
  })
  await page.route(endpoint, unavailable)
  try {
    const response = await checkDetailResponse(page, endpoint, 503, () => page.goto(url + slug))
    assert.equal(await response.headerValue('x-velo7-test'), 'unavailable')
    await alert.waitFor()
    await retry.waitFor()
    assert.equal(await button('Mua ngay').count(), 0)
  } finally {
    await page.unroute(endpoint, unavailable)
  }

  const response = await checkDetailResponse(page, endpoint, 200, () => retry.click())
  const { data } = await response.json()
  validateProduct(data, slug)
  assert.equal(data.ma_san_pham, product.ma_san_pham)
  assert.deepEqual(available(data), sku)
  await alert.waitFor({ state: 'hidden' })
  await retry.waitFor({ state: 'hidden' })
  await page.getByRole('heading', { level: 1, name: product.ten_san_pham, exact: true }).waitFor()
  await checkImage(button('Phóng to ảnh').locator('img'), gallery(product, sku.ma_sku)[0])
  const config = page.locator('.config')
  await config.getByText('SKU ' + sku.ma_sku, { exact: true }).waitFor()
  const quantity = await config.locator('.quantity strong').innerText()
  assert.equal(quantity, '1')
  assert(Number(quantity) <= sku.so_luong_ton)
  const buy = button('Mua ngay')
  assert(await buy.isEnabled())
  await buy.click()
  await page.waitForURL('**/thanh-toan?*')
  const checkout = new URL(page.url())
  assert.equal(checkout.pathname, '/thanh-toan')
  assert.equal(checkout.searchParams.get('sku'), sku.ma_sku)
  assert.equal(checkout.searchParams.get('ma_bien_the'), sku.ma_bien_the)
  assert.equal(checkout.searchParams.get('sl'), quantity)
  console.log('HTTP 503, retry 200 and buy now OK', checkout.pathname + checkout.search)
}


async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const output = await fs.mkdtemp(path.join(os.tmpdir(), 'velo7-product-'))
    console.log('Screenshots', output)
    let fixture
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await checkMultipleImageProduct(page)
      // Leave Đi Học 01 on size L for the related-product navigation below.
      fixture = await checkSingleImageProduct(page, output)
      assert.deepEqual(errors, [])
      console.log(width, 'single image, multiple images and keyboard zoom OK')
    }
    if (process.argv.includes('--images-only')) return
    const { api, product: bike } = fixture
    await checkRelatedAndCart(page, api, bike)
    const accessorySku = await checkAccessory(page, api)
    await checkInvalidSku(page, bike, accessorySku)
    assert.deepEqual(errors, [])

    await checkMissingProduct(page, api, bike)
    await checkRetryAndBuyNow(page, api, bike)
    assert.deepEqual(errors, [])
    console.log('Related, cart, accessory, invalid SKU, 404, retry and buy now OK')
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
