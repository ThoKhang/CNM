import { queryOptions } from '@tanstack/react-query'
import { http } from '../../../lib/http'
import { validKeyword, type InventoryFilters } from './filters'
import { validateInventory, type InventoryPage } from './types'

const root = ['admin', 'inventory'] as const

export function inventoryQuery({ q, trang_thai_ton, page, per_page }: InventoryFilters) {
  const params = { q: q || undefined, trang_thai_ton, page, per_page }
  return queryOptions({
    enabled: validKeyword(q),
    queryKey: [...root, 'list', params],
    queryFn: async ({ signal }) => {
      const { data } = await http.get<InventoryPage>('/api/v1/admin/inventory', { params, signal })
      return validateInventory(data)
    },
    retry: false,
  })
}
