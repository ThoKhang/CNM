import { useState } from 'react'
import { useAuth } from './features/auth/useAuth'
import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { Logo, SearchBox, Empty } from './components/UI'
import { normalize } from './features/catalog/sample'
import { isDemoCart } from './features/cart/api'

type Screen = [code: string, title: string, url: string]
const sections: { name: string; screens: Screen[] }[] = [
  {
    name: 'Khách hàng',
    screens: [
      ['K04', 'Trang chủ', '/'],
      ['K05', 'Danh sách & lọc xe', '/xe-dap'],
      ['K06', 'Chi tiết · Chọn cấu hình', '/san-pham/di-hoc-01'],
      ['K01b', 'Tạo tài khoản', '/dang-ky'],
      ['3D', 'Trải nghiệm xe 3D', '/xe-3d'],
      ['V07', 'Về VELO7', '/gioi-thieu'],
      ['K01', 'Đăng nhập', '/dang-nhap'],
      ['K01c', 'Xác minh email', '/xac-minh-email'],
      ['K01-08', 'Quên mật khẩu', '/quen-mat-khau'],
      ['K01-09', 'Đặt lại mật khẩu', '/dat-lai-mat-khau'],
      ['K01f', 'Đổi mật khẩu', '/doi-mat-khau'],
      ['K02', 'Hồ sơ cá nhân', '/tai-khoan'],
      ['K03', 'Địa chỉ giao hàng', '/tai-khoan/dia-chi'],
      ['K03b', 'Thêm địa chỉ', '/tai-khoan/dia-chi?them=1'],
      ['K07', 'Giỏ hàng', '/gio-hang'],
      ['K08', isDemoCart ? 'Xác nhận đơn hàng' : 'Kiểm tra đơn hàng', '/thanh-toan'],
      ['K09', 'Thanh toán thành công', '/ket-qua'],
      ['K09s', 'Thanh toán đơn qua Stripe', '/thanh-toan/stripe'],
      ['K10', 'Đơn hàng của tôi', '/don-hang'],
      ...(isDemoCart ? ([['K10b', 'Chi tiết đơn hàng', '/don-hang/XD-20261226-0001']] satisfies Screen[]) : []),
      ['K11c', 'Viết đánh giá', '/danh-gia/XD-20261212-0008'],
      ['K11b', 'Đánh giá của tôi', '/tai-khoan/danh-gia'],
      ['K12', 'Tư vấn chọn xe', '/tu-van'],
      ['K12b', 'Lịch sử tư vấn', '/tai-khoan/tu-van'],
    ],
  },
  {
    name: 'Quản trị',
    screens: [
      ['A01', 'Đăng nhập quản trị', '/admin/dang-nhap'],
      ['A01b', 'Hồ sơ quản trị', '/admin/ho-so'],
      ['A02', 'Tổng quan', '/admin'],
      ['A03', 'Người dùng', '/admin/nguoi-dung'],
      ['A03b', 'Chi tiết người dùng', '/admin/nguoi-dung/0'],
      ['A03c', 'Thông tin người dùng', '/admin/nguoi-dung/0/sua'],
      ['A04', 'Danh mục sản phẩm', '/admin/danh-muc'],
      ['A05', 'Thương hiệu', '/admin/thuong-hieu'],
      ['A06', 'Sản phẩm', '/admin/san-pham'],
      ['A06b', 'Chọn sản phẩm để chỉnh sửa', '/admin/san-pham'],
      ['A07', 'Biến thể sản phẩm', '/admin/bien-the'],
      ['A08', 'Đi Học 01 / Thư viện ảnh', '/admin/hinh-anh'],
      ['A09', 'Kho hàng', '/admin/kho'],
      ['A09b', 'Lịch sử biến động kho', '/admin/kho/lich-su'],
      ['A10', 'Đơn hàng', '/admin/don-hang'],
      ['A10b', 'Chi tiết đơn hàng', '/admin/don-hang/XD-20261226-0001'],
      ['A11', 'Giao dịch Stripe', '/admin/payments'],
      ['A11b', 'Giao dịch của một đơn', '/admin/payments?q=XD-20261226-0001'],
      ['A11c', 'Webhook Stripe', '/admin/webhooks'],
      ['A12', 'Đánh giá sản phẩm', '/admin/danh-gia'],
      ['A13', 'Trò chuyện với khách', '/admin/tro-chuyen'],
      ['A14', 'Lịch sử gửi email', '/admin/email'],
    ],
  },
  {
    name: 'Email',
    screens: [
      ['H01', 'Xác thực tài khoản', '/email/xac-thuc'],
      ['H01b', 'Đặt lại mật khẩu', '/email/dat-lai'],
      ['H01c', 'Thanh toán thành công', '/email/thanh-toan'],
      ['H01d', 'Đơn hàng đã xác nhận', '/email/xac-nhan'],
      ['H01e', 'Xe đang trên đường', '/email/dang-giao'],
      ['H01f', 'Đã giao hàng', '/email/da-giao'],
      ['H01g', 'Đơn hàng đã hủy', '/email/da-huy'],
      ['H01h', 'Hoàn tiền thành công', '/email/hoan-tien'],
    ],
  },
  {
    name: 'Trạng thái bổ sung',
    screens: [
      ['K05t', 'Địa hình', '/xe-dap?danh_muc=dia-hinh'],
      ['K05u', 'Đường phố', '/xe-dap?danh_muc=do-thi'],
      ['K05r', 'Đường trường', '/xe-dap?danh_muc=duong-truong'],
      ['K05b', 'Không có kết quả', '/xe-dap?danh_muc=do-thi&gia=2000000'],
      ['K05f', 'Khung M · Dưới 6,5 triệu', '/xe-dap?danh_muc=do-thi&gia=6500000&khung=M'],
      ['K06b', 'Cấu hình hết hàng', '/san-pham/di-hoc-01?khung=L'],
      ['K06c', 'Phụ kiện · Mũ bảo hiểm', '/san-pham/mu-v1'],
      ['K06d', 'Phóng to ảnh', '/san-pham/di-hoc-01?zoom=1'],
      ['K06m', 'Đã chọn khung M', '/san-pham/di-hoc-01?khung=M'],
      ['K06p0', 'Aero R1 Carbon', '/san-pham/aero-r1'],
      ['K06p1', 'Ridge X3 Trail', '/san-pham/ridge-x3'],
      ['K06p2', 'City S1 Classic', '/san-pham/city-s1'],
      ['K06p3', 'Terra G2 Gravel', '/san-pham/terra-g2'],
      ...(isDemoCart ? ([['K07b', 'Giỏ hàng · Giá thay đổi', '/gio-hang?doi-gia=1']] satisfies Screen[]) : []),
      ['K09b', 'Đang kiểm tra thanh toán', '/ket-qua?tt=cho'],
      ['K09c', 'Thanh toán thất bại', '/ket-qua?tt=loi'],
      ['K09d', 'Phiên thanh toán đã hết hạn', '/ket-qua?tt=het'],
      ['K09e', 'Hoàn tiền cho đơn hàng', '/ket-qua?tt=hoan'],
      ['K09f', 'Hoàn tiền thành công', '/ket-qua?tt=xong'],
      ...(isDemoCart ? ([['K10c', 'Xác nhận hủy đơn', '/don-hang/XD-20261226-0001?huy=1']] satisfies Screen[]) : []),
      ['K12n', 'Tư vấn mới', '/tu-van?phien=moi'],
      ['K12c', 'Lịch sử tư vấn của khách', '/tu-van?lich-su=1'],
      ['A10c', 'Hủy đơn và trả kho', '/admin/don-hang/XD-20261226-0001?huy=1'],
      ['A10d', 'Đã xác nhận', '/admin/don-hang/XD-20261226-0001?buoc=1'],
      ['A10e', 'Đang giao hàng', '/admin/don-hang/XD-20261226-0001?buoc=2'],
      ['A10f', 'Đã giao hàng', '/admin/don-hang/XD-20261226-0001?buoc=3'],
      ['A11d', 'Giao dịch có thể hoàn', '/admin/payments?trang_thai_thanh_toan=da_thanh_toan'],
      ['A11e', 'Đối soát chưa rõ', '/admin/payments?trang_thai_doi_soat=chua_ro'],
      ['A11f', 'Đã hoàn tiền', '/admin/payments?trang_thai_thanh_toan=hoan_tien'],
      ['A11x', 'Giao dịch bất thường', '/admin/payments?bat_thuong=1'],
      ['A11w', 'Webhook xử lý lỗi', '/admin/webhooks?trang_thai_xu_ly=that_bai'],
      ['A13b', 'Hỗ trợ trực tiếp', '/admin/tro-chuyen?nhan-vien=1'],
    ],
  },
]
export function ScreenIndex() {
  const { isAdmin } = useAuth()
  const [q, search] = useState('')
  const found = sections
    .map((section) => ({
      ...section,
      screens: section.screens.filter(([code, title]) =>
        normalize(code + ' ' + title).includes(normalize(q)),
      ),
    }))
    .filter((section) => section.screens.length > 0)
  return (
    <main className="directory">
      <div className="container page stack">
        <nav className="row">
          <Logo />
          {isAdmin && <Link className="link" to="/admin">
            Quản trị <ArrowUpRight size={17} />
          </Link>}
        </nav>
        <div className="row">
          <h1 className="display">Thư viện giao diện</h1>
          <SearchBox placeholder="Tìm theo tên hoặc mã Figma" value={q} onChange={search} />
        </div>
        {found.map((section) => (
          <section key={section.name}>
            <h2>
              {section.name} <small>({section.screens.length})</small>
            </h2>
            <div className="directory-grid">
              {section.screens.map(([code, title, url]) => (
                <Link to={url} key={code}>
                  <strong>{code}</strong>
                  {title}
                  <ArrowUpRight size={18} />
                </Link>
              ))}
            </div>
          </section>
        ))}
        {!found.length && (
          <Empty>
            Không tìm thấy giao diện.{' '}
            <button className="link" onClick={() => search('')}>
              Xóa tìm kiếm
            </button>
          </Empty>
        )}
      </div>
    </main>
  )
}
