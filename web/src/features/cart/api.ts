import { isAxiosError, type AxiosResponse } from 'axios'
import { http } from '../../lib/http'

export const isDemoCart = import.meta.env.VITE_CART_MODE === 'mock'

export type CartAmount = number | string

export type CartSummary = {
  so_dong: number
  tong_so_luong: number
  tong_tien: CartAmount
  so_dong_da_chon: number
  so_luong_da_chon: number
  tong_tien_da_chon: CartAmount
}

export type CartLine = {
  ma_chi_tiet_gio_hang: string
  ma_bien_the: string
  ten_san_pham: string
  duong_dan_anh: string | null
  ma_sku: string
  mau_sac: string
  kich_thuoc_khung: string
  kich_thuoc_banh: string
  gia_ban: number
  gia_luc_xac_nhan: number | null
  so_luong: number
  thanh_tien: CartAmount
  so_luong_ton: number
  con_hang: boolean
  du_ton_kho: boolean
  trang_thai_ban_san_pham: boolean
  trang_thai_ban_bien_the: boolean
  da_chon: boolean
}

type Cart = {
  ma_gio_hang: string | null
  dong: CartLine[]
  tong_hop: CartSummary
}

export type CartResponse = {
  data: Cart
  co_the_thanh_toan?: boolean
  van_de?: { ma_chi_tiet_gio_hang: string; ma_loi: string[] }[]
}

type ErrorBody = {
  message?: string
  data?: { gio_hang?: Cart; so_luong_ton?: number }
}

export class CartApiError extends Error {
  readonly status?: number
  readonly cart?: Cart

  constructor(message: string, status?: number, cart?: Cart) {
    super(message)
    this.status = status
    this.cart = cart
  }
}

function cartError(error: unknown): CartApiError {
  if (!isAxiosError<ErrorBody>(error) || !error.response) {
    return new CartApiError('Không kết nối được với giỏ hàng. Hãy kiểm tra kết nối rồi thử lại.')
  }
  const { status, data } = error.response
  const stock = data?.data?.so_luong_ton
  const message = status >= 500
    ? 'Dịch vụ giỏ hàng đang gặp sự cố. Hãy thử lại sau.'
    : status === 419
      ? 'Phiên làm việc đã hết hạn. Hãy tải lại trang rồi thử lại.'
      : data?.message || 'Không thể cập nhật giỏ hàng.'
  return new CartApiError(
    status === 409 && stock !== undefined ? `${message} Hiện còn ${stock} sản phẩm.` : message,
    status,
    data?.data?.gio_hang,
  )
}

const base = '/api/v1/cart'
const itemUrl = (id: string) => `${base}/items/${encodeURIComponent(id)}`

let csrfReady: Promise<unknown> | undefined

function ensureCsrf() {
  csrfReady ??= http.get('/sanctum/csrf-cookie').catch((error: unknown) => {
    csrfReady = undefined
    throw error
  })
  return csrfReady
}

async function read<T>(request: Promise<AxiosResponse<T>>): Promise<T> {
  try {
    return (await request).data
  } catch (error) {
    throw cartError(error)
  }
}

async function write(request: () => Promise<AxiosResponse<CartResponse>>) {
  try {
    await ensureCsrf()
    try {
      return (await request()).data
    } catch (error) {
      if (!isAxiosError(error) || error.response?.status !== 419) throw error
      csrfReady = undefined
      await ensureCsrf()
      return (await request()).data
    }
  } catch (error) {
    throw cartError(error)
  }
}

export const cartApi = {
  get: (signal?: AbortSignal) => read(http.get<CartResponse>(base, { signal })),
  summary: (signal?: AbortSignal) => read(http.get<{ data: CartSummary }>(`${base}/summary`, { signal })),
  add: (line: { ma_bien_the: string; so_luong: number }) =>
    write(() => http.post<CartResponse>(`${base}/items`, line)),
  quantity: (id: string, quantity: number) =>
    write(() => http.patch<CartResponse>(itemUrl(id), { so_luong: quantity })),
  select: (id: string, selected: boolean, price?: number) =>
    write(() => http.patch<CartResponse>(`${itemUrl(id)}/selection`, { da_chon: selected, gia_da_xem: price })),
  selectAll: (selected: boolean) =>
    write(() => http.patch<CartResponse>(`${base}/selection`, { da_chon: selected })),
  remove: (id: string) => write(() => http.delete<CartResponse>(itemUrl(id))),
  clear: () => write(() => http.delete<CartResponse>(`${base}/items`)),
  validate: () => write(() => http.post<CartResponse>(`${base}/validate`)),
}
