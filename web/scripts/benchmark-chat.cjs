// Chỉ dùng máy chủ tạm do ChatWebFixtureTest tạo. stdout chỉ chứa số liệu JSONL.
const { execFileSync } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const { setTimeout: wait } = require('node:timers/promises')
const assert = require('node:assert/strict')

const web = 'http://localhost:5173'
const api = 'http://localhost:8187'
const products = [
  ['GES3-A-M', 8490000, true], ['TM53-A-M', 15790000, true], ['GES3-A-S', 8490000, false],
  ['GTL2-A-M', 13990000, true], ['GES3-A-L', 8490000, true], ['TM53-A-ML', 15790000, true],
]
const guides = [
  ['Chọn xe gravel cho đường hỗn hợp', 'hd-gravel', /đường nhựa sang đường sỏi/],
  ['Nên chọn road hay gravel khi đường nhựa xen đường sỏi?', 'hd-road-gravel', /Road phù hợp.*Gravel thường/],
  ['Cao một mét bảy mươi lăm chọn Escape 3 size S được chứ?', 'co-giant-escape-3', /khung M \(170–180 cm\)/],
  ['Giant Escape 3 dùng lốp gì?', 'sp-giant-escape-3', /S-X3/],
  ['Cao mét bảy đi Escape 3 khung XL có vừa không?', 'co-giant-escape-3', /S \(160–170 cm\).*M \(170–180 cm\)/],
]
const routes = ['sku', 'don_cua_toi', 'tu_van', 'sku', 'tu_van', 'don_cua_toi', 'sku', 'tu_van', 'tu_van', 'don_cua_toi']

function scenario(user, turn, round) {
  const route = routes[turn]
  if (route === 'sku') {
    const [sku, price, stock] = products[(user + round + turn / 3) % products.length]
    const question = [sku + ' giá bao nhiêu?', 'SKU ' + sku + ' còn hàng không?', 'Giá của SKU ' + sku][turn / 3]
    return { route, question, sku, price, stock }
  }
  if (route === 'don_cua_toi') {
    const id = 'XD-20261231-' + String(user).repeat(16)
    const question = ['Đơn ' + id + ' đang ở đâu?', 'Tra đơn hàng ' + id, 'Trạng thái đơn ' + id][[1, 5, 9].indexOf(turn)]
    return { route, question }
  }
  const [question, source, expected] = guides[(user + round + [2, 4, 7, 8].indexOf(turn)) % guides.length]
  return { route, question, source, expected }
}

async function open(browser, user) {
  const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce' })
  context.setDefaultTimeout(12000)
  const headers = { origin: web, accept: 'application/json' }
  const csrf = await context.request.get(api + '/sanctum/csrf-cookie', { headers, maxRedirects: 0 })
  assert.equal(csrf.status(), 204)
  const token = (await context.cookies()).find(c => c.name === 'XSRF-TOKEN')
  const login = await context.request.post(api + '/api/v1/auth/login', {
    headers: { ...headers, 'x-xsrf-token': decodeURIComponent(token.value) }, maxRedirects: 0,
    data: { dinh_danh: 'chat8d-' + user + '@example.test', mat_khau: 'password' },
  })
  assert.equal(login.status(), 200)
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === 'http://localhost:8080') return route.continue({ url: api + url.pathname + url.search })
    return url.origin === web ? route.continue() : route.abort()
  })
  // Đánh dấu trực tiếp trong trang. Chờ locator bằng Playwright có thể cộng
  // thời gian thăm dò sau khi tin đã hiển thị, nhất là khi đo nhiều phiên.
  await context.addInitScript(() => {
    window.addEventListener('keydown', event => {
      if (event.key !== 'Enter' || !event.target.matches?.('.compose input')) return
      const start = performance.now()
      const count = document.querySelectorAll('.bubble.bot').length
      window.chatTiming = null
      const observer = new MutationObserver(() => {
        const row = document.querySelectorAll('.bubble.bot')[count]
        if (!row?.querySelector('p')?.textContent || !row.getClientRects().length) return
        observer.disconnect()
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const total = Math.ceil(performance.now() - start)
          const post = performance.getEntriesByType('resource').find(resource =>
            resource.startTime >= start && resource.name.endsWith('/messages'))
          window.chatTiming = {
            first_ms: total, total_ms: total,
            post_ms: post ? Math.ceil(post.responseEnd - start) : null,
          }
        }))
      })
      observer.observe(document.body, { subtree: true, childList: true, characterData: true })
    }, { capture: true })
  })
  return context.newPage()
}

async function verify(row, data, plan) {
  assert.equal(data.che_do, plan.route)
  assert.equal(data.noi_dung, await row.locator('p').first().textContent())
  if (plan.route === 'sku') {
    assert.equal(data.kenh_tra_loi, 'mysql')
    assert.deepEqual(data.san_pham.map(c => [c.ma_sku, Number(c.gia_ban), c.con_hang]), [[plan.sku, plan.price, plan.stock]])
    const card = row.locator('.chat-sku')
    assert.ok((await card.innerText()).includes(plan.sku))
    assert.ok((await card.innerText()).includes(plan.stock ? 'Còn hàng' : 'Hết hàng'))
    assert.equal((await card.locator('b').innerText()).replace(/\D/g, ''), String(plan.price))
  } else if (plan.route === 'don_cua_toi') {
    assert.equal(data.kenh_tra_loi, 'noi_bo')
    assert.match(data.noi_dung, /chờ thanh toán/)
    assert.doesNotMatch(data.noi_dung, /XD-/)
  } else {
    assert.equal(data.kenh_tra_loi, 'rag')
    assert.deepEqual(data.nguon.map(s => s.ma_nguon), [plan.source])
    assert.match(data.noi_dung, plan.expected)
    assert.equal(await row.locator('.chat-source').count(), 1)
    assert.equal(await row.locator('.chat-evidence').textContent(), 'Tài liệu VELO7')
  }
}

async function measure(page, plan, turn, round) {
  const result = { request_id: randomUUID(), tuyen: plan.route, round, turn: turn + 1, ket_qua: 'loi' }
  let start = performance.now()
  let step = 'prepare'
  try {
    const field = page.getByRole('textbox', { name: 'Tin nhắn', exact: true })
    await field.fill(plan.question)
    assert.equal(await page.locator('.chat-consent input').isChecked(), false)
    step = 'post'
    start = performance.now()
    const [res] = await Promise.all([
      page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname.endsWith('/messages')),
      field.press('Enter'),
    ])
    result.post_ms = Math.round(performance.now() - start)
    const trace = await res.headerValue('x-request-id')
    if (trace && /^[a-f0-9-]{36}$/i.test(trace)) result.request_id = trace
    result.http = res.status()
    assert.equal(result.http, 200)
    assert.equal(res.request().postDataJSON().xac_nhan_cong_khai, undefined)
    const { data } = await res.json()
    step = 'render'
    const row = page.locator('.bubble.bot').nth(turn)
    await page.waitForFunction(() => window.chatTiming !== null && window.chatTiming !== undefined)
    Object.assign(result, await page.evaluate(() => window.chatTiming))
    step = 'content'
    await verify(row, data, plan)
    result.ket_qua = 'day_du'
  } catch {
    result.reason = step
    result.total_ms ??= Math.round(performance.now() - start)
    result.first_ms ??= null
  }
  console.log(JSON.stringify(result))
  return result.ket_qua === 'day_du'
}

// Sau khi máy ngủ hoặc Docker đồng bộ lại giờ, thời gian nghỉ mà Node đo
// được có thể khác thời gian trôi qua trên máy chủ giới hạn tần suất.
function serverSeconds() {
  const now = Number(execFileSync('docker', ['exec', 'v8d-perf-api', 'date', '+%s'], { timeout: 10000 }))
  assert.ok(Number.isSafeInteger(now) && now > 0)
  return now
}

async function waitForWindow(previous, clock = serverSeconds, pause = wait) {
  await pause(61000)
  for (let attempt = 0; attempt < 5; attempt++) {
    const remaining = previous + 62 - clock()
    if (remaining <= 0) return
    if (attempt < 4) await pause(Math.min(62, remaining) * 1000)
  }
  throw new Error('Đồng hồ máy chủ thử chưa ổn định.')
}

async function run() {
  const { chromium } = require('playwright-core')
  const mode = process.argv.slice(2).join(' ')
  const singleRound = /^--round=([1-7])$/.exec(mode)
  assert.ok(['', '--full', '--pilot'].includes(mode) || singleRound)
  // Xác nhận đúng máy chủ tạm trước khi đăng nhập.
  const check = execFileSync('docker', ['exec', 'v8d-perf-api', 'php', '-r',
    "echo getenv('CHAT_WEB_FIXTURE').' '.getenv('APP_ENV').' '.getenv('DB_DATABASE').' '.getenv('RAG_ENABLED').' '.getenv('CACHE_STORE').' '.getenv('SESSION_DRIVER');"])
  assert.equal(check.toString(), '8d testing shop_xe_dap_test false database database')
  assert.equal(execFileSync('docker', ['port', 'v8d-perf-api', '80/tcp']).toString().trim(), '127.0.0.1:8187')
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const pages = []
    for (let user = 1; user <= 5; user++) pages.push(await open(browser, user))
    const first = singleRound ? Number(singleRound[1]) : 1
    const rounds = mode === '--full' ? 7 : first
    let ok = true
    let endOfWindow = null
    for (let round = first; round <= rounds; round++) {
      await Promise.all(pages.map(async page => {
        await page.goto(web + '/tu-van?phien=moi')
        await page.getByRole('textbox', { name: 'Tin nhắn', exact: true }).waitFor()
      }))
      const turns = mode === '--pilot' ? 2 : routes.length
      for (let turn = 0; turn < turns; turn++) {
        // Năm phiên dùng chung một IP. Giữ nguyên giới hạn mười lượt ghi mỗi phút.
        if (turn % 2 === 0 && endOfWindow !== null) await waitForWindow(endOfWindow)
        // Đảo đơn và SKU trong đợt ngắn. Ở đợt đầy đủ, luân phiên
        // câu mở đầu để phân bổ chi phí tạo phiên cho cả ba tuyến.
        const index = mode === '--pilot' ? 1 - turn : (turn + round - 1) % routes.length
        const results = await Promise.all(pages.map((page, i) => measure(page, scenario(i + 1, index, round), turn, round)))
        if (turn % 2 === 1) endOfWindow = serverSeconds()
        if (!results.every(Boolean)) {
          ok = false
          // Dừng nếu thiếu tin để tránh đo nhầm tin ở lượt sau hoặc gửi lại.
          if (await Promise.all(pages.map(page => page.locator('.bubble.bot').count())).then(counts => counts.some(n => n !== turn + 1))) {
            throw new Error('Phiên đo chưa đủ phản hồi.')
          }
        }
      }
    }
    if (!ok) process.exitCode = 1
  } finally {
    await browser.close()
  }
}

module.exports = { waitForWindow }
if (require.main === module) {
  run().catch(error => {
    console.error('Không thể đo trên máy chủ thử 8D.', error.name, error.code ?? '')
    process.exitCode = 1
  })
}
