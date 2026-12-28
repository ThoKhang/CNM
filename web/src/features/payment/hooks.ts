import { useCallback, useEffect, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchOrderDetail } from './api.ts'
import { nextPollDelay } from './status.ts'

export const paymentKeys = {
  order: (code: string) => ['payments', 'order', code] as const,
  adminList: (filters: object) => ['payments', 'admin', 'list', filters] as const,
  adminDetail: (id: string) => ['payments', 'admin', 'detail', id] as const,
  webhooks: (filters: object) => ['payments', 'webhooks', filters] as const,
  webhook: (id: string) => ['payments', 'webhook', id] as const,
}

const CHANNEL = 'cnm-thanh-toan'

/**
 * Báo cho các tab khác biết dữ liệu thanh toán vừa đổi (sau hoàn tiền, đối soát, xử lý lại)
 * để tab B đọc lại trước khi cho bấm tiếp (FE-DQ-6, FE-DQ-T4).
 */
export function useCrossTabSync() {
  const client = useQueryClient()
  const channel = useRef<BroadcastChannel | null>(null)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const bc = new BroadcastChannel(CHANNEL)
    channel.current = bc
    bc.onmessage = () => { void client.invalidateQueries({ queryKey: ['payments'] }) }
    return () => { bc.close(); channel.current = null }
  }, [client])
  return useCallback(() => channel.current?.postMessage({ at: Date.now() }), [])
}

/**
 * Polling có giới hạn: lùi dần, tối đa số lần và thời gian, tạm dừng khi tab ẩn,
 * tự dừng khi rời trang (component unmount) hoặc khi `done`.
 */
export function useBoundedPolling(refetch: () => Promise<unknown>, done: boolean, enabled = true) {
  const [round, setRound] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [exhausted, setExhausted] = useState(false)
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState === 'visible')
  const startedAt = useRef<number | null>(null)
  const refetchRef = useRef(refetch)
  useEffect(() => { refetchRef.current = refetch })

  useEffect(() => {
    const onVisibility = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (!enabled || done || exhausted || !visible) return
    startedAt.current ??= Date.now()
    const delay = nextPollDelay(attempt, startedAt.current)
    if (delay === false) {
      const t = setTimeout(() => setExhausted(true), 0)
      return () => clearTimeout(t)
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      await refetchRef.current().catch(() => undefined)
      if (!cancelled) setAttempt(a => a + 1)
    }, delay)
    return () => { cancelled = true; clearTimeout(timer) }
  }, [enabled, done, exhausted, visible, attempt, round])

  /** Nút "Kiểm tra lại": đọc ngay và mở lại một lượt polling mới. */
  const restart = useCallback(async () => {
    await refetchRef.current().catch(() => undefined)
    startedAt.current = Date.now()
    setAttempt(0)
    setExhausted(false)
    setRound(r => r + 1)
  }, [])

  return { attempt, exhausted, polling: enabled && !done && !exhausted && visible, paused: !visible, restart }
}

/** Đếm ngược tới một mốc thời gian, cập nhật mỗi giây. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

/** Chi tiết đơn ít đổi: không tự đọc lại khi quay tab như trạng thái thanh toán. */
export function useOrderDetail(code: string) {
  return useQuery({
    queryKey: ['payments', 'order-detail', code],
    queryFn: () => fetchOrderDetail(code),
    retry: false,
    staleTime: 5 * 60_000,
  })
}
