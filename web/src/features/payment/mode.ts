// Laravel là chế độ mặc định. Chỉ dùng mô phỏng khi cấu hình rõ ràng.
export const paymentMode: 'api' | 'mock' = import.meta.env.VITE_PAYMENT_MODE === 'mock' ? 'mock' : 'api'
