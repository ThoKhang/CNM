export function resolveReviewOrderLine<T extends { ma_chi_tiet_don_hang: string }>(
  lines: T[],
  itemIdParam: string | null,
  selectedLineId?: string,
): { line: T | null; error: string | null } {
  if (itemIdParam !== null && itemIdParam.trim() !== '') {
    const matched = lines.find((line) => line.ma_chi_tiet_don_hang === itemIdParam) ?? null
    if (!matched) {
      return {
        line: null,
        error: 'Không tìm thấy dòng sản phẩm cần đánh giá trong đơn hàng này.',
      }
    }
    return { line: matched, error: null }
  }

  if (lines.length === 1) {
    return { line: lines[0], error: null }
  }

  if (selectedLineId) {
    const matched = lines.find((line) => line.ma_chi_tiet_don_hang === selectedLineId) ?? null
    return { line: matched, error: null }
  }

  return { line: null, error: null }
}
