const assert = require('node:assert/strict')

// Bộ dữ liệu chỉ tồn tại trong bài kiểm thử, không chuyển lệnh ghi tới Laravel.
module.exports = async function checkMovements(page, origin, fixture) {
  const id = fixture.ma_bien_the
  const root = '/api/v1/admin/inventory'
  const sku = { ...fixture, so_luong_ton: 0, trang_thai_ton: 'het_hang' }
  const other = { ...fixture, ma_bien_the: '102', ma_sku: 'TEST-L', so_luong_ton: 4, trang_thai_ton: 'con_hang' }
  const posts = []
  const history = []
  const errors = []
  let mode
  let hold
  let reads = 0
  page.setDefaultTimeout(6500)
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const req = route.request()
    const { pathname, searchParams, search } = new URL(req.url())
    const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
    const send = (json, status = 200) => route.fulfill({ headers, json, status })
    const list = data => send({ data, meta: { page: 1, per_page: 12, total: data.length, last_page: 1 } })
    if (pathname.endsWith('/csrf-cookie')) return route.fulfill({ headers, status: 204 })
    if (pathname.endsWith('/me')) return send({ data: {
      ma_nguoi_dung: '1', ho_ten: 'Admin', ten_dang_nhap: 'admin', vai_tro: 'admin',
      email: 'admin@example.test', trang_thai_hoat_dong: true,
    } })
    if (req.method() === 'POST') {
      const body = req.postDataJSON()
      posts.push({ pathname, search, body, type: req.headers()['content-type'] })
      if (hold) await hold.promise
      if (mode === 409) sku.so_luong_ton = 2
      if (typeof mode === 'number') return send({ code: 'KHONG_CO_QUYEN', message: 'Không được phép.',
        errors: { ghi_chu: ['Kiểm tra lý do'], loai_bien_dong: ['Sai thao tác'], so_luong_thay_doi: ['Kiểm tra số lượng'] } }, mode)
      const row = { ...body, ma_lich_su_ton_kho: String(history.length + 1), ma_bien_the: id,
        ma_sku: sku.ma_sku, so_luong_truoc: sku.so_luong_ton, so_luong_sau: sku.so_luong_ton + body.so_luong_thay_doi,
        ngay_tao: '2026-12-30T00:00:00Z', ten_nguoi_thuc_hien: 'Admin' }
      history.unshift(row)
      sku.so_luong_ton = row.so_luong_sau
      sku.trang_thai_ton = sku.so_luong_ton ? 'con_hang' : 'het_hang'
      if (mode === 'lost') return route.abort()
      return send({ data: row }, 201)
    }
    if (pathname === root) {
      reads++
      if (mode === 'refresh') return send({}, 503)
      const status = searchParams.get('trang_thai_ton')
      return list([sku, other].filter(row => status === 'tat_ca' || status === row.trang_thai_ton))
    }
    if (pathname === root + '/' + id + '/history') return list(history)
    if (pathname.endsWith('/variants/' + id)) return send({ data: sku })
    if (pathname.startsWith('/api/')) return send({}, 404)
    return route.continue()
  })
  const modal = page.getByRole('dialog')
  const row = page.locator('tr[data-variant-id="' + id + '"]')
  const input = modal.locator('input')
  const note = modal.locator('textarea')
  const confirm = modal.getByRole('button', { name: /^Xác nhận/ })
  const reason = 'Kiểm kê thử'
  const close = () => page.keyboard.press('Escape')
  const receipt = page.locator('.movement-receipt')
  async function open(amount, direction = 'add') {
    await row.getByText(direction === 'add' ? 'Nhập hàng' : 'Điều chỉnh tồn', { exact: true }).click()
    if (direction === 'down') await modal.getByLabel('Hướng điều chỉnh').selectOption('decrease')
    await input.fill(amount)
    await note.fill(reason)
  }

  await page.goto(origin + '/admin/kho?trang_thai_ton=het_hang')
  await page.setViewportSize({ width: 360, height: 900 })
  const actions = row.getByRole('group', { name: 'Thao tác cho ' + sku.ma_sku })
  const addButton = actions.getByText('Nhập hàng')
  await addButton.focus()
  await page.keyboard.press('Enter')
  await input.waitFor()
  assert.ok(await input.evaluate(el => el === document.activeElement))
  await close()
  await modal.waitFor({ state: 'hidden' })
  assert.ok(await addButton.evaluate(el => el === document.activeElement))
  await open('5')
  await note.fill('  ')
  await confirm.click()
  await modal.getByText('Vui lòng nhập lý do.').waitFor()
  await note.fill(reason)
  assert.equal(posts.length, 0)
  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth))
    assert.ok(await modal.evaluate(el => {
      const rect = el.getBoundingClientRect()
      return rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth
    }))
    await confirm.click({ trial: true })
    if (process.env.A09_OUTPUT) await page.screenshot({
      animations: 'disabled', path: process.env.A09_OUTPUT + '/a09-movement-' + width + '.jpg',
    })
  }
  await page.setViewportSize({ width: 360, height: 520 })
  await note.fill('Kiểm kê\n'.repeat(90))
  await confirm.click({ trial: true })
  assert.ok(await note.evaluate(el => el.scrollHeight > el.clientHeight))
  await note.fill(reason)
  await page.setViewportSize({ width: 1280, height: 900 })
  hold = Promise.withResolvers()
  const started = page.waitForRequest(req => req.method() === 'POST', { timeout: 6000 })
  await confirm.evaluate(el => { el.click(); el.click(); el.form.requestSubmit() })
  await started
  await page.keyboard.press('Enter')
  await close()
  assert.ok(await modal.isVisible() && await input.isDisabled())
  hold.resolve()
  await receipt.getByText(/0 → 5/).waitFor()
  assert.equal(posts.length, 1)
  assert.deepEqual(posts[0].body, { loai_bien_dong: 'nhap_hang', so_luong_thay_doi: 5, ghi_chu: reason })
  await page.getByText('Không có sản phẩm thuộc trạng thái đã chọn.').waitFor()
  async function checkSaved(delta) {
    await receipt.getByText('Xem lịch sử').click()
    const table = page.locator('.history-table')
    await table.locator('tbody tr').first().getByText(delta, { exact: true }).waitFor()
    await page.getByText('Quay lại kho').click()
  }
  await checkSaved('+5')
  await page.getByText('Xóa bộ lọc').click()
  await row.waitFor()
  await page.reload()
  await row.locator('.inventory-count').filter({ hasText: '5' }).waitFor()
  await open('4', 'down')
  mode = 409
  await confirm.click()
  await modal.getByText('Kiểm tra lại số lượng').click()
  assert.equal(await input.inputValue(), '4')
  assert.equal(await note.inputValue(), reason)
  await modal.getByText(/vượt quá tồn kho/).waitFor()
  assert.ok(await confirm.isDisabled())
  assert.equal(posts.length, 2)
  await input.fill('2')
  mode = 422
  await confirm.click()
  for (const text of ['Kiểm tra lý do', 'Kiểm tra số lượng', 'Sai thao tác']) await modal.getByText(text).waitFor()
  assert.equal(await note.inputValue(), reason)
  mode = undefined
  await note.fill('Đã kiểm tra')
  await confirm.click()
  await receipt.getByText(/2 → 0/).waitFor()
  assert.equal(posts.at(-1).body.so_luong_thay_doi, -2)
  await checkSaved('-2')
  await open('3', 'up')
  mode = 'lost'
  const before = posts.length
  await confirm.click()
  await modal.getByText(/Chưa xác định/).waitFor()
  await modal.getByText(/#3 · 0 → 3/).waitFor()
  assert.ok((await modal.getByText('Xem lịch sử').getAttribute('href')).endsWith('ma_bien_the=' + id))
  await modal.getByText('Đọc lại dữ liệu').click()
  assert.equal(await confirm.count(), 0)
  assert.equal(posts.length, before + 1)
  await close()
  assert.equal(sku.so_luong_ton, 3)
  await page.locator('tr[data-variant-id="102"]').getByText('Nhập hàng').click()
  assert.equal(await input.inputValue(), '')
  assert.equal(await note.inputValue(), '')
  await close()
  for (const code of [403, 404, 419]) {
    mode = code
    const previous = reads
    const count = posts.length
    await open('1')
    await confirm.click()
    await modal.getByRole('alert').waitFor()
    assert.equal(posts.length, count + 1)
    if (code === 404) assert.ok(reads > previous)
    await close()
  }
  await open('1')
  mode = 'refresh'
  await confirm.click()
  await receipt.getByText(/3 → 4/).waitFor()
  await receipt.getByText(/không gửi lại/).waitFor()
  mode = undefined
  await page.getByText('Thử lại').click()
  await row.locator('.inventory-count').filter({ hasText: '4' }).waitFor()
  assert.equal(other.so_luong_ton, 4)
  assert.equal(history.length, 4)
  for (const { pathname, search, type, body } of posts) {
    assert.equal(pathname, root + '/' + id + '/movements')
    assert.equal(search, '')
    assert.match(type, /application\/json/)
    assert.deepEqual(Object.keys(body).sort(), ['ghi_chu', 'loai_bien_dong', 'so_luong_thay_doi'])
    assert.ok(Number.isInteger(body.so_luong_thay_doi))
  }
  assert.deepEqual(errors, [])
  console.log('A09-02/03 OK · nhập, điều chỉnh, xung đột, đối soát, chống gửi lặp, lỗi làm mới')
}
