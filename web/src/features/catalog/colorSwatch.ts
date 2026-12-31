const colors = new Map([
  ['đen', '#1e2229'],
  ['đen carbon', '#343337'],
  ['đen ánh đồng', '#403832'],
  ['trắng', '#ffffff'],
  ['trắng kem', '#f0e7d5'],
  ['trắng ngà', '#f7f5e7'],
  ['kem', '#efe0bf'],
  ['be', '#cbb99b'],
  ['vàng cát', '#c4a362'],
  ['bạc', '#ccd2d9'],
  ['xám', '#858d99'],
  ['xám bạc', '#b1b6be'],
  ['xám đậm', '#57595e'],
  ['xám than', '#373c44'],
  ['xám xanh', '#596e78'],
  ['đỏ', '#cb303a'],
  ['đỏ đất', '#ae503c'],
  ['hồng', '#d7989c'],
  ['tím mận đậm', '#50384b'],
  ['xanh dương', '#2464c6'],
  ['xanh lam', '#1584ad'],
  ['xanh lá', '#288550'],
  ['xanh nhạt', '#93cced'],
  ['xanh đậm', '#1d365b'],
  ['xanh rêu', '#64774e'],
  ['xanh rêu nhạt', '#92ada1'],
  ['xanh bạc', '#b3cbd9'],
  ['xanh bạc hà', '#b3e3d8'],
  ['xanh cổ vịt', '#225962'],
  ['xanh da trời', '#72aedf'],
  ['xanh ngọc', '#39c6bf'],
])

export function colorSwatch(name: string) {
  const parts = name.normalize('NFC').trim().toLowerCase().split(/\s+phối\s+/)
  const first = colors.get(parts[0])
  if (parts.length === 1) return first
  const second = colors.get(parts[1])
  if (parts.length !== 2 || !first || !second) return undefined
  return `linear-gradient(135deg, ${first} 50%, ${second} 50%)`
}
