import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CartApiError, cartApi, type CartResponse } from './api'

const cartKey = ['cart'] as const
const summaryKey = ['cart-summary'] as const

export function useCart() {
  return useQuery({
    queryKey: cartKey,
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
  async function update(cart: CartResponse['data']) {
    await Promise.all([client.cancelQueries({ queryKey: cartKey }), client.cancelQueries({ queryKey: summaryKey })])
    client.setQueryData<CartResponse>(cartKey, { data: cart })
    client.setQueryData(summaryKey, { data: cart.tong_hop })
  }
  return useMutation({
    scope: { id: 'cart' },
    mutationFn: (request: () => Promise<CartResponse>) => request(),
    onSuccess: ({ data }) => update(data),
    onError: async (error) => {
      if (error instanceof CartApiError && error.cart) {
        await update(error.cart)
        return
      }
      await Promise.all([
        client.invalidateQueries({ queryKey: cartKey }),
        client.invalidateQueries({ queryKey: summaryKey }),
      ])
    },
  })
}
