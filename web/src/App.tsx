import { useAuth } from './features/auth/useAuth'
import { LoginPage } from './features/auth/LoginPage'
import { ForgotPasswordPage } from './features/auth/ForgotPasswordPage'
import { ResetPasswordPage } from './features/auth/ResetPasswordPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { VerifyEmailPage } from './features/auth/VerifyEmailPage'
import { ChangePasswordCard } from './features/auth/ChangePasswordCard'
import { OAuthCallback } from './features/auth/OAuthCallback'
import { oauthResult } from './features/auth/oauth'
import { GuestOnlyRoute, RequireAuth, RequireAdmin } from './features/auth/RouteGuards'
import { useEffect, lazy, Suspense } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router'
import { useStoreMotion } from './components/storeMotion'
import { About } from './features/catalog/About'
import { Showroom } from './features/studio/Showroom'
import { Demo, useDemoState } from './demo'
import { Storefront, Catalog } from './features/catalog/Storefront'
import { Product } from './features/catalog/Product'
import { ShopLayout } from './features/catalog/ShopPanels'
import { ScreenIndex } from './ScreenIndex'
import { HealthPage } from './features/health/HealthPage'
import { Account, Profile, Favorites, Addresses } from './features/account/Account'
import { Cart, Checkout, Payment } from './features/orders/Shopping'
import { isDemoCart } from './features/cart/api'
import { ApiCart, CartCheckout } from './features/cart/Cart'
import { Orders, OrderDetail, Reviews } from './features/orders/Orders'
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
  const { user } = useAuth()
  const result = oauthResult(useLocation())
  if (result) return <OAuthCallback {...result} />
  // Sổ địa chỉ và đơn hàng mẫu còn nằm trong state React ngoài QueryClient.
  return <SessionRoutes key={user?.ma_nguoi_dung ?? 'guest'} />
}

function SessionRoutes() {
  const data = useDemoState()
  const { pathname } = useLocation()
  const { toast, notify } = data
  useStoreMotion(pathname)
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(''), 3000)
      return () => clearTimeout(timer)
    }
  }, [toast, notify])
  return (
  <Demo.Provider value={data}>
    <Suspense fallback={loading}>
      <Routes>
        <Route element={<ShopLayout />}>
          <Route index element={<Storefront />} />
          <Route path="/xe-3d/:slug?" element={<Showroom />} />
          <Route path="/gioi-thieu" element={<About />} />
          <Route path="/xe-dap" element={<Catalog />} />
          <Route path="/phu-kien" element={<Catalog accessories />} />
          <Route path="/san-pham/:slug" element={<Product key={pathname} />} />

          <Route path="/gio-hang" element={isDemoCart ? <Cart /> : <ApiCart />} />

          <Route element={<RequireAuth />}>
            <Route path="/tai-khoan" element={<Profile />} />
            <Route
              path="/doi-mat-khau"
              element={
                <Account title="Mật khẩu">
                  <ChangePasswordCard />
                </Account>
              }
            />
            <Route path="/tai-khoan/yeu-thich" element={<Favorites />} />
            <Route path="/tai-khoan/dia-chi" element={<Addresses />} />
            <Route path="/tai-khoan/danh-gia" element={<Reviews />} />
            <Route path="/tai-khoan/tu-van" element={<History />} />
            <Route path="/thanh-toan" element={isDemoCart ? <Checkout /> : <CartCheckout />} />
            <Route path="/ket-qua" element={<Payment />} />
            <Route path="/don-hang" element={<Orders />} />
            <Route path="/don-hang/:id" element={<OrderDetail />} />
            <Route path="/danh-gia/:id" element={<Reviews />} />
          </Route>

          <Route
            path="/tu-van"
            element={
              <main>
                <Chat />
              </main>
            }
          />
        </Route>

        <Route path="/dang-nhap" element={<LoginPage />} />
        <Route path="/admin/dang-nhap" element={<LoginPage />} />
        <Route element={<GuestOnlyRoute />}>
          <Route path="/dang-ky" element={<RegisterPage />} />
        </Route>
        <Route path="/xac-minh-email" element={<VerifyEmailPage />} />
        <Route path="/xac-thuc" element={<VerifyEmailPage />} />
        <Route path="/quen-mat-khau" element={<ForgotPasswordPage />} />
        <Route path="/dat-lai-mat-khau" element={<ResetPasswordPage />} />
        <Route path="/email/:slug?" element={<Mail />} />

        {/* DQ · Thanh toán Stripe */}
        <Route element={<RequireAuth />}>
          <Route path="/thanh-toan/stripe" element={<PaymentHub />} />
          <Route path="/orders/:ma/payment" element={<OrderPaymentPage />} />
          <Route path="/orders/:ma/payment-result" element={<PaymentResultPage />} />
        </Route>
        <Route path="/mock-stripe/:session" element={<MockStripePage />} />

        <Route element={<RequireAdmin />}>
          <Route path="/admin/payments" element={<AdminPaymentsPage />} />
          <Route path="/admin/payments/:id" element={<AdminPaymentDetailPage />} />
          <Route path="/admin/webhooks" element={<AdminWebhooksPage />} />
          <Route path="/admin/*" element={<Admin />} />
        </Route>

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