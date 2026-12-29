import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createServer } from 'vite'
import { shopLoginLink } from '../src/features/auth/loginRedirect.ts'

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

  function render(session) {
    const app = h(AuthContext.Provider, { value: session }, h(ThemeProvider, null, h(App)))
    return renderToStaticMarkup(h(MemoryRouter, null, h(QueryClientProvider, { client }, app)))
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
  assert.doesNotMatch(guest, /Bình nước|binh-nuoc/)
  assert.match(guest, /\/san-pham\/xe-mau-di-hoc-01\?ma_bien_the=101/)
  assert.match(guest, /<footer class="store-footer"/)
  assert.doesNotMatch(guest, /class="bag-count"/)

  const user = { ma_nguoi_dung: '1', ho_ten: 'Khách thử', vai_tro: 'user' }
  const customer = render({ user, status: 'authenticated', isUser: true })
  assert.match(customer, /aria-label="Giỏ hàng, 3 sản phẩm"/)
  assert.match(customer, /class="bag-count">3<\/span>/)
  assert.match(customer, /Xe minh họa 3D/)
  assert.match(customer, /href="\/xe-dap\?thuong_hieu=aero"/)

  client.setQueryData(['store-home'], prev => ({
    ...prev,
    thuong_hieu: [
      { ma_thuong_hieu: '1', ten_thuong_hieu: 'Giant', duong_dan_tinh: 'giant', logo_url: null },
      { ma_thuong_hieu: '2', ten_thuong_hieu: 'Aero', duong_dan_tinh: 'aero', logo_url: null },
    ],
  }))
  const mixed = render({ user: null, status: 'guest', isUser: false })
  assert.match(mixed, /aria-label="Thương hiệu xe đạp"/)
  assert.match(mixed, /aria-label="Nhóm xe minh họa 3D"/)
  assert.match(mixed, /href="\/xe-dap\?thuong_hieu=giant"/)
  assert.match(mixed, /href="\/xe-dap\?thuong_hieu=aero"/)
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
  assert.match(html, /<legend>Thương hiệu<\/legend>/)
  assert.match(html, /<legend>Xe minh họa 3D<\/legend>/)
  assert.match(html, /aria-label="Bỏ lọc CamelBak"/)
  assert.match(html, /<input type="checkbox" checked=""\/><span>CamelBak<\/span>/)
  assert.match(html, /Chưa có sản phẩm phù hợp/)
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
