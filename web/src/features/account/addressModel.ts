import type { Address } from '../../demo'

export type ApiAddress = {
  ma_dia_chi: string
  ma_nguoi_dung?: string
  ten_nguoi_nhan: string
  so_dien_thoai_nhan: string
  tinh_thanh: string
  quan_huyen: string | null
  phuong_xa: string
  dia_chi_chi_tiet: string
  la_dia_chi_mac_dinh: boolean
  ngay_tao?: string | null
}

export type AddressInput = {
  name: string
  phone: string
  city: string
  district: string
  area: string
  street: string
  isDefault: boolean
}

export type AddressFieldKey =
  | 'name'
  | 'phone'
  | 'city'
  | 'district'
  | 'area'
  | 'street'
  | 'isDefault'

export type AddressFieldErrors = Partial<Record<AddressFieldKey, string>>

const PHONE_REGEX = /^[+]?[0-9]{9,15}$/

export function fromApiAddress(api: ApiAddress): Address {
  return {
    id: String(api.ma_dia_chi),
    name: api.ten_nguoi_nhan,
    phone: api.so_dien_thoai_nhan,
    city: api.tinh_thanh,
    district: api.quan_huyen ?? '',
    area: api.phuong_xa,
    street: api.dia_chi_chi_tiet,
    isDefault: Boolean(api.la_dia_chi_mac_dinh),
  }
}

export function toApiAddressPayload(input: AddressInput) {
  const district = input.district.trim()
  return {
    ten_nguoi_nhan: input.name.trim(),
    so_dien_thoai_nhan: input.phone.trim(),
    tinh_thanh: input.city.trim(),
    quan_huyen: district === '' ? null : district,
    phuong_xa: input.area.trim(),
    dia_chi_chi_tiet: input.street.trim(),
    la_dia_chi_mac_dinh: input.isDefault,
  }
}

export function validateAddressInput(input: AddressInput): AddressFieldErrors {
  const errors: AddressFieldErrors = {}
  const name = input.name.trim()
  const phone = input.phone.trim()
  const city = input.city.trim()
  const district = input.district.trim()
  const area = input.area.trim()
  const street = input.street.trim()

  if (!name) {
    errors.name = 'Vui lòng nhập tên người nhận.'
  } else if (name.length > 150) {
    errors.name = 'Tên người nhận tối đa 150 ký tự.'
  }

  if (!phone) {
    errors.phone = 'Vui lòng nhập số điện thoại người nhận.'
  } else if (!PHONE_REGEX.test(phone)) {
    errors.phone = 'Số điện thoại gồm 9–15 chữ số (có thể bắt đầu bằng +).'
  }

  if (!city) {
    errors.city = 'Vui lòng nhập tỉnh/thành phố.'
  } else if (city.length > 100) {
    errors.city = 'Tỉnh/thành phố tối đa 100 ký tự.'
  }

  if (district.length > 100) {
    errors.district = 'Quận/huyện tối đa 100 ký tự.'
  }

  if (!area) {
    errors.area = 'Vui lòng nhập phường/xã.'
  } else if (area.length > 100) {
    errors.area = 'Phường/xã tối đa 100 ký tự.'
  }

  if (!street) {
    errors.street = 'Vui lòng nhập số nhà, tên đường.'
  } else if (street.length > 255) {
    errors.street = 'Địa chỉ chi tiết tối đa 255 ký tự.'
  }

  return errors
}

const API_ERROR_MAP: Record<string, AddressFieldKey> = {
  ten_nguoi_nhan: 'name',
  so_dien_thoai_nhan: 'phone',
  tinh_thanh: 'city',
  quan_huyen: 'district',
  phuong_xa: 'area',
  dia_chi_chi_tiet: 'street',
  la_dia_chi_mac_dinh: 'isDefault',
}

export function mapApiFieldErrors(
  apiErrors?: Record<string, string[] | string | undefined>,
): AddressFieldErrors {
  const mapped: AddressFieldErrors = {}
  if (!apiErrors) return mapped

  for (const [key, value] of Object.entries(apiErrors)) {
    const target = API_ERROR_MAP[key]
    if (!target || !value) continue
    const msg = Array.isArray(value) ? value[0] : value
    if (msg) mapped[target] = msg
  }

  return mapped
}

export function formatAddressLine(a: Pick<Address, 'street' | 'area' | 'district' | 'city'>): string {
  return [a.street, a.area, a.district, a.city].filter(Boolean).join(', ')
}

export function resolveDefaultAddress(addresses: Address[]): Address | undefined {
  return addresses.find((a) => a.isDefault) ?? addresses[0]
}

export function applyDefaultAddress(addresses: Address[], targetId: string): Address[] {
  const target = addresses.find((a) => a.id === targetId)
  if (!target) return addresses
  return [
    { ...target, isDefault: true },
    ...addresses.filter((a) => a.id !== targetId).map((a) => ({ ...a, isDefault: false })),
  ]
}

export function upsertAddressList(addresses: Address[], saved: Address): Address[] {
  const others = addresses.filter((a) => a.id !== saved.id)
  if (saved.isDefault || others.length === 0) {
    return [
      { ...saved, isDefault: true },
      ...others.map((a) => ({ ...a, isDefault: false })),
    ]
  }
  return [...others, saved]
}

export function removeAddressFromList(addresses: Address[], targetId: string): Address[] {
  const target = addresses.find((a) => a.id === targetId)
  const remaining = addresses.filter((a) => a.id !== targetId)
  if (target?.isDefault && remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
    return remaining.map((a, index) => ({ ...a, isDefault: index === 0 }))
  }
  return remaining
}
