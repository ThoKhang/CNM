import { isAxiosError, type AxiosResponse } from 'axios'
import { http } from '../../lib/http'
import type { CartResponse } from '../cart/api'

export type CheckoutSelection =
  | { nguon: 'gio_hang'; dong: { ma_chi_tiet_gio_hang: string; so_luong: number }[] }
  | { nguon: 'mua_ngay'; dong: [{ ma_bien_the: string; so_luong: number }] }

export type CheckoutInput = CheckoutSelection & { ma_dia_chi: string }

export type OrderTotals = {
  tam_tinh: number
  phi_van_chuyen: number
  tong_tien: number
}

type PurchasedLine = {
  ma_sku_luc_mua: string
  ten_san_pham_luc_mua: string
  thong_tin_bien_the_luc_mua: string
  so_luong: number
  don_gia_luc_mua: number
  thanh_tien: number
}

export type OrderQuote = OrderTotals & {
  ma_bao_gia: string
  het_han: string
  dong: (PurchasedLine & { ma_chi_tiet_gio_hang?: string })[]
}

export type OrderSummary = OrderTotals & {
  ma_hien_thi_don_hang: string
  ma_nguoi_dung: string
  ten_nguoi_nhan?: string
  trang_thai_don_hang: string
  trang_thai_thanh_toan: string
  ngay_dat: string
  han_thanh_toan: string
}

export type OrderDetail = OrderSummary & {
  ten_nguoi_nhan: string
  so_dien_thoai_nhan: string
  dia_chi_giao_hang: string
  ghi_chu: string | null
  ly_do_huy: string | null
  lich_su: { trang_thai_moi: string; ghi_chu: string | null; ngay_tao: string }[]
  dong: (PurchasedLine & { ma_chi_tiet_don_hang: string; da_danh_gia?: boolean })[]
}

export type OrderAttempt = {
  key: string
  body: CheckoutInput & { ma_bao_gia: string; ghi_chu?: string }
}

type OrderPage = {
  data: OrderSummary[]
  current_page: number
  last_page: number
}

export type OrderFilters = {
  q?: string
  trang_thai_don_hang?: string
  trang_thai_thanh_toan?: string
  tu_ngay?: string
  den_ngay?: string
}

export type OrderTransition =
  | { trang_thai_don_hang: 'da_xac_nhan' | 'dang_giao' | 'da_giao' }
  | { trang_thai_don_hang: 'da_huy'; ly_do_huy: string; da_nhan_lai_hang?: boolean }

type Envelope<T> = { data: T }

export class OrderApiError extends Error {
  readonly status?: number
  readonly code?: string

  constructor(message: string, status?: number, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function call<T>(request: () => Promise<AxiosResponse<T>>): Promise<T> {
  try {
    return (await request()).data
  } catch (error) {
    if (!isAxiosError<{ message?: string; code?: string }>(error) || !error.response) {
      throw new OrderApiError('Chưa nhận được phản hồi. Kiểm tra kết nối rồi thử lại.')
    }
    const { status, data } = error.response
    const message = status === 401 ? 'Vui lòng đăng nhập để tiếp tục.'
      : status === 403 ? 'Tài khoản hiện tại không có quyền đặt hàng.'
        : status === 419 ? 'Phiên đã hết hạn. Vui lòng tải lại trang.'
          : status >= 500 ? 'Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.'
            : data?.message || 'Không thể xử lý yêu cầu đặt hàng.'
    throw new OrderApiError(message, status, data?.code)
  }
}

const orders = '/api/v1/orders'
const adminOrders = '/api/v1/admin/orders'

async function post<T>(path: string, body: object, key?: string) {
  const response = await call(() => http.post<Envelope<T>>(path, body, {
    retryOnCsrfMismatch: true,
    headers: key ? { 'Idempotency-Key': key } : undefined,
  }))
  return response.data
}

function list(path: string, page: number, filters: OrderFilters, signal: AbortSignal) {
  return call(() => http.get<OrderPage>(path, { params: { ...filters, page }, signal }))
}

async function detail(path: string, signal: AbortSignal) {
  const response = await call(() => http.get<Envelope<OrderDetail>>(path, { signal }))
  return response.data
}

export const orderApi = {
  quote: (input: CheckoutInput) => post<OrderQuote>('/api/v1/checkout/quote', input),
  place: ({ key, body }: OrderAttempt) => post<OrderDetail>(orders, body, key),
  lookup: (key: string) => post<OrderDetail>(`${orders}/lookup`, { khoa_yeu_cau_dat_hang: key }),
  list: (page: number, filters: OrderFilters, signal: AbortSignal) => list(orders, page, filters, signal),
  detail: (code: string, signal: AbortSignal) => detail(`${orders}/${encodeURIComponent(code)}`, signal),
  cancel: (code: string, reason: string) => post<OrderDetail>(`${orders}/${encodeURIComponent(code)}/cancel`, { ly_do_huy: reason }),
  reorder: (code: string) => call(() => http.post<CartResponse>(`${orders}/${encodeURIComponent(code)}/reorder`, {})),
  adminList: (page: number, filters: OrderFilters, signal: AbortSignal) => list(adminOrders, page, filters, signal),
  adminDetail: (code: string, signal: AbortSignal) => detail(`${adminOrders}/${encodeURIComponent(code)}`, signal),
  transition: (code: string, input: OrderTransition) => post<OrderDetail>(`${adminOrders}/${encodeURIComponent(code)}/transition`, input),
}

export const orderListKey = ['customer-orders'] as const
export const orderDetailKey = (code: string) => ['customer-order', code] as const
export const orderPath = (code: string) => `/don-hang/${encodeURIComponent(code)}`

const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
export const orderDate = (value: string) => dateFormat.format(new Date(value))
