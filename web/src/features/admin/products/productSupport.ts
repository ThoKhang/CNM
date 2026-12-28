import type { QueryClient } from '@tanstack/react-query'
import { ApiError } from '../../../lib/http'
import { productKeys } from './queries'
import type { Product, ProductList } from './types'

export function productOptions(client: QueryClient, choices?: ProductList, current?: Product) {
  const categories = new Map<string, string>()
  const brands = new Map<string, string>()
  function add(item: Product) {
    categories.set(item.ma_danh_muc, item.danh_muc.ten_danh_muc)
    brands.set(item.ma_thuong_hieu, item.thuong_hieu.ten_thuong_hieu)
  }

  // Cache chỉ bổ sung gợi ý. Ưu tiên dữ liệu query đang theo dõi và sản phẩm đang sửa.
  for (const [, result] of client.getQueriesData<ProductList>({ queryKey: productKeys.lists })) {
    if (result && result !== choices) result.data.forEach(add)
  }
  choices?.data.forEach(add)
  if (current) add(current)
  return { categories, brands }
}

export function productMessage(error: unknown) {
  const status = error instanceof ApiError ? error.status : 0
  switch (status) {
    case 0: return 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối và thử lại.'
    case 401:
    case 419: return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    case 403: return 'Bạn không có quyền quản lý sản phẩm.'
    case 404: return 'Không tìm thấy sản phẩm. Sản phẩm có thể đã bị xóa.'
    case 409: return 'Dữ liệu sản phẩm đã thay đổi. Vui lòng kiểm tra lại.'
    case 422: return 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.'
    case 429: return 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.'
    default: return 'Máy chủ gặp sự cố. Vui lòng thử lại sau.'
  }
}
