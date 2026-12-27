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
  const guest = render({ user: null, status: 'guest', isUser: false })
  assert.match(guest, /<header class="shop-header home-header"/)
  assert.match(guest, /<main class="home"/)
  assert.match(guest, /class="product-card"/)
  assert.match(guest, /<footer class="store-footer"/)
  assert.doesNotMatch(guest, /class="bag-count"/)

  const user = { ma_nguoi_dung: '1', ho_ten: 'Khách thử', vai_tro: 'user' }
  const customer = render({ user, status: 'authenticated', isUser: true })
  assert.match(customer, /aria-label="Giỏ hàng, 3 sản phẩm"/)
  assert.match(customer, /class="bag-count">3<\/span>/)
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
