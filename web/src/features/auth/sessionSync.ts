type SessionEvent = { type: 'LOGOUT' | 'SESSION_UPDATED'; at: number }
const key = 'cnm_auth_sync'

export function createSessionSync(receive: (event: SessionEvent) => void) {
  function accept(value: unknown) {
    if (!value || typeof value !== 'object') return
    const { type, at } = value as Partial<SessionEvent>
    if ((type === 'LOGOUT' || type === 'SESSION_UPDATED') &&
        typeof at === 'number' && Number.isFinite(at)) {
      receive({ type, at })
    }
  }

  let channel: BroadcastChannel | undefined
  try {
    channel = new BroadcastChannel(key)
    channel.onmessage = event => accept(event.data)
  } catch {
    // Trình duyệt có thể vô hiệu hóa BroadcastChannel.
  }

  function storage(event: StorageEvent) {
    if (event.key !== key || !event.newValue) return
    let value: unknown
    try {
      value = JSON.parse(event.newValue)
    } catch {
      return
    }
    accept(value)
  }
  window.addEventListener('storage', storage)

  return {
    send(type: SessionEvent['type']) {
      const event = { type, at: Date.now() }
      if (channel) {
        channel.postMessage(event)
        return
      }
      try {
        localStorage.setItem(key, JSON.stringify(event))
        localStorage.removeItem(key)
      } catch {
        // Vẫn đăng xuất cục bộ nếu trình duyệt chặn cả hai cơ chế.
      }
    },
    close() {
      channel?.close()
      window.removeEventListener('storage', storage)
    },
  }
}
