import assert from 'node:assert/strict'
import test from 'node:test'
import { addImages, uploadBody } from '../src/features/admin/product-images/upload.ts'
import { imageChanged, imagePatch, parseImageOrder, imageUrl, variantLabel } from '../src/features/admin/product-images/imageSupport.ts'

const origin = 'https://api.example.test'

test('A08 phân biệt ảnh tĩnh và ảnh từ kho backend', () => {
  assert.equal(imageUrl('/images/a.jpg', origin), '/images/a.jpg')
  for (const path of ['/catalog/a.jpg', '/storage/products/a.jpg']) {
    assert.equal(imageUrl(path, origin), origin + path)
    assert.equal(imageUrl(origin + path, origin), origin + path)
  }
})

test('A08 bỏ qua ảnh thiếu, đường dẫn nội bộ và giao thức không hợp lệ', () => {
  for (const path of [null, '', '/var/private/a.jpg', 'file:///images/a.jpg', '/images/../a', 'javascript:void(0)'])
    assert.equal(imageUrl(path, origin), null)
})

test('A08 chỉ ghi kích thước áp dụng cho SKU', () => {
  const item = { ma_sku: 'GDF2-A-M', mau_sac: 'Đen', kich_thuoc_khung: 'M', kich_thuoc_banh: 'khong_ap_dung' }
  assert.equal(variantLabel(item), 'GDF2-A-M – Đen – M')
  assert.equal(variantLabel({ ...item, kich_thuoc_khung: 'khong_ap_dung', kich_thuoc_banh: '700C' }),
    'GDF2-A-M – Đen – Bánh 700C')
})
test('A08-01 gửi đúng thứ tự các tệp cùng tên, chỉ thêm mã SKU khi có', async () => {
  const files = [1, 2].map(n => new File([String(n)], 'xe.jpg', { type: 'image/jpeg' }))
  for (const sku of ['', '18446744073709551615']) {
    const form = uploadBody(files, sku)
    assert.deepEqual([...form.keys()], ['hinh_anh[]', 'hinh_anh[]', ...(sku ? ['ma_bien_the'] : [])])
    assert.equal(form.get('ma_bien_the'), sku || null)
    assert.deepEqual(await Promise.all(form.getAll('hinh_anh[]').map(file => file.text())), ['1', '2'])
  }
})

test('A08-01 từ chối tệp rỗng, sai loại, ảnh hỏng và nội dung giả mạo', async () => {
  const files = ['a.gif', 'b.svg', 'c.pdf', 'd.jpg', 'e.png', 'f.webp'].map(name => new File(['abc'], name))
  files.push(new File([], 'empty.jpeg'), new File(['abc'], 'wrong.png', { type: 'image/gif' }))
  const result = await addImages([], files)
  assert.equal(result.files.length, 0)
  assert.equal(result.errors.length, files.length)
  files.forEach((file, i) => assert.ok(result.errors[i].startsWith(file.name)))
})

test('A08-01 giữ nguyên lựa chọn cũ nếu chọn bổ sung vượt 10 tệp', async () => {
  const selected = [new File(['abc'], 'a.jpg')]
  const result = await addImages(selected, Array(10).fill(selected[0]))
  assert.deepEqual(result.files, selected)
  assert.match(result.errors[0], /tối đa 10 ảnh/)
})

const common = { ma_bien_the: null, la_anh_chinh: false, thu_tu_hien_thi: 3, duong_dan_anh: '/images/a.jpg' }
const id = '18446744073709551615'
const primary = { ...common, ma_bien_the: id, la_anh_chinh: true }

test('A08 bỏ qua trường không đổi và chỉ gửi null khi gỡ SKU', () => {
  assert.deepEqual(imagePatch(common, '', 'auto'), {})
  assert.deepEqual(imagePatch(primary, id, 'primary'), {})
  assert.deepEqual(imagePatch(common, id, 'auto'), { ma_bien_the: id })
  assert.deepEqual(imagePatch(primary, '', 'auto'), { ma_bien_the: null })
  assert.deepEqual(imagePatch(primary, '115', 'auto'), { ma_bien_the: '115' })
})

test('A08 dùng boolean JSON cho ảnh chính, kể cả khi chuyển phạm vi và yêu cầu thay ảnh chính', () => {
  assert.deepEqual(imagePatch(common, '', 'primary'), { la_anh_chinh: true })
  assert.deepEqual(imagePatch(primary, id, 'secondary'), { la_anh_chinh: false })
  assert.deepEqual(imagePatch(common, id, 'primary'), { ma_bien_the: id, la_anh_chinh: true })
  assert.deepEqual(imagePatch(primary, '', 'primary'), { ma_bien_the: null, la_anh_chinh: true })
})

test('A08 phát hiện thay đổi của quản trị viên khác trước khi ghi', () => {
  assert.equal(imageChanged(common, { ...common }), false)
  for (const change of [{ ma_bien_the: id }, { la_anh_chinh: true }, { thu_tu_hien_thi: 1 }, { duong_dan_anh: null }])
    assert.equal(imageChanged(common, { ...common, ...change }), true)
})

test('A08-05 chỉ nhận số nguyên thập phân từ 0 đến 2147483647', () => {
  for (const input of ['', ' ', '-1', '+2', '1.0', '1.5', 'NaN', 'Infinity', '1e3', '0x10', 'abc', '2147483648'])
    assert.equal(parseImageOrder(input), null, input)
  for (const input of ['0', '00', '2', '2147483647']) assert.equal(parseImageOrder(input), Number(input))
})

test('A08-05 chỉ gửi số thứ tự đã thay đổi, giữ nguyên ảnh chính và SKU', () => {
  assert.deepEqual(imagePatch(primary, id, 'auto', 3), {})
  assert.deepEqual(imagePatch(primary, id, 'auto', 0), { thu_tu_hien_thi: 0 })
  assert.deepEqual(imagePatch(common, '', 'auto', 2147483647), { thu_tu_hien_thi: 2147483647 })
})
