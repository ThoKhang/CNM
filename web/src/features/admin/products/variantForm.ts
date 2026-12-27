import type { CreateVariantPayload, ProductVariant, UpdateVariantPayload } from './types'

const unused = 'khong_ap_dung'
export type VariantErrors = Partial<Record<keyof CreateVariantPayload, string>>

export function variantDraft(item?: ProductVariant) {
  const dimension = (value?: string) => value && value !== unused ? value : ''
  return {
    ma_sku: item?.ma_sku ?? '',
    mau_sac: item?.mau_sac ?? '',
    kich_thuoc_khung: dimension(item?.kich_thuoc_khung),
    kich_thuoc_banh: dimension(item?.kich_thuoc_banh),
    gia_ban: item?.gia_ban.toString() ?? '',
    trang_thai_ban: item?.trang_thai_ban ?? true,
  }
}

export function prepareVariant(draft: ReturnType<typeof variantDraft>, original?: ProductVariant) {
  const errors: VariantErrors = {}
  const body = {
    ma_sku: draft.ma_sku.trim(),
    mau_sac: draft.mau_sac.trim(),
    kich_thuoc_khung: draft.kich_thuoc_khung.trim() || unused,
    kich_thuoc_banh: draft.kich_thuoc_banh.trim() || unused,
    gia_ban: Number(draft.gia_ban),
    trang_thai_ban: draft.trang_thai_ban,
  }
  if (!body.ma_sku || [...body.ma_sku].length > 80) errors.ma_sku = 'Nhập mã SKU từ 1 đến 80 ký tự.'
  if (!body.mau_sac || [...body.mau_sac].length > 60) errors.mau_sac = 'Nhập màu sắc từ 1 đến 60 ký tự.'
  for (const key of ['kich_thuoc_khung', 'kich_thuoc_banh'] as const) {
    if ([...body[key]].length > 30) errors[key] = 'Kích thước tối đa 30 ký tự.'
    else if (/^(?:[-−]|0+(?:[.,]0+)?(?:[^0-9.,]|$))/.test(body[key]))
      errors[key] = 'Kích thước không được âm hoặc bằng 0.'
  }
  if (!/^\d+$/.test(draft.gia_ban) || body.gia_ban > 99999999999999)
    errors.gia_ban = 'Nhập số nguyên từ 0 đến 99.999.999.999.999 VND.'

  const patch: UpdateVariantPayload = {}
  if (original) {
    const initial = variantDraft(original)
    for (const key of Object.keys(body) as (keyof typeof body)[]) {
      if (draft[key] !== initial[key] && body[key] !== original[key]) Object.assign(patch, { [key]: body[key] })
    }
  }
  return { body, patch, errors }
}
