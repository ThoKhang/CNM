import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const limits = { sku: 1000, don_cua_toi: 1000, tu_van: 5000 }
const validTime = ms => Number.isFinite(ms) && ms >= 0

// Phân vị theo thứ hạng gần nhất, giữ cả thời gian chờ của lượt lỗi.
export function summarize(records) {
  const seen = new Set()
  const groups = new Map(Object.keys(limits).map(key => [key, []]))
  if (!Array.isArray(records) || !records.length) throw new Error('Thiếu mẫu')
  for (const row of records) {
    const { request_id: id, tuyen, ket_qua, first_ms, total_ms } = row
    if (typeof id !== 'string' || !id.trim() || seen.has(id) || !groups.has(tuyen)
        || !['day_du', 'rut_gon', 'loi'].includes(ket_qua)
        || !validTime(total_ms) || !(first_ms === null && ket_qua === 'loi' || validTime(first_ms) && first_ms <= total_ms)) {
      throw new Error('Bản ghi không hợp lệ hoặc trùng lượt đo')
    }
    seen.add(id)
    groups.get(tuyen).push(row)
  }
  const result = {}
  for (const [route, rows] of groups) {
    const times = rows.map(r => r.total_ms).sort((a, b) => a - b)
    const n = times.length
    const percentile = p => n ? times[Math.ceil(p * n) - 1] : null
    const errors = rows.filter(r => r.ket_qua === 'loi').length
    const fallback = rows.filter(r => r.ket_qua === 'rut_gon').length
    const within = n > 0 && percentile(0.95) <= limits[route] && fallback / n <= 0.05 && errors === 0
    result[route] = {
      n, p50_ms: percentile(0.5), p95_ms: percentile(0.95), max_ms: times.at(-1) ?? null,
      cap_ms: limits[route], over: times.filter(t => t > limits[route]).length, errors, fallback,
      status: !n ? 'chua_do' : !within ? 'khong_dat' : n < 100 ? 'so_bo' : 'dat',
    }
  }
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const input = readFileSync(process.argv[2] ?? 0, 'utf8').trim()
    const summary = summarize(input.split(/\r?\n/).map(line => JSON.parse(line)))
    console.log(JSON.stringify(summary, null, 2))
    if (Object.values(summary).some(group => group.status === 'khong_dat')) process.exitCode = 1
    else if (Object.values(summary).some(group => group.status !== 'dat')) process.exitCode = 2
  } catch {
    console.error('Kiểm tra đường dẫn, mã lượt, tuyến, thời gian và trạng thái của dữ liệu JSONL.')
    process.exitCode = 3
  }
}
