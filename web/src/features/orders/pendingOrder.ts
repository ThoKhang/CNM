const pendingPrefix = 'velo7.pending-order.'
const orderKey = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,99}$/

export function readPendingOrder(owner: string): string | null {
  try {
    const key = sessionStorage.getItem(pendingPrefix + owner)
    return key && orderKey.test(key) ? key : null
  } catch {
    return null
  }
}

export function savePendingOrder(owner: string, key: string | null): void {
  try {
    if (key) sessionStorage.setItem(pendingPrefix + owner, key)
    else sessionStorage.removeItem(pendingPrefix + owner)
  } catch {
    // Có thể kiểm tra lại đơn ngay trong trang nếu trình duyệt chặn lưu trữ.
  }
}
