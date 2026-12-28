import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { http } from '../../lib/http'
import type { ProductList } from './catalogApi'

export function useSettledSearch(term: string) {
  const [settled, setSettled] = useState(term)
  useEffect(() => {
    if (term === settled) return
    const timer = window.setTimeout(() => setSettled(term), 250)
    return () => window.clearTimeout(timer)
  }, [term, settled])
  return term === settled
}

export function useProductListing(request: string, enabled: boolean) {
  return useQuery({
    queryKey: ['catalog', request],
    queryFn: async ({ signal }) => (await http.get<ProductList>('/api/v1/products?' + request, { signal })).data,
    enabled,
    placeholderData: keepPreviousData,
    retry: false,
  })
}
