const paymentPrefix = 'cnm.khoa-thanh-toan.'
const reconcilePrefix = 'cnm.doi-soat.'
export const pendingOrderKey = 'velo7.pending-order'
const pendingOrderPrefix = pendingOrderKey + '.'
export const paymentKey = (code: string) => paymentPrefix + code
export const reconcileKey = (id: string) => reconcilePrefix + id

function store(key: string) {
  return key.startsWith(paymentPrefix) ? localStorage : sessionStorage
}

// Dữ liệu cũ chưa ghi chủ sở hữu cũng không được dùng để khôi phục.
export function readPrivate<T>(key: string, ownerUserId: string | undefined): T | null {
  if (!ownerUserId) return null
  try {
    const raw = store(key).getItem(key)
    const saved = raw && JSON.parse(raw)
    if (saved?.ownerUserId === ownerUserId) return saved
  } catch {
    // Bản ghi hỏng hoặc trình duyệt chặn đọc.
  }
  return null
}

export function savePrivate(key: string, ownerUserId: string, value: object | null) {
  try {
    if (value) store(key).setItem(key, JSON.stringify({ ...value, ownerUserId }))
    else store(key).removeItem(key)
  } catch {
    // Vẫn xử lý được yêu cầu trong bộ nhớ khi trình duyệt chặn lưu trữ.
  }
}

export function prunePrivateStorage(ownerUserId?: string) {
  // Chỉ dọn các khóa nghiệp vụ của ứng dụng. Giữ giao diện và dữ liệu mô phỏng dùng chung.
  for (const name of ['sessionStorage', 'localStorage'] as const) {
    try {
      const storage = globalThis[name]
      for (let i = storage.length - 1; i >= 0; i--) {
        const key = storage.key(i)
        if (!key) continue
        // Đơn chờ mới lưu mã yêu cầu dạng chuỗi, chủ sở hữu nằm trong tên khóa.
        if (name === 'sessionStorage' && key.startsWith(pendingOrderPrefix)) {
          if (!ownerUserId || key !== pendingOrderPrefix + ownerUserId) storage.removeItem(key)
          continue
        }
        const owned = name === 'sessionStorage'
          ? key === pendingOrderKey || key.startsWith(reconcilePrefix)
          : key.startsWith(paymentPrefix)
        if (owned && !readPrivate(key, ownerUserId)) storage.removeItem(key)
      }
    } catch {
      // Không phụ thuộc vào quyền truy cập Web Storage để thu hồi phiên.
    }
  }
}
