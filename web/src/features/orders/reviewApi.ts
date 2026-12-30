import { isAxiosError } from 'axios'
import { ApiError, http, withCsrf } from '../../lib/http'

export type PublicReviewItem = {
  ma_danh_gia: string
  ten_nguoi_danh_gia: string
  thong_tin_bien_the?: string | null
  so_sao: number
  noi_dung_danh_gia: string | null
  ngay_tao: string
}

export type ReviewItem = PublicReviewItem & {
  ma_chi_tiet_don_hang: string
  ma_don_hang: string
  ma_hien_thi_don_hang?: string | null
  ma_nguoi_dung?: string
  ma_san_pham: string
  ten_san_pham: string
  duong_dan_tinh: string
  ma_sku?: string | null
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
  data: PublicReviewItem[]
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

export class ReviewApiError extends Error {
  readonly status?: number
  readonly code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function resolveReviewOrderLine<T extends { ma_chi_tiet_don_hang: string }>(
  lines: T[],
  itemIdParam: string | null,
  selectedLineId?: string,
): { line: T | null; error: string | null } {
  if (itemIdParam !== null && itemIdParam.trim() !== '') {
    const matched = lines.find((line) => line.ma_chi_tiet_don_hang === itemIdParam) ?? null
    if (!matched) {
      return {
        line: null,
        error: 'Không tìm thấy dòng sản phẩm cần đánh giá trong đơn hàng này.',
      }
    }
    return { line: matched, error: null }
  }

  if (lines.length === 1) {
    return { line: lines[0], error: null }
  }

  if (selectedLineId) {
    const matched = lines.find((line) => line.ma_chi_tiet_don_hang === selectedLineId) ?? null
    return { line: matched, error: null }
  }

  return { line: null, error: null }
}

function toReviewApiError(error: unknown, fallback: string): ReviewApiError {
  if (error instanceof ApiError) {
    return new ReviewApiError(error.message || fallback, error.status, error.code)
  }
  if (isAxiosError<{ message?: string; code?: string }>(error)) {
    return new ReviewApiError(
      error.response?.data?.message || fallback,
      error.response?.status,
      error.response?.data?.code,
    )
  }
  return new ReviewApiError(fallback)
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
    throw toReviewApiError(error, 'Không thể gửi đánh giá.')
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
  if (filters.ma_san_pham?.trim()) params.ma_san_pham = filters.ma_san_pham.trim()
  if (filters.tu_ngay) params.tu_ngay = filters.tu_ngay
  if (filters.den_ngay) params.den_ngay = filters.den_ngay
  if (filters.q?.trim()) params.q = filters.q.trim()
  if (filters.page) params.page = filters.page
  if (filters.per_page) params.per_page = filters.per_page

  const response = await http.get<ReviewListResponse>('/api/v1/admin/reviews', { params })
  return response.data
}
