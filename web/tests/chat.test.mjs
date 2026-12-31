import test from 'node:test'
import assert from 'node:assert/strict'
import { budgetChoices, citationPath, citedText, criteria, evidenceLabel, isChatId, newTurn, readHistory, versions } from '../src/features/support/conversation.ts'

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

test('Chỉ hiện bộ lọc giá của nhóm đang xem khi chuyển sang bình nước', () => {
  const bo_loc = { nhom: 'phu-kien', danh_muc: 'binh-nuoc', gia_re_nhat: true }
  assert.equal(criteria({ ...session, bo_loc }), 'Bình nước · Giá thấp nhất')
  assert.equal(criteria({ ...session, bo_loc: { ...bo_loc, mau_sac: 'Đen' } }), 'Bình nước · Giá thấp nhất · Đen')
})

test('Nhãn tùy thuộc nguồn trả lời thật và biến mất khi máy chủ thu hồi bằng chứng', () => {
  assert.equal(evidenceLabel({ ...bot, kenh_tra_loi: 'mysql' }), 'Danh mục VELO7')
  assert.equal(evidenceLabel({ ...bot, kenh_tra_loi: 'rag' }), 'Tài liệu VELO7')
  assert.equal(evidenceLabel({ ...bot, kenh_tra_loi: 'mysql_rag' }), 'Danh mục và tài liệu VELO7')
  assert.match(evidenceLabel({ ...bot, kenh_tra_loi: 'gemini' }), /Gemini/)
  for (const kenh_tra_loi of ['mysql_rag', 'gemini', 'rag', 'noi_bo', 'unknown', undefined]) {
    assert.equal(evidenceLabel({ ...bot, kenh_tra_loi, nguon: [] }), null)
  }
  assert.equal(evidenceLabel({ ...bot, kenh_tra_loi: 'mysql', san_pham: [] }), null)
  assert.equal(evidenceLabel({ ...bot, kenh_tra_loi: 'gemini', nguoi_gui: 'nguoi_dung' }), null)
})

test('Tách dáng xe khỏi mục đích, giá mong muốn khỏi trần và màu thích khỏi màu loại', () => {
  const filters = {
    ...session.bo_loc, muc_dich: ['di_hoc', 'di_lam'], phong_cach: 'the_thao',
    gia_mong_muon: 6400000, uu_tien_mau_sac: 'Đen', loai_tru_mau_sac: ['Đỏ', 'Trắng'],
  }
  const summary = criteria({ ...session, bo_loc: filters })
  assert.match(summary, /Đi học · Đi làm · Ưu tiên gần 6\.400\.000.*Dưới 7\.000\.000.*Thích dáng thể thao/)
  assert.match(summary, /Ưu tiên màu đen · Loại màu đỏ, trắng/)
  assert.doesNotMatch(summary, /Tập thể thao/)
  const exercise = criteria({ ...session, bo_loc: { muc_dich: ['the_thao'], gia_mong_muon: 7000000, gia_den: 7000000, gom_gia_den: true } })
  assert.match(exercise, /Tập thể thao · Đến 7\.000\.000/)
  assert.doesNotMatch(exercise, /Ưu tiên gần|Thích dáng/)
})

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

test('Chỉ mời chọn xe khi còn ít nhất hai lựa chọn hợp lệ trong cùng lượt tư vấn', () => {
  const bike = { ...session, bo_loc: { nhom: 'xe-dap', boi_canh_di_xe: ['moi_tap', 'doc', 'mang_xe'], quang_duong_km: 12.5 } }
  const reply = { ...bot, ...versions(session), san_pham: [...bot.san_pham, { ma_bien_the: '7', con_hang: true }] }
  assert.match(criteria(bike), /12,5 km · Mới tập · Có dốc · Cần xe nhẹ/)
  assert.deepEqual(budgetChoices(bike, reply), ['Bạn chọn xe nào và vì sao?'])
  for (const change of [{ phien_ban_ngu_canh: 5 }, { vi_tri_tham_chieu: [1, 2] },
    { che_do: 'thieu_nguon' }, { san_pham: [...bot.san_pham, { con_hang: false }] }]) {
    assert.deepEqual(budgetChoices(bike, { ...reply, ...change }), [])
  }
  assert.deepEqual(budgetChoices({ ...bike, bo_loc: { nhom: 'phu-kien' } }, reply), [])
})

test('Chọn độ dài chỉ áp dụng cho một xe đã xếp hạng còn hàng trong đúng phiên', () => {
  const bike = { ...session, bo_loc: { nhom: 'xe-dap', gia_den: 8000000 } }
  const card = { ...bot.san_pham[0], xep_hang: { ly_do: [], uu_tien_chua_dat: [] } }
  const reply = { ...bot, ...versions(session), san_pham: [card] }
  const choices = ['Nói ngắn gọn', 'Giải thích kỹ hơn']
  assert.deepEqual(budgetChoices(bike, reply), choices)
  assert.deepEqual(budgetChoices(bike, { ...reply, vi_tri_tham_chieu: [2] }), choices)
  for (const change of [{ phien_ban_ngu_canh: 1 }, { phien_ban_bo_loc: 1 }, { che_do: 'sku' },
    { che_do: 'thieu_nguon' }, { san_pham: [{ ...card, con_hang: false }] },
    { san_pham: bot.san_pham }, { vi_tri_tham_chieu: [1, 2] }, { ma_phien_chat: '7' }]) {
    assert.deepEqual(budgetChoices(bike, { ...reply, ...change }), [])
  }
  assert.deepEqual(budgetChoices({ ...bike, bo_loc: { nhom: 'phu-kien' } }, reply), [])
  assert.deepEqual(budgetChoices({ ...bike, chi_doc: true }, reply), [])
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
