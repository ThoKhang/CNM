# Chạy và phát triển giao diện React

Mở PowerShell trong **`CNM/web`**, nơi có `package.json`. Dùng Node.js 24 kèm npm. Máy kiểm thử dùng Node.js 24.15.0. Nếu dùng Node.js 22 thì cần từ 22.22.0 cho phiên bản React Router trong dự án. Trên macOS hoặc Linux, thay `npm.cmd` bằng `npm`.

## 1. Chạy giao diện

**Lần đầu** sau khi lấy mã nguồn hoặc khi `package-lock.json` thay đổi, cài đúng các phiên bản của nhóm rồi chạy Vite.

```powershell
npm.cmd ci
npm.cmd run dev
```

**Các lần tiếp theo** chỉ cần chạy lệnh sau trong `CNM/web`.

```powershell
npm.cmd run dev
```

Mở [http://localhost:5173](http://localhost:5173/). Lưu tệp trong `src` để xem thay đổi. Bấm **Ctrl+C** trong terminal đang chạy để dừng. Nếu cổng 5173 đang được dùng, kiểm tra xem trang đã chạy chưa. Vite giữ cố định cổng này để khớp với CORS của Laravel.

Trang chủ dùng **VELO7** làm tên tạm. Bốn mẫu xe, giá và ảnh minh họa phục vụ việc thử giao diện. Có thể tìm không dấu, lọc theo loại xe, xem chi tiết, bấm trái tim và đổi số lượng trong giỏ. Bộ lọc nằm trên URL. Danh sách yêu thích và giỏ hàng chỉ nằm trong bộ nhớ React, sẽ mất khi tải lại trang hoặc rời trang chủ. Chưa tạo đơn hay thanh toán.

## 2. Thử kết nối backend

Trang chủ hoạt động độc lập. Khi cần thử API, mở Docker Desktop rồi dùng **terminal khác** trong `CNM-be`.

- Nếu chưa cài backend, làm theo mục 1 của `CNM-be/README.md` để tạo `.env` riêng và dựng container.
- Nếu đã chạy thành công và vừa dừng bằng `docker compose stop`, dùng `docker compose start`. Nếu đã gỡ container bằng `docker compose down`, dùng `docker compose up -d`.
- Chạy `docker compose ps` và chờ `api` cùng `db` báo `healthy`.

Mở [http://localhost:5173/kiem-tra](http://localhost:5173/kiem-tra). React gọi [GET /api/v1/health](http://localhost:8080/api/v1/health). Khi Laravel trả `{"status":"ok"}`, trang báo đã kết nối Laravel và MySQL. Nếu nhận `503`, kiểm tra `docker compose logs --tail=50 api db` ở backend. Nếu API mở riêng được nhưng React báo lỗi, kiểm tra hai địa chỉ đều dùng `localhost` và cổng frontend là `5173`.

Với cổng mặc định, frontend tự dùng `http://localhost:8080`. Để đổi địa chỉ backend, sao chép [.env.example](.env.example) thành `.env.local`, sửa `VITE_API_ORIGIN` và khởi động lại Vite. Chỉ điền địa chỉ gốc, không thêm `/api/v1`. Các biến `VITE_` hiển thị được trên trình duyệt. Giữ mật khẩu MySQL, khóa Laravel và khóa dịch vụ ở backend.

## 3. Bắt đầu sửa mã

| Cần làm | Mở tệp |
| --- | --- |
| Khởi tạo React, Router, TanStack Query | [src/main.tsx](src/main.tsx) |
| Thêm đường dẫn trang | [src/App.tsx](src/App.tsx) |
| Sửa trang chủ và bộ lọc | [Storefront.tsx](src/features/catalog/Storefront.tsx) và [catalog.css](src/features/catalog/catalog.css) |
| Sửa tìm kiếm và giỏ hàng mẫu | [ShopPanels.tsx](src/features/catalog/ShopPanels.tsx) |
| Xem dữ liệu xe mẫu | [sample.ts](src/features/catalog/sample.ts) |
| Tái sử dụng hộp thoại | [Modal.tsx](src/components/Modal.tsx) |
| Gọi API và xem ví dụ xử lý lỗi | [http.ts](src/lib/http.ts) và [HealthPage.tsx](src/features/health/HealthPage.tsx) |

Thêm chức năng mới trong `src/features/<chuc-nang>`. Khi API sản phẩm sẵn sàng, đối chiếu `CNM-be/docs/08-hop-dong-api.md` trước khi thay dữ liệu mẫu bằng phản hồi từ Laravel. Tệp `alpine.webp` và `bicycles.webp` trong `src/assets` là ảnh minh họa được tạo cho bản mẫu. Ảnh thứ hai gồm bốn xe xếp thành hai hàng, hai cột.

## 4. Kiểm tra trước khi gửi mã

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Các bài kiểm thử hiện kiểm tra tìm kiếm trên dữ liệu mẫu. Bản build nằm trong `dist`. Khi thay đổi thư viện, đưa cả `package.json` và `package-lock.json` vào Git. Xem [phiếu công việc từng người](../docs/README.md) để đặt tên nhánh và cập nhật báo cáo.
