import test from 'node:test'
import assert from 'node:assert/strict'
import axios from 'axios'
import { runnerImport } from 'vite'

const session = { ma_phien_chat: '18', bo_loc: {}, phien_ban_ngu_canh: 1, phien_ban_bo_loc: 0 }
const room = { session, messages: [], cursor: '0' }
const reply = {
  ma_phien_chat: '18', ma_tin_nhan: '72', nguoi_gui: 'bot',
  ma_yeu_cau: crypto.randomUUID(), noi_dung: 'Chào bạn',
}

async function setup(t) {
  const calls = []
  const original = axios.defaults.adapter
  axios.defaults.adapter = config => {
    const { promise, resolve } = Promise.withResolvers()
    calls.push({
      url: config.url, signal: config.signal,
      finish: data => resolve({ status: 200, headers: {}, data, config }),
    })
    return promise
  }
  t.after(() => { axios.defaults.adapter = original })
  const { module: { loadRoom } } = await runnerImport('./src/features/support/api.ts', { configFile: false })
  const controller = new AbortController()
  const next = (...args) => loadRoom('18', controller.signal, ...args)
  return { calls, next, controller }
}

const tick = () => new Promise(resolve => setImmediate(resolve))
const messages = { data: [reply], meta: { after_id: '72', has_more: false } }

test('Sau khi gửi, đọc song song nhưng chỉ trả về khi phiên và lịch sử đã khớp', async t => {
  const { calls, next } = await setup(t)
  let done = false
  const result = next(room, reply).then(data => { done = true; return data })
  await tick()
  assert.deepEqual(calls.map(r => r.url), ['/api/v1/chat/sessions/18', '/api/v1/chat/sessions/18/messages'])
  calls[1].finish(messages)
  await tick()
  assert.equal(done, false)
  calls[0].finish({ data: session })
  assert.deepEqual(await result, { messages: [reply], session, cursor: '72' })
})

test('Phiên sai mã hủy lượt đọc còn lại, không đổi phiên của người dùng', async t => {
  const { calls, next, controller } = await setup(t)
  const result = next(room, reply)
  await tick()
  calls[0].finish({ data: { ...session, ma_phien_chat: '19' } })
  await assert.rejects(result, /Không nhận diện được phiên/)
  assert.equal(calls[1].signal.aborted, true)
  assert.equal(controller.signal.aborted, false)
  calls[1].finish(messages)
})

test('Mở lại lịch sử phải đọc phiên trước, phiên sai không tải tin nhắn', async t => {
  const { calls, next } = await setup(t)
  const result = next()
  await tick()
  assert.equal(calls.length, 1)
  calls[0].finish({ data: { ...session, ma_phien_chat: '19' } })
  await assert.rejects(result, /Không nhận diện được phiên/)
  assert.equal(calls.length, 1)
})

test('Đổi cuộc trò chuyện hủy cả hai lượt đọc, bỏ phản hồi đến trễ', async t => {
  const { calls, next, controller } = await setup(t)
  const result = next(room, reply)
  await tick()
  controller.abort()
  assert.deepEqual(calls.map(c => c.signal.aborted), [true, true])
  calls[0].finish({ data: session })
  calls[1].finish(messages)
  await assert.rejects(result, { isCanceled: true })
})
