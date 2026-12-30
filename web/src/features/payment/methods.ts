/** Cách trả tiền ở trang đặt hàng. `supported` theo hợp đồng API: Laravel mới nhận tiền qua Stripe (K09). */
export type PaymentMethod = { id: 'stripe' | 'cod' | 'momo' | 'bank'; name: string; note: string; supported: boolean; tags?: string[] }

/** Giá trị duy nhất dùng chung cho bước chọn, phần xác nhận đặt hàng và trang trả tiền. */
export const checkoutMethod: PaymentMethod = {
  id: 'stripe', name: 'Thẻ quốc tế qua Stripe', note: 'Nhập thẻ trên trang bảo mật của Stripe sau khi đặt hàng.',
  supported: true, tags: ['Visa', 'Mastercard', 'JCB'],
}

export const paymentMethods: PaymentMethod[] = [
  checkoutMethod,
  { id: 'cod', name: 'Thanh toán khi nhận hàng', note: 'Cửa hàng chưa nhận tiền mặt khi giao.', supported: false },
  { id: 'momo', name: 'Ví MoMo', note: 'Chưa kết nối với MoMo.', supported: false },
  { id: 'bank', name: 'Thẻ ATM / Chuyển khoản', note: 'Chưa kết nối ngân hàng nội địa và VietQR.', supported: false },
]
