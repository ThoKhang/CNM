// Run against a dedicated seeded API and Vite dev server with VITE_CART_MODE=mock.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(12000)
    page.on('pageerror', (error) => {
      throw error
    })
    const url = 'http://localhost:5173/san-pham/'
    const button = (name) => page.getByRole('button', { name, exact: true })
    const image = page.locator('.main-image img')
    const output = '../docs/bao-cao/dh'
    await fs.mkdir(output, { recursive: true })
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(url + 'di-hoc-01')
      await page.locator('.related a').first().waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
      assert.match(await page.locator('.config').innerText(), /6.400.000.*\s+Còn 1/i)
      assert.equal(await image.getAttribute('src'), '/images/xe3.jpg')
      assert(await button('Tăng số lượng').isDisabled())
      assert(await button('Mua ngay').isEnabled())
      await page.screenshot({ path: output + '/' + width + '.jpg', fullPage: true })
      await button('Xem ảnh 2').click()
      await button('Phóng to ảnh').press('Enter')
      await page.locator('dialog[open]').waitFor()
      await page.keyboard.press('Escape')
      await button('L').click()
      await page.getByText('Hết hàng', { exact: true }).waitFor()
      assert.match(await page.locator('.price').first().innerText(), /7.200.000/)
      assert.equal(await image.getAttribute('src'), '/images/urban.jpg')
      assert((await button('Thêm vào giỏ').isDisabled()) && (await button('Mua ngay').isDisabled()))
      if (width === 1280) await page.screenshot({ path: output + '/102.jpg', fullPage: true })
      console.log(width, 'OK')
    }
    // Navigate back while the new product is still loading.
    const city = '**/api/v1/products/city-s1'
    const aborted = page.waitForEvent('requestfailed', req => req.url().endsWith('/api/v1/products/city-s1'))
    await page.route(city, () => {}) // Hold request until the client cancels it.
    await page.locator('.related a').first().click()
    await page.getByText('Đang tải sản phẩm…').waitFor()
    await page.goBack()
    assert.match((await aborted).failure().errorText, /ABORTED/)
    await page.unroute(city)
    await page.getByText('Hết hàng', { exact: true }).waitFor()
    assert.match(await page.locator('.config h1').textContent(), /Đi Học 01/)
    await page.locator('.related a').first().click()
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
    console.log('Related, cart, accessory, invalid SKU, 404, retry and buy now OK')
  } finally {
    await browser.close()
  }
}
run().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
