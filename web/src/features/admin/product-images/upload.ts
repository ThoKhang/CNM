const MiB = 1024 * 1024
const formats = new Map([
  ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['png', 'image/png'], ['webp', 'image/webp'],
])

function complete(bytes: Uint8Array, mime: string) {
  const signature = (start: number, ...values: number[]) =>
    values.every((value, index) => bytes[start + index] === value)
  if (mime === 'image/jpeg') return signature(0, 255, 216, 255) && signature(bytes.length - 2, 255, 217)
  if (mime === 'image/png') return signature(0, 137, 80, 78, 71, 13, 10, 26, 10) &&
    signature(bytes.length - 8, 73, 69, 78, 68, 174, 66, 96, 130)
  return signature(0, 82, 73, 70, 70) && signature(8, 87, 69, 66, 80) &&
    new DataView(bytes.buffer).getUint32(4, true) + 8 === bytes.length
}

async function validate(file: File, selected: File[]) {
  if (!file.size) return 'Tệp rỗng.'
  if (file.size > 5 * MiB) return 'Ảnh vượt quá 5 MiB.'
  const mime = formats.get(/\.([a-z]+)$/i.exec(file.name)?.[1]?.toLowerCase() ?? '')
  if (!mime || (file.type && file.type !== mime)) return 'Định dạng không hợp lệ. Hãy chọn JPEG, PNG hoặc WebP.'

  const bytes = new Uint8Array(await file.arrayBuffer())
  if (!complete(bytes, mime)) return 'Nội dung ảnh bị hỏng hoặc không đúng định dạng.'
  for (const item of selected) {
    if (item.name !== file.name || item.size !== file.size) continue
    const previous = new Uint8Array(await item.arrayBuffer())
    if (bytes.every((value, i) => value === previous[i])) return 'Đã chọn ảnh này.'
  }
  // WebP mở rộng dùng bit ANIMATION trong cờ VP8X.
  if (mime === 'image/webp' && new DataView(bytes.buffer).getUint32(12) === 0x56503858 && (bytes[20] & 2)) {
    return 'Chỉ hỗ trợ WebP tĩnh.'
  }
  const bitmap = await createImageBitmap(file)
  const pixels = bitmap.width * bitmap.height
  bitmap.close()
  if (pixels > 12_000_000) return 'Ảnh vượt quá 12 triệu điểm ảnh.'
}

// Giải mã lần lượt để không giữ nhiều bitmap lớn trong bộ nhớ.
export async function addImages(selected: File[], added: File[]) {
  const files = [...selected]
  const errors: string[] = []
  if (files.length + added.length > 10) {
    return { files, errors: ['Chỉ được chọn tối đa 10 ảnh. Hãy chọn lại ít tệp hơn.'] }
  }
  for (const file of added) {
    try {
      const error = await validate(file, files)
      if (error) errors.push(file.name + ' · ' + error)
      else files.push(file)
    } catch {
      errors.push(file.name + ' · Không thể đọc nội dung ảnh.')
    }
  }
  return { files, errors }
}

export function uploadBody(files: File[], sku: string) {
  const body = new FormData()
  for (const file of files) body.append('hinh_anh[]', file)
  if (sku) body.append('ma_bien_the', sku)
  return body
}
