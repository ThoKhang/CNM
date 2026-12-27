import type { CreateProductPayload, ProductDetail, UpdateProductPayload } from './types'

export function validId(value: string | null) {
  return value && /^[1-9]\d{0,19}$/.test(value) && (value.length < 20 || value <= '18446744073709551615')
    ? value : undefined
}

export function slugify(name: string) {
  return name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export type Spec = { id: number; name: string; value: string; json: boolean }
export type Errors = Partial<Record<keyof CreateProductPayload, string>>

export function draftOf(item?: ProductDetail) {
  const specs: Spec[] = Object.entries(item?.thong_so_ky_thuat ?? {}).map(([name, value], id) => ({
    id, name, value: typeof value === 'string' ? value : JSON.stringify(value), json: typeof value !== 'string',
  }))
  return {
    ten_san_pham: item?.ten_san_pham ?? '',
    duong_dan_tinh: item?.duong_dan_tinh ?? '',
    ma_danh_muc: item?.ma_danh_muc ?? '',
    ma_thuong_hieu: item?.ma_thuong_hieu ?? '',
    gia_co_ban: item?.gia_co_ban.toString() ?? '',
    mo_ta_chi_tiet: item?.mo_ta_chi_tiet ?? '',
    trang_thai_ban: item?.trang_thai_ban ?? true,
    noi_bat: item?.noi_bat ?? false,
    specs,
  }
}

export function prepareProduct(draft: ReturnType<typeof draftOf>, original?: ProductDetail) {
  const errors: Errors = {}
  const { specs, ...fields } = draft
  const name = fields.ten_san_pham.trim()
  if (!name || [...name].length > 255) errors.ten_san_pham = 'Nhập tên sản phẩm từ 1 đến 255 ký tự.'
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fields.duong_dan_tinh) || fields.duong_dan_tinh.length > 280)
    errors.duong_dan_tinh = 'Dùng chữ thường không dấu và số, cách nhau bằng gạch nối, tối đa 280 ký tự.'
  if (!validId(fields.ma_danh_muc)) errors.ma_danh_muc = 'Chọn hoặc nhập mã danh mục hợp lệ.'
  if (!validId(fields.ma_thuong_hieu)) errors.ma_thuong_hieu = 'Chọn hoặc nhập mã thương hiệu hợp lệ.'
  if (!/^\d+$/.test(fields.gia_co_ban) || Number(fields.gia_co_ban) > 99999999999999)
    errors.gia_co_ban = 'Nhập số nguyên từ 0 đến 99.999.999.999.999 VND.'
  if (new TextEncoder().encode(fields.mo_ta_chi_tiet).length > 65535)
    errors.mo_ta_chi_tiet = 'Mô tả vượt quá 65.535 byte.'

  const old = original?.thong_so_ky_thuat
  const keys = Object.keys(old ?? {})
  const entries = new Map<string, NonNullable<ProductDetail['thong_so_ky_thuat']>[string]>()
  for (const row of specs) {
    // Giữ cả khóa và chuỗi rỗng đã có trong dữ liệu gốc.
    const key = row.name === keys[row.id] ? row.name : row.name.trim()
    if (!key && keys[row.id] !== '') errors.thong_so_ky_thuat = 'Nhập tên cho từng thông số.'
    if (entries.has(key)) errors.thong_so_ky_thuat = 'Tên thông số không được trùng nhau.'
    try {
      entries.set(key, row.json ? JSON.parse(row.value) : row.value)
    } catch {
      errors.thong_so_ky_thuat = 'Giá trị JSON chưa hợp lệ ở thông số ' + key + '.'
    }
  }
  const body: CreateProductPayload = {
    ...fields, ten_san_pham: original?.ten_san_pham === fields.ten_san_pham ? fields.ten_san_pham : name,
    gia_co_ban: Number(fields.gia_co_ban),
    mo_ta_chi_tiet: fields.mo_ta_chi_tiet || (original?.mo_ta_chi_tiet === '' ? '' : null),
    thong_so_ky_thuat: entries.size || (old && !keys.length) ? Object.fromEntries(entries) : null,
  }
  const patch: UpdateProductPayload = {}
  if (original) {
    for (const key of Object.keys(body) as (keyof CreateProductPayload)[]) {
      if (JSON.stringify(body[key]) !== JSON.stringify(original[key])) Object.assign(patch, { [key]: body[key] })
    }
  }
  return { body, patch, errors }
}
