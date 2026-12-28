import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getSessionEpoch } from '../../lib/http'
import { useAuth } from '../auth/useAuth'
import { CartApiError, cartApi, type CartResponse } from './api'

const cartKey = ['cart'] as const
const summaryKey = ['cart-summary'] as const

export function useRefreshCart() {
  const client = useQueryClient()
  return () => Promise.all([
    client.invalidateQueries({ queryKey: cartKey }),
    client.invalidateQueries({ queryKey: summaryKey }),
  ])
}

export function useCart() {
  const { isAuthenticated } = useAuth()
  return useQuery({
    queryKey: cartKey,
    enabled: isAuthenticated,
    queryFn: ({ signal }) => cartApi.get(signal),
    retry: false,
    gcTime: 0,
  })
}

export function useCartSummary(enabled: boolean) {
  return useQuery({
    queryKey: summaryKey,
    queryFn: ({ signal }) => cartApi.summary(signal),
    enabled,
    retry: false,
    gcTime: 0,
  })
}

export function useCartMutation() {
  const client = useQueryClient()
  const refresh = useRefreshCart()
  async function update(cart: CartResponse['data'], epoch: number) {
    if (epoch !== getSessionEpoch()) return
    await Promise.all([client.cancelQueries({ queryKey: cartKey }), client.cancelQueries({ queryKey: summaryKey })])
    if (epoch !== getSessionEpoch()) return
    client.setQueryData<CartResponse>(cartKey, { data: cart })
    client.setQueryData(summaryKey, { data: cart.tong_hop })
  }
  return useMutation({
    scope: { id: 'cart' },
    onMutate: () => getSessionEpoch(),
    mutationFn: (request: () => Promise<CartResponse>) => request(),
    onSuccess: ({ data }, _, epoch) => update(data, epoch),
    onError: async (error, _, epoch) => {
      if (epoch !== getSessionEpoch()) return
      if (error instanceof CartApiError && error.cart) {
        await update(error.cart, epoch)
        return
      }
      await refresh()
    },
  })
}
