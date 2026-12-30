// Run against a dedicated seeded API and Vite dev server with VITE_CART_MODE=mock.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')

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
  assert.equal(data.duong_dan_tinh, slug)
  assert.equal(data.ten_san_pham, name)
  await page.getByRole('heading', { level: 1, name, exact: true }).waitFor()
  await page.locator('.related a').first().waitFor()
  await page.evaluate(() => document.fonts.ready)
  return data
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
  const product = await openProduct(page, 'di-hoc-01', 'Đi Học 01')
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
}

async function checkMultipleImageProduct(page) {
  const name = 'Giant Escape 3'
  const button = buttonsOn(page)
  const product = await openProduct(page, 'giant-escape-3', name)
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

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    const output = await fs.mkdtemp(path.join(os.tmpdir(), 'velo7-product-'))
    console.log('Screenshots', output)
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await checkMultipleImageProduct(page)
      // Leave Đi Học 01 on size L for the related-product navigation below.
      await checkSingleImageProduct(page, output)
      assert.deepEqual(errors, [])
      console.log(width, 'single image, multiple images and keyboard zoom OK')
    }
    if (process.argv.includes('--images-only')) return
    const button = buttonsOn(page)
    const cityLink = page.getByRole('link', { name: /City S1 Classic/ })
    // Navigate back while the new product is still loading.
    const city = '**/api/v1/products/city-s1'
    const aborted = page.waitForEvent('requestfailed', req => req.url().endsWith('/api/v1/products/city-s1'))
    await page.route(city, () => {}) // Hold request until the client cancels it.
    await cityLink.click()
    await page.getByText('Đang tải sản phẩm…').waitFor()
    await page.goBack()
    assert.match((await aborted).failure().errorText, /ABORTED/)
    await page.unroute(city)
    await page.getByText('Hết hàng', { exact: true }).waitFor()
    assert.match(await page.locator('.config h1').textContent(), /Đi Học 01/)
    await cityLink.click()
    await page.getByRole('heading', { name: 'City S1 Classic' }).waitFor()
    await button('Tăng số lượng').click()
    assert.equal(await page.locator('.quantity strong').innerText(), '2')
    await button('Thêm vào giỏ').click()
    await page.waitForURL('**/gio-hang')
    await page.goto(url + 'mu-v1')
    await button('Mua ngay').waitFor()
    assert.doesNotMatch(await page.locator('main').innerText(), /khong_ap_dung|Kích thước/)
    await page.goto(url + 'xe-mau-di-hoc-01?ma_bien_the=999')
    await button('Chọn lại cấu hình').waitFor()
    assert.equal(await button('Mua ngay').count(), 0)
    await page.goto(url + 'missing')
    await page.getByText('Không tìm thấy sản phẩm').waitFor()
    const endpoint = '**/api/v1/products/xe-mau-di-hoc-01'
    await page.route(endpoint, (route) => route.fulfill({ status: 503, json: {} }))
    await page.goto(url + 'xe-mau-di-hoc-01')
    await button('Thử lại').waitFor()
    await page.unroute(endpoint)
    await button('Thử lại').click()
    await button('Mua ngay').click()
    await page.waitForURL('**/thanh-toan?*')
    assert.equal(new URL(page.url()).searchParams.get('ma_bien_the'), '101')
    assert.equal(new URL(page.url()).searchParams.get('sl'), '1')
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
