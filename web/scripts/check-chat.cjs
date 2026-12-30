// Chạy với Chrome, playwright-core và máy chủ thử riêng. Ghi 1 phiên và 14 tin thật.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const origin = new URL(process.argv[2])
  assert.ok(['localhost', '127.0.0.1'].includes(origin.hostname), 'Chỉ dùng bản thử cục bộ.')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
    context.setDefaultTimeout(12000)
    const errors = []
    context.on('weberror', event => errors.push(event.error().message))
    const page = await context.newPage()
    const posts = []
    const input = p => p.getByRole('textbox', { name: 'Tin nhắn', exact: true })
    const button = (p, name) => p.getByRole('button', { name, exact: true })
    const settled = p => p.waitForFunction(() => {
      const draft = document.querySelector('.compose input')
      return draft && !draft.disabled && !draft.value && document.querySelector('.bubble.bot')
    })
    async function send(p, text) {
      await input(p).fill(text)
      await input(p).press('Enter')
      await settled(p)
    }
    await context.route('**/chat/sessions/*/messages', async route => {
      if (route.request().method() !== 'POST') return route.continue()
      posts.push(route.request().postDataJSON())
      if (posts.length === 1) {
        // Laravel đã ghi tin nhưng phản hồi không đến trình duyệt.
        const result = await route.fetch()
        assert.equal(result.status(), 200)
        return route.abort('failed')
      }
      return route.continue()
    })

    await page.goto(origin.origin + '/tu-van?phien=moi')
    await input(page).fill('Xe địa hình')
    await button(page, 'Gửi').click()
    await button(page, 'Gửi lại').click()
    await settled(page)
    assert.deepEqual(posts[0], posts[1])
    assert.equal(posts[0].phien_ban_ngu_canh, 0)
    assert.equal(posts[0].phien_ban_bo_loc, 0)
    assert.equal(await page.locator('.bubble').count(), 2)
    assert.equal(await page.locator('.chat-sku').count(), 3)

    const second = await context.newPage()
    await second.goto(page.url())
    await settled(second)
    await send(page, 'Chiếc thứ hai')
    await input(second).fill('Còn khung và lốp thì sao?')
    await button(second, 'Gửi').click()
    await second.getByText(/Phiên đã thay đổi/).waitFor()
    assert.equal(await second.locator('.bubble').count(), 4)
    assert.equal(await input(second).inputValue(), 'Còn khung và lốp thì sao?')
    assert.equal(posts.length, 4)
    await button(second, 'Gửi').click()
    await settled(second)
    assert.notEqual(posts[3].ma_yeu_cau, posts[4].ma_yeu_cau)
    assert.match(await second.locator('.chat-source').last().innerText(), /Marlin/)
    for (const text of ['Còn xe đầu tiên thì sao?', 'So sánh khung và lốp xe thứ hai với xe đầu tiên',
      'Bắt đầu lại, đi học dưới 10 triệu', 'Xe thứ ba có hợp với nhu cầu của tôi không?']) {
      await send(second, text)
    }
    assert.ok(posts.every(payload => !('xac_nhan_cong_khai' in payload)))
    assert.equal(await second.locator('.bubble').count(), 14)
    await second.reload()
    await settled(second)
    assert.equal(await second.locator('.bubble').count(), 14)
    assert.equal(await second.locator('.chat-source').count(), 5)
    assert.match(await second.locator('.chat-sku').last().innerText(), /GES3-A-M/)
    assert.equal(await second.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)

    await button(second, 'Xóa bộ nhớ').click()
    await button(second, 'Xác nhận xóa').click()
    await second.getByText(/Đã xóa bộ nhớ/).waitFor()
    assert.equal(await second.locator('.chat-criteria').count(), 0)
    assert.equal(await second.locator('.bubble').count(), 14)
    const stranger = await browser.newPage()
    await stranger.goto(second.url())
    await stranger.getByText(/Không mở được phiên này/).waitFor({ timeout: 12000 })
    assert.equal(await stranger.locator('.bubble').count(), 0)
    assert.deepEqual(errors, [])
    console.log('Đạt 7A · 14 tin, hai tab, mất phản hồi, xung đột, tải lại, xóa bộ nhớ, cách ly khách.')
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
