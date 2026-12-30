import { isAxiosError } from 'axios'
import { ApiError, http, withCsrf } from '../../lib/http'

export type ReviewItem = {
  ma_danh_gia: string
  ma_chi_tiet_don_hang: string
  ma_don_hang: string
  ma_hien_thi_don_hang?: string | null
  ma_nguoi_dung: string
  ten_nguoi_danh_gia: string
  ma_san_pham: string
  ten_san_pham: string
  duong_dan_tinh: string
  ma_sku?: string | null
  thong_tin_bien_the?: string | null
  so_sao: number
  noi_dung_danh_gia: string | null
  ngay_tao: string
}

export type ReviewSummary = {
  tong_danh_gia: number
  so_sao_trung_binh: number
  thong_ke_sao: Record<string, number>
}

export type ReviewMeta = {
  page: number
  per_page: number
  total: number
  last_page: number
}

export type ProductReviewsResponse = {
  data: ReviewItem[]
  meta: ReviewMeta
  summary: ReviewSummary
}

export type ReviewListResponse = {
  data: ReviewItem[]
  meta: ReviewMeta
}

export type AdminReviewFilters = {
  so_sao?: number
  ma_san_pham?: string
  tu_ngay?: string
  den_ngay?: string
  q?: string
  page?: number
  per_page?: number
}

export type StoreReviewPayload = {
  ma_chi_tiet_don_hang: string
  so_sao: number
  noi_dung_danh_gia?: string | null
}

function toReviewErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message || fallback
  }
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback
  }
  return fallback
}

export async function fetchProductReviews(
  slug: string,
  params: { so_sao?: number; page?: number; per_page?: number } = {},
): Promise<ProductReviewsResponse> {
  const response = await http.get<ProductReviewsResponse>(
    `/api/v1/products/${encodeURIComponent(slug)}/reviews`,
    { params },
  )
  return response.data
}

export async function createReview(payload: StoreReviewPayload): Promise<ReviewItem> {
  try {
    const response = await withCsrf(() =>
      http.post<{ data: ReviewItem }>('/api/v1/reviews', payload),
    )
    return response.data.data
  } catch (error) {
    throw new Error(toReviewErrorMessage(error, 'Không thể gửi đánh giá.'))
  }
}

export async function fetchMyReviews(page = 1): Promise<ReviewListResponse> {
  const response = await http.get<ReviewListResponse>('/api/v1/me/reviews', {
    params: { page },
  })
  return response.data
}

export async function fetchAdminReviews(
  filters: AdminReviewFilters = {},
): Promise<ReviewListResponse> {
  const params: Record<string, string | number> = {}
  if (filters.so_sao) params.so_sao = filters.so_sao
  if (filters.ma_san_pham) params.ma_san_pham = filters.ma_san_pham
  if (filters.tu_ngay) params.tu_ngay = filters.tu_ngay
  if (filters.den_ngay) params.den_ngay = filters.den_ngay
  if (filters.q?.trim()) params.q = filters.q.trim()
  if (filters.page) params.page = filters.page
  if (filters.per_page) params.per_page = filters.per_page

  const response = await http.get<ReviewListResponse>('/api/v1/admin/reviews', { params })
  return response.data
}
