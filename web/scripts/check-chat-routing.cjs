// Cần API thử với bộ mẫu và tài liệu đã duyệt, tắt Gemini. Ghi một phiên khách.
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
    const consent = []
    context.on('weberror', event => errors.push(event.error().message))
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === 'http://localhost:8080') {
        const req = route.request()
        if (req.method() === 'POST' && url.pathname.endsWith('/messages')) {
          consent.push(req.postDataJSON().xac_nhan_cong_khai === true)
        }
        return route.continue({ url: api.origin + url.pathname + url.search })
      }
      return url.origin === origin.origin || url.origin === api.origin ? route.continue() : route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(12000)
    const answers = page.locator('.bubble.bot')
    const input = page.getByRole('textbox', { name: 'Tin nhắn', exact: true })
    const option = page.locator('.chat-consent input')
    async function ask(text, expected, label, allow = false) {
      const count = await answers.count()
      await input.fill(text)
      if (allow) await option.check()
      await input.press('Enter')
      const row = answers.nth(count)
      await row.waitFor()
      await page.waitForFunction(() => {
        const draft = document.querySelector('.compose input')
        return draft && !draft.value && !draft.disabled
      })
      assert.match(await row.innerText(), expected, text + ' → ' + await row.innerText())
      assert.equal(await option.isChecked(), false)
      assert.equal(consent.at(-1), allow)
      assert.deepEqual(await row.locator('.chat-evidence').allTextContents(), label ? [label] : [], text)
    }

    await page.goto(origin.origin + '/')
    await page.locator('.chat-launcher').click()
    if (process.argv.includes('--accessories')) {
      const label = 'Danh mục VELO7'
      const summary = page.locator('dialog.home-chat .chat-criteria')
      await ask('Đi làm dưới 10 triệu', /6.400.000/, label)
      const bike = await summary.innerText()
      assert.match(bike, /Đi làm.*10.000.000/)
      await ask('bạn là ai', /trợ lý AI/, null)
      await ask('tôi muốn mua phụ kiện', /3 mẫu phụ kiện còn hàng/, label)
      assert.equal(await summary.innerText(), 'Phụ kiện')
      await page.setViewportSize({ width: 360, height: 844 })
      for (const query of ['tôi muốn mua phụ kiện giá rẻ nhất trang web này',
        'tôi muốn mua phụ kiện giá rẻ nhất trang web này để xài', 'tôi muốn mua bình nước giá rẻ nhất web này']) {
        await ask(query, /CamelBak Podium 24oz.*rẻ nhất.*239.000/, label)
        const cards = answers.last().locator('.chat-sku')
        assert.equal(await cards.count(), 1)
        assert.match(await cards.innerText(), /CP24-A/)
        assert.equal(await summary.innerText(), (query.includes('bình nước') ? 'Bình nước' : 'Phụ kiện') + ' · Giá thấp nhất')
      }
      await ask('Bình nước màu trắng', /lọc màu trắng.*bỏ màu/, null)
      assert.equal(await answers.last().locator('.chat-sku').count(), 0)
      await ask('Bỏ màu', /CamelBak Podium 24oz.*239.000/, label)
      assert.equal(await summary.innerText(), 'Bình nước · Giá thấp nhất')
      await ask('Quay lại xe', /10.000.000/, label)
      assert.equal(await summary.innerText(), bike)
      assert.deepEqual(errors, [])
      console.log('Đạt · Đổi từ xe sang phụ kiện, chọn bình nước rẻ nhất và quay lại xe.')
      return
    }
    if (process.argv.includes('--acceptance')) {
      await ask('Đi học dưới 7 triệu', /6.400.000/, 'Danh mục VELO7')
      await ask('Mình cần laptop dưới 20 triệu', /chỉ hỗ trợ về xe đạp/, null, true)
      await ask('Thời tiết hôm nay thế nào?', /dịch vụ của VELO7/, null)
      await ask('Giá xe thứ hai bao nhiêu?', /CITY-S1-S.*6.490.000/, 'Danh mục VELO7')
      await ask('SKU GES3-A-M còn hàng không?', /còn hàng/, 'Danh mục VELO7')
      await ask('SKU GES3-A-M dùng để làm gì?', /đường nhựa/, 'Danh mục và tài liệu VELO7', true)
      assert.equal(await answers.last().locator('.chat-source').count(), 1)
      await page.setViewportSize({ width: 360, height: 844 })
      await ask('Tóm tắt nhu cầu', /dưới 7.000.000/, null)
      await ask('Tôi có thể đặt xe mà không đăng nhập không?', /cần đăng nhập và chọn ít nhất một dòng/, 'Tài liệu VELO7')
      await ask('SKU GES3 dùng để làm gì?', /mã SKU đầy đủ/, null)
      assert.equal(await answers.last().locator('.chat-sku, .chat-source').count(), 0)
      assert.deepEqual(consent, [false, true, false, false, false, true, false, false, false])
      assert.equal(await page.locator('dialog.home-chat').evaluate(el => el.scrollWidth <= el.clientWidth), true)
      assert.deepEqual(errors, [])
      console.log('Đạt 8D · Giữ ngữ cảnh, công dụng và giá của SKU, điều kiện đặt hàng.')
      return
    }
    const evidence = process.argv.includes('--evidence')
    if (evidence) {
      await ask('Trek FX 2 Gen 4 mã hãng 5292983 dùng lốp gì?', /Bontrager H2 Comp/, 'Tài liệu VELO7', true)
      await ask('Trek FX 2 Gen 4 mã hãng 5292984 dùng lốp gì?', /chưa xác minh được/, null)
      await ask('Không có dụng cụ đo lực siết thì tự siết ốc ghi đông được không?', /nhờ kỹ thuật viên/, 'Tài liệu VELO7')
      await ask('Cao một mét bảy mươi lăm chọn Escape 3 size S được chứ?', /thử khung M \(170–180 cm\)/, 'Tài liệu VELO7')
      await page.setViewportSize({ width: 360, height: 844 })
      await ask('Cao mét bảy đi Escape 3 khung XL có vừa không?', /S \(160–170 cm\) hoặc M \(170–180 cm\)/, 'Tài liệu VELO7')
      await ask('Talon 2 cao 195 cm nên đi khung nào?', /chưa có cỡ nào/, 'Tài liệu VELO7')
      await ask('Domane AL 2 Gen 4 cao 165cm kiểm tra giúp khung 50', /chưa thể xác nhận khung 50/, null)
      assert.deepEqual(consent, [true, false, false, false, false, false, false])
    } else {
      await ask('Đi học dưới 7 triệu', /6.400.000/, 'Danh mục VELO7')
      await ask('Chọn xe gravel cho đường hỗn hợp', /gravel/i, 'Tài liệu VELO7')
      await ask('Giant Escape 3 dùng lốp gì?', /S-X3/i, 'Tài liệu VELO7', true)
      await page.setViewportSize({ width: 360, height: 844 })
      await ask('Xem lại danh sách', /6.400.000/, 'Danh mục VELO7')
      await ask('Nếu tăng lên 10 triệu thì sao?', /Giant Escape 3/, 'Danh mục VELO7')
      await ask('Mình cao 1m75', /GES3-A-M/, 'Danh mục và tài liệu VELO7')
      await ask('Giant Escape 3 dùng phanh gì và giá bao nhiêu?', /thông số kỹ thuật/, null)
      await ask('Talon 2 lốp gì và cỡ bánh bao nhiêu?', /Maxxis/i, 'Tài liệu VELO7')
      await ask('Bơm tay Macro Floor Drive ABS có đồng hồ ra sao?', /chưa có nguồn/i, null)
      await ask('Xem mô hình 3D có được giảm giá khi mua xe không?', /chưa có thông tin đã xác minh/, null)
      assert.deepEqual(consent, [false, false, true, false, false, false, false, false, false, false])
    }
    assert.equal(await answers.last().locator('.chat-sku').count(), 0)
    assert.equal(await page.locator('dialog.home-chat').evaluate(el => el.scrollWidth <= el.clientWidth), true)
    assert.deepEqual(errors, [])
    console.log(evidence ? 'Đạt 8B.6 · Mã hãng, hướng dẫn và đối chiếu bảng cỡ.' : 'Đạt 8B.5 · Nguồn, quyền từng lượt và ngân sách.')
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
