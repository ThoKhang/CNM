import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MutationObserver, QueryClient } from '@tanstack/react-query'
import axios, { AxiosError } from 'axios'
import { runnerImport } from 'vite'

const root = '/api/v1/admin/products'
const id = '18446744073709551615'
const sku = '9007199254740993'
const product = { ma_san_pham: id, gia_co_ban: 0 }
const variant = { ma_san_pham: id, ma_bien_the: sku, so_luong_ton: 3 }
const cookie = '/sanctum/csrf-cookie'

// Gắn adapter trước khi client chung được khởi tạo để kiểm tra cả interceptor và JSON đã gửi.
let respond
const original = axios.defaults.adapter
axios.defaults.adapter = config => respond(config)
const load = name => runnerImport('./src/features/admin/products/' + name + '.ts', { configFile: false })
const { module: api } = await load('api')
const { module: { productKeys, productQueries, productMutations } } = await load('queries')
axios.defaults.adapter = original

test('A06 gộp gợi ý từ trang đã tải, kết quả mới và sản phẩm hiện tại theo từng mã', async () => {
  const { module: { productOptions } } = await load('productSupport')
  const client = new QueryClient()
  const item = (category, brand, name) => ({
    ma_danh_muc: category, danh_muc: { ten_danh_muc: name },
    ma_thuong_hieu: brand, thuong_hieu: { ten_thuong_hieu: name },
  })
  assert.equal(productOptions(client).categories.size, 0)
  client.setQueryData(productQueries.list({ page: 2 }).queryKey, { data: [
    item('1', '2', 'Cũ'), item('3', '4', 'Đã tải'),
  ] })
  const choices = { data: [item('1', '5', 'Mới'), item('6', '5', 'Mới')] }
  const { categories, brands } = productOptions(client, choices, item('7', '8', 'Đang sửa'))
  assert.deepEqual([...categories], [['1', 'Mới'], ['3', 'Đã tải'], ['6', 'Mới'], ['7', 'Đang sửa']])
  assert.deepEqual([...brands], [['2', 'Cũ'], ['4', 'Đã tải'], ['5', 'Mới'], ['8', 'Đang sửa']])
  client.clear()
})

function simulate(status, data) {
  const calls = []
  respond = async config => {
    const url = new URL(axios.getUri(config))
    calls.push({ path: url.pathname, method: config.method, params: Object.fromEntries(url.searchParams),
      body: config.data && JSON.parse(config.data) })
    const response = { config, status, data, headers: {} }
    if (config.url === cookie) return { ...response, status: 204, data: '' }
    if (status >= 400) throw new AxiosError('HTTP error', undefined, config, null, response)
    return response
  }
  return calls
}

test('Danh sách giữ meta, lọc 0/1 và không gửi tham số ngoài hợp đồng', async () => {
  const page = { data: [product], meta: { page: 2, per_page: 50, total: 51, last_page: 2 } }
  const calls = simulate(200, page)
  const filters = { q: 'xe đỏ', ma_danh_muc: id, ma_thuong_hieu: sku, trang_thai_ban: false,
    noi_bat: true, page: 2, per_page: 50, sort: 'gia_tang', extra: 1 }
  assert.deepEqual(await api.listProducts(filters), page)
  assert.deepEqual(calls[0].params, { q: 'xe đỏ', ma_danh_muc: id, ma_thuong_hieu: sku,
    trang_thai_ban: '0', noi_bat: '1', page: '2', per_page: '50', sort: 'gia_tang' })
  await api.listVariants(id, filters)
  assert.equal(calls[1].path, root + '/' + id + '/variants')
  assert.deepEqual(calls[1].params, { page: '2', per_page: '50' })
  await api.listProducts({ noi_bat: 0 })
  assert.deepEqual(calls[2].params, { page: '1', per_page: '12', noi_bat: '0' })
  for (const invalid of [{ page: 0 }, { per_page: 51 }, { sort: 'unknown' }]) {
    await assert.rejects(api.listProducts(invalid), RangeError)
  }
  assert.equal(calls.length, 3)
})

test('A07 giữ riêng cache danh sách theo trang, sản phẩm cha và chi tiết theo mã biến thể', async () => {
  const client = new QueryClient()
  try {
    const first = productQueries.variants(id, { page: 1, per_page: 12 })
    const next = productQueries.variants(id, { page: 2, per_page: 12 })
    const other = productQueries.variants('2', { page: 1, per_page: 12 })
    const result = { data: [variant], meta: { page: 1, per_page: 12, last_page: 2, total: 13 } }
    const calls = simulate(200, result)
    assert.deepEqual(await client.fetchQuery(first), result)
    assert.equal(client.getQueryData(next.queryKey), undefined)
    assert.equal(client.getQueryData(other.queryKey), undefined)
    assert.equal(calls.length, 1)
    assert.equal(calls[0].path, root + '/' + id + '/variants')
    const detail = simulate(200, { data: variant })
    assert.deepEqual(await client.fetchQuery(productQueries.variant(id, sku)), variant)
    assert.equal(detail[0].path, root + '/' + id + '/variants/' + sku)
    assert.equal(client.getQueryData(productQueries.variant('2', sku).queryKey), undefined)
    assert.equal(client.getQueryData(productQueries.variant(id, '3').queryKey), undefined)
  } finally {
    client.clear()
  }
})

test('Chi tiết giữ ID BIGINT dạng chuỗi và đúng sản phẩm cha', async () => {
  const calls = simulate(200, { data: product })
  assert.deepEqual(await api.getProduct(id), product)
  assert.equal(calls[0].path, root + '/' + id)
  const variants = simulate(200, { data: variant })
  assert.deepEqual(await api.getVariant(id, sku), variant)
  assert.equal(variants[0].path, root + '/' + id + '/variants/' + sku)
})

test('Ghi sản phẩm giữ false, 0, null, object rỗng và chỉ PATCH trường đã gửi', async () => {
  const calls = simulate(201, { data: product })
  const body = { ten_san_pham: 'Xe', duong_dan_tinh: 'xe', ma_danh_muc: id, ma_thuong_hieu: sku,
    gia_co_ban: 0, noi_bat: false, thong_so_ky_thuat: {} }
  assert.deepEqual(await api.createProduct({ ...body, ...product, gia_ban: 3, ngay_tao: 'x' }), product)
  assert.deepEqual(calls[1].body, body)
  const patch = { mo_ta_chi_tiet: null, trang_thai_ban: false }
  await api.updateProduct(id, patch)
  assert.deepEqual(calls[3].body, patch)
  assert.deepEqual(calls.map(c => c.method), ['get', 'post', 'get', 'patch'])
  assert.equal(calls[0].path, cookie)
})

test('Ghi biến thể không gửi ID, tồn hay trường nội bộ', async () => {
  const calls = simulate(201, { data: variant })
  const body = { ma_sku: 'DH-1', mau_sac: 'Đen', gia_ban: 0, kich_thuoc_banh: '27.5' }
  assert.deepEqual(await api.createVariant(id, { ...variant, ...body }), variant)
  assert.deepEqual(calls[1].body, body)
  const patch = { kich_thuoc_khung: null, trang_thai_ban: false }
  await api.updateVariant(id, sku, { ...variant, ...patch, product_id: '2' })
  assert.deepEqual(calls[3].body, patch)
  assert.equal(calls[3].path, root + '/' + id + '/variants/' + sku)
})

test('204 trả void, xóa cache đúng ID và đánh dấu tải lại danh sách cùng sản phẩm cha', async () => {
  const calls = simulate(204, '')
  const client = new QueryClient()
  const actions = productMutations(client)
  const list = productQueries.list({ noi_bat: false }).queryKey
  const detail = productKeys.detail(id)
  const other = productKeys.variant('2', sku)
  const child = productKeys.variant(id, sku)
  const variants = productQueries.variants(id, { page: 2 }).queryKey
  for (const key of [list, detail, child, variants, other]) client.setQueryData(key, {})
  assert.equal(await new MutationObserver(client, actions.deleteVariant).mutate({ productId: id, id: sku }), undefined)
  assert.equal(client.getQueryData(child), undefined)
  for (const key of [list, detail, variants]) assert.equal(client.getQueryState(key).isInvalidated, true)
  assert.equal(client.getQueryState(other).isInvalidated, false)
  assert.equal(await new MutationObserver(client, actions.remove).mutate(id), undefined)
  assert.equal(client.getQueryData(detail), undefined)
  assert.equal(client.getQueryData(variants), undefined)
  assert.deepEqual(calls.map(c => c.path), [cookie, root + '/' + id + '/variants/' + sku, cookie, root + '/' + id])
  client.clear()
})

test('Giữ lỗi API, không gửi lại thao tác ghi sau 419', async () => {
  const client = new QueryClient()
  const action = productMutations(client).updateVariant
  const errors = { ma_sku: ['Mã SKU đã được sử dụng.'] }
  for (const status of [401, 403, 404, 409, 419, 422, 500]) {
    const calls = simulate(status, { code: 'ERROR', errors, request_id: 'test' })
    await assert.rejects(new MutationObserver(client, action).mutate({ productId: id, id: sku, body: { ma_sku: 'DH' } }),
      { name: 'ApiError', status, code: 'ERROR', errors, requestId: 'test' })
    assert.deepEqual(calls.map(c => c.method), ['get', 'patch'])
  }
  respond = async config => { throw new AxiosError('offline', 'ERR_NETWORK', config) }
  await assert.rejects(api.listProducts(), { name: 'ApiError', status: 0 })
  client.clear()
})
