import test from 'node:test'
import assert from 'node:assert/strict'
import {
  reconcileDraftAfterSave,
  resolveProfileValues,
  type ProfileDraftState,
} from '../src/features/account/profileApi.ts'

test('K02-02: đã xóa số điện thoại (null) không rơi về số mẫu demo', () => {
  const draft: ProfileDraftState = { userId: '10', hoTen: null, soDienThoai: null }
  const resolved = resolveProfileValues(
    { ma_nguoi_dung: '10', ho_ten: 'Châu', so_dien_thoai: null },
    { name: 'Minh An', phone: '0901234567' },
    draft,
  )

  assert.equal(resolved.hoTen, 'Châu')
  assert.equal(resolved.soDienThoai, '')
})

test('K02-02: đổi tài khoản tự động bỏ bản nháp của tài khoản trước', () => {
  const draft: ProfileDraftState = { userId: '10', hoTen: 'Nháp A', soDienThoai: '0999888777' }
  const resolved = resolveProfileValues(
    { ma_nguoi_dung: '20', ho_ten: 'Người B', so_dien_thoai: null },
    { name: 'Minh An', phone: '0901234567' },
    draft,
  )

  assert.equal(resolved.hoTen, 'Người B')
  assert.equal(resolved.soDienThoai, '')
})

test('K02-02: phản hồi PATCH chậm không xóa phần người dùng gõ thêm trong lúc chờ', () => {
  const currentDraft: ProfileDraftState = {
    userId: '10',
    hoTen: 'Tên B mới gõ',
    soDienThoai: null,
  }
  const reconciled = reconcileDraftAfterSave(currentDraft, '10', 'Tên A đã gửi', '')

  assert.equal(reconciled.hoTen, 'Tên B mới gõ')
  assert.equal(reconciled.soDienThoai, null)
})
