type Event = { type: 'LOGOUT' | 'SESSION_UPDATED'; at: number }
const key = 'cnm_auth_sync'
export function createSessionSync(receive: (event: Event) => void) {
  let channel: BroadcastChannel | undefined
  try { channel = new BroadcastChannel(key) } catch { /* storage fallback */ }
  const accept = (value: unknown) => {
    if (!value || typeof value !== 'object') return
    const event = value as Event
    if ((event.type === 'LOGOUT' || event.type === 'SESSION_UPDATED') && Number.isFinite(event.at)) receive(event)
  }
  if (channel) channel.onmessage = e => accept(e.data)
  const storage = (e: StorageEvent) => {
    if (e.key === key && e.newValue) { try { accept(JSON.parse(e.newValue)) } catch { /* invalid event */ } }
  }
  window.addEventListener('storage', storage)
  return {
    send(type: Event['type']) {
      const event: Event = { type, at: Date.now() }
      if (channel) channel.postMessage(event)
      else { try { localStorage.setItem(key, JSON.stringify(event)); localStorage.removeItem(key) } catch { /* storage unavailable */ } }
    },
    close() { channel?.close(); window.removeEventListener('storage', storage) },
  }
}
