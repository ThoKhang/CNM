import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import axios, { AxiosError } from 'axios'
import { runnerImport } from 'vite'
import {
  canRefund, canRetryWebhook, deriveCustomerView, isTrustedCheckoutUrl, newRequestKey, nextPollDelay,
  reconcileBucket, shortId, amountMismatch, POLL_LIMIT, savedReconcileState, legacyAdminPaymentPath, orderPaymentPath,
  shouldPayNow, placedNotice, returnNotice, orderFingerprint, refundFollowUp, sendUntilReady, shouldAutoCheck, RESEND_DELAYS,
} from '../src/features/payment/status.ts'
import { MockPaymentServer } from '../src/features/payment/mockServer.ts'
import { checkoutFailure, errorHint, responseMessage, stopsAutoCheck, STRIPE_NOT_READY_MESSAGE } from '../src/features/payment/errors.ts'
import { checkoutMethod, paymentMethods } from '../src/features/payment/methods.ts'
import { ApiError } from '../src/features/payment/types.ts'
import { itemCount, orderTitle, pickLinePhoto, productSlug, stripeProduct, stripeSubmitMessage, variantText } from '../src/features/payment/orderItems.ts'

function memoryStorage() {
  const map = new Map()
  return { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k) }
}

function setup() {
  const clock = { now: Date.parse('2026-12-26T07:00:00Z') }
  const storage = memoryStorage()
  const make = () => new MockPaymentServer({ storage, latencyMs: 0, now: () => clock.now, origin: 'http://localhost:5173' })
  return { clock, storage, server: make(), make }
}

const order = (status = 'cho_thanh_toan', due = '2026-12-26T08:00:00Z') =>
  ({ ma_hien_thi_don_hang: 'XD-1', trang_thai_don_hang: status, han_thanh_toan: due })
const attempt = (over = {}) => ({
  ma_thanh_toan: '1', ma_don_hang: '42', so_tien: 1000, don_vi_tien_te: 'VND', trang_thai_thanh_toan: 'chua_thanh_toan',
  la_giao_dich_chot: false, url: null, het_han_phien: '2026-12-26T07:50:00Z', thoi_gian_thanh_toan: null,
  ngay_tao: '2026-12-26T06:55:00Z', hoan_tien: [], ...over,
})
const NOW = Date.parse('2026-12-26T07:00:00Z')

describe('Màn hình khách suy ra từ dữ liệu BE', () => {
  test('Chưa có lần thử: chưa thanh toán, được bấm trả', () => {
    const v = deriveCustomerView({ data: [], don_hang: order() }, NOW)
    assert.equal(v.state, 'unpaid')
    assert.equal(v.canPay, true)
    assert.equal(v.final, false)
  })

  test('Phiên đang mở có URL: chờ thanh toán, không phải thành công', () => {
    const v = deriveCustomerView({ data: [attempt({ url: 'https://checkout.stripe.com/c/pay/cs_test_x' })], don_hang: order() }, NOW)
    assert.equal(v.state, 'open')
    assert.equal(v.canPay, true)
  })

  test('Đang xử lý bất đồng bộ: không cho mở phiên thứ hai', () => {
    const v = deriveCustomerView({ data: [attempt({ trang_thai_thanh_toan: 'dang_xu_ly' })], don_hang: order() }, NOW)
    assert.equal(v.state, 'processing')
    assert.equal(v.canPay, false)
  })

  test('Đã chốt: thành công và khóa thanh toán, kể cả khi có lần thử thất bại mới hơn', () => {
    const v = deriveCustomerView({
      data: [
        attempt({ ma_thanh_toan: '3', trang_thai_thanh_toan: 'that_bai' }),
        attempt({ ma_thanh_toan: '2', trang_thai_thanh_toan: 'da_thanh_toan', la_giao_dich_chot: true }),
      ],
      don_hang: order('cho_xac_nhan'),
    }, NOW)
    assert.equal(v.state, 'paid')
    assert.equal(v.canPay, false)
    assert.equal(v.current.ma_thanh_toan, '2')
  })

  test('Hoàn đang chờ chỉ báo đang hoàn, chỉ báo đã hoàn khi BE chuyển hoan_tien', () => {
    const refund = { ma_yeu_cau_hoan: '1', ma_thanh_toan: '2', so_tien: 1000, don_vi_tien_te: 'VND', trang_thai_hoan: 'dang_xu_ly', ngay_tao: null, ngay_hoan_tat: null }
    const pending = deriveCustomerView({ data: [attempt({ trang_thai_thanh_toan: 'da_thanh_toan', la_giao_dich_chot: true, hoan_tien: [refund] })], don_hang: order('cho_xac_nhan') }, NOW)
    assert.equal(pending.state, 'refunding')
    const done = deriveCustomerView({ data: [attempt({ trang_thai_thanh_toan: 'hoan_tien', la_giao_dich_chot: true, hoan_tien: [{ ...refund, trang_thai_hoan: 'thanh_cong' }] })], don_hang: order('cho_xac_nhan') }, NOW)
    assert.equal(done.state, 'refunded')
  })

  test('Thất bại hoặc hết hạn khi đơn còn hạn: được thử lại; đơn quá hạn hoặc đã hủy: không', () => {
    assert.equal(deriveCustomerView({ data: [attempt({ trang_thai_thanh_toan: 'that_bai' })], don_hang: order() }, NOW).canPay, true)
    assert.equal(deriveCustomerView({ data: [attempt({ trang_thai_thanh_toan: 'het_han' })], don_hang: order() }, NOW).canPay, true)
    const overdue = deriveCustomerView({ data: [attempt({ trang_thai_thanh_toan: 'het_han' })], don_hang: order('cho_thanh_toan', '2026-12-26T06:00:00Z') }, NOW)
    assert.equal(overdue.state, 'order_expired')
    assert.equal(overdue.canPay, false)
    const cancelled = deriveCustomerView({ data: [], don_hang: order('da_huy') }, NOW)
    assert.equal(cancelled.state, 'cancelled')
    assert.equal(cancelled.canPay, false)
  })
})

describe('Tiền đến muộn và lời nhắn khi quay về từ Stripe', () => {
  const late = over => attempt({ trang_thai_thanh_toan: 'da_thanh_toan', la_giao_dich_chot: false, ...over })
  const refund = trang_thai_hoan => [{ ma_yeu_cau_hoan: '1', trang_thai_hoan }]

  test('Đơn đã hủy nhưng tiền đã thu: báo đã nhận tiền, không chỉ báo đơn đã hủy', () => {
    const v = deriveCustomerView({ data: [late()], don_hang: order('da_huy') }, NOW)
    assert.equal(v.state, 'late')
    assert.equal(v.canPay, false)
    assert.equal(v.settled, null, 'không coi là lần thu được chốt')
  })

  test('Đơn còn mở nhưng khoản thu không chốt được (lệch tiền): không cho trả lần hai', () => {
    const v = deriveCustomerView({ data: [late()], don_hang: order() }, NOW)
    assert.equal(v.state, 'late')
    assert.equal(v.canPay, false)
  })

  test('Hoàn khoản đến muộn: đang hoàn rồi đã hoàn, đơn vẫn hủy', () => {
    assert.equal(deriveCustomerView({ data: [late({ hoan_tien: refund('dang_xu_ly') })], don_hang: order('da_huy') }, NOW).state, 'refunding')
    const done = late({ trang_thai_thanh_toan: 'hoan_tien', hoan_tien: refund('thanh_cong') })
    assert.equal(deriveCustomerView({ data: [done], don_hang: order('da_huy') }, NOW).state, 'refunded')
    const open = deriveCustomerView({ data: [done], don_hang: order() }, NOW)
    assert.equal(open.canPay, true, 'đã hoàn khoản lệch, đơn còn hạn thì trả lại được')
  })

  test('Hoàn thất bại: tiền vẫn ở cửa hàng nên quay lại trạng thái chờ xử lý', () => {
    assert.equal(deriveCustomerView({ data: [late({ hoan_tien: refund('that_bai') })], don_hang: order('da_huy') }, NOW).state, 'late')
  })

  test('Quay về thành công chỉ nhắc chờ khi BE chưa có kết quả', () => {
    const view = (data, don = order()) => deriveCustomerView({ data, don_hang: don }, NOW)
    assert.equal(returnNotice('return-success', view([])).tone, 'info')
    const paid = view([attempt({ trang_thai_thanh_toan: 'da_thanh_toan', la_giao_dich_chot: true })], order('cho_xac_nhan'))
    assert.equal(returnNotice('return-success', paid), null)
    assert.equal(returnNotice('return-cancel', paid), null, 'không báo chưa hoàn tất khi tiền đã thu')
    assert.equal(returnNotice('return-cancel', view([], order('da_huy'))), null)
    assert.equal(returnNotice('return-cancel', view([])).tone, 'warning')
    assert.equal(returnNotice('order', view([])), null)
  })
})

describe('Hai tab cùng mở phiên', () => {
  const creating = { http: 202, data: attempt({ trang_thai_phien: 'dang_tao' }) }
  const ready = { http: 200, data: attempt({ url: 'https://checkout.stripe.com/c/pay/cs_test_x' }) }
  const script = (...results) => {
    const calls = { sent: 0, waited: [] }
    return { calls, send: async () => results[Math.min(calls.sent++, results.length - 1)], wait: async ms => { calls.waited.push(ms) } }
  }

  test('202 đang tạo: gửi lại và nhận phiên của tab kia', async () => {
    const s = script(creating, creating, ready)
    assert.equal((await sendUntilReady(s.send, s)).data.url, ready.data.url)
    assert.equal(s.calls.sent, 3)
    assert.deepEqual(s.calls.waited, RESEND_DELAYS.slice(0, 2))
  })

  test('Dừng sau số lần giới hạn, không gửi lại khi Stripe đang xử lý khoản trả hoặc khách đã rời trang', async () => {
    const stuck = script(creating)
    assert.equal((await sendUntilReady(stuck.send, stuck)).http, 202)
    assert.equal(stuck.calls.sent, RESEND_DELAYS.length + 1)
    const paying = script({ http: 202, data: attempt({ trang_thai_phien: 'dang_xu_ly' }) })
    await sendUntilReady(paying.send, paying)
    assert.equal(paying.calls.sent, 1)
    const left = script(creating)
    await sendUntilReady(left.send, { ...left, alive: () => false })
    assert.equal(left.calls.sent, 1)
  })

  test('Phiên đang tạo vẫn có nút tiếp tục, đơn quá hạn thì không', () => {
    const data = [attempt()]
    const v = deriveCustomerView({ data, don_hang: order() }, NOW)
    assert.equal(v.state, 'creating')
    assert.equal(v.canPay, true)
    assert.equal(deriveCustomerView({ data, don_hang: order('cho_thanh_toan', '2026-12-26T06:00:00Z') }, NOW).canPay, false)
  })

  test('Dừng tự hỏi khi đã có kết quả cuối, tiếp tục khi đang hoàn', () => {
    assert.equal(shouldAutoCheck({ state: 'open', final: false }, false), false)
    assert.equal(shouldAutoCheck({ state: 'open', final: false }, true), true)
    assert.equal(shouldAutoCheck({ state: 'refunding', final: true }, false), true)
    for (const state of ['paid', 'refunded', 'expired', 'cancelled', 'late']) assert.equal(shouldAutoCheck({ state, final: true }, true), false)
  })

  test('Dấu vết trạng thái chỉ đổi khi BE đổi kết quả', () => {
    const a = { data: [attempt()], don_hang: order() }
    assert.equal(orderFingerprint(a), orderFingerprint(structuredClone(a)))
    assert.notEqual(orderFingerprint(a), orderFingerprint({ data: [attempt({ trang_thai_thanh_toan: 'da_thanh_toan' })], don_hang: order() }))
  })
})

describe('Luồng từ đặt hàng tới trả tiền', () => {
  test('Đặt xong tới thẳng trang trả tiền, đơn khôi phục đã chốt hoặc mô phỏng thì về chi tiết đơn', () => {
    assert.equal(shouldPayNow({ trang_thai_don_hang: 'cho_thanh_toan' }, 'api'), true)
    for (const s of ['cho_xac_nhan', 'da_huy']) assert.equal(shouldPayNow({ trang_thai_don_hang: s }, 'api'), false)
    assert.equal(shouldPayNow({ trang_thai_don_hang: 'cho_thanh_toan' }, 'mock'), false)
  })

  test('Chỉ báo đặt hàng thành công khi vừa đặt và chưa bắt đầu trả', () => {
    const due = '2026-12-26T08:00:00Z'
    const fresh = deriveCustomerView({ data: [], don_hang: order() }, NOW)
    assert.match(placedNotice(true, fresh, due).text, /trước 15:00:00 26\/12\/2026/)
    assert.equal(placedNotice(false, fresh, due), null)
    const open = deriveCustomerView({ data: [attempt({ url: 'https://checkout.stripe.com/x' })], don_hang: order() }, NOW)
    assert.equal(placedNotice(true, open, due), null)
    assert.equal(placedNotice(true, deriveCustomerView({ data: [], don_hang: order('da_huy') }, NOW), due), null)
  })
})

describe('Tiện ích an toàn', () => {
  test('Chỉ mở URL Checkout của Stripe (hoặc trang mô phỏng cùng origin khi bật mock)', () => {
    assert.ok(isTrustedCheckoutUrl('https://checkout.stripe.com/c/pay/cs_test_1', false))
    assert.ok(!isTrustedCheckoutUrl('http://checkout.stripe.com/c/pay/cs_test_1', false))
    assert.ok(!isTrustedCheckoutUrl('https://checkout.stripe.com.evil.io/x', false))
    assert.ok(!isTrustedCheckoutUrl('javascript:alert(1)', true))
    assert.ok(!isTrustedCheckoutUrl('/mock-stripe/cs_1', false, 'http://localhost:5173'))
    assert.ok(isTrustedCheckoutUrl('/mock-stripe/cs_1', true, 'http://localhost:5173'))
    assert.ok(!isTrustedCheckoutUrl('https://other.site/mock-stripe/cs_1', true, 'http://localhost:5173'))
  })

  test('Khóa chống lặp hợp lệ với BE và không trùng', () => {
    const a = newRequestKey('tra')
    assert.match(a, /^[A-Za-z0-9._:-]{8,100}$/)
    assert.notEqual(a, newRequestKey('tra'))
  })

  test('Rút gọn mã Stripe giữ tiền tố', () => {
    assert.equal(shortId('cs_test_a1b2c3d4e5f6g7h8'), 'cs_test_a1b2…g7h8')
    assert.equal(shortId('pi_abcdefghijklmnop'), 'pi_abcd…mnop')
    assert.equal(shortId(null), '—')
  })

  test('Polling lùi dần và dừng khi quá số lần hoặc thời gian', () => {
    assert.equal(nextPollDelay(0, NOW, NOW), 2000)
    assert.equal(nextPollDelay(3, NOW, NOW), 8000)
    assert.equal(nextPollDelay(POLL_LIMIT.attempts, NOW, NOW), false)
    assert.equal(nextPollDelay(1, NOW, NOW + POLL_LIMIT.maxMs), false)
  })

  test('Chỉ xử lý lại webhook chưa xong', () => {
    assert.equal(canRetryWebhook({ trang_thai_xu_ly: 'da_xu_ly' }), false)
    assert.equal(canRetryWebhook({ trang_thai_xu_ly: 'that_bai' }), true)
    assert.equal(canRetryWebhook({ trang_thai_xu_ly: 'cho_xu_ly' }), true)
  })

  test('Phân biệt đang chờ, lệch, đã xử lý và cảnh báo tiền lệch', () => {
    const base = { trang_thai_thanh_toan: 'da_thanh_toan', hoan_tien: [], canh_bao: [] }
    assert.equal(reconcileBucket({ ...base, trang_thai_doi_soat: 'khop' }), 'resolved')
    assert.equal(reconcileBucket({ ...base, trang_thai_doi_soat: 'chua_ro' }), 'pending')
    assert.equal(reconcileBucket({ ...base, trang_thai_doi_soat: 'khop', canh_bao: [{ da_xu_ly: false }] }), 'mismatch')
    assert.equal(reconcileBucket({ ...base, trang_thai_doi_soat: 'lech' }), 'mismatch')
    assert.deepEqual(amountMismatch({ so_tien: 6_430_000, don_vi_tien_te: 'VND' }, { amount_total: 1000, currency: 'vnd' }),
      { local: 6_430_000, stripe: 1000, diff: 1000 - 6_430_000, currencyDiffers: false })
    assert.equal(amountMismatch({ so_tien: 1000, don_vi_tien_te: 'VND' }, { amount_total: 1000, currency: 'vnd' }), null)
  })
})

describe('Kịch bản tự kiểm trên mô phỏng', () => {
  test('FE-DQ-T1: vào trang thành công khi chưa trả vẫn là chưa/đang chờ thanh toán', async () => {
    const { server } = setup()
    const before = await server.listOrderPayments('XD-20261226-0001')
    assert.equal(deriveCustomerView(before, NOW).state, 'unpaid')
    const res = await server.createCheckoutSession('XD-20261226-0001', newRequestKey('tra'))
    assert.equal(res.http, 201)
    assert.ok(res.data.url.includes('/mock-stripe/'))
    // Khách mở success_url mà không trả: BE vẫn báo phiên mở.
    const after = await server.listOrderPayments('XD-20261226-0001')
    assert.equal(deriveCustomerView(after, NOW).state, 'open')
  })

  test('Gửi lại cùng khóa sau mất phản hồi nhận đúng phiên cũ, không tạo phiên thứ hai', async () => {
    const { server } = setup()
    server.demo('fail_next_checkout')
    const key = newRequestKey('tra')
    await assert.rejects(server.createCheckoutSession('XD-20261226-0001', key), e => e.status === 0 && e.uncertain)
    const retry = await server.createCheckoutSession('XD-20261226-0001', key)
    assert.equal(retry.http, 200)
    const again = await server.createCheckoutSession('XD-20261226-0001', newRequestKey('tra'))
    assert.equal(again.data.ma_thanh_toan, retry.data.ma_thanh_toan, 'khóa mới vẫn dùng lại phiên đang mở')
    assert.equal((await server.listOrderPayments('XD-20261226-0001')).data.length, 1)
  })

  test('FE-DQ-T2: trả xong, mở lại từ đầu thấy đúng kết quả, thử lại bị chặn', async () => {
    const { server, clock, make } = setup()
    const res = await server.createCheckoutSession('XD-20261226-0001', newRequestKey('tra'))
    const session = new URL(res.data.url).pathname.split('/').pop()
    server.completeHostedSession(session, 'paid')
    // Webhook chưa tới: vẫn chưa được báo thành công.
    assert.notEqual(deriveCustomerView(await server.listOrderPayments('XD-20261226-0001'), clock.now).state, 'paid')
    clock.now += 3000
    // "Đóng tab": tạo phiên bản mới đọc cùng storage.
    const reopened = make()
    const view = deriveCustomerView(await reopened.listOrderPayments('XD-20261226-0001'), clock.now)
    assert.equal(view.state, 'paid')
    assert.equal(view.canPay, false)
    await assert.rejects(reopened.createCheckoutSession('XD-20261226-0001', newRequestKey('tra')),
      e => e.status === 409 && e.code === 'SAI_TRANG_THAI')
  })

  test('Thanh toán bất đồng bộ: đang xử lý rồi mới thành công', async () => {
    const { server, clock } = setup()
    const res = await server.createCheckoutSession('XD-20261226-0001', newRequestKey('tra'))
    server.completeHostedSession(new URL(res.data.url).pathname.split('/').pop(), 'async_success')
    clock.now += 3000
    assert.equal(deriveCustomerView(await server.listOrderPayments('XD-20261226-0001'), clock.now).state, 'processing')
    clock.now += 7000
    assert.equal(deriveCustomerView(await server.listOrderPayments('XD-20261226-0001'), clock.now).state, 'paid')
  })

  test('Tiền đến muộn: đơn còn chờ thì chốt, đơn đã hủy thì vào đối soát lệch và không chốt', async () => {
    const { server, clock } = setup()
    server.demo('late_payment', 'XD-20261226-0003')
    clock.now += 3000
    const list = await server.listPayments({ q: 'XD-20261226-0003' })
    const p = list.data[0]
    assert.equal(p.trang_thai_thanh_toan, 'da_thanh_toan')
    assert.equal(p.la_giao_dich_chot, true, 'đơn còn chờ thanh toán nên được chốt')
    const cancelled = await server.listPayments({ q: 'XD-20261226-0004' })
    assert.equal(cancelled.data[0].la_giao_dich_chot, false)
    assert.equal(cancelled.data[0].trang_thai_doi_soat, 'lech')
  })

  test('FE-DQ-T3: bấm hoàn hai lần cùng khóa chỉ có một yêu cầu, báo đã hoàn chỉ khi Stripe xác nhận', async () => {
    const { server, clock } = setup()
    const { data } = await server.listPayments({ q: 'XD-20261226-0002' })
    const id = data[0].ma_thanh_toan
    assert.deepEqual(canRefund(data[0]), { allowed: true })
    const key = newRequestKey('hoan')
    const [a, b] = await Promise.all([server.refund(id, key, 'Khách đổi ý'), server.refund(id, key, 'Khách đổi ý')])
    assert.equal(a.data.ma_yeu_cau_hoan, b.data.ma_yeu_cau_hoan)
    assert.equal(a.http, 202)
    let detail = await server.getPayment(id)
    assert.equal(detail.hoan_tien.length, 1)
    assert.equal(detail.trang_thai_thanh_toan, 'da_thanh_toan', 'chưa báo hoàn khi Stripe chưa xác nhận')
    assert.equal(canRefund(detail).allowed, false)
    clock.now += 5000
    detail = await server.getPayment(id)
    assert.equal(detail.hoan_tien[0].trang_thai_hoan, 'thanh_cong')
    assert.equal(detail.trang_thai_thanh_toan, 'hoan_tien')
  })

  test('FE-DQ-T4: hai tab cùng giao dịch, tab B hoàn sau tab A bị chặn và thấy lịch sử', async () => {
    const { make } = setup()
    const tabA = make()
    const tabB = make()
    const id = (await tabB.listPayments({ q: 'XD-20261226-0002' })).data[0].ma_thanh_toan
    const staleB = await tabB.getPayment(id)
    assert.equal(canRefund(staleB).allowed, true)
    await tabA.refund(id, newRequestKey('hoan'), 'Hoàn từ tab A')
    // Tab B đọc lại trước khi cho hoàn.
    const freshB = await tabB.getPayment(id)
    assert.equal(canRefund(freshB).allowed, false)
    assert.equal(freshB.hoan_tien[0].ly_do, 'Hoàn từ tab A')
    // Kể cả khi tab B cố gửi với khóa riêng, BE chặn.
    await assert.rejects(tabB.refund(id, newRequestKey('hoan'), 'Hoàn từ tab B'), e => e.code === 'DA_CO_YEU_CAU_HOAN')
    assert.equal((await tabB.getPayment(id)).hoan_tien.length, 1)
  })

  test('Xử lý lại webhook lỗi thành công một lần, lần sau bị 409', async () => {
    const { server } = setup()
    const failed = (await server.listWebhooks({ trang_thai_xu_ly: 'that_bai' })).data
    assert.equal(failed.length, 1)
    const res = await server.retryWebhook(failed[0].ma_su_kien)
    assert.equal(res.http, 200)
    assert.equal(res.data.trang_thai_xu_ly, 'da_xu_ly')
    assert.equal(res.data.so_lan_yeu_cau_xu_ly_lai, 1)
    await assert.rejects(server.retryWebhook(failed[0].ma_su_kien), e => e.status === 409 && e.code === 'DA_XU_LY')
    const detail = await server.getWebhook(failed[0].ma_su_kien)
    assert.ok(!('email' in detail.tom_tat_doi_tuong))
  })

  test('Lọc giao dịch theo ngày Việt Nam', async () => {
    const { server } = setup()
    const vnDay = value => new Date(Date.parse(value) + 7 * 3600_000).toISOString().slice(0, 10)
    const key = 'XD-20261226-0002'
    const state = server.load()
    const order = state.orders.find(o => o.code === key)
    const payment = state.payments.find(p => p.orderId === order.id)
    for (const [createdAt, day] of [['2026-12-25T16:59:59.000Z', '2026-12-25'], ['2026-12-25T17:00:00.000Z', '2026-12-26'],
      ['2026-12-26T16:59:59.500Z', '2026-12-26'], ['2026-12-26T17:00:00.000Z', '2026-12-27']]) {
      assert.equal(vnDay(createdAt), day)
      payment.createdAt = createdAt
      server.save(state)
      for (const filter of ['2026-12-25', '2026-12-26', '2026-12-27']) {
        const { data } = await server.listPayments({ q: key, tu_ngay: filter, den_ngay: filter })
        assert.equal(data.length, filter === day ? 1 : 0, `${createdAt} lọc ngày ${filter}`)
      }
    }
  })

  test('Đối soát khi Stripe không trả lời giữ trạng thái chưa rõ', async () => {
    const { server } = setup()
    const id = (await server.listPayments({ q: 'XD-20261226-0002' })).data[0].ma_thanh_toan
    server.demo('stripe_unreachable', 'XD-20261226-0002')
    const r = await server.reconcile(id)
    assert.equal(r.ket_qua, 'chua_ro')
    assert.equal(r.stripe, null)
    assert.equal(r.sau.trang_thai_doi_soat, 'chua_ro')
  })
})

describe('Sau 6 PR: một lối vào quản trị, đơn thật và đối soát giữa các tab', () => {
  test('Đường dẫn cũ /admin/thanh-toan chuyển sang bảng giao dịch thật', () => {
    assert.equal(legacyAdminPaymentPath(undefined), '/admin/payments')
    assert.equal(legacyAdminPaymentPath(' '), '/admin/payments')
    assert.equal(legacyAdminPaymentPath('XD-20261226-0001'), '/admin/payments?q=XD-20261226-0001')
    assert.equal(legacyAdminPaymentPath('a&b'), '/admin/payments?q=a%26b')
  })

  test('Đường dẫn trả tiền của đơn mã hóa mã đơn', () => {
    assert.equal(orderPaymentPath('XD-20261226-0001'), '/orders/XD-20261226-0001/payment')
    assert.equal(orderPaymentPath('a/b'), '/orders/a%2Fb/payment')
  })

  test('FE-DQ-2: danh sách đơn của tôi chỉ gồm đơn còn chờ trả, đơn đã trả biến mất sau webhook', async () => {
    const { server, clock } = setup()
    const before = await server.listMyOrders()
    assert.ok(before.length > 0)
    assert.ok(before.every(o => o.status === 'cho_thanh_toan'))
    assert.ok(before.some(o => o.code === 'XD-20261226-0001'))
    const res = await server.createCheckoutSession('XD-20261226-0001', newRequestKey('tra'))
    server.completeHostedSession(new URL(res.data.url).pathname.split('/').pop(), 'paid')
    clock.now += 3000
    const after = await server.listMyOrders()
    assert.ok(!after.some(o => o.code === 'XD-20261226-0001'))
  })

  test('FE-DQ-6: kết quả Stripe đã lưu thành cũ khi tab khác đối soát lại', async () => {
    const { clock, make } = setup()
    const tabA = make()
    const tabB = make()
    const id = (await tabA.listPayments({ q: 'XD-20261226-0002' })).data[0].ma_thanh_toan
    assert.equal(savedReconcileState(null, await tabA.getPayment(id)), 'none')
    const result = await tabA.reconcile(id)
    const saved = { result, ngay_doi_soat: (await tabA.getPayment(id)).ngay_doi_soat, at: clock.now }
    // Tải lại tab A: vẫn là lần đối soát mới nhất.
    assert.equal(savedReconcileState(saved, await tabA.getPayment(id)), 'fresh')
    clock.now += 5000
    await tabB.reconcile(id)
    // Tab A đọc lại: bản đã lưu bị đánh dấu cũ, không dùng để cảnh báo lệch tiền.
    assert.equal(savedReconcileState(saved, await tabA.getPayment(id)), 'stale')
  })
})

describe('Đối soát và hoàn khoản tiền đến muộn', () => {
  const LATE = 'XD-20261226-0004'

  test('Hiện lý do BE đưa ra khi Stripe từ chối, lỗi 5xx khác dùng câu chung', () => {
    assert.equal(responseMessage(502, 'STRIPE_TU_CHOI', 'Stripe từ chối tra cứu.', 'Chung'), 'Stripe từ chối tra cứu.')
    assert.equal(responseMessage(500, undefined, 'SQLSTATE[42S02]', 'Chung'), 'Chung')
    assert.equal(responseMessage(409, 'SAI_TRANG_THAI', 'Đơn không còn chờ.', 'Chung'), 'Đơn không còn chờ.')
    assert.equal(responseMessage(409, 'SAI_TRANG_THAI', undefined, 'Chung'), 'Chung')
  })

  test('Stripe không trả lời không làm mất dấu lệch của khoản cần hoàn', async () => {
    const { server } = setup()
    const id = (await server.listPayments({ q: LATE })).data[0].ma_thanh_toan
    server.demo('stripe_unreachable', LATE)
    assert.equal((await server.reconcile(id)).sau.trang_thai_doi_soat, 'lech')
  })

  test('Hoàn xong: cảnh báo khép, rời danh sách bất thường, bản đối soát trước đó thành cũ', async () => {
    const { server, clock } = setup()
    const id = (await server.listPayments({ q: LATE })).data[0].ma_thanh_toan
    const result = await server.reconcile(id)
    let detail = await server.getPayment(id)
    const saved = { result, ngay_doi_soat: detail.ngay_doi_soat, at: clock.now }
    assert.equal(savedReconcileState(saved, detail), 'fresh')
    assert.equal(reconcileBucket(detail), 'mismatch')

    await server.refund(id, newRequestKey('hoan'), 'Tiền đến muộn')
    detail = await server.getPayment(id)
    assert.equal(savedReconcileState(saved, detail), 'stale', 'Stripe đã có khoản hoàn mà bản lưu chưa thấy')
    clock.now += 5000
    detail = await server.getPayment(id)
    assert.equal(detail.trang_thai_thanh_toan, 'hoan_tien')
    assert.equal(detail.ngay_doi_soat, saved.ngay_doi_soat, 'hoàn tiền không đổi thời điểm đối soát')
    assert.equal(savedReconcileState(saved, detail), 'stale')
    assert.ok(detail.canh_bao.every(c => c.da_xu_ly))
    assert.equal(reconcileBucket(detail), 'resolved')
    assert.ok(!(await server.listPayments({ bat_thuong: true })).data.some(p => p.ma_thanh_toan === id))
  })
})

describe('Sản phẩm trên trang thanh toán khách', () => {
  test('đường dẫn tĩnh suy từ tên xe bỏ dấu tiếng Việt', () => {
    assert.equal(productSlug('Giant Contend 3'), 'giant-contend-3')
    assert.equal(productSlug('Đi Học 01'), 'di-hoc-01')
    assert.equal(productSlug('  Mũ bảo hiểm V1 / Đen '), 'mu-bao-hiem-v1-den')
  })

  test('chỉ nhận ảnh khi sản phẩm chứa đúng biến thể đã mua, ưu tiên ảnh biến thể', () => {
    const product = {
      hinh_anh: [
        { ma_bien_the: null, duong_dan_anh: '/chung-2.jpg', la_anh_chinh: false, thu_tu_hien_thi: 2 },
        { ma_bien_the: null, duong_dan_anh: '/chung-1.jpg', la_anh_chinh: true, thu_tu_hien_thi: 1 },
        { ma_bien_the: '104', duong_dan_anh: '/xanh.jpg' },
      ],
      bien_the: [{ ma_bien_the: '103' }, { ma_bien_the: '104' }],
    }
    assert.equal(pickLinePhoto(product, '104'), '/xanh.jpg')
    assert.equal(pickLinePhoto(product, '103'), '/chung-1.jpg')
    assert.equal(pickLinePhoto(product, '999'), null, 'trùng tên nhưng khác xe thì không gắn ảnh')
    assert.equal(pickLinePhoto({ hinh_anh: [], bien_the: [{ ma_bien_the: '103' }] }, '103'), null)
    assert.equal(pickLinePhoto(null, '103'), null)
  })

  test('tiêu đề đơn dùng tên xe và đếm tổng số lượng', () => {
    assert.equal(orderTitle([]), null)
    assert.equal(orderTitle([{ ten_san_pham_luc_mua: 'Giant Contend 3' }]), 'Giant Contend 3')
    assert.equal(orderTitle([{ ten_san_pham_luc_mua: 'Giant Contend 3' }, { ten_san_pham_luc_mua: 'Mũ V1' }, { ten_san_pham_luc_mua: 'Bình nước' }]),
      'Giant Contend 3 và 2 sản phẩm khác')
    assert.equal(itemCount([{ so_luong: 2 }, { so_luong: 1 }]), 3)
  })
})

describe('Trang Stripe đồng bộ với BE', () => {
  const line = (ten, thongTin, sl) => ({ ten_san_pham_luc_mua: ten, thong_tin_bien_the_luc_mua: thongTin, so_luong: sl })

  test('tên và mô tả giống PhienThanhToanService', () => {
    const p = stripeProduct({ ma_hien_thi_don_hang: 'XD-1', phi_van_chuyen: 30000, dong: [line('Giant Contend 3', 'Đen / S / 700C', 2), line('Giant Contend 3', 'Xanh / M / 700C', 1)] })
    assert.equal(p.name, 'Giant Contend 3 và 1 sản phẩm khác')
    // Cùng chuỗi với test_trang_stripe_hien_ten_xe_bien_the_so_luong_va_tieng_viet ở CNM-be.
    assert.equal(p.description, 'Giant Contend 3 (Đen / S / 700C) × 2 · Giant Contend 3 (Xanh / M / 700C) × 1 · Gồm phí vận chuyển 30.000 ₫ · Mã đơn XD-1')
    assert.deepEqual(stripeProduct({ ma_hien_thi_don_hang: 'XD-2', phi_van_chuyen: 0, dong: [] }), { name: 'Đơn hàng XD-2', description: null })
    const many = stripeProduct({ ma_hien_thi_don_hang: 'XD-3', phi_van_chuyen: 0, dong: [1, 2, 3, 4, 5].map(n => line('Xe ' + n, null, 1)) })
    assert.equal(many.description, 'Xe 1 × 1 · Xe 2 × 1 · Xe 3 × 1 · và 2 sản phẩm khác · Miễn phí vận chuyển · Mã đơn XD-3')
  })

  test('phụ kiện không lộ mã khong_ap_dung, giống BE', () => {
    assert.equal(variantText('Đen / khong_ap_dung / khong_ap_dung'), 'Đen')
    assert.equal(variantText('khong_ap_dung / khong_ap_dung'), '')
    assert.equal(variantText(null), '')
    assert.equal(variantText('Đen / S / 700C'), 'Đen / S / 700C')
    const p = stripeProduct({ ma_hien_thi_don_hang: 'XD-1', phi_van_chuyen: 0, dong: [line('Mũ V1', 'Đen / khong_ap_dung / khong_ap_dung', 1), line('Bình nước', 'khong_ap_dung', 2)] })
    assert.equal(p.description, 'Mũ V1 (Đen) × 1 · Bình nước × 2 · Miễn phí vận chuyển · Mã đơn XD-1')
  })

  test('lời nhắc dùng giờ Việt Nam', () => {
    assert.match(stripeSubmitMessage('2026-12-27T14:12:22.000Z'), /^VELO7 giữ đơn đến 21:12 27\/12\/2026\. Đơn chỉ được xác nhận/)
    assert.doesNotMatch(stripeSubmitMessage(null), /giữ đơn đến/)
  })

  test('đơn mẫu có dòng sản phẩm khớp tổng tiền và trang Stripe giả hiện tên xe', async () => {
    const server = new MockPaymentServer({ storage: memoryStorage(), latencyMs: 0, origin: 'http://localhost:5173' })
    for (const o of server.listOrders()) {
      const d = server.getOrderDetail(o.code)
      assert.ok(d.dong.length > 0, o.code)
      assert.equal(d.tam_tinh + d.phi_van_chuyen, o.total, o.code)
    }
    const res = await server.createCheckoutSession('XD-20261226-0001', 'tra-hien-thi-mau-01')
    const session = new URL(res.data.url).pathname.split('/').pop()
    const info = server.getHostedSession(session)
    assert.equal(info.name, 'Đi Học 01')
    assert.match(info.description, /Đi Học 01 \(Đen \/ M \/ 27\.5″\) × 1 · Gồm phí vận chuyển 30\.000 ₫ · Mã đơn XD-20261226-0001/)
    assert.equal(server.getOrderDetail('KHONG-CO'), null)
  })
})

describe('Phương thức thanh toán ở trang đặt hàng', () => {
  test('Chỉ Stripe chọn được, là giá trị dùng chung cho bước xác nhận', () => {
    assert.deepEqual(paymentMethods.filter(m => m.supported), [checkoutMethod])
    assert.equal(checkoutMethod.id, 'stripe')
  })
})

describe('Lỗi khi mở phiên', () => {
  const notReady = new ApiError(503, 'STRIPE_CHUA_SAN_SANG', STRIPE_NOT_READY_MESSAGE)

  test('503 có mã: chưa mở phiên, bỏ khóa kể cả khóa cũ, không theo dõi', () => {
    assert.equal(notReady.uncertain, false)
    for (const known of [false, true]) assert.deepEqual(checkoutFailure(notReady, known), { keepKey: false, follow: 'none' })
    assert.equal(responseMessage(503, 'STRIPE_CHUA_SAN_SANG', 'Câu khác từ BE', 'Chung'), STRIPE_NOT_READY_MESSAGE)
    assert.match(errorHint(notReady).hint, /Chưa có phiên thanh toán/)
  })

  test('503 lạ, mã đúng nhưng HTTP khác và mất mạng: chưa rõ kết quả, giữ khóa và theo dõi', () => {
    for (const e of [new ApiError(503, 'LOI_MAY_CHU', ''), new ApiError(500, 'STRIPE_CHUA_SAN_SANG', ''), new ApiError(0, 'MAT_KET_NOI', ''), new Error('lạ')]) {
      assert.deepEqual(checkoutFailure(e, false), { keepKey: true, follow: 'poll' })
    }
    assert.equal(responseMessage(503, undefined, 'SQLSTATE', 'Chung'), 'Chung')
  })

  test('Bị từ chối dứt khoát thì dùng khóa mới, bị chặn sớm thì không quên lần gửi trước chưa rõ', () => {
    for (const e of [new ApiError(502, 'STRIPE_TU_CHOI', ''), new ApiError(409, 'HAN_QUA_GAN', ''), new ApiError(404, 'KHONG_TIM_THAY', '')]) {
      assert.deepEqual(checkoutFailure(e, true), { keepKey: false, follow: 'read' })
    }
    for (const status of [401, 403, 419, 429]) {
      assert.deepEqual(checkoutFailure(new ApiError(status, 'X', ''), true), { keepKey: true, follow: 'none' })
      assert.deepEqual(checkoutFailure(new ApiError(status, 'X', ''), false), { keepKey: false, follow: 'none' })
    }
  })

  test('Dừng tự hỏi theo loại lỗi đọc trạng thái', () => {
    for (const status of [401, 403, 404, 419, 429]) assert.equal(stopsAutoCheck(new ApiError(status, 'X', '')), true)
    for (const e of [new ApiError(0, 'X', ''), new ApiError(503, 'X', ''), null]) assert.equal(stopsAutoCheck(e), false)
  })

  test('Mô phỏng thiếu khóa Stripe: không tạo lần thu, có khóa lại thì mở được, phiên đang mở vẫn dùng tiếp', async () => {
    const { server } = setup()
    const code = 'XD-20261226-0001'
    server.demo('stripe_not_ready')
    await assert.rejects(server.createCheckoutSession(code, 'tra-chua-san-sang-1'), { status: 503, code: 'STRIPE_CHUA_SAN_SANG' })
    const after = await server.listOrderPayments(code)
    assert.equal(after.data.length, 0)
    assert.equal(deriveCustomerView(after, NOW).canPay, true)
    server.demo('stripe_not_ready')
    const opened = await server.createCheckoutSession(code, 'tra-chua-san-sang-2')
    assert.equal(opened.http, 201)
    server.demo('stripe_not_ready')
    assert.equal((await server.createCheckoutSession(code, 'tra-chua-san-sang-3')).data.url, opened.data.url)
  })
})

describe('Lớp gọi Laravel giữ mã lỗi mở phiên', async () => {
  // api.ts dùng bản http riêng khi nạp qua Vite, nên đặt adapter ở axios gốc trước khi nạp để không gọi mạng thật.
  let respond
  const original = axios.defaults.adapter
  axios.defaults.adapter = config => respond(config)
  const { module: { LaravelPaymentApi } } = await runnerImport('./src/features/payment/api.ts', { configFile: false })
  axios.defaults.adapter = original
  const api = new LaravelPaymentApi()

  /** `reply` trả null nghĩa là mất mạng sau khi đã gửi. */
  function answer(reply) {
    const sent = []
    respond = async config => {
      if (config.method === 'get') return { config, status: 204, data: '', headers: {} }
      sent.push({ url: config.url, body: JSON.parse(config.data), header: config.headers['Idempotency-Key'] })
      const result = reply(sent.length)
      if (!result) throw new AxiosError('Network Error', 'ERR_NETWORK', config, {})
      const response = { config, headers: {}, ...result }
      if (result.status >= 400) throw new AxiosError('HTTP', undefined, config, {}, response)
      return response
    }
    return sent
  }

  test('503 có mã, 503 HTML và mất mạng', async () => {
    const sent = answer(() => ({ status: 503, data: { message: 'x', code: 'STRIPE_CHUA_SAN_SANG' } }))
    await assert.rejects(api.createCheckoutSession('XD-1', 'tra-khoa-0001'), e =>
      e.status === 503 && e.code === 'STRIPE_CHUA_SAN_SANG' && e.message === STRIPE_NOT_READY_MESSAGE && !e.uncertain)
    assert.deepEqual(sent, [{ url: '/api/v1/orders/XD-1/checkout-session', body: { khoa_yeu_cau: 'tra-khoa-0001' }, header: 'tra-khoa-0001' }])
    answer(() => ({ status: 503, data: '<html>Bảo trì</html>' }))
    await assert.rejects(api.createCheckoutSession('XD-1', 'tra-khoa-0001'), e => e.code === 'LOI_MAY_CHU' && e.uncertain)
    answer(() => null)
    await assert.rejects(api.createCheckoutSession('XD-1', 'tra-khoa-0001'), e => e.status === 0 && e.uncertain)
  })

  test('202 rồi 200: gửi lại đúng một khóa', async () => {
    const url = 'https://checkout.stripe.com/c/pay/cs_test_x'
    const sent = answer(n => n === 1
      ? { status: 202, data: { data: attempt({ trang_thai_phien: 'dang_tao' }) } }
      : { status: 200, data: { data: attempt({ url }) } })
    const result = await sendUntilReady(() => api.createCheckoutSession('XD-1', 'tra-khoa-0002'), { wait: async () => {} })
    assert.equal(result.data.url, url)
    assert.deepEqual(sent.map(s => s.header), ['tra-khoa-0002', 'tra-khoa-0002'])
  })
})

test('Hoàn thất bại sau khi từng báo thành công: khách vẫn thấy đã thanh toán kèm giải thích', () => {
  const refund = (id, trang_thai_hoan) => ({ ma_yeu_cau_hoan: id, trang_thai_hoan })
  const view = refunds => deriveCustomerView({
    data: [attempt({ trang_thai_thanh_toan: 'da_thanh_toan', la_giao_dich_chot: true, hoan_tien: refunds })], don_hang: order('cho_xac_nhan'),
  }, NOW)
  assert.equal(view([refund('9', 'that_bai')]).state, 'paid')
  assert.match(view([refund('9', 'that_bai')]).description, /không thành công/)
  assert.doesNotMatch(view([]).description, /hoàn/)
  assert.equal(view([refund('9', 'that_bai'), refund('10', 'dang_xu_ly')]).state, 'refunding')
})

describe('Hoàn chưa rõ và hoàn bị đảo', () => {
  const refund = (id, trang_thai_hoan) => ({ ma_yeu_cau_hoan: id, trang_thai_hoan })
  const paid = (refunds, over = {}) => attempt({ trang_thai_thanh_toan: 'da_thanh_toan', la_giao_dich_chot: true, ma_payment_intent_stripe: 'pi_x', hoan_tien: refunds, ...over })
  const view = (payment, status = 'cho_xac_nhan') => deriveCustomerView({ data: [payment], don_hang: order(status) }, NOW)

  test('can_kiem_tra: khóa hoàn lần hai, nhắc đối soát, khách không thấy đã hoàn', () => {
    const payment = paid([refund('9', 'can_kiem_tra')])
    const check = canRefund(payment)
    assert.equal(check.allowed, false)
    assert.match(check.reason, /#9.*đối soát/)
    assert.deepEqual(refundFollowUp(payment.hoan_tien), { kind: 'unclear', id: '9' })
    assert.equal(view(payment).state, 'refunding')
    assert.match(view(payment).description, /đối chiếu/)
    assert.doesNotMatch(view(paid([refund('9', 'dang_xu_ly')])).description, /đối chiếu/)
  })

  test('Thành công bị đảo sang thất bại: mở lại nút hoàn, theo lần mới nhất kể cả khi mã qua hàng chục', () => {
    const payment = paid([refund('9', 'that_bai')])
    assert.deepEqual(canRefund(payment), { allowed: true })
    assert.equal(refundFollowUp(payment.hoan_tien).kind, 'failed')
    assert.deepEqual(refundFollowUp([refund('10', 'dang_xu_ly'), refund('9', 'that_bai')]), { kind: 'waiting', id: '10' })
    assert.equal(refundFollowUp([refund('9', 'that_bai'), refund('10', 'thanh_cong')]), null)
    assert.equal(refundFollowUp(null), null)
  })

  test('Khoản đến muộn hoàn thất bại: khách biết tiền chưa về và không trả lại', () => {
    const late = view(paid([refund('9', 'that_bai')], { la_giao_dich_chot: false }), 'da_huy')
    assert.equal(late.state, 'late')
    assert.equal(late.canPay, false)
    assert.match(late.description, /tiền chưa về/)
  })
})
