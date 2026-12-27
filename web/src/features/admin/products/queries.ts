import { mutationOptions, queryOptions, type QueryClient } from '@tanstack/react-query'
import * as api from './api'
import type { CreateVariantPayload, Pagination, ProductFilters, UpdateProductPayload, UpdateVariantPayload } from './types'

// AuthProvider xóa các key riêng tư khi đổi phiên, nhưng giữ ['products'] của trang khách.
const root = ['admin', 'products'] as const
export const productKeys = {
  lists: [...root, 'list'] as const,
  detail: (id: string) => [...root, 'detail', id] as const,
  variants: (productId: string) => [...root, 'detail', productId, 'variants'] as const,
  variant: (productId: string, id: string) => [...productKeys.variants(productId), 'detail', id] as const,
}

export const productQueries = {
  list: (filters: ProductFilters = {}) => queryOptions({
    queryKey: [...productKeys.lists, filters],
    queryFn: ({ signal }) => api.listProducts(filters, signal),
    retry: false,
  }),
  detail: (id: string) => queryOptions({
    queryKey: productKeys.detail(id),
    queryFn: ({ signal }) => api.getProduct(id, signal),
    retry: false,
  }),
  variants: (productId: string, page: Pagination = {}) => queryOptions({
    queryKey: [...productKeys.variants(productId), 'list', page],
    queryFn: ({ signal }) => api.listVariants(productId, page, signal),
    retry: false,
  }),
  variant: (productId: string, id: string) => queryOptions({
    queryKey: productKeys.variant(productId, id),
    queryFn: ({ signal }) => api.getVariant(productId, id, signal),
    retry: false,
  }),
}

export function productMutations(client: QueryClient) {
  async function refresh(productId: string) {
    await Promise.all([
      client.invalidateQueries({ queryKey: productKeys.lists }),
      // Bao gồm số biến thể của mẫu và các trang SKU thuộc đúng mẫu này.
      client.invalidateQueries({ queryKey: productKeys.detail(productId) }),
      client.invalidateQueries({ queryKey: ['products'] }),
    ])
  }

  return {
    create: mutationOptions({
      mutationFn: api.createProduct,
      retry: false,
      onSuccess: product => refresh(product.ma_san_pham),
    }),
    update: mutationOptions({
      mutationFn: ({ id, body }: { id: string; body: UpdateProductPayload }) => api.updateProduct(id, body),
      retry: false,
      onSuccess: product => refresh(product.ma_san_pham),
    }),
    remove: mutationOptions({
      mutationFn: api.deleteProduct,
      retry: false,
      onSuccess: (_, id) => {
        client.removeQueries({ queryKey: productKeys.detail(id) })
        return refresh(id)
      },
    }),
    createVariant: mutationOptions({
      mutationFn: ({ productId, body }: { productId: string; body: CreateVariantPayload }) =>
        api.createVariant(productId, body),
      retry: false,
      onSuccess: variant => refresh(variant.ma_san_pham),
    }),
    updateVariant: mutationOptions({
      mutationFn: ({ productId, id, body }: { productId: string; id: string; body: UpdateVariantPayload }) =>
        api.updateVariant(productId, id, body),
      retry: false,
      onSuccess: variant => refresh(variant.ma_san_pham),
    }),
    deleteVariant: mutationOptions({
      mutationFn: ({ productId, id }: { productId: string; id: string }) => api.deleteVariant(productId, id),
      retry: false,
      onSuccess: (_, { productId, id }) => {
        client.removeQueries({ queryKey: productKeys.variant(productId, id) })
        return refresh(productId)
      },
    }),
  }
}
