const swatches: Record<string, string> = {
  'Đen': '#1e2229', 'Trắng': '#fff', 'Xám': '#858d99', 'Bạc': '#ccd2d9', 'Đỏ': '#cb303a',
  'Xanh dương': '#2464c6', 'Xanh lam': '#1584ad', 'Xanh lá': '#288550',
  'Xanh nhạt': '#93cced', 'Xanh đậm': '#1d365b', 'Xanh rêu': '#64774e',
}

export function ColorDot({ name }: { name: string }) {
  const color = swatches[name]
  return color ? <span className="color-dot" aria-hidden="true" style={{ backgroundColor: color }} /> : null
}
