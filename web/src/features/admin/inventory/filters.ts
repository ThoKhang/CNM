import type { InventoryItem } from './types'

export type InventoryFilters = {
  q: string
  trang_thai_ton: InventoryItem['trang_thai_ton'] | 'tat_ca'
  page: number
  per_page: number
}

export function validKeyword(value: string) {
  return Array.from(value.trim()).length <= 280
}

function positiveInt(raw: string | null, max: number, fallback: number) {
  if (!raw || !/^\d+$/.test(raw)) return fallback
  const n = Number(raw)
  return n >= 1 && n <= max ? n : fallback
}

export function readFilters(params: URLSearchParams): InventoryFilters {
  const status = params.get('trang_thai_ton')
  return {
    q: params.get('q')?.trim() ?? '',
    trang_thai_ton: status === 'con_hang' || status === 'sap_het' || status === 'het_hang' ? status : 'tat_ca',
    page: positiveInt(params.get('page'), 2147483647, 1),
    per_page: positiveInt(params.get('per_page'), 50, 12),
  }
}

// Chỉ ghi các điều kiện khác mặc định lên URL.
export function filterParams(filters: InventoryFilters) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.trang_thai_ton !== 'tat_ca') params.set('trang_thai_ton', filters.trang_thai_ton)
  if (filters.page > 1) params.set('page', String(filters.page))
  if (filters.per_page !== 12) params.set('per_page', String(filters.per_page))
  return params
}
