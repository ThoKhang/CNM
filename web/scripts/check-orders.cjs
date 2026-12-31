// Sau khi build, chạy với Chrome và playwright-core như check-auth.cjs.
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

const api = '/api/v1'
const user = (id, role = 'user') => ({
  ma_nguoi_dung: id, ho_ten: 'Tài khoản thử ' + id, email: id + '@example.test',
  so_dien_thoai: '0900000000', vai_tro: role, trang_thai_hoat_dong: true,
})
const line = (id, chosen) => ({
  ma_chi_tiet_gio_hang: id, ma_bien_the: id, ten_san_pham: 'Xe thử ' + id, ma_sku: 'SKU-' + id,
  duong_dan_anh: null, mau_sac: 'Đen', kich_thuoc_khung: 'M', kich_thuoc_banh: '27.5',
  gia_ban: 2000000, gia_luc_xac_nhan: 2000000, so_luong: 1, thanh_tien: 2000000,
  so_luong_ton: 5, con_hang: true, du_ton_kho: true, trang_thai_ban_san_pham: true,
  trang_thai_ban_bien_the: true, da_chon: chosen,
})

async function check(browser, origin, width) {
  const buyer = await browser.newContext({ viewport: { width, height: 900 } })
  const admin = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const otherAdmin = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await buyer.newPage()
  const staff = await admin.newPage()
  const staleStaff = await otherAdmin.newPage()
  page.setDefaultTimeout(6500)
  staff.setDefaultTimeout(6500)
  staleStaff.setDefaultTimeout(6500)
  const errors = []
  const logs = { quotes: [], orders: [], lookups: [], sessions: [], reviews: [] }
  let owner = '10'
  let cart = [line('11', true), line('12', false)]
  let price = 8490000
  let expireQuote = false
  let dropOrderReply = true
  let unclearPayment = true
  let paymentUnconfigured = true
  const quotes = new Map()
  const orders = new Map()
  const reviews = []
  const staleTransition = Promise.withResolvers()
  const staleReview = Promise.withResolvers()
  let holdNextReview = false
  const now = new Date().toISOString()
  const later = new Date(Date.now() + 60 * 60000).toISOString()
  const pageOf = data => ({ data, current_page: 1, last_page: 1 })
  const setState = (order, status) => {
    order.trang_thai_don_hang = status
    order.lich_su.push({ trang_thai_moi: status, ngay_tao: now, ghi_chu: null })
  }
  const payment = {
    ma_thanh_toan: '1', so_tien: 8520000, don_vi_tien_te: 'VND', trang_thai_thanh_toan: 'chua_thanh_toan',
    trang_thai_phien: 'dang_tao', la_giao_dich_chot: false, url: null, het_han_phien: null, ngay_tao: now, hoan_tien: [],
  }

  async function intercept(context, role, adminId = '99') {
    context.on('weberror', event => errors.push(event.error().message))
    await context.route('**/sanctum/csrf-cookie', route => route.fulfill({ status: 204 }))
    await context.route('**/api/v1/**', async route => {
      const req = route.request()
      const path = new URL(req.url()).pathname.replace(api, '')
      const current = role === 'admin' ? adminId : owner
      const send = (json, status = 200) => route.fulfill({ json, status })
      const data = (value, status) => send({ data: value }, status)
      if (req.method() === 'OPTIONS') return route.fulfill({ status: 204 })
      if (path === '/me') return data(user(current, role))
      if (path === '/me/reviews') return send({ data: reviews, meta: { page: 1, per_page: 10, total: reviews.length, last_page: 1 } })
      if (path === '/reviews' && req.method() === 'POST') {
        const body = req.postDataJSON()
        logs.reviews.push(body.ma_chi_tiet_don_hang)
        if (holdNextReview) {
          holdNextReview = false
          await staleReview.promise
        }
        const order = orders.get('XD-TEST-2').order
        const item = order.dong.find(row => row.ma_chi_tiet_don_hang === body.ma_chi_tiet_don_hang)
        if (role !== 'user' || current !== order.ma_nguoi_dung) return send({}, 403)
        if (order.trang_thai_don_hang !== 'da_giao' || !item) return send({}, 422)
        if (item.da_danh_gia) return send({ code: 'DA_DANH_GIA', message: 'Bạn đã đánh giá sản phẩm này trong đơn hàng rồi.' }, 422)
        item.da_danh_gia = true
        const review = {
          ...body, ma_danh_gia: '2', ten_san_pham: item.ten_san_pham_luc_mua,
          duong_dan_tinh: 'xe-thu', ngay_tao: now,
        }
        reviews.push(review)
        return data(review, 201)
      }
      if (path === '/me/addresses') return data(['21', '22'].map((id, i) => ({
        ma_dia_chi: id, ten_nguoi_nhan: 'Người nhận ' + id, so_dien_thoai_nhan: '0900000000',
        tinh_thanh: 'Đà Nẵng', phuong_xa: 'Hải Châu', dia_chi_chi_tiet: 'Địa chỉ thử ' + id, la_dia_chi_mac_dinh: !i,
      })))
      if (path === '/products/xe-thu') return data({
        ten_san_pham: 'Xe thử mua ngay',
        bien_the: [{ ma_bien_the: '13', ma_sku: 'GES3-A-M', gia_ban: price, so_luong_ton: 5, trang_thai_ban: true }],
      })
      const lines = current === '10' ? cart : []
      const selected = lines.filter(item => item.da_chon)
      const summary = {
        so_dong: lines.length, tong_so_luong: lines.length, tong_tien: lines.length * 2000000,
        so_dong_da_chon: selected.length, so_luong_da_chon: selected.length, tong_tien_da_chon: selected.length * 2000000,
      }
      if (path === '/cart') return data({ ma_gio_hang: '1', dong: lines, tong_hop: summary })
      if (path === '/cart/summary') return data(summary)
      if (path === '/checkout/quote') {
        const input = req.postDataJSON()
        logs.quotes.push(input)
        const sku = input.dong[0].ma_bien_the ?? input.dong[0].ma_chi_tiet_gio_hang
        const quantity = input.dong[0].so_luong
        const subtotal = price * quantity
        const quote = {
          ma_bao_gia: String(logs.quotes.length), het_han: expireQuote ? now : later,
          tam_tinh: subtotal, phi_van_chuyen: 30000, tong_tien: subtotal + 30000,
          dong: [{ ma_chi_tiet_gio_hang: sku, ma_sku_luc_mua: 'SKU-' + sku, ten_san_pham_luc_mua: 'Xe thử ' + sku,
            thong_tin_bien_the_luc_mua: 'Đen', so_luong: quantity, don_gia_luc_mua: price, thanh_tien: subtotal }],
        }
        expireQuote = false
        quotes.set(quote.ma_bao_gia, quote)
        return data(quote)
      }
      if (path === '/orders' && req.method() === 'POST') {
        const body = req.postDataJSON()
        const key = req.headers()['idempotency-key']
        logs.orders.push({ body, key })
        const quote = quotes.get(body.ma_bao_gia)
        if (quote.dong[0].don_gia_luc_mua !== price) return send({ code: 'BAO_GIA_DA_DOI', message: 'Giá đã đổi, vui lòng xem báo giá mới.' }, 409)
        const { tam_tinh, phi_van_chuyen, tong_tien, dong } = quote
        const code = 'XD-TEST-' + (orders.size + 1)
        const order = {
          ma_hien_thi_don_hang: code, ma_nguoi_dung: current, trang_thai_thanh_toan: 'chua_thanh_toan',
          ngay_dat: now, han_thanh_toan: later, ten_nguoi_nhan: 'Người nhận ' + body.ma_dia_chi, so_dien_thoai_nhan: '0900000000',
          dia_chi_giao_hang: 'Địa chỉ thử', tam_tinh, phi_van_chuyen, tong_tien, lich_su: [],
          dong: dong.map(item => ({ ...item, ma_chi_tiet_don_hang: '1', da_danh_gia: false })),
        }
        setState(order, 'cho_thanh_toan')
        orders.set(code, { order, key })
        if (body.nguon === 'gio_hang') cart = cart.filter(item => !body.dong.some(row => row.ma_chi_tiet_gio_hang === item.ma_chi_tiet_gio_hang))
        if (dropOrderReply) { dropOrderReply = false; return route.abort('failed') }
        return data(order, 201)
      }
      if (path === '/orders/lookup') {
        const key = req.postDataJSON().khoa_yeu_cau_dat_hang
        logs.lookups.push({ current, key })
        const found = [...orders.values()].find(entry => entry.key === key && entry.order.ma_nguoi_dung === current)
        return found ? data(found.order) : send({}, 404)
      }
      if (path === '/orders' || path === '/admin/orders') {
        return send(pageOf([...orders.values()].map(entry => entry.order).filter(order => role === 'admin' || order.ma_nguoi_dung === current)))
      }
      const [, , code, action] = path.replace(/^\/admin/, '').split('/')
      const order = orders.get(code)?.order
      if (!order || (role !== 'admin' && order.ma_nguoi_dung !== current)) return send({}, 404)
      if (action === 'payments') return send({ data: [], don_hang: order })
      if (action === 'checkout-session') {
        logs.sessions.push(req.postDataJSON().khoa_yeu_cau)
        return paymentUnconfigured ? send({ code: 'STRIPE_CHUA_SAN_SANG' }, 503) : data(payment, 202)
      }
      if (action === 'cancel') {
        if (unclearPayment) return send({ code: 'THANH_TOAN_CHUA_RO', message: 'Chưa đối soát xong thanh toán.' }, 409)
        setState(order, 'da_huy')
      }
      if (action === 'transition') {
        if (adminId === '98') await staleTransition.promise
        const target = req.postDataJSON().trang_thai_don_hang
        const next = { cho_xac_nhan: 'da_xac_nhan', da_xac_nhan: 'dang_giao', dang_giao: 'da_giao' }
        if (target !== order.trang_thai_don_hang) {
          if (next[order.trang_thai_don_hang] !== target) {
            return send({ code: 'SAI_TRANG_THAI', message: 'Đơn đã được cập nhật ở phiên khác.' }, 409)
          }
          setState(order, target)
        }
      }
      return data(order)
    })
  }

  try {
    await intercept(buyer, 'user')
    await intercept(admin, 'admin')
    await intercept(otherAdmin, 'admin', '98')
    const go = (tab, path) => tab.goto(origin + path, { waitUntil: 'domcontentloaded' })
    const btn = (tab, name) => tab.getByRole('button', { name, exact: true })
    const seen = (tab, text) => tab.getByText(text, { exact: true }).first().waitFor()
    const focus = async (tab) => {
      await tab.bringToFront()
      // Chrome headless có thể giữ cả hai cửa sổ ở trạng thái visible.
      await tab.evaluate(() => window.dispatchEvent(new Event('visibilitychange')))
    }
    const quote = async () => { await btn(page, 'Xem báo giá').click(); await btn(page, 'Đặt hàng').waitFor() }
    await go(page, '/thanh-toan')
    await quote()
    assert.equal(logs.quotes[0].ma_dia_chi, '21')
    await page.getByRole('radio', { name: /Người nhận 22/ }).check()
    await quote()
    assert.deepEqual(logs.quotes[1], { nguon: 'gio_hang', dong: [{ ma_chi_tiet_gio_hang: '11', so_luong: 1 }], ma_dia_chi: '22' })
    const methods = page.getByRole('radiogroup', { name: 'Phương thức thanh toán' })
    const stripe = methods.getByRole('radio', { name: /Stripe/ })
    assert.equal(await stripe.isChecked(), true)
    assert.equal(await stripe.isEnabled(), true)
    for (const value of ['cod', 'momo', 'bank']) {
      const method = methods.locator(`input[value="${value}"]`)
      assert.equal(await method.isDisabled(), true)
      assert.equal(await method.isChecked(), false)
    }
    assert.match(await page.locator('[aria-labelledby="order-summary-title"]').innerText(), /8\.520\.000/)
    await btn(page, 'Đặt hàng').evaluate((button) => { button.click(); button.click() })
    await seen(page, 'Chưa nhận được phản hồi. Kiểm tra kết nối rồi thử lại.')
    owner = '20'
    await page.reload()
    await seen(page, 'Quay lại giỏ hàng để chọn sản phẩm và kiểm tra giá, tồn kho.')
    assert.equal(await btn(page, 'Kiểm tra trạng thái').count(), 0)
    owner = '10'
    await page.reload()
    await btn(page, 'Kiểm tra trạng thái').click()
    await page.waitForURL('**/orders/XD-TEST-1/payment')
    assert.equal(logs.orders.length, 1)
    assert.deepEqual(logs.lookups, [{ current: '10', key: logs.orders[0].key }])

    await btn(page, 'Thanh toán qua Stripe').click()
    await seen(page, 'Thanh toán Stripe tạm thời chưa sẵn sàng. Bạn có thể thử lại sau hoặc hủy đơn.')
    await page.getByRole('link', { name: 'Xem hoặc hủy đơn' }).waitFor()
    assert.equal(await btn(page, 'Gửi lại yêu cầu thanh toán').count(), 0)
    assert.equal(await page.getByText(/Đang tự kiểm tra trạng thái/).count(), 0)
    await page.getByRole('link', { name: 'Xem đơn hàng' }).click()
    await btn(page, 'Hủy đơn').click()
    await page.getByRole('textbox', { name: 'Lý do hủy' }).fill('Hủy đơn thử')
    await btn(page, 'Xác nhận hủy').click()
    await seen(page, 'Chưa đối soát xong thanh toán.')
    assert.equal(orders.get('XD-TEST-1').order.trang_thai_don_hang, 'cho_thanh_toan')
    await page.getByRole('link', { name: 'Kiểm tra trạng thái thanh toán' }).click()
    await page.waitForURL('**/orders/XD-TEST-1/payment')
    paymentUnconfigured = false
    await btn(page, 'Thanh toán qua Stripe').click()
    await btn(page, 'Gửi lại yêu cầu thanh toán').waitFor({ timeout: 16000 })
    assert.notEqual(logs.sessions[0], logs.sessions[1])
    assert.ok(logs.sessions.length > 2)
    assert.ok(logs.sessions.slice(1).every(key => key === logs.sessions[1]))
    await page.getByRole('link', { name: 'Xem đơn hàng' }).click()
    unclearPayment = false
    await btn(page, 'Hủy đơn').click()
    await page.getByRole('textbox', { name: 'Lý do hủy' }).fill('Hủy đơn thử')
    await btn(page, 'Xác nhận hủy').click()
    await seen(page, 'Đã hủy')

    const buyNow = '/thanh-toan/mua-ngay/xe-thu?ma_bien_the=13'
    await go(page, buyNow + '&sl=2')
    await quote()
    assert.equal(logs.quotes.at(-1).dong[0].so_luong, 2)
    assert.match(await page.locator('[aria-labelledby="order-summary-title"]').innerText(), /17\.010\.000/)
    await go(page, buyNow + '&sl=1')
    expireQuote = true
    await btn(page, 'Xem báo giá').click()
    await seen(page, 'Báo giá đã hết hạn.')
    assert.equal(await btn(page, 'Đặt hàng').count(), 0)
    await btn(page, 'Lấy báo giá mới').click()
    await btn(page, 'Đặt hàng').waitFor()
    await seen(page, 'Thẻ quốc tế qua Stripe')
    price = 2500000
    await btn(page, 'Đặt hàng').click()
    await seen(page, 'Giá đã đổi, vui lòng xem báo giá mới.')
    await quote()
    await btn(page, 'Đặt hàng').click()
    await page.waitForURL('**/orders/XD-TEST-2/payment')
    assert.deepEqual(logs.quotes.at(-1).dong, [{ ma_bien_the: '13', so_luong: 1 }])
    await go(page, '/gio-hang')
    await seen(page, 'Xe thử 12')
    assert.equal(await page.getByText('Xe thử 11', { exact: true }).count(), 0)
    assert.equal(await page.getByText('Xe thử 13', { exact: true }).count(), 0)
    assert.deepEqual(cart.map(item => item.ma_chi_tiet_gio_hang), ['12'])

    const second = orders.get('XD-TEST-2').order
    second.trang_thai_thanh_toan = 'da_thanh_toan'
    setState(second, 'cho_xac_nhan')
    await go(page, '/don-hang/XD-TEST-2')
    await go(staff, '/admin/don-hang/XD-TEST-2')
    await go(staleStaff, '/admin/don-hang/XD-TEST-2')
    const oldRequest = staleStaff.waitForRequest((request) => request.method() === 'POST' && request.url().endsWith('/transition'))
    await btn(staleStaff, 'Xác nhận đơn').click()
    await oldRequest
    await btn(staff, 'Xác nhận đơn').click()
    await btn(staff, 'Bắt đầu giao').waitFor()
    await focus(page)
    await seen(page, 'Đã xác nhận')
    await focus(staff)
    await btn(staff, 'Bắt đầu giao').click()
    await btn(staff, 'Xác nhận đã giao').waitFor()
    staleTransition.resolve()
    await seen(staleStaff, 'Đơn đã được cập nhật ở phiên khác.')
    await btn(staleStaff, 'Xác nhận đã giao').waitFor()
    await focus(page)
    await seen(page, 'Đang giao')
    const total = new Intl.NumberFormat('vi-VN').format(2530000)
    assert.ok((await page.locator('.order-detail-totals').innerText()).includes(total))
    assert.ok((await staff.locator('.order-detail-totals').innerText()).includes(total))
    const reviewLink = (tab) => tab.locator('.order-detail-totals').getByRole('link', { name: 'Đánh giá', exact: true })
    assert.equal(await reviewLink(page).count(), 0)
    await go(page, '/danh-gia/XD-TEST-2?item=1')
    await seen(page, 'Chỉ có thể đánh giá sản phẩm sau khi đơn hàng đã giao.')
    assert.equal(await btn(page, 'Gửi đánh giá').count(), 0)
    await go(page, '/don-hang/XD-TEST-2')
    second.dong[0].da_danh_gia = true
    second.dong.push({ ...second.dong[0], ma_chi_tiet_don_hang: '2', da_danh_gia: false })
    second.tam_tinh *= 2
    second.tong_tien = second.tam_tinh + second.phi_van_chuyen
    await btn(staff, 'Xác nhận đã giao').click()
    await seen(staff, 'Đã giao')
    await focus(page)
    await seen(page, 'Đã giao')
    await reviewLink(page).waitFor()
    assert.equal(await reviewLink(page).count(), 1)
    assert.equal(await reviewLink(page).getAttribute('href'), '/danh-gia/XD-TEST-2?item=2')
    assert.equal(await reviewLink(staff).count(), 0)
    if (process.env.ORDER_SCREENSHOTS) {
      await page.screenshot({ path: process.env.ORDER_SCREENSHOTS + '/don-khach-' + width + '.png' })
      await staff.screenshot({ path: process.env.ORDER_SCREENSHOTS + '/don-admin-' + width + '.png' })
    }
    await go(page, '/danh-gia/XD-TEST-2?item=1')
    await page.getByText('Bạn đã đánh giá sản phẩm này.', { exact: false }).first().waitFor()
    assert.equal(await btn(page, 'Gửi đánh giá').count(), 0)
    await go(page, '/danh-gia/XD-TEST-2?item=999')
    await seen(page, 'Không tìm thấy dòng sản phẩm cần đánh giá trong đơn hàng này.')
    assert.equal(await btn(page, 'Gửi đánh giá').count(), 0)

    owner = '20'
    await go(page, '/danh-gia/XD-TEST-2?item=2')
    await seen(page, 'Không thể tải đơn hàng để đánh giá.')
    assert.equal(await btn(page, 'Gửi đánh giá').count(), 0)
    owner = '10'

    // Cả hai dòng đủ điều kiện, hai tab cùng gửi đánh giá cho dòng thứ hai.
    second.dong[0].da_danh_gia = false
    await go(page, '/danh-gia/XD-TEST-2')
    const linePicker = page.getByRole('combobox', { name: 'Chọn sản phẩm cần đánh giá trong đơn' })
    await linePicker.selectOption('2')
    const staleReviewPage = await buyer.newPage()
    staleReviewPage.setDefaultTimeout(6500)
    await go(staleReviewPage, '/danh-gia/XD-TEST-2?item=2')
    holdNextReview = true
    const reviewRequest = (request) => request.method() === 'POST' && request.url().endsWith('/api/v1/reviews')
    const staleReviewRequest = staleReviewPage.waitForRequest(reviewRequest)
    await btn(staleReviewPage, 'Gửi đánh giá').click()
    await staleReviewRequest
    await btn(page, 'Gửi đánh giá').click()
    await page.waitForURL('**/tai-khoan/danh-gia')

    const duplicateResponse = staleReviewPage.waitForResponse((response) => reviewRequest(response.request()))
    staleReview.resolve()
    const duplicate = await duplicateResponse
    assert.equal(duplicate.status(), 422)
    assert.equal((await duplicate.json()).code, 'DA_DANH_GIA')
    await staleReviewPage.getByText('Bạn đã đánh giá sản phẩm này.', { exact: false }).first().waitFor()
    assert.equal(await btn(staleReviewPage, 'Gửi đánh giá').count(), 0)

    await go(page, '/don-hang/XD-TEST-2')
    await seen(page, 'Đã giao')
    assert.equal(await reviewLink(page).count(), 1)
    assert.equal(await reviewLink(page).getAttribute('href'), '/danh-gia/XD-TEST-2?item=1')
    assert.deepEqual(logs.reviews, ['2', '2'])
    assert.equal(reviews.length, 1)
    assert.deepEqual(errors, [])
    console.log(width + ' px · Khôi phục và hủy đơn · Hai admin xử lý 409 · Hai tab đánh giá cùng dòng nhận 201 và 422')
  } finally {
    staleTransition.resolve()
    staleReview.resolve()
    await Promise.all([buyer.close(), admin.close(), otherAdmin.close()])
  }
}

async function run() {
  const { preview } = await import('vite')
  const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
  try {
    const browser = await chromium.launch({ channel: 'chrome' })
    try {
      const origin = new URL(server.resolvedUrls.local[0]).origin
      for (const width of [375, 1440]) await check(browser, origin, width)
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
