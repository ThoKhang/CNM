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
import { isDemoCart } from './features/cart/api'
import { ApiCart, CartCheckout } from './features/cart/Cart'
import { Orders, OrderDetail, Reviews } from './features/orders/Orders'
import { CustomerOrderDetail, CustomerOrders } from './features/orders/CustomerOrders'
import { Chat, History } from './features/support/Chat'
import { Mail } from './features/support/Mail'

const Admin = lazy(() => import('./features/admin/Admin'))

// DQ · Thanh toán Stripe: tách gói riêng để trang chủ không phải tải mã thanh toán.
const PaymentHub = lazy(() => import('./features/payment/PaymentHub').then(m => ({ default: m.PaymentHub })))
const OrderPaymentPage = lazy(() => import('./features/payment/OrderPaymentPage').then(m => ({ default: m.OrderPaymentPage })))
const PaymentResultPage = lazy(() => import('./features/payment/OrderPaymentPage').then(m => ({ default: m.PaymentResultPage })))
const MockStripePage = lazy(() => import('./features/payment/MockStripePage').then(m => ({ default: m.MockStripePage })))
const AdminPaymentsPage = lazy(() => import('./features/payment/AdminPaymentsPage').then(m => ({ default: m.AdminPaymentsPage })))
const AdminPaymentDetailPage = lazy(() => import('./features/payment/AdminPaymentDetailPage').then(m => ({ default: m.AdminPaymentDetailPage })))
const AdminWebhooksPage = lazy(() => import('./features/payment/AdminWebhooksPage').then(m => ({ default: m.AdminWebhooksPage })))

const loading = (
  <main className="status-page">
    <p role="status">Đang tải…</p>
  </main>
)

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
      <Suspense fallback={loading}>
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
            <Route path="/gio-hang" element={isDemoCart ? <Cart /> : <ApiCart />} />
            <Route path="/thanh-toan" element={isDemoCart ? <Checkout /> : <CartCheckout />} />
            <Route path="/ket-qua" element={<Payment />} />
            <Route path="/don-hang" element={isDemoCart ? <Orders /> : <CustomerOrders />} />
            <Route path="/don-hang/:id" element={isDemoCart ? <OrderDetail /> : <CustomerOrderDetail />} />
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

          {/* DQ · Thanh toán Stripe */}
          <Route path="/thanh-toan/stripe" element={<PaymentHub />} />
          <Route path="/orders/:ma/payment" element={<OrderPaymentPage />} />
          <Route path="/orders/:ma/payment-result" element={<PaymentResultPage />} />
          <Route path="/mock-stripe/:session" element={<MockStripePage />} />
          <Route path="/admin/payments" element={<AdminPaymentsPage />} />
          <Route path="/admin/payments/:id" element={<AdminPaymentDetailPage />} />
          <Route path="/admin/webhooks" element={<AdminWebhooksPage />} />

          <Route path="/admin/*" element={<Admin />} />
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
      </Suspense>
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </Demo.Provider>
  )
}
