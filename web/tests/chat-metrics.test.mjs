import test from 'node:test'
import assert from 'node:assert/strict'
import { summarize } from '../scripts/chat-metrics.mjs'
import { waitForWindow } from '../scripts/benchmark-chat.cjs'

test('Không gửi sớm khi máy đo đã đợi 61 giây nhưng máy chủ mới qua 28 giây', async () => {
  const times = [1028, 1061, 1062]
  const waits = []
  await waitForWindow(1000, () => times.shift(), ms => waits.push(ms))
  assert.deepEqual(waits, [61000, 34000, 1000])
  assert.equal(times.length, 0)
})

test('Đồng hồ máy chủ chạy nhanh vẫn phải nghỉ, đồng hồ đứng yên phải dừng đo', async () => {
  const waits = []
  await waitForWindow(1000, () => 1900, ms => waits.push(ms))
  assert.deepEqual(waits, [61000])
  await assert.rejects(waitForWindow(1000, () => 950, () => {}), /Đồng hồ/)
})

const sample = n => Array.from({ length: n }, (_, i) => ({
  request_id: String(i), tuyen: 'sku', ket_qua: 'day_du', first_ms: 100,
  total_ms: i < 95 ? 1000 : 2000,
}))

test('Tính p95 theo thứ hạng, không gộp tuyến, không công bố đạt nếu thiếu mẫu', () => {
  const report = summarize([...sample(100).reverse(), { ...sample(1)[0], request_id: 'x', tuyen: 'tu_van', total_ms: 4800 }])
  assert.deepEqual(report.sku, { n: 100, p50_ms: 1000, p95_ms: 1000, max_ms: 2000, cap_ms: 1000, over: 5,
    errors: 0, fallback: 0, status: 'dat' })
  assert.equal(report.tu_van.status, 'so_bo')
  assert.equal(report.don_cua_toi.status, 'chua_do')
  assert.equal(summarize(sample(101)).sku.status, 'khong_dat')
})

test('Tính đúng biên 5%, mọi lượt lỗi kể cả khi chưa hiện phản hồi', () => {
  const rows = sample(100)
  for (const r of rows.slice(0, 5)) r.ket_qua = 'rut_gon'
  assert.equal(summarize(rows).sku.status, 'dat')
  rows[5].ket_qua = 'rut_gon'
  assert.equal(summarize(rows).sku.status, 'khong_dat')
  Object.assign(rows[5], { ket_qua: 'loi', first_ms: null, total_ms: 12000 })
  const { sku } = summarize(rows)
  assert.deepEqual([sku.status, sku.errors, sku.fallback, sku.n, sku.max_ms], ['khong_dat', 1, 5, 100, 12000])
})

test('Không âm thầm bỏ bản ghi trùng, sai trạng thái hoặc thời gian', () => {
  assert.throws(() => summarize([]))
  for (const patch of [{ request_id: '0' }, { tuyen: 'abc' }, { first_ms: -1 }, { first_ms: null },
    { first_ms: 2000 }, { total_ms: Infinity }, { ket_qua: 'ok' }]) {
    const rows = sample(2)
    Object.assign(rows[1], patch)
    assert.throws(() => summarize(rows))
  }
})
