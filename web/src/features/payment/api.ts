import { isAxiosError, type AxiosResponse } from 'axios'
import { http } from '../../lib/http'
import { MockPaymentServer } from './mockServer.ts'
import {
  ApiError, type AdminPayment, type AdminPaymentDetail, type CheckoutResult, type OrderPayments, type Page,
  type PaymentApi, type PaymentFilters, type ReconcileResult, type RefundResult, type WebhookEvent, type WebhookFilters,
} from './types.ts'

const base = '/api/v1'

/** Ánh xạ lỗi Axios về ApiError theo mục 4 hợp đồng API. Không giữ stack hay chi tiết máy chủ. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (isAxiosError(error)) {
    if (!error.response) {
      return new ApiError(0, error.code === 'ECONNABORTED' ? 'HET_THOI_GIAN' : 'MAT_KET_NOI',
        'Không nhận được phản hồi từ máy chủ. Kiểm tra kết nối rồi kiểm tra lại trạng thái.')
    }
    const { status, data, headers } = error.response
    const body = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>
    const retry = Number(headers?.['retry-after'])
    const fallback: Record<number, [string, string]> = {
      401: ['CHUA_DANG_NHAP', 'Bạn cần đăng nhập để tiếp tục.'],
      403: ['KHONG_CO_QUYEN', 'Bạn không có quyền thực hiện thao tác này.'],
      404: ['KHONG_TIM_THAY', 'Không tìm thấy dữ liệu.'],
      419: ['PHIEN_HET_HAN', 'Phiên làm việc đã hết hạn. Tải lại trang rồi thử lại.'],
      422: ['DU_LIEU_KHONG_HOP_LE', 'Dữ liệu gửi lên chưa hợp lệ.'],
      429: ['QUA_NHIEU_YEU_CAU', 'Bạn thao tác quá nhanh. Vui lòng chờ rồi thử lại.'],
    }
    const [code, message] = fallback[status] ?? ['LOI_MAY_CHU', 'Máy chủ đang gặp sự cố. Vui lòng thử lại sau.']
    const { message: m, code: c, ...extra } = body
    return new ApiError(status, typeof c === 'string' ? c : code,
      status >= 500 || typeof m !== 'string' ? message : m, extra, Number.isFinite(retry) ? retry : null)
  }
  return new ApiError(0, 'KHONG_XAC_DINH', 'Đã xảy ra lỗi không xác định.')
}

let csrfReady: Promise<unknown> | null = null
/** Sanctum SPA: lấy cookie XSRF-TOKEN một lần trước thao tác ghi. Axios tự gửi lại header X-XSRF-TOKEN. */
function ensureCsrf() {
  csrfReady ??= http.get('/sanctum/csrf-cookie').catch(error => { csrfReady = null; throw error })
  return csrfReady
}

async function call<T>(request: () => Promise<AxiosResponse<T>>): Promise<AxiosResponse<T>> {
  try {
    return await request()
  } catch (error) {
    throw toApiError(error)
  }
}

async function write<T>(request: () => Promise<AxiosResponse<T>>): Promise<AxiosResponse<T>> {
  try {
    await ensureCsrf()
  } catch (error) {
    throw toApiError(error)
  }
  try {
    return await request()
  } catch (error) {
    const apiError = toApiError(error)
    if (apiError.status !== 419) throw apiError
    // Token CSRF hết hạn: làm mới rồi gửi lại đúng yêu cầu (cùng khóa chống lặp nên an toàn).
    csrfReady = null
    await ensureCsrf()
    return call(request)
  }
}

const clean = (params: object) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== undefined && v !== null && v !== false)
    .map(([k, v]) => [k, v === true ? 1 : v]))

export class LaravelPaymentApi implements PaymentApi {
  readonly mode = 'api' as const

  async createCheckoutSession(orderCode: string, requestKey: string): Promise<CheckoutResult> {
    const res = await write(() => http.post<{ data: CheckoutResult['data'] }>(
      `${base}/orders/${encodeURIComponent(orderCode)}/checkout-session`,
      { khoa_yeu_cau: requestKey },
      { headers: { 'Idempotency-Key': requestKey } },
    ))
    return { http: res.status as CheckoutResult['http'], data: res.data.data }
  }

  async listOrderPayments(orderCode: string): Promise<OrderPayments> {
    return (await call(() => http.get<OrderPayments>(`${base}/orders/${encodeURIComponent(orderCode)}/payments`))).data
  }

  async listPayments(filters: PaymentFilters): Promise<Page<AdminPayment>> {
    return (await call(() => http.get<Page<AdminPayment>>(`${base}/admin/payments`, { params: clean(filters) }))).data
  }

  async getPayment(id: string): Promise<AdminPaymentDetail> {
    return (await call(() => http.get<{ data: AdminPaymentDetail }>(`${base}/admin/payments/${encodeURIComponent(id)}`))).data.data
  }

  async reconcile(id: string): Promise<ReconcileResult> {
    return (await write(() => http.post<{ data: ReconcileResult }>(`${base}/admin/payments/${encodeURIComponent(id)}/reconcile`))).data.data
  }

  async refund(id: string, requestKey: string, reason: string): Promise<RefundResult> {
    const res = await write(() => http.post<{ data: RefundResult['data'] }>(
      `${base}/admin/payments/${encodeURIComponent(id)}/refund`,
      { khoa_yeu_cau: requestKey, ly_do: reason },
      { headers: { 'Idempotency-Key': requestKey } },
    ))
    return { http: res.status as RefundResult['http'], data: res.data.data }
  }

  async listWebhooks(filters: WebhookFilters): Promise<Page<WebhookEvent>> {
    return (await call(() => http.get<Page<WebhookEvent>>(`${base}/admin/webhooks`, { params: clean(filters) }))).data
  }

  async getWebhook(id: string): Promise<WebhookEvent> {
    return (await call(() => http.get<{ data: WebhookEvent }>(`${base}/admin/webhooks/${encodeURIComponent(id)}`))).data.data
  }

  async retryWebhook(id: string): Promise<{ http: number; data: WebhookEvent }> {
    // BE trả 422 kèm dữ liệu sự kiện khi lần xử lý lại vẫn lỗi: hiển thị kết quả đó thay vì lỗi chung.
    try {
      await ensureCsrf()
      const res = await http.post<{ data: WebhookEvent }>(`${base}/admin/webhooks/${encodeURIComponent(id)}/retry`)
      return { http: res.status, data: res.data.data }
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 422 && error.response.data?.data) {
        return { http: 422, data: error.response.data.data as WebhookEvent }
      }
      throw toApiError(error)
    }
  }
}

/** VITE_PAYMENT_MODE=api dùng Laravel thật. Mặc định mock cho tới khi có đăng nhập (MH) và đơn thật (CH). */
export const paymentMode: 'api' | 'mock' = import.meta.env.VITE_PAYMENT_MODE === 'api' ? 'api' : 'mock'

export const mockServer = paymentMode === 'mock'
  ? new MockPaymentServer({ storage: window.localStorage, origin: window.location.origin })
  : null

export const paymentApi: PaymentApi = mockServer ?? new LaravelPaymentApi()
