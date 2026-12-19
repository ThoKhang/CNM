import { Link, Routes, Route } from 'react-router'
import { Storefront } from './features/catalog/Storefront'
import { HealthPage } from './features/health/HealthPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Storefront />} />
      <Route path="/kiem-tra" element={<HealthPage />} />
      <Route path="*" element={
        <main className="status-page">
          <h1>Không tìm thấy trang</h1>
          <Link to="/">Về trang chủ</Link>
        </main>
      } />
    </Routes>
  )
}
