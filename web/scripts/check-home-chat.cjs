// Chỉ chạy với Laravel thử riêng. Một phiên khách và ba lượt gửi, không bật Gemini.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const origin = new URL(process.argv[2])
  const api = new URL(process.argv[3])
  assert.equal(origin.hostname, 'localhost')
  assert.equal(api.hostname, 'localhost')
  assert.notEqual(api.port, '8080', 'Hãy dùng cổng Laravel thử riêng.')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' })
    context.setDefaultTimeout(12000)
    const errors = []
    const requests = []
    const posts = []
    const first = Promise.withResolvers()
    let expired = false
    context.on('weberror', event => errors.push(event.error().message))
    await context.route('**/*', async route => {
      const req = route.request()
      const url = new URL(req.url())
      if (url.origin !== 'http://localhost:8080') return url.origin === origin.origin ? route.continue() : route.abort()
      if (url.pathname.startsWith('/api/v1/chat/')) {
        requests.push(url.pathname)
        if (req.method() === 'POST' && url.pathname.endsWith('/messages')) {
          posts.push(req.postDataJSON())
          if (posts.length === 1) await first.promise
        }
        if (expired && url.pathname.includes('/knowledge/')) {
          return route.fulfill({ status: 404, json: {}, headers: {
            'access-control-allow-origin': origin.origin, 'access-control-allow-credentials': 'true',
          } })
        }
      }
      return route.continue({ url: api.origin + url.pathname + url.search })
    })

    const page = await context.newPage()
    const home = origin.origin + '/?ref=7B&phien=999999'
    const launcher = page.locator('.chat-launcher')
    const panel = page.locator('dialog.home-chat')
    const answers = page.locator('.bubble.bot')
    const input = page.getByRole('textbox', { name: 'Tin nhắn', exact: true })
    const button = name => page.getByRole('button', { name, exact: true })
    await page.goto(home)
    await page.locator('.home .cover').waitFor()
    await launcher.waitFor()
    await page.setViewportSize({ width: 320, height: 568 })
    await page.waitForFunction(() => {
      const right = selector => document.querySelector(selector).getBoundingClientRect().right
      return Math.max(right('.cover-links .text-link'), right('.slide-nav')) <
        document.querySelector('.chat-launcher').getBoundingClientRect().left
    })
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.evaluate(() => window.scrollTo({ top: 270, behavior: 'instant' }))
    const position = await page.evaluate(() => scrollY)
    await launcher.click()
    await input.fill('Tin nhắn đang soạn')
    await page.keyboard.press('Escape')
    await launcher.waitFor()
    assert.ok(await launcher.evaluate(e => e === document.activeElement))
    await launcher.click()
    assert.equal(await input.inputValue(), 'Tin nhắn đang soạn')
    assert.deepEqual(requests, [])
    assert.equal(await page.evaluate(() => scrollY), position)
    await input.clear()
    const pending = page.waitForRequest(r => r.method() === 'POST' && r.url().endsWith('/messages'))
    await button('Đi học dưới 7 triệu').click()
    await pending
    await button('Thu nhỏ trò chuyện').click()
    first.resolve()
    await launcher.getByText('Có phản hồi mới').waitFor()
    await launcher.click()
    await answers.first().waitFor()
    assert.equal(await launcher.locator('i').count(), 0)
    assert.equal(await page.locator('.chat-sku').count(), 2)
    assert.match(await page.locator('.chat-sku').first().getAttribute('href'), /^\/san-pham\/di-hoc-01\?ma_bien_the=\d+$/)
    assert.equal(await page.locator('.chat-model').first().getAttribute('href'), '/xe-3d/di-hoc-01')
    assert.equal(await page.locator('.chat-model').first().getAttribute('target'), '_blank')
    const showroom = context.waitForEvent('page')
    await page.locator('.chat-model').first().click()
    const model = await showroom
    await model.getByRole('heading', { level: 1, name: 'Đi Học 01' }).waitFor()
    await model.locator('.chat-launcher').waitFor()
    assert.equal(await model.locator('.chat-launcher').count(), 1)
    await model.close()
    assert.ok(await panel.isVisible())
    await page.setViewportSize({ width: 360, height: 740 })
    await page.locator('dialog.home-chat:modal').waitFor()
    await page.setViewportSize({ width: 360, height: 340 })
    await page.waitForFunction(() => document.querySelector('.compose input').getBoundingClientRect().bottom <= innerHeight)
    await page.setViewportSize({ width: 360, height: 740 })
    await input.fill('Tôi cao 1m75, tôi nên đi xe nào')
    await input.press('Enter')
    await answers.nth(1).waitFor()
    await page.waitForFunction(() => document.activeElement === document.querySelector('.compose input'))
    assert.match(await page.locator('.chat-criteria').innerText(), /175 cm/)
    await button('Xem xe ngoài ngân sách').click()
    await answers.nth(2).waitFor()
    assert.equal(await answers.last().locator('.chat-model').count(), 0)
    assert.equal(await panel.evaluate(e => e.scrollWidth <= e.clientWidth), true)
    const source = answers.last().locator('.chat-source').first()
    await source.click()
    const citation = page.locator('dialog.chat-citation')
    await citation.getByText(/Khung M từ 170 đến 180 cm/).waitFor()
    await page.keyboard.press('Escape')
    await citation.waitFor({ state: 'detached' })
    assert.ok(await panel.isVisible())
    expired = true
    await source.click()
    await citation.getByRole('alert').waitFor()
    assert.doesNotMatch(await citation.innerText(), /Khung M từ 170/)
    await citation.getByRole('button', { name: 'Đóng' }).click()
    assert.equal(page.url(), home)
    assert.equal(posts.length, 3)
    assert.ok(posts.every(post => !('xac_nhan_cong_khai' in post)))
    assert.equal(requests.filter(path => path === '/api/v1/chat/sessions').length, 1)
    await page.getByRole('link', { name: 'Mở trang tư vấn' }).click()
    await launcher.waitFor({ state: 'detached' })
    await answers.nth(2).waitFor()
    assert.match(page.url(), /\/tu-van\?phien=\d+$/)
    assert.equal(await launcher.count(), 0)
    assert.equal(await page.locator('.bubble').count(), 6)
    assert.match(await page.locator('.chat-criteria').innerText(), /175 cm/)
    assert.deepEqual(errors, [])
    console.log('Đạt 7B · Thu nhỏ, giữ nháp, nhận tin nền, 3D, nguồn, màn hình nhỏ và mở lại đúng phiên.')
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
