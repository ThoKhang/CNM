// Chỉ chạy với cặp CNM và CNM-be phát triển cục bộ. Mỗi lần tạo một phiên khách mới.
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const { chromium } = require('playwright-core')

const web = 'http://localhost:5173'
const api = 'http://localhost:8080'
const labels = { mysql: 'Danh mục VELO7', rag: 'Tài liệu VELO7', gemini: 'Gemini · Theo tài liệu VELO7' }
const guides = {
  gravel: ['Chọn xe gravel cho đường hỗn hợp', 'hd-gravel'],
  compare: ['Nên chọn road hay gravel khi đường nhựa xen đường sỏi?', 'hd-road-gravel'],
}

function status() {
  const output = execFileSync('docker', ['compose', 'exec', '-T', 'api', 'php', 'artisan', 'rag:answer', '--json'], {
    cwd: path.resolve(__dirname, '../../../CNM-be'), timeout: 15000, encoding: 'utf8', stdio: 'pipe',
  })
  return JSON.parse(output)
}

function checkUsage(before, expected) {
  const after = status()
  for (const key of ['embedding', 'generation']) {
    assert.equal(after[key].reset_at_utc, before[key].reset_at_utc, 'Đã sang ngày hạn mức mới.')
    const delta = after[key].used_day - before[key].used_day
    console.log(key, '+' + delta)
    assert.equal(delta, expected, 'Chênh lệch bộ đếm ' + key + '. Kiểm tra cả các tiến trình khác.')
  }
}

// Đối chiếu văn bản đang đọc với chính đoạn S1 mở từ nút nguồn trên web.
async function verifySource(page, row, reply, code) {
  assert.deepEqual(reply.nguon.map(ref => [ref.nhan, ref.ma_nguon]), [['S1', code]])
  await row.locator('.chat-source').click()
  const dialog = page.locator('dialog.chat-citation')
  const paragraph = dialog.locator('p:not([role])')
  const source = (await paragraph.innerText()).replace(/\s+/g, ' ').trim()
  const parts = reply.noi_dung.split(' [S1]')
  assert.equal(parts.pop(), '')
  const sentences = source.split(/(?<=[.?!])\s+/)
  if (reply.kenh_tra_loi === 'gemini') {
    const min = code === 'hd-road-gravel' ? 2 : 1
    assert.ok(parts.length >= min && parts.length <= 3)
    assert.deepEqual(parts.slice(0, min).map(s => s.trim()), sentences.slice(0, min))
    let last = -1
    for (const part of parts) {
      const pos = sentences.indexOf(part.trim(), last + 1)
      assert.ok(pos > last, 'Câu trả lời không khớp thứ tự hoặc nội dung S1.')
      last = pos
    }
  } else {
    assert.deepEqual(parts, [source])
  }
  await dialog.getByRole('button', { name: 'Đóng' }).click()
  await dialog.waitFor({ state: 'detached' })
}

async function run() {
  const args = process.argv.slice(2)
  assert.ok(['', '--live', '--live --compare'].includes(args.join(' ')), 'Cú pháp: [--live [--compare]]')
  const live = args.includes('--live')
  const compare = args.includes('--compare')
  const [question, code] = compare ? guides.compare : guides.gravel
  const before = status()
  if (live) {
    assert.ok(before.enabled && before.chat_enabled && before.gemini_key_configured, 'Kiểm tra cấu hình Gemini của API.')
    assert.equal(before.embedding_provider, 'gemini')
    assert.equal(before.embedding_model, 'gemini-embedding-2')
    assert.equal(before.model, 'gemini-3.1-flash-lite')
    for (const budget of [before.embedding, before.generation]) {
      assert.ok(!budget.paused && !budget.blocked_by && budget.remaining_day > 0 && budget.remaining_minute > 0,
        'Chưa đủ hạn mức nội bộ hoặc dịch vụ đang tạm dừng.')
    }
  }
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' })
    let errors = 0
    context.on('weberror', () => errors++)
    let directCalls = 0
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.hostname === 'generativelanguage.googleapis.com') directCalls++
      return [web, api].includes(url.origin) ? route.continue() : route.abort()
    })
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    const rows = page.locator('.bubble.bot')
    const field = page.getByRole('textbox', { name: 'Tin nhắn', exact: true })
    const consent = page.locator('.chat-consent input')
    let count = 0
    async function ask(text, channel, allow = false) {
      await field.fill(text)
      assert.equal(await consent.isChecked(), false)
      if (allow) await consent.check()
      const start = performance.now()
      const [response] = await Promise.all([
        page.waitForResponse(r => r.request().method() === 'POST' && r.url().startsWith(api + '/api/v1/chat/sessions/')
          && r.url().endsWith('/messages')),
        field.press('Enter'),
      ])
      const request = response.request().postDataJSON()
      assert.equal(request.noi_dung, text)
      assert.equal(request.xac_nhan_cong_khai, allow ? true : undefined)
      assert.ok(response.ok(), 'Chat HTTP ' + response.status())
      const { data: reply } = await response.json()
      const row = rows.nth(count++)
      await row.waitFor()
      const ms = Math.round(performance.now() - start)
      console.log(count, reply.kenh_tra_loi, reply.nguon?.[0]?.ma_nguon ?? '-', ms + ' ms')
      assert.equal(reply.kenh_tra_loi, channel, 'Sai kênh trả lời. Kiểm tra nguồn và bộ đếm trước khi thử lại.')
      assert.equal(reply.ma_yeu_cau, request.ma_yeu_cau)
      assert.equal(await row.locator('p').first().textContent(), reply.noi_dung)
      assert.deepEqual(await row.locator('.chat-evidence').allTextContents(), labels[channel] ? [labels[channel]] : [])
      assert.equal(await consent.isChecked(), false)
      for (const key of ['trace', 'sinh_boi_gemini', 'xac_nhan_cong_khai', 'thong_tin_tu_van']) {
        assert.ok(!(key in reply))
      }
      return { reply, row, response }
    }

    await page.goto(web)
    await page.locator('.chat-launcher').click()
    const local = await ask(question, 'rag')
    await verifySource(page, local.row, local.reply, code)
    const catalog = await ask('Đi học dưới 7 triệu', 'mysql', live)
    assert.ok(await catalog.row.locator('.chat-sku').count())
    const fit = await ask('Cao một mét bảy mươi lăm chọn Escape 3 size S được chứ?', 'rag', live)
    assert.equal(fit.reply.nguon[0].ma_nguon, 'co-giant-escape-3')
    assert.match(fit.reply.noi_dung, /khung M \(170–180 cm\)/)
    const order = await ask('Tra đơn hàng của tôi', 'noi_bo', live)
    assert.equal(order.reply.che_do, 'don_cua_toi')
    checkUsage(before, 0)
    if (live) {
      async function expand() {
        await page.getByRole('link', { name: 'Mở trang tư vấn' }).click()
        await page.waitForURL(/\/tu-van\?phien=\d+$/)
        await rows.nth(count - 1).waitFor()
      }
      if (compare) await expand()
      const generated = await ask(question, 'gemini', true)
      await verifySource(page, generated.row, generated.reply, code)
      checkUsage(before, 1)
      await checkReplay(context, generated)
      await page.setViewportSize({ width: 360, height: 844 })
      await ask(question, 'rag')
      if (!compare) await expand()
      await page.reload()
      await rows.nth(count - 1).waitFor()
      assert.equal(await rows.count(), count)
      const previous = rows.nth(count - 2)
      assert.equal(await previous.locator('.chat-evidence').textContent(), labels.gemini)
      assert.equal(await previous.locator('p').first().textContent(), generated.reply.noi_dung)
      await verifySource(page, previous, generated.reply, code)
      assert.equal(await consent.isChecked(), false)
      checkUsage(before, 1)
    }
    assert.equal(directCalls, 0, 'React đã cố gọi Gemini trực tiếp.')
    assert.equal(errors, 0)
    console.log(live ? 'Đạt 8C · Gemini, nguồn, gửi lại và lịch sử.' : 'Đạt 8C · Chỉ dùng dữ liệu tại máy.')
  } finally {
    await browser.close()
  }
}

async function checkReplay(context, { response, reply }) {
  const req = response.request()
  const headers = { origin: web, accept: 'application/json', 'x-xsrf-token': await req.headerValue('x-xsrf-token') }
  const data = req.postDataJSON()
  const post = () => context.request.post(req.url(), { headers, data, maxRedirects: 0 })
  const replay = await post()
  assert.equal(replay.status(), 200)
  assert.equal((await replay.json()).data.ma_tin_nhan, reply.ma_tin_nhan)
  delete data.xac_nhan_cong_khai
  const conflict = await post()
  assert.equal(conflict.status(), 409)
  assert.equal((await conflict.json()).code, 'TRUNG_MA_KHAC_CHE_DO')
}

run().catch(error => {
  console.error(error.name, error.message.split('\n')[0])
  process.exitCode = 1
})
