import { Routes, Route, Navigate, useParams } from 'react-router'
import { AdminLayout, Heading } from './Layout'
import { Dashboard } from './AdminDashboard'
import { AdminProfile } from './Dashboard'
import { ProductImages } from './product-images/ProductImages'
import { Users } from './Manage'
import { Inventory } from './inventory/Inventory'
import { InventoryHistory } from './inventory/InventoryHistory'
import { Taxonomy } from './Taxonomy'
import { ProductEditor } from './products/ProductEditor'
import { Products } from './products/Products'
import { Variants } from './products/Variants'
import { Sales, Ratings, MailLog } from './Operations'
import { AdminOrders } from './AdminOrders'
import { isDemoCart } from '../cart/api'
import { StaffChatDemo } from '../support/StaffChatDemo'
import { AdminPaymentsPage } from '../payment/AdminPaymentsPage'
import { AdminPaymentDetailPage } from '../payment/AdminPaymentDetailPage'
import { AdminWebhooksPage } from '../payment/AdminWebhooksPage'
import { legacyAdminPaymentPath } from '../payment/status'

/** Lối vào cũ /admin/thanh-toan/:ma (dữ liệu mẫu) chuyển sang bảng giao dịch thật đã lọc theo mã. */
function LegacyPayment() {
  const { id } = useParams()
  return <Navigate replace to={legacyAdminPaymentPath(id)} />
}

export default function Admin() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="ho-so" element={<AdminProfile />} />
        <Route path="nguoi-dung" element={<Users />} />
        <Route path="nguoi-dung/them" element={<Users edit />} />
        <Route path="nguoi-dung/:id" element={<Users />} />
        <Route path="nguoi-dung/:id/sua" element={<Users edit />} />
        <Route path="danh-muc" element={<Taxonomy key="categories" />} />
        <Route path="thuong-hieu" element={<Taxonomy key="brands" brand />} />
        <Route path="san-pham" element={<Products />} />
        <Route path="san-pham/them" element={<ProductEditor />} />
        <Route path="san-pham/:id" element={<ProductEditor />} />
        <Route path="bien-the" element={<Variants />} />
        <Route path="hinh-anh" element={<ProductImages />} />
        <Route path="kho" element={<Inventory />} />
        <Route path="kho/lich-su" element={<InventoryHistory />} />
        <Route path="don-hang/:id?" element={isDemoCart ? <Sales /> : <AdminOrders />} />
        {/* DQ · A11: một nguồn dữ liệu duy nhất cho giao dịch và webhook Stripe. */}
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="payments/:id" element={<AdminPaymentDetailPage />} />
        <Route path="webhooks" element={<AdminWebhooksPage />} />
        <Route path="thanh-toan/webhook" element={<Navigate replace to="/admin/webhooks" />} />
        <Route path="thanh-toan/:id?" element={<LegacyPayment />} />
        <Route path="danh-gia" element={<Ratings />} />
        <Route
          path="tro-chuyen"
          element={
            <>
              <Heading>Trò chuyện với khách</Heading>
              <StaffChatDemo />
            </>
          }
        />
        <Route path="email" element={<MailLog />} />
        <Route path="*" element={<Navigate replace to="/admin" />} />
      </Route>
    </Routes>
  )
}
