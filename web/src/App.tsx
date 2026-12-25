import { useEffect, lazy, Suspense } from 'react'
import { Link, Route, Routes, useLocation, useMatch } from 'react-router'
import { StoreMotion } from './components/StoreMotion'
import { Demo, useDemoState } from './demo'
import { Storefront, Catalog } from './features/catalog/Storefront'
import { Product } from './features/catalog/Product'
import { ShopLayout } from './features/catalog/ShopPanels'
import { ScreenIndex } from './ScreenIndex'
import { HealthPage } from './features/health/HealthPage'
import { Auth, Profile, Favorites, Addresses } from './features/account/Account'
import { Cart, Checkout, Payment } from './features/orders/Shopping'
import { Orders, OrderDetail, Reviews } from './features/orders/Orders'
import { Chat, History } from './features/support/Chat'
import { Mail } from './features/support/Mail'

const Admin = lazy(() => import('./features/admin/Admin'))

export default function App() {
  const data = useDemoState()
  const { pathname } = useLocation()
  const admin = useMatch('/admin/*')
  const { toast, notify } = data
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast, notify])
  return (
    <Demo.Provider value={data}>
      {!admin && <StoreMotion />}
      <Routes>
        <Route element={<ShopLayout />}>
          <Route index element={<Storefront />} />
          <Route path="/xe-dap" element={<Catalog />} />
          <Route path="/phu-kien" element={<Catalog accessories />} />
          <Route path="/san-pham/:slug" element={<Product key={pathname} />} />

          <Route path="/tai-khoan" element={<Profile />} />
          <Route path="/tai-khoan/yeu-thich" element={<Favorites />} />
          <Route path="/tai-khoan/dia-chi" element={<Addresses />} />
          <Route path="/tai-khoan/danh-gia" element={<Reviews />} />
          <Route path="/tai-khoan/tu-van" element={<History />} />
          <Route path="/gio-hang" element={<Cart />} />
          <Route path="/thanh-toan" element={<Checkout />} />
          <Route path="/ket-qua" element={<Payment />} />
          <Route path="/don-hang" element={<Orders />} />
          <Route path="/don-hang/:id" element={<OrderDetail />} />
          <Route path="/danh-gia/:id" element={<Reviews />} />
          <Route
            path="/tu-van"
            element={
              <main>
                <Chat />
              </main>
            }
          />
        </Route>

        {[
          'dang-nhap',
          'dang-ky',
          'xac-thuc',
          'quen-mat-khau',
          'dat-lai-mat-khau',
          'doi-mat-khau',
          'admin/dang-nhap',
        ].map((s) => (
          <Route key={s} path={'/' + s} element={<Auth key={s} />} />
        ))}
        <Route path="/email/:slug?" element={<Mail />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<p role="status">Đang tải…</p>}>
              <Admin />
            </Suspense>
          }
        />
        <Route path="/giao-dien" element={<ScreenIndex />} />
        <Route path="/kiem-tra" element={<HealthPage />} />
        <Route
          path="*"
          element={
            <main className="status-page">
              <h1>Không tìm thấy trang</h1>
              <Link className="link" to="/">
                Về trang chủ
              </Link>
            </main>
          }
        />
      </Routes>
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </Demo.Provider>
  )
}
