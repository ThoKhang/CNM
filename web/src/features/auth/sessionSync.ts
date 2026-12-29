type SessionEvent = { type: 'LOGOUT' | 'EXPIRED' | 'LOCKED' | 'SESSION_UPDATED'; at: number }
const key = 'cnm_auth_sync'

function isEventType(type: unknown): type is SessionEvent['type'] {
  return type === 'LOGOUT' || type === 'EXPIRED' || type === 'LOCKED' || type === 'SESSION_UPDATED'
}

export function createSessionSync(receive: (event: SessionEvent) => void) {
  function accept(value: unknown) {
    if (!value || typeof value !== 'object') return
    const { type, at } = value as Partial<SessionEvent>
    if (isEventType(type) && typeof at === 'number' && Number.isFinite(at)) {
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
      if (!isEventType(type)) return
      const event = { type, at: Date.now() }
      if (channel) {
        try {
          channel.postMessage(event)
          return
        } catch {
          // Kênh đã đóng hoặc trình duyệt vừa chặn gửi, thử storage bên dưới.
        }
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
