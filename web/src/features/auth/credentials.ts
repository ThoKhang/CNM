export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function emailError(email: string) {
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Vui lòng nhập email hợp lệ.'
  }
}

export function passwordErrors(password: string, confirmation: string) {
  const errors: { mat_khau?: string[]; mat_khau_confirmation?: string[] } = {}
  if (Array.from(password).length < 8) errors.mat_khau = ['Mật khẩu phải có ít nhất 8 ký tự.']
  if (!confirmation || password !== confirmation) {
    errors.mat_khau_confirmation = ['Xác nhận mật khẩu không khớp.']
  }
  return errors
}
