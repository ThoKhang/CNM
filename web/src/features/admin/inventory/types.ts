import type { Page, ProductVariant } from '../products/types'

export type InventoryItem = Omit<ProductVariant, 'gia_ban'> & {
  ten_san_pham: string
  anh_dai_dien: string | null
  trang_thai_ban_san_pham: boolean
  trang_thai_ton: keyof typeof stockStates
}

export type InventoryPage = Page<InventoryItem>

export const stockStates = {
  con_hang: { label: 'Còn hàng', tone: 'good' },
  sap_het: { label: 'Sắp hết hàng', tone: 'warn' },
  het_hang: { label: 'Hết hàng', tone: 'danger' },
} as const

function validItem(row: InventoryItem) {
  return row && [row.ma_bien_the, row.ma_san_pham, row.ma_sku, row.ten_san_pham, row.mau_sac,
    row.kich_thuoc_khung, row.kich_thuoc_banh].every(value => typeof value === 'string') &&
    (row.anh_dai_dien === null || typeof row.anh_dai_dien === 'string') &&
    Number.isInteger(row.so_luong_ton) && row.so_luong_ton >= 0 &&
    typeof row.trang_thai_ban === 'boolean' && typeof row.trang_thai_ban_san_pham === 'boolean' &&
    typeof row.trang_thai_ton === 'string' && Object.hasOwn(stockStates, row.trang_thai_ton)
}

export function validateInventory(response: InventoryPage) {
  const meta = response?.meta
  if (!meta || !Array.isArray(response.data) || !response.data.every(validItem) ||
      !Number.isInteger(meta.total) || meta.total < response.data.length ||
      ![meta.page, meta.per_page, meta.last_page].every(n => Number.isInteger(n) && n > 0) ||
      (meta.page <= meta.last_page && meta.total > 0 && !response.data.length)) {
    throw new Error('Dữ liệu kho không hợp lệ.')
  }
  return response
}
