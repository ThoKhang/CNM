// Dùng Chrome và một backend thử riêng. Ghi một phiên khách, chín lượt tư vấn.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

async function run() {
  const origin = new URL(process.argv[2])
  const api = new URL(process.argv[3])
  assert.equal(origin.hostname, 'localhost')
  assert.equal(api.hostname, 'localhost')
  assert.notEqual(api.port, '8080', 'Hãy dùng cổng của Laravel thử riêng.')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const context = await browser.newContext({ viewport: { width: 1340, height: 990 }, serviceWorkers: 'block' })
    const errors = []
    context.on('weberror', event => errors.push(event.error().message))
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === 'http://localhost:8080') {
        return route.continue({ url: api.origin + url.pathname + url.search })
      }
      return url.origin === origin.origin || url.origin === api.origin ? route.continue() : route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    const answers = page.locator('.bubble.bot')
    const input = page.getByRole('textbox', { name: 'Tin nhắn', exact: true })
    const button = name => page.getByRole('button', { name, exact: true })
    async function ask(text, click = false) {
      const count = await answers.count()
      if (click) await button(text).click()
      else {
        await input.fill(text)
        await input.press('Enter')
      }
      await answers.nth(count).waitFor()
      await page.waitForFunction(() => {
        const draft = document.querySelector('.compose input')
        return draft && !draft.value && !draft.disabled
      })
      return answers.last().innerText()
    }

    await page.goto(origin.origin + '/tu-van?phien=moi')
    await ask('Đi học dưới 7 triệu', true)
    await ask('tôi cao 1m75, tôi nên đi xe nào')
    await ask('tôi là học sinh, tôi muốn có một chiếc xe đẹp để đi học')
    await page.setViewportSize({ width: 360, height: 844 })
    await page.reload()
    await answers.nth(2).waitFor()
    assert.equal(await page.locator('.chat-examples[open]').count(), 1)
    assert.equal(await answers.last().locator('.chat-examples a').count(), 2)
    assert.match(await answers.last().innerText(), /đen hay xanh nhạt/)
    assert.match(await ask('Chiếc thứ hai'), /City S1 Classic/)
    await ask('Xem lại danh sách')
    assert.match(await ask('Xem xe ngoài ngân sách', true), /vượt ngân sách 1\.490\.000/)
    await page.reload()
    await answers.nth(5).waitFor()
    assert.match(await page.locator('.chat-criteria').innerText(), /Dưới 7\.000\.000/)
    assert.match(await answers.last().innerText(), /Bảng cỡ Giant Escape 3/)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    await ask('Giữ ngân sách', true)
    assert.equal(await page.locator('.chat-choices').count(), 0)
    await ask('Xem xe ngoài ngân sách')
    assert.match(await ask('Tối đa 8.490.000 ₫', true), /GES3-A-M/)
    assert.match(await page.locator('.chat-criteria').innerText(), /Đến 8\.490\.000/)
    assert.deepEqual(errors, [])
    console.log('Đạt 7A.1 · Tải lại, chọn theo thứ tự, kiểm cỡ, giữ và đổi ngân sách.')
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
