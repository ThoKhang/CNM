// Sau npm run build, chạy node scripts/check-product-options.cjs với playwright-core có sẵn.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

function product(id, category, brand) {
  return {
    ma_san_pham: String(id), ten_san_pham: 'Xe ' + id, duong_dan_tinh: 'xe-' + id,
    ma_danh_muc: String(category), danh_muc: { ten_danh_muc: 'Nhóm ' + category },
    ma_thuong_hieu: String(brand), thuong_hieu: { ten_thuong_hieu: 'Hãng ' + brand },
    gia_co_ban: 1200000, noi_bat: false, trang_thai_ban: true, so_bien_the: 0, anh_dai_dien: null,
    mo_ta_chi_tiet: null, thong_so_ky_thuat: null,
  }
}

const products = Array.from({ length: 15 }, (_, i) => product(i + 1, i < 12 ? 1 : 2, i < 12 ? 3 : 4))
const current = product(90, 91, 92)
const fields = ['ma_danh_muc', 'ma_thuong_hieu']
const values = items => fields.map(field => [...new Set(items.map(item => item[field]))].sort())

async function check(browser, origin, scenario) {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  const viaList = scenario === 'list'
  const editing = scenario === 'edit'
  const partial = viaList ? products.slice(0, 12) : editing ? [current] : []
  const loaded = ['error', 'empty'].includes(scenario) ? [] : products
  const pending = Promise.withResolvers()
  const requests = []
  const path = '/api/v1/admin/products'
  const url = origin + '/admin/san-pham'
  const form = page.locator('.product-form')
  const title = form.locator('[name=ten_san_pham]')
  const options = () => form.locator('datalist').evaluateAll(lists =>
    lists.map(list => Array.from(list.options, option => option.value).sort()))
  try {
    await page.route('**/api/v1/**', async route => {
      const request = new URL(route.request().url())
      const send = (json, status = 200) => route.fulfill({ json, status, headers: {
        'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true',
      } })
      if (request.pathname === '/api/v1/me') return send({ data: {
        ma_nguoi_dung: '1', ho_ten: 'Admin', ten_dang_nhap: 'admin', vai_tro: 'admin',
        email: 'admin@example.test', trang_thai_hoat_dong: true,
      } })
      if (request.pathname === path + '/' + current.ma_san_pham) return send({ data: current })
      if (request.pathname !== path) return send({}, 404)
      const size = Number(request.searchParams.get('per_page'))
      requests.push(size)
      if (size === 50) {
        await pending.promise
        if (scenario === 'error') return send({}, 500)
      }
      return send({ data: loaded.slice(0, size), meta: {
        page: 1, per_page: size, total: loaded.length, last_page: Math.max(1, Math.ceil(loaded.length / size)),
      } })
    })

    if (viaList) {
      await page.goto(url)
      await page.locator('.product-list tbody tr').first().waitFor()
      await page.locator('.admin-title a').click()
    } else {
      await page.goto(url + '/' + (editing ? current.ma_san_pham : 'them'))
    }
    await title.waitFor()
    assert.deepEqual(await options(), values(partial))
    if (scenario === 'typing') {
      await title.fill('Xe đang nhập')
      await form.locator('[name=ma_danh_muc]').fill('123')
    }
    const response = page.waitForResponse(r => new URL(r.url()).searchParams.get('per_page') === '50')
    pending.resolve()
    await (await response).finished()
    if (scenario === 'error') await form.getByText(/Không tải được gợi ý/).waitFor()
    const expected = values([...partial, ...loaded])
    await page.waitForFunction(counts => [...document.querySelectorAll('.product-form datalist')]
      .every((list, i) => list.options.length === counts[i]), expected.map(ids => ids.length))
    assert.deepEqual(await options(), expected)
    assert.deepEqual(requests, viaList ? [12, 50] : [50])
    assert.deepEqual(errors, [])
    if (editing) {
      for (const field of fields) assert.equal(await form.locator('[name=' + field + ']').inputValue(), current[field])
    } else if (scenario === 'typing') {
      assert.equal(await title.inputValue(), 'Xe đang nhập')
      assert.equal(await form.locator('[name=ma_danh_muc]').inputValue(), '123')
    } else {
      assert.equal(await title.inputValue(), '')
    }
    console.log(scenario, expected.map(ids => ids.length), requests)
  } finally {
    pending.resolve()
    await page.close()
  }
}

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  try {
    const browser = await chromium.launch()
    try {
      const origin = 'http://127.0.0.1:' + server.httpServer.address().port
      for (const scenario of ['direct', 'list', 'edit', 'typing', 'empty', 'error']) {
        await check(browser, origin, scenario)
      }
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

run().catch(error => { console.error(error); process.exitCode = 1 })
