import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer } from 'vite'
import { shopLoginLink } from '../src/features/auth/loginRedirect.ts'
import { bikeSpecs, homeSku } from '../src/features/catalog/bikeSpecs.ts'

test('Thẻ xe và bảng so sánh chọn cùng biến thể, xử lý màu ẩn và thông số thiếu', () => {
  const sku = { ma_bien_the: '10', trang_thai_ban: true, kich_thuoc_khung: 'M', kich_thuoc_banh: '27.5', so_luong_ton: 0 }
  const available = { ...sku, ma_bien_the: '11', so_luong_ton: 2 }
  const hidden = { ...available, ma_bien_the: '12', trang_thai_ban: false }
  const product = { bien_the: [hidden, sku, available], thong_so_ky_thuat: { 'Chất liệu': 'Nhôm' } }
  assert.equal(homeSku(product), available)
  assert.equal(homeSku(product, '12'), available)
  assert.equal(homeSku(product, '10'), sku)
  assert.equal(homeSku({ bien_the: [hidden] }), undefined)
  assert.equal(bikeSpecs(product, sku), 'Khung Nhôm · Bánh 27,5″')
  assert.equal(bikeSpecs({}, { kich_thuoc_banh: 'khong_ap_dung' }), '')
  assert.equal(bikeSpecs({}, { kich_thuoc_khung: '54', kich_thuoc_banh: '700C' }), 'Cỡ 54 · Bánh 700C')
})

test('Trang chủ hiển thị khung cửa hàng và chỉ hiện số lượng giỏ của khách đã đăng nhập', async t => {
  // Nạp cây TSX thật để phát hiện lỗi ghép giao diện ngay khi chạy npm test.
  const server = await createServer({
    configFile: false,
    envDir: false,
    appType: 'custom',
    define: { 'import.meta.env.VITE_CART_MODE': JSON.stringify('api') },
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: App } = await server.ssrLoadModule('/src/App.tsx')
  const { ThemeProvider } = await server.ssrLoadModule('/src/components/Theme.tsx')
  const { AuthContext } = await server.ssrLoadModule('/src/features/auth/useAuth.ts')
  const client = new QueryClient()
  t.after(() => client.clear())
  globalThis.window = { location: { origin: 'http://localhost:5173' } }
  t.after(() => { delete globalThis.window })

  function render(session, path = '/') {
    const app = h(AuthContext.Provider, { value: session }, h(ThemeProvider, null, h(App)))
    return renderToStaticMarkup(h(MemoryRouter, { initialEntries: [path] }, h(QueryClientProvider, { client }, app)))
  }

  client.setQueryData(['cart-summary'], { data: { tong_so_luong: 3 } })
  client.setQueryData(['store-home'], {
    banner: [{
      tieu_de: ['Đường trường', 'Khám phá'],
      anh: '/images/aero-dusk.webp', danh_muc: 'duong-truong', mo_hinh: 'aero-r1',
      nhan: 'Xe đạp đường trường', mo_ta_anh: 'Xe đạp trên đèo',
    }],
    danh_muc: [
      { ma_danh_muc: '2', ten_danh_muc: 'Đường trường', duong_dan_tinh: 'duong-truong' },
      { ma_danh_muc: '3', ten_danh_muc: 'Bình nước', duong_dan_tinh: 'binh-nuoc' },
    ],
    thuong_hieu: [], moi: [], ban_chay: [], theo_danh_muc: [],
    noi_bat: [{
      ma_san_pham: '11', ten_san_pham: 'Xe mẫu Đi Học 01', duong_dan_tinh: 'xe-mau-di-hoc-01',
      thuong_hieu: { ten_thuong_hieu: 'VELO7' },
      danh_muc: { ten_danh_muc: 'Đường phố', duong_dan_tinh: 'do-thi' }, hinh_anh: [],
      bien_the: [{
        ma_bien_the: '101', ma_sku: 'DH01-DEN-M-275', gia_ban: 6400000,
        so_luong_ton: 1, trang_thai_ban: true, hinh_anh: [],
      }],
    }],
  })
  const guest = render({ user: null, status: 'guest', isUser: false })
  assert.match(guest, /<header class="shop-header home-header"/)
  assert.match(guest, /<main class="home"/)
  assert.match(guest, /<a class="cta" href="\/xe-dap\?danh_muc=duong-truong"/)
  assert.match(guest, /href="\/xe-3d\/aero-r1"/)
  assert.match(guest, /class="product-card"/)
  assert.match(guest, /Khám phá dòng xe/)
  assert.match(guest, /class="ride-scene"/)
  assert.match(guest, /href="\/xe-dap\?danh_muc=duong-truong"[^>]*>Xem xe đường trường/)
  assert.doesNotMatch(guest, /aria-label="Chọn dòng xe"|aria-label="Dòng xe tiếp theo"/)
  assert.match(guest, /aria-label="So sánh Xe mẫu Đi Học 01"/)
  assert.doesNotMatch(guest, /class="cover-price"|class="slide-toggle"/)
  assert.doesNotMatch(guest, /Bình nước|binh-nuoc/)
  assert.match(guest, /\/san-pham\/xe-mau-di-hoc-01\?ma_bien_the=101/)
  assert.match(guest, /<footer class="store-footer"/)
  assert.doesNotMatch(guest, /class="bag-count"/)
  assert.match(guest, /class="chat-launcher"/)
  for (const path of ['/xe-dap', '/phu-kien', '/gioi-thieu', '/dang-nhap']) {
    const html = render({ user: null, status: 'guest', isUser: false }, path)
    assert.equal(html.match(/class="chat-launcher"/g)?.length, 1, path)
  }
  const chat = render({ user: null, status: 'guest', isUser: false }, '/tu-van/?phien=moi')
  assert.doesNotMatch(chat, /class="chat-launcher"/)
  assert.match(chat, /class="consult-cover"/)

  const user = { ma_nguoi_dung: '1', ho_ten: 'Khách thử', vai_tro: 'user' }
  const customer = render({ user, status: 'authenticated', isUser: true })
  assert.match(customer, /aria-label="Giỏ hàng, 3 sản phẩm"/)
  assert.match(customer, /class="bag-count">3<\/span>/)
  assert.match(customer, /Xe minh họa 3D/)
  assert.match(customer, /href="\/xe-dap\?thuong_hieu=aero"/)

  client.setQueryData(['store-home'], prev => ({
    ...prev,
    danh_muc: [...prev.danh_muc, { ma_danh_muc: '4', ten_danh_muc: 'Địa hình', duong_dan_tinh: 'dia-hinh' }],
    thuong_hieu: [
      { ma_thuong_hieu: '1', ten_thuong_hieu: 'Giant', duong_dan_tinh: 'giant', logo_url: null },
      { ma_thuong_hieu: '2', ten_thuong_hieu: 'Aero', duong_dan_tinh: 'aero', logo_url: null },
    ],
  }))
  const mixed = render({ user: null, status: 'guest', isUser: false })
  assert.match(mixed, /aria-label="Chọn dòng xe"/)
  assert.match(mixed, /aria-label="Dòng xe trước"/)
  assert.match(mixed, /aria-label="Dòng xe tiếp theo"/)
  assert.match(mixed, /data-bike="duong-truong" class="is-current"/)
  assert.match(mixed, /data-bike="dia-hinh" src="\/images\/xe1.jpg"/)
  assert.match(mixed, /aria-pressed="false"><img src="\/images\/trail.jpg"/)
  assert.doesNotMatch(mixed, /binh-nuoc/)
  assert.match(mixed, /aria-label="Thương hiệu xe đạp"/)
  assert.match(mixed, /aria-label="Nhóm xe minh họa 3D"/)
  assert.match(mixed, /href="\/xe-dap\?thuong_hieu=giant"/)
  assert.match(mixed, /href="\/xe-dap\?thuong_hieu=aero"/)
  assert.match(mixed, /src="\/brands\/giant.svg"/)

  client.setQueryData(['store-home'], prev => ({
    ...prev,
    thuong_hieu: [{ ...prev.thuong_hieu[0], logo_url: '/custom-giant.svg' }],
    noi_bat: [{
      ...prev.noi_bat[0], duong_dan_tinh: 'aero-r1', ten_san_pham: 'Aero R1 Carbon',
      bien_the: [
        { ...prev.noi_bat[0].bien_the[0], ma_bien_the: '11', gia_ban: 100, so_luong_ton: 0 },
        { ...prev.noi_bat[0].bien_the[0], ma_bien_the: '12', gia_ban: 200, trang_thai_ban: false },
        { ...prev.noi_bat[0].bien_the[0], ma_bien_the: '13', gia_ban: 30000000 },
        { ...prev.noi_bat[0].bien_the[0], ma_bien_the: '14', gia_ban: 26000000 },
      ],
    }],
  }))
  const withPrices = render({ user: null, status: 'guest', isUser: false })
  assert.match(withPrices, /src="\/custom-giant.svg"/)
  assert.match(withPrices, /class="cover-price"[^>]+href="\/san-pham\/aero-r1\?ma_bien_the=14"/)
  assert.match(withPrices, /Từ 26\.000\.000/)
})

test('Trang cửa hàng tách nhóm thương hiệu, giữ thương hiệu đang chọn và xử lý khi chưa có sản phẩm', async t => {
  const server = await createServer({
    configFile: false,
    envDir: false,
    appType: 'custom',
    define: { 'import.meta.env.VITE_CART_MODE': JSON.stringify('api') },
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { default: App } = await server.ssrLoadModule('/src/App.tsx')
  const { ThemeProvider } = await server.ssrLoadModule('/src/components/Theme.tsx')
  const { AuthContext } = await server.ssrLoadModule('/src/features/auth/useAuth.ts')
  const client = new QueryClient()
  t.after(() => client.clear())
  globalThis.window = { location: { origin: 'http://localhost:5173' } }
  t.after(() => { delete globalThis.window })

  client.setQueryData(['catalog-categories'], [
    { ma_danh_muc: '1', ma_danh_muc_cha: null, ten_danh_muc: 'Xe đạp', duong_dan_tinh: 'xe-dap' },
  ])
  client.setQueryData(['catalog-brands'], [
    { ma_thuong_hieu: '1', ten_thuong_hieu: 'Giant', duong_dan_tinh: 'giant' },
    { ma_thuong_hieu: '2', ten_thuong_hieu: 'CamelBak', duong_dan_tinh: 'camelbak' },
    { ma_thuong_hieu: '3', ten_thuong_hieu: 'Aero', duong_dan_tinh: 'aero' },
  ])
  client.setQueryData(['catalog', 'danh_muc%5B%5D=xe-dap&thuong_hieu%5B%5D=camelbak'], {
    data: [],
    meta: { page: 1, total: 0, last_page: 1, bo_loc: { mau: [], khung: [], banh: [], ma_thuong_hieu: ['1', '3'] } },
  })

  const html = renderToStaticMarkup(
    h(MemoryRouter, { initialEntries: ['/xe-dap?thuong_hieu=camelbak'] },
      h(QueryClientProvider, { client },
        h(AuthContext.Provider, { value: { user: null, status: 'guest', isUser: false } },
          h(ThemeProvider, null, h(App))))),
  )
  assert.match(html, /<summary>Thương hiệu/)
  assert.match(html, /<summary>Xe minh họa 3D/)
  assert.match(html, /aria-label="Bỏ lọc CamelBak"/)
  assert.match(html, /aria-pressed="true">CamelBak/)
  assert.match(html, /role="switch" aria-checked="false"/)
  assert.match(html, /Chưa có sản phẩm phù hợp/)
})

test('Phân trang ẩn khi chỉ có một trang, chặn hai đầu và thu gọn danh sách dài', async t => {
  const server = await createServer({
    configFile: false, envDir: false, appType: 'custom',
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, hmr: false, watch: null },
  })
  t.after(() => server.close())
  const { CatalogPagination } = await server.ssrLoadModule('/src/features/catalog/CatalogControls.tsx')
  const render = (page, lastPage) => renderToStaticMarkup(h(CatalogPagination, { page, lastPage, go() {} }))
  assert.equal(render(1, 1), '')
  const first = render(1, 3)
  assert.match(first, /aria-label="Trang trước" disabled/)
  assert.match(first, /aria-label="Trang 1" aria-current="page"/)
  assert.doesNotMatch(first, /aria-label="Trang sau" disabled/)
  const last = render(3, 3)
  assert.match(last, /aria-label="Trang sau" disabled/)
  assert.doesNotMatch(last, /aria-label="Trang trước" disabled/)
  const middle = render(36, 80)
  assert.deepEqual([...middle.matchAll(/aria-label="Trang (\d+)"/g)].map(m => m[1]), ['1', '35', '36', '37', '80'])
  assert.equal(middle.match(/…/g)?.length, 2)
})

test('Đăng nhập từ cửa hàng giữ đúng biến thể hoặc giỏ hàng đang xem', () => {
  for (const path of ['/san-pham/aero-r1?khung=54', '/gio-hang']) {
    const url = new URL(path, 'http://localhost:5173')
    const { to, state } = shopLoginLink(url)
    assert.equal(new URL(to, url).searchParams.get('returnTo'), path)
    assert.equal(state.from, path)
  }
  assert.deepEqual(shopLoginLink({ pathname: '/', search: '' }), { to: '/dang-nhap' })
})
