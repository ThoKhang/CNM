import test from 'node:test'
import assert from 'node:assert/strict'
import { budgetChoices, citationPath, citedText, criteria, isChatId, newTurn, readHistory, versions } from '../src/features/support/conversation.ts'

const id = '18446744073709551614'
const session = {
  ma_phien_chat: id, chi_doc: false, che_do: 'bot',
  phien_ban_bo_loc: 0, phien_ban_ngu_canh: 0,
  bo_loc: { chieu_cao_cm: 170, muc_dich: ['di_hoc'], gia_den: 7000000, gom_gia_den: false },
}
const user = {
  ma_tin_nhan: '9007199254740992', ma_phien_chat: id, ma_yeu_cau: crypto.randomUUID(),
  nguoi_gui: 'nguoi_dung', noi_dung: 'Xe địa hình',
}
const bot = {
  ...user, ma_tin_nhan: '9007199254740993', nguoi_gui: 'bot', noi_dung: 'Đã kiểm tra lại',
  che_do: 'tu_van', san_pham: [{ ma_bien_the: '4', gia_ban: 7000000, con_hang: true }],
  nguon: [{ ma_nguon: 'sp', phien_ban: 2, ma_doan: '3' }],
}
const signal = new AbortController().signal
const page = (data, has_more = false) => ({ data, meta: { after_id: data.at(-1)?.ma_tin_nhan ?? '0', has_more } })

test('Nhãn nguồn chỉ tra API nội bộ và lấy đúng đoạn trong đúng phiên bản', () => {
  const ref = { ma_nguon: 'co-giant-escape-3', phien_ban: 1, ma_doan: id, duong_dan: 'https://example.org' }
  const source = { ...ref, doan: [{ ma_doan: '1', noi_dung: 'Khác' }, { ma_doan: id, noi_dung: 'Đúng' }] }
  assert.equal(citationPath(ref), '/api/v1/chat/knowledge/co-giant-escape-3/1')
  assert.equal(citedText(ref, source), 'Đúng')
  for (const change of [{ ma_nguon: '../me' }, { ma_doan: 1 }, { phien_ban: 0 }, { phien_ban: '1' }]) {
    assert.throws(() => citationPath({ ...ref, ...change }))
  }
  for (const change of [{ ma_nguon: 'khac' }, { phien_ban: 2 }, { doan: [] }, { doan: [{ ma_doan: id, noi_dung: ' ' }] }]) {
    assert.throws(() => citedText(ref, { ...source, ...change }))
  }
})

test('Chỉ mời đổi ngân sách khi đúng phiên, đúng mức cũ và giá bán còn hợp lệ', () => {
  const reply = { ...bot, ...versions(session), cho_xem_them: true }
  assert.deepEqual(budgetChoices(session, reply), ['Giữ ngân sách', 'Xem xe ngoài ngân sách'])
  const limitColor = { ...session, bo_loc: { ...session.bo_loc, mau_sac: 'Đỏ' } }
  assert.deepEqual(budgetChoices(limitColor, { ...reply, che_do: 'khong_khop', san_pham: [] }),
    ['Bỏ lọc màu', 'Xem xe ngoài ngân sách'])
  assert.deepEqual(budgetChoices(limitColor, { ...reply, che_do: 'khong_khop', san_pham: [], cho_xem_them: false }),
    ['Bỏ lọc màu'])
  const offer = { ...reply, cho_xem_them: false, ngoai_ngan_sach: { moc_gia: 7000000, chenh_lech: 1490000 },
    san_pham: [{ ...bot.san_pham[0], gia_ban: 8490000 }] }
  assert.match(budgetChoices(session, offer)[1], /^Tối đa 8\.490\.000\s₫$/u)
  for (const update of [
    { phien_ban_ngu_canh: 1 }, { phien_ban_bo_loc: 1 }, { chi_doc: true }, { che_do: 'admin' },
    { ma_phien_chat: '7' }, { bo_loc: {} }, { bo_loc: { ...session.bo_loc, gia_den: 6900000 } },
  ]) assert.deepEqual(budgetChoices({ ...session, ...update }, offer), [])
  for (const update of [{ san_pham: [] }, { san_pham: bot.san_pham }, { nguoi_gui: 'nguoi_dung' },
    { san_pham: [{ ...offer.san_pham[0], con_hang: false }] }]) {
    assert.deepEqual(budgetChoices(session, { ...offer, ...update }), [])
  }
  const equal = { ...offer, san_pham: bot.san_pham, ngoai_ngan_sach: { moc_gia: 7000000, chenh_lech: 0 } }
  assert.equal(budgetChoices(session, equal).length, 2)
  assert.deepEqual(budgetChoices({ ...session, bo_loc: { ...session.bo_loc, gom_gia_den: true } }, equal), [])
})

test('Không khôi phục xe tham khảo hay mức chênh lệch đã bị máy chủ gỡ khi tải lại', async () => {
  const stored = { ...bot, san_pham: [], nguon: [], che_do: 'thieu_nguon' }
  for (const extra of [{ mau_tham_khao: bot.san_pham }, { cho_xem_them: true },
    { ngoai_ngan_sach: { moc_gia: 6900000, chenh_lech: 100000 } }]) {
    const result = await readHistory(id, async () => page([stored]), signal, undefined, { ...stored, ...extra })
    assert.equal(result.messages[0], stored)
  }
})

test('Chat chỉ gửi trường được phép và hai phiên bản kể cả số 0', () => {
  const turn = newTurn(session, ' Xe đạp ', true)
  assert.ok(isChatId(session.ma_phien_chat))
  assert.deepEqual(turn, {
    ma_yeu_cau: turn.ma_yeu_cau, noi_dung: 'Xe đạp', xac_nhan_cong_khai: true,
    phien_ban_bo_loc: 0, phien_ban_ngu_canh: 0,
  })
  assert.match(turn.ma_yeu_cau, /^[a-f0-9-]{36}$/)
  const next = newTurn(session, 'Xe đạp', false)
  assert.notEqual(next.ma_yeu_cau, turn.ma_yeu_cau)
  assert.ok(!('xac_nhan_cong_khai' in next))
  assert.deepEqual(versions(session), { phien_ban_bo_loc: 0, phien_ban_ngu_canh: 0 })
  assert.match(criteria(session), /Đi học.*Dưới.*170 cm/)
})

test('Chat không ghi tin trống, sai phiên bản, quá giới hạn, phiên chỉ đọc hay đã chuyển nhân viên', () => {
  for (const bad of ['0', '01', '1.2', '3/messages', '1?next=2', 1, null, '1'.repeat(21)]) assert.equal(isChatId(bad), false)
  assert.throws(() => newTurn(session, '  ', false))
  assert.throws(() => newTurn(session, '🚲'.repeat(1001), false))
  assert.equal(newTurn(session, '🚲'.repeat(1000), false).noi_dung, '🚲'.repeat(1000))
  for (const patch of [{ chi_doc: true }, { che_do: 'admin' }, { che_do: 'cho_admin' },
    { phien_ban_bo_loc: -1 }, { phien_ban_ngu_canh: '1' }, { phien_ban_ngu_canh: undefined }]) {
    assert.throws(() => newTurn({ ...session, ...patch }, 'Xe', false))
  }
})

test('Phân trang dùng con trỏ chuỗi, giữ hai tin cùng UUID và loại tin trùng mã ở ranh giới', async () => {
  const seen = []
  const result = await readHistory(id, async after => {
    seen.push(after)
    return after === '0' ? page([user], true) : page([user, bot])
  }, signal)
  assert.deepEqual(seen, ['0', user.ma_tin_nhan])
  assert.deepEqual(result.messages, [user, bot])
  assert.equal(result.cursor, bot.ma_tin_nhan)
  const next = await readHistory(id, async after => ({ data: [], meta: { after_id: after, has_more: false } }), signal, result)
  assert.deepEqual(next, result)
})

test('Câu trả lời mới chỉ giữ nguyên khi nguồn và thẻ còn khớp với lịch sử máy chủ', async () => {
  const live = { ...bot, noi_dung: 'Giá và tư vấn mới [S1]' }
  const base = { messages: [user], cursor: user.ma_tin_nhan }
  const load = stored => readHistory(id, async () => page([stored]), signal, base, live)
  assert.equal((await load(bot)).messages[1], live)
  for (const update of [
    { che_do: 'thieu_nguon', nguon: [], san_pham: [] },
    { nguon: [{ ...bot.nguon[0], phien_ban: 3 }] },
    { san_pham: [{ ...bot.san_pham[0], gia_ban: 6000000 }] },
    { san_pham: [{ ...bot.san_pham[0], con_hang: false }] },
  ]) {
    const stored = { ...bot, ...update }
    assert.equal((await load(stored)).messages[1], stored)
  }
})

test('Không dùng dữ liệu của phiên khác hoặc lặp vô hạn khi con trỏ không tiến', async () => {
  for (const invalid of [page([], true), page([bot, user]), page([{ ...user, ma_phien_chat: '7' }]),
    { data: [user], meta: { after_id: '0', has_more: false } }]) {
    await assert.rejects(readHistory(id, async () => invalid, signal))
  }
  await assert.rejects(readHistory('5', async () => page([]), signal, { messages: [user], cursor: user.ma_tin_nhan }))
})

test('Đổi phiên khi HTTP chưa trả về sẽ bỏ ngay trang tin đến muộn', async () => {
  const request = new AbortController()
  let calls = 0
  await assert.rejects(readHistory(id, async () => {
    calls++
    request.abort()
    return page([user], true)
  }, request.signal), { name: 'AbortError' })
  assert.equal(calls, 1)
})
