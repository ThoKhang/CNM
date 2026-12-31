import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readPendingOrder, savePendingOrder } from '../src/features/orders/pendingOrder.ts'

test('đơn chờ chỉ được khôi phục và xóa theo đúng tài khoản', (t) => {
  const legacyOrder = JSON.stringify({ key: 'legacy', body: { ma_dia_chi: '24' } })
  const values = new Map([
    ['velo7.pending-order', legacyOrder],
    ['velo7.pending-order.30', legacyOrder],
  ])
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
      removeItem: (key) => values.delete(key),
    },
  })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original)
    else delete globalThis.sessionStorage
  })

  assert.equal(readPendingOrder('10'), null)
  assert.equal(readPendingOrder('30'), null)
  savePendingOrder('10', 'intent-A')
  assert.equal(values.get('velo7.pending-order.10'), 'intent-A')
  assert.equal(readPendingOrder('20'), null)
  savePendingOrder('20', 'intent-B')
  assert.equal(readPendingOrder('10'), 'intent-A')
  assert.equal(readPendingOrder('10'), 'intent-A', 'đọc lại sau lần tra đơn không được tiêu thụ khóa')
  savePendingOrder('10', null)
  assert.equal(readPendingOrder('10'), null)
  assert.equal(readPendingOrder('20'), 'intent-B')
})
