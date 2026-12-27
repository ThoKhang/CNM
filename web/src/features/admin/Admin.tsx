import { Routes, Route, Navigate } from 'react-router'
import { AdminLayout, Heading } from './Layout'
import { Dashboard } from './AdminDashboard'
import { AdminProfile } from './Dashboard'
import { Users, DemoProductPage, Stock } from './Manage'
import { Taxonomy } from './Taxonomy'
import { ProductEditor } from './products/ProductEditor'
import { Products } from './products/Products'
import { Sales, Transactions, Webhooks, Ratings, MailLog } from './Operations'
import { Chat } from '../support/Chat'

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
        <Route path="bien-the" element={<DemoProductPage mode="variants" />} />
        <Route path="hinh-anh" element={<DemoProductPage mode="images" />} />
        <Route path="kho" element={<Stock />} />
        <Route path="kho/lich-su" element={<Stock history />} />
        <Route path="don-hang/:id?" element={<Sales />} />
        <Route path="thanh-toan/:id?" element={<Transactions />} />
        <Route path="thanh-toan/webhook" element={<Webhooks />} />
        <Route path="danh-gia" element={<Ratings />} />
        <Route
          path="tro-chuyen"
          element={
            <>
              <Heading>Trò chuyện với khách</Heading>
              <Chat staff />
            </>
          }
        />
        <Route path="email" element={<MailLog />} />
        <Route path="*" element={<Navigate replace to="/admin" />} />
      </Route>
    </Routes>
  )
}
