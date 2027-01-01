import { queryOptions } from '@tanstack/react-query'
import { http } from '../../../lib/http'
import type { Pagination } from '../products/types'
import { validateInventory, type InventoryPage } from './types'

const root = ['admin', 'inventory'] as const

export function inventoryQuery({ page = 1, per_page = 12 }: Pagination = {}) {
  const params = { page, per_page }
  return queryOptions({
    queryKey: [...root, 'list', params],
    queryFn: async ({ signal }) => {
      const { data } = await http.get<InventoryPage>('/api/v1/admin/inventory', { params, signal })
      return validateInventory(data)
    },
    retry: false,
  })
}
