const assert = require('node:assert/strict')

// Bộ dữ liệu riêng của sản phẩm thử. Mọi lệnh ghi đều được chặn trong trình duyệt.
module.exports = async function checkImageActions(page, url, origin) {
  const headers = { 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true' }
  const base = url + '?xe=10'
  const rows = Array.from({ length: 25 }, (_, index) => ({
    ma_san_pham: '10', ma_hinh_anh: String(index + 1), ma_bien_the: index < 23 ? null : String(index),
    thu_tu_hien_thi: index + 1, la_anh_chinh: index === 2 || index === 23,
    duong_dan_anh: '/images/xe2.jpg',
  }))
  const variants = ['23', '24'].map(id => ({
    ma_san_pham: '10', ma_bien_the: id, ma_sku: 'TEST-' + id, mau_sac: 'Đỏ',
    kich_thuoc_khung: id === '23' ? 'S' : 'M', kich_thuoc_banh: '700C',
  }))
  const writes = []
  let failure
  let gate
  let reads = 0
  await page.route('**/products/10/**', route => {
    const req = route.request()
    const { pathname, searchParams } = new URL(req.url())
    const send = (json, status = 200) => route.fulfill({ json, status, headers })
    function list(items) {
      const page = Number(searchParams.get('page'))
      const size = Number(searchParams.get('per_page'))
      return send({ data: items.slice((page - 1) * size, page * size),
        meta: { page, per_page: size, total: items.length, last_page: Math.max(1, Math.ceil(items.length / size)) } })
    }
    if (pathname.endsWith('/variants')) return list(variants)
    if (pathname.endsWith('/images')) {
      reads++
      const scope = searchParams.get('pham_vi')
      const sku = searchParams.get('ma_bien_the')
      return list(rows.filter(r => sku ? r.ma_bien_the === sku :
        scope === 'chung' ? !r.ma_bien_the : scope === 'sku' ? !!r.ma_bien_the : true)
        .sort((a, b) => Number(b.la_anh_chinh) - Number(a.la_anh_chinh) ||
          a.thu_tu_hien_thi - b.thu_tu_hien_thi || Number(a.ma_hinh_anh) - Number(b.ma_hinh_anh)))
    }
    const index = rows.findIndex(r => r.ma_hinh_anh === pathname.split('/').at(-1))
    if (index < 0) return send({}, 404)
    if (req.method() === 'GET') return send({ data: rows[index] })
    writes.push([req.method(), pathname + searchParams.toString(), req.postData()])
    if (failure === 404) rows.splice(index, 1)
    if (failure === 'lost') {
      rows.splice(index, 1)
      return route.abort()
    }
    if (failure) return send({ code: 'KHONG_CO_QUYEN', message: 'Không được xóa ảnh.',
      errors: { thu_tu_hien_thi: ['Thứ tự không hợp lệ.'] } }, failure)
    if (req.method() === 'PATCH') {
      Object.assign(rows[index], req.postDataJSON())
      return send({ data: rows[index] })
    }
    rows.splice(index, 1)
    const done = () => route.fulfill({ status: 204, headers })
    return gate ? gate.promise.then(done) : done()
  })

  const cards = page.locator('.image-grid article')
  const card = n => cards.filter({ hasText: '#' + n + ' ·' })
  const modal = page.getByRole('dialog')
  const input = modal.getByLabel('Thứ tự hiển thị')
  const save = modal.getByText('Lưu thay đổi')
  const confirm = modal.getByText('Xác nhận xóa', { exact: true })
  const closed = () => modal.waitFor({ state: 'hidden' })
  const edit = n => card(n).getByText('Chỉnh sửa').click()
  const remove = n => card(n).getByText('Xóa', { exact: true }).click()
  const path = '/api/v1/admin/products/10/images/'
  const cancel = () => modal.getByText('Hủy').click()
  async function erase(n) {
    const count = writes.length
    await remove(n)
    await confirm.click()
    await closed()
    assert.equal(writes.length, count + 1)
    assert.deepEqual(writes.at(-1), ['DELETE', path + n, null])
  }

  await page.goto(base + '&pham_vi=chung&page=2')
  await edit(16)
  await input.waitFor()
  assert.ok(await save.isDisabled())
  for (const value of ['', '-1', '1.5', '2147483648', 'Infinity', 'NaN', '2e3']) {
    await input.fill(value)
    await modal.getByText(/Nhập số nguyên/).waitFor()
    assert.ok(await save.isDisabled())
  }
  await input.fill('0')
  await cancel()
  assert.equal(writes.length, 0)
  await edit(16)
  await input.fill('0')
  failure = 422
  await save.click()
  await modal.getByText('Thứ tự không hợp lệ.').waitFor()
  failure = undefined
  await input.fill('1')
  await input.fill('0')
  await save.click()
  await closed()
  assert.deepEqual(writes.at(-1), ['PATCH', path + 16, '{"thu_tu_hien_thi":0}'])
  assert.equal(await card(16).count(), 0)
  assert.ok(page.url().includes('pham_vi=chung&page=2'))
  await page.goto(base + '&pham_vi=chung')
  await card(16).waitFor()
  assert.match(await cards.first().innerText(), /#3 ·/)
  assert.match(await cards.nth(1).innerText(), /#16 · Thứ tự 0/)
  await edit(2)
  await input.fill('1')
  await save.click()
  await closed()
  await page.reload()
  await card(2).waitFor()
  assert.match(await cards.nth(2).innerText(), /#1 · Thứ tự 1/)
  assert.match(await cards.nth(3).innerText(), /#2 · Thứ tự 1/)
  const count = writes.length
  await remove(3)
  await modal.getByText(/không tự chọn/).waitFor()
  await cancel()
  await remove(2)
  await page.keyboard.press('Escape')
  await closed()
  assert.equal(writes.length, count)

  await page.goto(base + '&page=3')
  await page.getByText('Trang 3 / 3').waitFor()
  await erase(25)
  await page.getByText('Trang 2 / 2').waitFor()
  assert.equal(new URL(page.url()).searchParams.get('page'), '2')
  await page.goto(base + '&ma_bien_the=23')
  await remove(24)
  await modal.getByText(/ảnh cuối cùng/).waitFor()
  await modal.getByText(/TEST-23 – Đỏ – S/).waitFor()
  if (process.env.A08_OUTPUT) await page.screenshot({ animations: 'disabled', path: process.env.A08_OUTPUT + '/a08-delete.jpg' })
  gate = Promise.withResolvers()
  const sent = page.waitForRequest(req => req.method() === 'DELETE', { timeout: 6000 })
  const before = writes.length
  await confirm.evaluate(button => { button.click(); button.click() })
  await sent
  await page.keyboard.press('Escape')
  assert.ok(await modal.getByText('Đang xóa…').isDisabled())
  gate.resolve()
  await closed()
  assert.equal(writes.length, before + 1)
  await page.getByText('Không có ảnh phù hợp với bộ lọc.').waitFor()
  assert.equal(new URL(page.url()).searchParams.get('ma_bien_the'), '23')
  await page.goto(base + '&pham_vi=chung')
  await erase(3)
  await page.reload()
  await card(16).locator('img').evaluate(img => img.decode())
  assert.equal(await card(3).count(), 0)
  assert.equal(await cards.getByText('Ảnh chính', { exact: true }).count(), 0)
  await erase(2)
  assert.equal(new URL(page.url()).searchParams.get('pham_vi'), 'chung')

  for (const status of [403, 409, 422, 500, 404, 'lost']) {
    failure = status
    const id = status === 'lost' ? 4 : 1
    const before = writes.length
    await remove(id)
    const previous = reads
    await confirm.click()
    await modal.getByRole('alert').waitFor()
    assert.equal(writes.length, before + 1)
    if (status === 'lost' || status === 404) assert.ok(reads > previous)
    await page.keyboard.press('Escape')
    await closed()
    assert.equal(await card(id).count(), status === 'lost' || status === 404 ? 0 : 1)
  }
  failure = undefined
  const remaining = rows[1]
  rows.splice(1)
  await page.goto(base)
  await page.getByText('Tổng cộng 1', { exact: true }).waitFor()
  await erase(rows[0].ma_hinh_anh)
  await page.getByText('Sản phẩm chưa có ảnh.').waitFor()
  rows.push(remaining)
  await page.reload()
  failure = 401
  await remove(remaining.ma_hinh_anh)
  await confirm.click()
  await page.waitForURL('**/dang-nhap?**', { timeout: 6000 })
  console.log('A08-03/05 OK · thứ tự, phân trang, xác nhận, ảnh chính, dùng chung, lỗi và F5')
}
