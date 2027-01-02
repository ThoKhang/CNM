# FE-MH · Phạm Minh Huy

**Đăng nhập, đăng ký, liên kết xã hội và quản trị tài khoản**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Phạm Minh Huy](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/pham-minh-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Mới nhất · 02/01/2027 | **[Tự kiểm FE đạt với API mô phỏng](#mh-0201)** · Đã xử lý bốn nhánh lỗi phiên, Back, phản hồi muộn, A03-08 và kỳ vọng Chrome. Chờ kiểm tra tích hợp với Laravel, Mailtrap và OAuth thật. Các dòng dưới ghi mốc cũ. |
| Tự kiểm trên nhánh MH | **[31/12/2026 · Phân trang và phiên](#mh-3112)** · 196/196 bài Node đạt. Chờ kiểm tra trên trình duyệt với Laravel, Mailtrap và OAuth ngày 02/01/2027. |
| Trạng thái | **[Rà soát 01/01/2027](#hien-tai)** · Sửa các tình huống 403 trong kiểm thử, giữ nguyên quyền truy cập đúng của tài khoản. |
| Người duyệt đề xuất | Trương Ngọc Châu (NC) |
| Tên dùng trên nhánh | `minhhuy` |
| Nhánh FE mẫu | `featurefe/minhhuy-phientaikhoan` |
| Commit và tiêu đề PR mẫu | `featurefe/minhhuy-phientaikhoan: Kiểm tra phiên tài khoản và liên kết email` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 45–59 giờ |
| Phối hợp trong buổi tới | Châu kiểm nội dung và việc nhận thư thật. Minh Huy kiểm OAuth, Mailtrap và cơ chế gửi lại. Công Huy đối chiếu lịch sử đơn. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="mh-0201"></a>

## Tự kiểm sau khi sửa lỗi phiên và lịch sử đơn · 02/01/2027

**Đã khắc phục bước 1 và 2 của [kế hoạch 01/01](#hien-tai) trên FE.** Nhánh `featurefe/minhhuy-phientaikhoan` gồm `6187aeb` (phân loại lỗi), `13abf7f` (kiểm thử phiên), `f54a15a` (dọn dữ liệu riêng và đặt lại lịch sử đơn), `4a7290e` (sửa kỳ vọng Chrome). Lượt này chỉ cập nhật phiếu. Đối chiếu bảng yêu cầu ở CNM-be `e0349cd`, không chạy máy chủ BE.

**Chạy lại từ CNM/web** với Node 22.20.0, Chrome 159.0.8154.113 và `playwright-core` 1.66.1. Chrome mở bản build qua Vite Preview, Playwright mô phỏng API, chuyển hướng OAuth và liên kết trong thư.

| Lệnh theo thứ tự | Kết quả |
| --- | --- |
| `npm run lint` | Oxlint 0 lỗi, 3 cảnh báo `react(only-export-components)` ở `RideExplorer.tsx` dòng 16 và `HomeCover.tsx` dòng 24, 26. |
| `npm test` | `node --test` đạt 257/257, không bỏ qua hay hủy bài nào. |
| `npm run build -- --emptyOutDir false` | `tsc -b` đạt, Vite 8.4.4 build thành công với 2.601 module. |
| `node scripts/check-auth.cjs` | Đạt cả 7 nhóm. [Kỳ vọng cũ](#hien-tai) ở dòng 78, 206, 224 và 734 đã được sửa và kiểm lại. |
| `node scripts/check-admin-users.cjs` | Đạt thao tác ở 360, 768, 1280 px và danh sách, biểu mẫu, lịch sử đơn ở 1440 và 390 px. |
| `node scripts/check-admin-user-actions.cjs` | Mã thoát 0. Tệp chỉ xuất hàm. Các ca đã chạy qua script trên và khi gọi riêng hàm với Chrome, đều đạt ở cả ba kích thước. |

### Bốn nhánh lỗi khi đã đăng nhập

Trong [check-auth.cjs](../../web/scripts/check-auth.cjs#L90), tab A mở địa chỉ, tab B giữ hồ sơ. Ở ca gỡ Google (360 × 760), trình duyệt gọi `GET /sanctum/csrf-cookie` rồi `DELETE /api/v1/me/social/google`. Cột dưới chỉ đếm `GET /api/v1/me` **phát sinh sau thao tác**, loại lượt tải hồ sơ ban đầu.

| Phản hồi | Số lần kiểm lại | URL cuối và kết quả thực tế |
| --- | --- | --- |
| `401 CHUA_DANG_NHAP` từ `GET /api/v1/me/addresses` | 0 | A về `/dang-nhap?returnTo=%2Ftai-khoan%2Fdia-chi`, B về `/dang-nhap?returnTo=%2Ftai-khoan`. Cả hai bỏ hồ sơ và báo hết phiên (`EXPIRED`). |
| `403 TAI_KHOAN_BI_KHOA` từ địa chỉ | 0 | Cùng hai URL đăng nhập như trên. Hai tab cùng báo tài khoản bị khóa (`LOCKED`). |
| `403 KHONG_CO_QUYEN` | 0 | A ở `/tai-khoan/dia-chi`, B ở `/tai-khoan`, không có sự kiện đăng xuất. Khi gỡ Google, giữ `/tai-khoan` và báo thiếu quyền kèm `unlink-403`. |
| `403` thiếu mã hoặc mã lạ khi [gỡ Google](../../web/scripts/check-auth.cjs#L810) | 1 mỗi ca | `/me` trả 200 với cùng chủ và vai trò hoặc 403 thiếu mã thì dừng tại `/tai-khoan` với `unlink-403`. Lỗi mạng giữ trang và tạm khóa nút gỡ. Nếu nhận 401 hoặc 403 kèm mã khóa, về `/dang-nhap?returnTo=%2Ftai-khoan`, báo đúng lý do và mã `session-check`. |

- **FE-MH-T1 · 1440 × 900.** Từ `/don-hang?sku=105&size=M`, `/me` trả 401. Sau đăng nhập, CSRF → `POST /api/v1/auth/login` → `/me` 200 đưa người dùng về đúng đơn. Từ `/tai-khoan`, CSRF → `POST /api/v1/auth/logout` → `/dang-nhap?returnTo=%2Ftai-khoan`. Back đi qua URL đơn rồi dừng tại `/dang-nhap?returnTo=%2Fdon-hang%3Fsku%3D105%26size%3DM`. Không hiện hồ sơ cũ, không gọi thêm `/me` hay lặp POST. [Bài Node](../../web/tests/sessionSync.test.mjs) xác nhận dọn cache, đơn, bản nháp riêng và chặn vẽ lại hồ sơ từ lịch sử. Đăng nhập admin cũng chỉ có một POST rồi một GET `/me`.
- **FE-MH-T2 · Mô phỏng.** Sau `GET /me` 401, chuyển hướng Google trả 302 rồi `GET /me` 200. Trình duyệt về `/don-hang?sku=105&size=M`. Facebook báo trùng email, giữ `returnTo` của đơn qua tải lại. Đích OAuth dùng một lần đã được xóa. Thử liên kết đã thuộc người khác, hủy hoặc hết hạn và `409 KHONG_THE_GO_PHUONG_THUC_CUOI`. Nút gỡ cuối bị khóa, không gọi thêm `/me` sau 409.
- **FE-MH-T3, T4 · Hai tab.** Khách đã đăng nhập vào `/admin` bị chặn 403. Ba ca lỗi khi mở địa chỉ đều đạt qua BroadcastChannel (1280 × 844) và storage (390 × 844). Khi A đăng xuất từ `/admin`, B hủy `/me` đang chờ. A về `/dang-nhap?returnTo=%2Fadmin`, B về `/dang-nhap?returnTo=%2Fdon-hang%3Fsku%3D105%26next%3Da%252Bb`. B nhận đúng một sự kiện cho mỗi lần thu hồi, chỉ có `type` và `at`. [Kiểm thử hai tab bằng Node](../../web/tests/sessionSync.test.mjs) xác nhận 200 đến muộn sau `LOGOUT`, `EXPIRED` hoặc `LOCKED` không khôi phục phiên.
- **FE-MH-5 · Hiển thị lỗi.** Form đăng nhập ở chiều rộng 320, 360, 390 và 1280 px, cao 800 px, hiển thị 401, 403, 419, 422, 429, 500 và 503, không tràn ngang. Chỉ 419 lấy lại CSRF và gửi lại một lần. 422 báo theo trường, 429 chặn gửi trong thời gian chờ. Đăng ký, xác minh, gửi lại, quên và đặt lại mật khẩu đều đạt với dữ liệu mô phỏng.

### Quản trị người dùng và số lượt đọc phiên

- **A03-08 · [Lịch sử đơn](../../web/scripts/check-admin-users.cjs#L16).** Ở 1440 × 844 và 390 × 844, sau GET chi tiết, mở rộng gọi `GET /api/v1/admin/users/{ma_nguoi_dung}/orders` với `per_page=5`. A có 7 đơn, trang 1 → 2 hiện 5 → 2 đơn. Đóng A ở trang 2, mở B có 6 đơn, trang 1 → 2 → 1 hiện 5 → 1 → 5 đơn đúng chủ. Với 5 đơn chỉ có tóm tắt, không gọi lịch sử. Nhóm thao tác ở 360, 768 và 1280 px xác nhận hồ sơ 0 đơn hiện trạng thái rỗng. [Bài Node](../../web/tests/adminUsers.test.mjs) kiểm thêm đổi chủ khi yêu cầu A còn chờ, hủy yêu cầu cũ và bỏ qua kết quả muộn.
- **A03, B02 · [Danh sách](../../web/scripts/check-admin-users.cjs) và [thao tác](../../web/scripts/check-admin-user-actions.cjs).** Tìm kiếm hủy GET chậm, đổi bộ lọc về trang 1. Danh sách trả 500 rồi thử lại thành công. Tạo trả 422 → 429 → 201, sửa trả 200, tải lại bảng. Giao diện chặn tự khóa, vô hiệu hóa, hạ quyền và bảo vệ quản trị viên hoạt động cuối cùng. Xác nhận khóa bằng PATCH, mở khóa bằng PATCH, vô hiệu hóa bằng DELETE. Lỗi 403 thiếu quyền và 422 giữ hộp thoại, không đọc lại `/me`.
- **Thu hồi quyền quản trị.** Khi mở khóa gặp 401 ở 360 px, không kiểm lại phiên. Khi gặp 403 thiếu mã ở 768 px, một GET `/me` trả 200 nhưng vai trò đã đổi. Cả hai về `/dang-nhap?returnTo=%2Fadmin%2Fnguoi-dung`. Ở 1280 px, đăng xuất từ A hủy GET chi tiết đang chờ tại B. B về `/dang-nhap?returnTo=%2Fadmin%2Fnguoi-dung%2F32`, không còn bảng hay hộp thoại quản trị.

**Đếm yêu cầu trên một lượt chạy lại bằng Chrome.** Tính cả lúc mở trang, tải lại và yêu cầu bị hủy, chỉ đếm đúng đường dẫn `GET /api/v1/me`. Xác thực có 76 lượt, gồm liên kết 25, khôi phục 3, đăng ký 7, OAuth và mật khẩu 10, đăng nhập và Back 9, mỗi kênh đồng bộ 11. Quản trị có 12 lượt, gồm 2, 3, 3 ở 360, 768, 1280 px và 2 ở mỗi cỡ 1440, 390 px. Không cộng lặp lượt gọi riêng hàm kiểm tra thao tác.

**Còn chờ trước 05/01.** Cùng Công Huy kiểm lại phiên, khóa rồi mở khóa và lịch sử đơn trên Laravel/MySQL. Cùng Châu thử thư Mailtrap, liên kết đã dùng hoặc hết hạn và Google/Facebook thật với tài khoản thử. H04-01..08 mới đối chiếu trong phạm vi FE, chưa xác minh cơ chế băm mật khẩu, thời hạn mã và nhật ký máy chủ. Chưa có ảnh hoặc clip mới trong lượt này.

---

<a id="hien-tai"></a>

## Việc cần làm sau khi ghép develop · 01/01/2027

> **Cập nhật 02/01/2027** · [Kết quả tự kiểm và URL thực tế](#mh-0201) thay cho trạng thái lỗi bộ thử bên dưới. Bước 3 vẫn cần tài khoản và dịch vụ thử thật.

[FE e0b9385](https://github.com/ThoKhang/CNM/commit/e0b93853d9c9f4d801f4c1e334b291a5affc5b61) · [BE 7abc19e](https://github.com/ThoKhang/CNM-be/commit/7abc19e7396639df264a9ea04dc8730cc0477de1) · [Sáu mã việc FE](#pham-vi) · [Nhật ký và minh chứng](#bao-cao)

**Ước tính chung hai repo · 24/33 mục có luồng chính, 9 mục một phần · 86,4%.** K01-04 đến K01-09, K02-04, K02-05 và H01-10 còn một phần. A03-08 đã có phân trang. Mỗi mục hoàn thành một phần được tính 0,5 điểm. Mức này phản ánh tiến độ kỹ thuật. Nhóm vẫn cần nghiệm thu trên bản demo.

### Đã hoàn thành và kiểm tra

Đăng nhập bằng mật khẩu, đăng xuất, bảo vệ trang quản trị và phân trang lịch sử đơn đã hoạt động. Với FE #46 và BE #61, mở [chi tiết người dùng](../../web/src/features/admin-users/AdminUserDetailModal.tsx), chọn “Xem thêm đơn hàng” rồi “Trang sau” cho tài khoản có 7 đơn đã thấy 2 đơn ở trang 2. Sau đăng xuất và Back, `/me` trả 401, không thấy nội dung đơn cũ.

Bản FE đã ghép đạt 214/214 kiểm thử Node, lint và build. Kết quả trình duyệt được ghi riêng.

### Lỗi hiện tại và việc chưa hoàn thành

**Lỗi ở bộ thử.** [check-auth.cjs](../../web/scripts/check-auth.cjs#L734) hai lần dừng khi gỡ Google nhận 403 thiếu mã. Ứng dụng gọi lại `/me`, nhận 200 và giữ trang tài khoản. Dòng 78 mô phỏng `KHONG_CO_QUYEN` nhưng lại đợi thông báo bị khóa. Dòng 206 có lần đợi sai giá trị `returnTo`. Các tình huống OAuth và liên kết trong thư mới có bằng chứng mô phỏng.

### Thứ tự xử lý đề xuất

1. **FE-MH-1, 5 và 6 · 01–02/01.** Đọc [ApiError](../../web/src/lib/http/ApiError.ts) và [sessionManager](../../web/src/features/auth/sessionManager.ts). Tách dữ liệu giả thành bốn trường hợp. 401 kết thúc phiên. 403 khóa tài khoản kết thúc phiên trên hai tab. 403 thiếu quyền giữ phiên và báo lỗi tại thao tác. 403 thiếu mã chỉ kiểm lại `/me` một lần, kiểm cả khi kết quả là 200 và 401.
2. **FE-MH-2 và 4.** Đăng nhập từ liên kết đơn, sang hồ sơ, đăng xuất rồi bấm Back. Ghi chuỗi URL thực trước khi sửa kỳ vọng. Kiểm không hiện dữ liệu cũ và không gửi lặp POST. Thử lịch sử có 0, 5, 6 và 7 đơn. Khi đổi người, trang và dữ liệu phải được đặt lại.
3. **FE-MH-2 và 3 · 03–04/01.** Dùng tài khoản thử cho Google, Facebook, hủy cấp quyền, liên kết đã tồn tại và gỡ cách đăng nhập cuối. Mở thư xác minh, đặt lại mật khẩu từ Mailtrap, thử liên kết đã dùng và hết hạn.

### Cách kiểm lại và điều kiện bàn giao

Từ `CNM/web`, dùng các lệnh dưới đây sau khi cài gói phụ thuộc.

```powershell
node --test tests/http.test.mjs tests/sessionSync.test.mjs tests/adminUsers.test.mjs tests/oauth.test.mjs tests/passwordRecovery.test.mjs tests/registration.test.mjs
npm run build
node scripts/check-auth.cjs
node scripts/check-admin-users.cjs
```

Giữ đầy đủ các kiểm tra quyền. Chạy cả hai chế độ đồng bộ tab và ghi URL, số lần gọi `/me`, kết quả trên hai tab cùng ảnh đã che tài khoản. Script trình duyệt cần Chrome và `playwright-core`.

Trước 05/01, bổ sung vào [nhật ký](#bao-cao) mã việc, SHA hai repo, kết quả thực tế, bằng chứng đã che dữ liệu và việc còn vướng. Khi duyệt ngày 06/01, chạy lại ca trọng tâm trên bản dự kiến chốt 07/01. Đề xuất dành 08–10/01 cho diễn tập và kiểm tra lại lỗi phát sinh.

---

> **Lịch sử đến 31/12/2026.** Các phần bên dưới ghi nhận từng phiên bản cũ. Dùng [việc sau merge ngày 01/01](#hien-tai) để chọn việc tiếp theo hoặc mở [bảng phân công đã cập nhật](#pham-vi).

<a id="mh-3112"></a>

## Chốt hợp đồng phiên, kiểm Mailtrap và OAuth · 31/12/2026

**FE-MH-4, FE-MH-5, FE-MH-6 · A03-08, K01, K02, H04.** Trên nhánh FE `featurefe/minhhuy-chot3112`, Commit 1 `4ed99b6` nối lịch sử đơn và đồng bộ xử lý lỗi. Commit 2 bổ sung kiểm thử và cập nhật phiếu này. Đối chiếu [hợp đồng API](https://github.com/ThoKhang/CNM-be/blob/8e882bbb3e1d964a023b4f80398e3a45e156c0f7/docs/08-hop-dong-api.md) trên nhánh BE `featurebe/minhhuy-chot3112` qua `13322fb` (đơn hàng), `db904ce` (phiên và quyền), `8e882bb` (thư và OAuth).

**Tự kiểm tại gốc repo FE lúc 11:26 (UTC+7).** Các bài Node mô phỏng phản hồi HTTP bằng Axios và kiểm tra giao diện hồ sơ bằng React khi kết xuất trên máy chủ. [Nhật ký kiểm thử](#nhat-ky-mh-3112) ghi kết quả từng tình huống.

| Lệnh | Kết quả |
| --- | --- |
| `npm --prefix web run lint` | Oxlint kiểm tra 173 tệp, 0 lỗi, 0 cảnh báo. |
| `npm --prefix web test` | Node 22.20.0 chạy `node --test` đạt 196/196 bài, 0 lỗi, 0 bỏ qua, 0 hủy. |
| `npm --prefix web run build -- --emptyOutDir false` | `tsc -b` đạt. Vite 8.4.4 build thành công với 2.578 module. |

**Chờ rà soát ngày 02/01/2027.** Cùng Công Huy kiểm tra trên trình duyệt với Laravel và MySQL, gồm hồ sơ có 0, 5 và 6 đơn, khóa rồi mở lại tài khoản đang dùng hai tab. Cần đối chiếu các kỳ vọng cũ trong [check-auth.cjs](../../web/scripts/check-auth.cjs) trước khi chạy lại toàn bộ kịch bản. Cùng Châu mở thư xác minh và đặt lại mật khẩu trong Mailtrap, thử liên kết hết hạn và đã dùng. Khi môi trường chung có cấu hình OAuth, thử đăng nhập, hủy, liên kết và gỡ Google/Facebook. Các ca dịch vụ thật và rà soát H04 toàn hệ thống vẫn chờ xác minh.

---

<a id="kiem-tra-3112"></a>

## Sửa kiểm thử phiên và xác minh đăng nhập ngoài · 31/12/2026

**Kiểm tra chung trên develop** · [FE 91af4a5](https://github.com/ThoKhang/CNM/commit/91af4a59e3d78cc9103d9beb3c3479f73478a52c) · [BE a6e655f](https://github.com/ThoKhang/CNM-be/commit/a6e655f085c46e37d5db46f7a15f3978d36444bd) · [Sáu mã việc FE](#pham-vi) · [Nhật ký](#bao-cao)

**Ước tính chung FE và BE · 84,8%**. Trong 33 yêu cầu có 23 mục đã có luồng chính, 10 mục một phần và 0 mục chưa tích hợp. Mỗi mục một phần tính 0,5 điểm. Đây là kết quả rà soát kỹ thuật, chưa thay thế nghiệm thu.

**Còn một phần** · K01-04 đến K01-09, K02-04, K02-05, A03-08, H01-10.

### Đã hoàn thành và kiểm chứng

- [x] Đăng nhập khách và admin bằng mật khẩu, đọc lại `/me` qua Laravel thành công. Quản trị tài khoản đạt các ca mô phỏng trên Chrome, gồm màn hình nhỏ.
- [x] Khi chạy tách nhóm, đăng ký, xác minh, gửi lại thư, đặt lại mật khẩu và `checkSocialAndPassword` đạt trên API mô phỏng.

### Lỗi và việc chưa hoàn thành

[check-auth.cjs](../../web/scripts/check-auth.cjs#L734) chờ về đăng nhập khi gỡ Google trả 403 thiếu mã. Ứng dụng kiểm lại `/me` được 200, giữ trang tài khoản và báo thiếu quyền. Dòng 78 cũng chờ đăng xuất khi mã là `KHONG_CO_QUYEN`. Dòng 224 nhận thêm `me` sau `csrf, login`. Đây là lỗi kiểm thử đã tái hiện, chưa có bằng chứng đăng nhập mật khẩu hỏng.

### Các bước xử lý

1. **FE-MH-5 và 6.** Tách dữ liệu giả theo [quy tắc phiên](../../web/src/lib/http/ApiError.ts#L21). Với 401, yêu cầu đăng nhập lại. Với 403 `KHONG_CO_QUYEN`, giữ phiên và hiện lỗi tại thao tác. Dùng mã khóa tài khoản thực tế từ BE cho ca khóa, kiểm cả hai tab.

2. **FE-MH-1 và 2.** Với 403 thiếu mã, thử `/me` lần lượt trả 200, 401 và lỗi mạng. Ở dòng 224, theo dõi riêng số POST đăng nhập và số GET xác minh. Đảm bảo chỉ đăng nhập một lần. Chạy hai nhánh BroadcastChannel và storage, giữ kiểm tra đường dẫn quay về.

3. **FE-MH-2 đến 4.** Thử đăng nhập, liên kết và gỡ Google/Facebook bằng tài khoản thử khi có cấu hình. Mở thư xác minh và đặt lại mật khẩu trong Mailtrap, kiểm liên kết hết hạn. Ở [chi tiết tài khoản](../../web/src/features/admin-users/AdminUserDetailModal.tsx#L31), thêm cách xem tiếp đúng chủ khi người dùng có hơn 5 đơn.

### Kiểm tra lại và báo cáo

Chạy toàn bộ script từ đầu đến cuối. Khi thiếu quyền, đăng nhập vẫn còn. Khi phiên hết hạn hoặc tài khoản bị khóa, cả hai tab ngừng hiện dữ liệu riêng. Thử người dùng có 0, 5 và 6 đơn.

Tại `CNM/web`, chạy các lệnh sau. Kịch bản trình duyệt cần Chrome và `playwright-core`.

```powershell
node scripts/check-auth.cjs
node scripts/check-admin-users.cjs
```

Ghi thêm vào [nhật ký](#bao-cao) mã việc, PR hoặc SHA hai repo, dữ liệu thử, kết quả mong đợi và thực tế, minh chứng đã che thông tin riêng và phần còn vướng. Chỉ tự xác nhận các ca đã chạy.

---

<a id="kiem-tra-3012"></a>

## Lịch sử rà soát develop · 30/12/2026

> Các số liệu và ô việc dưới đây thuộc lần kiểm tra trước. Dùng [kết quả sau khi ghép PR #38](#hien-tai) để xác định việc cần làm tiếp.

**Bản đã kiểm tra** · [FE 77d0f7e](https://github.com/ThoKhang/CNM/commit/77d0f7e91b0fcb96ca27398dfc5bda34e287bf02) · [BE 4dd5d5a](https://github.com/ThoKhang/CNM-be/commit/4dd5d5ab4edd21fd49f76081e5abbb1ff9d9d828) · [Phạm vi](#pham-vi) · [Ghi kết quả](#bao-cao)

**Kết quả đã ghi nhận** · [FE #33](https://github.com/ThoKhang/CNM/pull/33) đã ghép quản lý phiên. Hai kịch bản quản trị người dùng đạt trên API mô phỏng. Đăng nhập khách và admin đã chạy với Laravel. OAuth qua Google và Facebook còn chờ thử với nhà cung cấp.

**Tiến độ chung của Phạm Minh Huy ở hai repo** · 23/33 mục có luồng chính, 10 mục làm một phần, 0 mục thiếu tích hợp. Ước tính **84,8%** khi mỗi mục một phần tính 0,5 điểm. Đây là số liệu rà soát kỹ thuật, chưa có xác nhận nghiệm thu.

- Đang làm hoặc còn phải kiểm chứng · K01-04 → K01-09, K02-04 → K02-05, A03-08, H01-10.

### 1. Sửa bài kiểm tra phiên đang dừng · K02-04, K02-05, B02

- [ ] Sau khi build, chạy [check-auth.cjs](../../web/scripts/check-auth.cjs#L731) với Chrome và `playwright-core`. Khi hủy liên kết trả 403, dòng 734 chờ `/dang-nhap` nhưng `/me` đang mô phỏng phiên hợp lệ. Chạy riêng còn thấy nhóm `checkLogin` dòng 224 nhận thêm `me` và nhóm chuyển hướng hết thời gian tại dòng 56. Đăng nhập thật của khách và quản trị đều đã trả 200.
- [ ] Đọc [ApiError.ts](../../web/src/lib/http/ApiError.ts#L21) và [sessionManager.ts](../../web/src/features/auth/sessionManager.ts). Tách phản hồi giả theo bảng dưới. Kiểm đường dẫn, thông báo và dữ liệu còn giữ sau mỗi ca. Ghi thứ tự gọi CSRF, đăng nhập và đọc phiên. Xác nhận lý do gọi `/me` trước khi sửa kỳ vọng. Không tăng thời gian chờ để bỏ qua sai khác.

| Phản hồi thử | Kết quả cần thấy |
| --- | --- |
| 401 do phiên hết hạn | Dọn dữ liệu riêng và yêu cầu đăng nhập ở trang cần phiên. |
| 403 kèm `TAI_KHOAN_BI_KHOA` hoặc `TAI_KHOAN_BI_VO_HIEU_HOA` | Kết thúc phiên và báo đúng trạng thái. |
| 403 kèm `KHONG_CO_QUYEN` | Giữ phiên, thông báo thao tác bị từ chối. |
| 403 chưa rõ nguyên nhân | Kiểm lại `/me`, thử cả 200 và 401. Không tạo vòng gọi lặp. |

### 2. Hoàn tất xác thực và quản trị · K01-04 → K01-09, A03-08

- [ ] Mở hai tab, đăng xuất hoặc đổi tài khoản ở tab đầu. Tab còn lại phải bỏ giỏ, đơn và dữ liệu tài khoản cũ trước khi hiển thị phiên mới. Thử cả trường hợp bị khóa, sau đó mở khóa và dùng lại phiên cũ.
- [ ] Với Google và Facebook, thử đăng nhập, hủy tại nhà cung cấp, liên kết, liên kết đã thuộc người khác và gỡ phương thức cuối cùng. Cùng BE kiểm thư xác thực và đặt lại mật khẩu trên Mailtrap với liên kết hợp lệ, hết hạn, đã dùng và gửi lại.
- [ ] [Chi tiết tài khoản](../../web/src/features/admin-users/AdminUserDetailModal.tsx#L31) mới nhận tối đa 5 đơn gần nhất. Thử người có 0, 1 và hơn 5 đơn. Nếu cần xem toàn bộ lịch sử A03-08, nối nút xem thêm theo đúng mã người dùng và phân trang sau khi chốt API.

### Kiểm tra và bàn giao FE-MH

Chạy trong [CNM/web](../../web/README.md) sau khi cài phụ thuộc.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
node scripts/check-admin-users.cjs
node scripts/check-admin-user-actions.cjs
node scripts/check-auth.cjs
```

Ghi kết quả từng nhánh 401 và 403, thứ tự yêu cầu, URL cuối cùng và ảnh hai tab đã che nội dung riêng. Ghi rõ ca nào mô phỏng, ca nào dùng Laravel và ca nào đã qua nhà cung cấp OAuth thực tế.

Ghi thêm một dòng vào [nhật ký](#bao-cao) với mã yêu cầu, PR hoặc SHA hai repo, ca đạt và ca còn lỗi. Che dữ liệu cá nhân, khóa và thông tin phiên. Theo B05, nếu có thêm thư viện hoặc tài sản, ghi nguồn và cập nhật hướng dẫn cài đặt trong PR.

---

> **Lịch sử trước lần kiểm tra này** · Các ghi chú dưới đây phản ánh phiên bản tại thời điểm ghi. Dùng [kết quả mới nhất](#hien-tai) để xác định thứ tự xử lý.

<a id="ra-soat-2912"></a>

## Sau khi ghép BE #44 · 29/12/2026

**Bản develop** · FE [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) · BE [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) · [Sáu mã việc](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Nhật ký](#bao-cao)

| Đã xong chức năng chính | Còn một phần hoặc chờ kiểm chứng | Chưa có bản tích hợp hoặc bằng chứng |
|---|---|---|
| `FE-MH-1`, `FE-MH-4`, `FE-MH-6` | `FE-MH-2`, `FE-MH-3`, `FE-MH-5` | — |

**Đã làm và kiểm chứng.** Đăng nhập khách và quản trị hoạt động. Hai tab đã xóa dữ liệu A khi đăng xuất, B không còn thấy tên hoặc giỏ của A. Hai script quản trị người dùng đã đạt với API mô phỏng. [FE #33](https://github.com/ThoKhang/CNM/pull/33) cũng chuyển định danh chủ phiên cho checkout.

**Lỗi và phần chưa hoàn thành.** [check-auth.cjs](../../web/scripts/check-auth.cjs#L734) chờ chuyển tới đăng nhập sau khi gỡ liên kết trả 403 chung, dù `/me` trả 200. Kết quả quan sát là ở lại hồ sơ và hiện mã `unlink-403`. Khi thử sửa riêng kỳ vọng này trên bản sao, dòng 224 ghi thêm một lần đọc `me`. Đây là lỗi kiểm thử cần phân tích, chưa có bằng chứng đăng nhập admin thật bị hỏng.

### Việc cần làm tiếp

1. **30/12 · Sửa dữ liệu mô phỏng.** Đọc [ApiError.ts](../../web/src/lib/http/ApiError.ts#L21) và [sessionManager.ts](../../web/src/features/auth/sessionManager.ts#L167). Tách bốn ca. Với 401 khi có phiên hoặc 403 xác nhận khóa, dọn dữ liệu và điều hướng. Với `KHONG_CO_QUYEN`, giữ phiên. Với 403 thiếu mã, chỉ xác minh lại một lần, giữ phiên nếu `/me` thành công.
2. Sửa đoạn gỡ liên kết và rà cả vòng lặp kiểm địa chỉ trong script. Đợi kết quả `/me` hoặc thông báo trên màn hình. Không kéo dài thời gian chờ để bỏ qua lỗi. Ở dòng 224, ghi thứ tự CSRF, login và `me` sau khi trang ổn định. Nếu đọc trùng, kiểm lệnh làm mới và yêu cầu cũ. Giữ kiểm tra chỉ gửi một POST đăng nhập.
3. **31/12–02/01 · Xác minh tích hợp.** Khóa tài khoản đang mở hai tab, mở khóa rồi thử lại phiên cũ, bấm Back sau đăng xuất. Kiểm ở 360 px và desktop. Thử liên kết từ Mailtrap, OAuth chỉ khi có cấu hình thử. Không lưu mã xác thực trong ảnh.

### Kiểm tra trước khi báo hoàn thành

FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. Chạy từ `CNM/web` sau khi cài thư viện.

```powershell
npm.cmd run build
node scripts/check-auth.cjs
node scripts/check-admin-users.cjs
node scripts/check-admin-user-actions.cjs
```

**Điều kiện đạt.** Chạy lại hai lượt với Chrome và playwright-core. Kiểm cả kênh đồng bộ trình duyệt và phương án dự phòng. Không mất phiên khi chỉ thiếu quyền, không giữ dữ liệu A sau khi đổi sang B.

Ghi kết quả thực tế vào [nhật ký](#bao-cao) kèm hai mã commit và bằng chứng đã che dữ liệu. Gửi bản thảo cho Châu ngày 31/12, hoàn tất tự kiểm trước 05/01/2027, duyệt chéo 06/01 và chốt nội bộ 07/01.

> **Lịch sử trước BE #44.** Các nhận xét và việc dự kiến trong những lần rà soát bên dưới phản ánh phiên bản khi đó. Dùng [mục hiện tại](#hien-tai) và [sáu mã việc đã cập nhật](#pham-vi) để giao việc tiếp.

## Lịch sử rà soát ngày 29/12/2026 trước BE #44

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

**Việc dự kiến ở mốc cũ** · Phối hợp thử đổi chủ khi đặt đơn và hoàn tất bằng chứng đăng nhập ngoài. **Mốc phối hợp dự kiến** · 30/12 · phiên, 02/01 · thư.

| Phần rà soát | Kết quả |
| --- | --- |
| Đã thực hiện và kiểm tra | Đã kiểm tra trang quản trị người dùng và đồng bộ phiên qua BroadcastChannel cùng cơ chế dự phòng storage. Hai tab cần đăng nhập đều quay về trang đăng nhập ở yêu cầu kế tiếp sau khi khóa tài khoản. |
| Lỗi hoặc phần chưa đủ bằng chứng | Thông báo hết phiên hiện khá chung. Một phản hồi 401 chưa đủ để kết luận tài khoản bị khóa. Lời nhắc đơn cũ khi chuyển từ A sang B thuộc phần đặt hàng của Công Huy, cần phối hợp kiểm tra. |
| Phiên bản kiểm tra | FE [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) · BE [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac). PR trong đợt này [#25](https://github.com/ThoKhang/CNM/pull/25). |

### Hướng dẫn sửa và kiểm tra lại

[sessionManager.ts](../../web/src/features/auth/sessionManager.ts) · [sessionSync.ts](../../web/src/features/auth/sessionSync.ts) · [api.ts](../../web/src/features/auth/api.ts) · [api.ts](../../web/src/features/admin-users/api.ts)

1. Theo dõi phiên ở hai tab `/don-hang` và `/tai-khoan/dia-chi`. Dùng cửa sổ quản trị riêng khóa tài khoản rồi thực hiện một yêu cầu ở từng tab. So sánh với trường hợp phiên hết hạn thông thường.
2. Khi chủ phiên thay đổi, hủy yêu cầu cũ và xóa dữ liệu riêng trong bộ nhớ trước khi hiển thị tài khoản mới. Phát sự kiện cho tab khác. Chỉ hiện lý do khóa nếu API trả mã phân biệt rõ. Giữ riêng lỗi 403 khi đã đăng nhập.
3. Cùng Công Huy thử A mất phản hồi tạo đơn rồi B đăng nhập trên cùng tab. Chuyển định danh đã xác thực cho checkout trước khi khôi phục. Bỏ qua phản hồi của phiên A đến muộn.
4. Chạy `node scripts/check-auth.cjs` và `node scripts/check-admin-users.cjs` trong web với môi trường của script. Thử thêm liên kết xác minh và đặt lại từ hộp thư thử, màn hình nhỏ và đăng nhập xã hội khi có cấu hình.

**Điều kiện bàn giao** · Lưu ảnh hai tab trước và sau khóa, trạng thái /me và trang quay về sau đăng nhập. B không thấy dữ liệu riêng của A. Mở khóa không làm hồi sinh phiên cũ.

**Kiểm tra chung ngày 29/12** · Lint không có cảnh báo, 139/139 test đạt và build thành công. Đường dẫn API nghiệp vụ dùng tiền tố `/api/v1`.

**Bổ sung trên nhánh `featurefe/minhhuy-phientaikhoan` (29/12/2026)** · Đã hoàn thiện phân tách lỗi `401` hết phiên với `403` khóa tài khoản/thiếu quyền (`e886aa1`), dọn sạch dữ liệu riêng khi đổi chủ phiên `A -> B` và truyền định danh cho checkout (`2a6c9d4`), tách nhóm thương hiệu chính hãng và xe minh họa 3D trên trang chủ/cửa hàng (`5722708`), cùng ca kiểm thử đổi chủ `A -> B` trong luồng đặt hàng. Chạy kiểm tra đạt `0` cảnh báo lint, `145/145` unit test và `build` thành công. **Phần còn lại trước mốc 30/12 và 02/01** · Phối hợp với Công Huy kiểm tra trực tiếp 2 tab đổi tài khoản lúc đặt đơn trên trình duyệt thật với Laravel + MySQL và kiểm tra giao diện lỗi (`401`, `403`, `419`, `422`, `429`) trên màn hình nhỏ.

**Phạm vi [nhật ký](#bao-cao)** · Các ca tích hợp tài khoản, đơn, thư và chat ghi theo lượt sau 9 PR (`aa4b193` và `bc2e99c`). Lượt sau hai bản sửa kiểm tra lại trang chủ, bộ lọc, ảnh và bộ test tự động. Các bước còn thiếu ở trên là hướng dẫn cho lần chạy tiếp theo.

<a id="moc-2812"></a>

<details>
<summary>Lịch sử ngày 28/12 · dùng để so sánh với kết quả mới</summary>

## Cập nhật ngày 28/12/2026

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao)

**Đã kiểm chứng.** [Quản trị người dùng](../../web/src/features/admin-users/AdminUsersSection.tsx) đã có tìm kiếm, lọc, phân trang, tạo, sửa, khóa, mở và vô hiệu hóa. Chrome đọc danh sách, chi tiết và đơn gần nhất từ Laravel. Khách có một đơn chưa trả 15.020.000 đ hiển thị chi tiêu 0 đ đúng. Các bài Chrome mô phỏng quản trị đạt ở nhiều kích thước.

**Cần kiểm tra lại, chưa kết luận lỗi cố định.** [check-auth.cjs](../../web/scripts/check-auth.cjs#L77) từng hết 6 giây khi header che liên kết Địa chỉ giao hàng. Chạy lại đạt, bấm với API thật ở 390 và 1.280 px cũng được. Chưa xác nhận nhà cung cấp OAuth thực tế hoặc đủ tình huống khóa tài khoản giữa hai tab.

### Thứ tự xử lý đề xuất

1. **28–29/12 · FE-MH-1, 4, 6.** Dùng hai tab khách và một cửa sổ quản trị riêng. Tải chậm chi tiết đơn ở tab B, khóa khách, quay lại B rồi mở khóa. Trong [AuthContext](../../web/src/features/auth/AuthContext.tsx), kiểm việc hủy yêu cầu cũ, xóa dữ liệu riêng và đồng bộ hai tab. Phân biệt sai quyền một màn hình với tài khoản bị khóa.
2. **29–30/12 · FE-MH-2, 3.** Thử tên đăng nhập và email, quay lại đúng xe, SKU hoặc giỏ. Thử hủy và hoàn tất Google, Facebook khi có cấu hình thử. Với Châu, mở link xác thực và đặt lại mật khẩu trong Mailtrap, thử mã hết hạn và gửi lại sớm. Ghi riêng phần mô phỏng.
3. **Trước 02/01 · FE-MH-5.** Sau build, chạy `node scripts/check-admin-users.cjs` và `node scripts/check-auth.cjs` với Chrome và playwright-core. Thử chuyển nhanh tới địa chỉ khi animation đang chạy, kiểm vùng bấm và tiêu điểm. Lưu ảnh, kích thước và số lần tái hiện cho T1–T4, gồm 401, 403 và 429.

**Bản làm việc đã kiểm.** FE `cdebafb` với bản sửa cục bộ ở `Manage.tsx` và `Product.tsx`, ghép BE `7fc40ba` có thêm bộ 3D. Trong `CNM/web`, `npm run lint` sạch, `npm test` đạt 127/127 và `npm run build` thành công. Phần cục bộ chưa có trong hai mã commit trên.

</details>

<details>
<summary>Lịch sử kiểm tra ngày 27/12 sau 6 PR · giữ để đối chiếu</summary>

<a id="sau-6-pr"></a>

## Tiến độ sau 6 PR · 27/12/2026

Bản `develop` ghép FE `c274890` với BE `d6ff801`. Lần kiểm tra chung đạt 84/84 ca FE, lint và build đều đạt. Kết quả dưới đây chỉ tính phần đã ghép. [Phạm vi gốc](#pham-vi) · [Ca tự kiểm T1–T4](#tu-kiem) · [Nhật ký bàn giao](#bao-cao)

### Kết quả từng nhiệm vụ

**Đã làm** ghi nhận phần đã có trên `develop`. **Mẫu** là màn hình đang dùng dữ liệu mô phỏng. Ô tự kiểm và chữ ký duyệt ở cuối phiếu do thành viên và người duyệt xác nhận.

| Mã việc | Trạng thái | Kết quả và giới hạn |
| --- | --- | --- |
| `FE-MH-1` · Phiên và điều hướng | **Đã làm** | Đọc `/me` khi mở trang, phân biệt khách, quản trị và phiên chưa đăng nhập. Giữ đường dẫn trở về sau đăng nhập. |
| `FE-MH-2` · Đăng nhập | **Một phần** | Có đăng nhập, đăng xuất, đổi mật khẩu và nút Google, Facebook. Hai nhà cung cấp còn chờ thử thực tế. |
| `FE-MH-3` · Xác minh và khôi phục | **Đã làm** | Đã nối đăng ký, xác minh, gửi lại mã, quên và đặt lại mật khẩu, liên kết và gỡ tài khoản xã hội. |
| `FE-MH-4` · Quản trị người dùng | **Mẫu** | Có màn quản trị người dùng. Chưa đọc và lưu qua Laravel. |
| `FE-MH-5` · Xử lý lỗi | **Cần thử** | Đã hiển thị lỗi phiên và thời gian chờ gửi lại. Thiếu kết quả kiểm tra trên điện thoại. |
| `FE-MH-6` · Nhiều tab | **Một phần** | Có đồng bộ phiên giữa các tab. Cần kiểm tra khi tài khoản bị khóa trong lúc đang xem đơn. |

### Lỗi và phần còn vướng

**Chưa tích hợp quản trị người dùng.** Đăng nhập quản trị, mở `/admin/nguoi-dung` và xem Network. [Users trong Manage.tsx](../../web/src/features/admin/Manage.tsx#L39) dựng danh sách mẫu. Lần kiểm tra không thấy yêu cầu tới `/api/v1/admin/users`. [BE #23](https://github.com/ThoKhang/CNM-be/pull/23) đã có đủ đường đọc và ghi nên có thể bắt đầu nối ngay.

**Đã xử lý ở BE, cần thử trên trình duyệt.** Hai lỗi giữ phiên cũ khi gọi API đơn đã qua kiểm thử sau BE #21. Cần kiểm tra [AuthContext](../../web/src/features/auth/AuthContext.tsx) và [đồng bộ tab](../../web/src/features/auth/sessionSync.ts) khi một phản hồi cũ về sau lúc đăng xuất. Chưa có kết quả đăng nhập thật với cả hai nhà cung cấp.

### Việc cần làm tiếp và cách kiểm tra

1. `FE-MH-4` · Thay danh sách tĩnh bằng GET danh sách và chi tiết. Cho tìm, lọc, phân trang và xem 5 đơn gần nhất. Tạo bằng POST, sửa bằng PATCH, khóa hoặc mở bằng PATCH vào `/{id}/status` và vô hiệu hóa bằng DELETE. Hiện lỗi theo trường và tải lại từ API sau khi ghi.
2. `FE-MH-4` · Thử trên tài khoản có lịch sử đơn. Tạo, sửa, khóa, mở rồi vô hiệu hóa. Tải lại phải giữ đúng thay đổi và lịch sử. Khi thao tác với quản trị viên cuối cùng bị từ chối, giữ nguyên giao diện và giải thích lý do.
3. `FE-MH-1`, `FE-MH-5`, `FE-MH-6` · Chạy T1, T3 và T4 trên hai tab ở màn hình máy tính và 390 px. Khóa tài khoản đang xem đơn, yêu cầu tiếp theo bị chặn. Mở khóa xong, phiên cũ vẫn phải đăng nhập lại. Đăng xuất ở tab A thì phản hồi chậm ở tab B không được khôi phục hồ sơ.
4. `FE-MH-2`, `FE-MH-3` · Thử T2 với Google và Facebook gồm chấp nhận, từ chối và quay lại đúng xe. Cùng Châu thử mã hết hạn, đã dùng, cấp lại quá sớm và gỡ phương thức đăng nhập cuối. Ghi riêng nhà cung cấp nào chưa thử.

Sau khi làm xong, ghi kết quả thực tế vào [báo cáo cá nhân](#bao-cao) theo đúng mã việc và ca đã chạy. Đính kèm ảnh giao diện, yêu cầu API và kích thước màn hình. Ghi rõ phần còn chờ và che thông tin riêng.

</details>

<a id="sau-pr-18"></a>

<details>
<summary>Lịch sử kiểm tra từ 25/12 đến trước đợt ghép 6 PR · Xem để đối chiếu</summary>

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [kết quả mới nhất](#hien-tai) để chọn việc tiếp theo.

## Phân công tại thời điểm 27/12/2026 · FE `0509d6d`

**FE-MH-2, 3, 5, 6 · Tài khoản và phiên.** [PR #18 backend](https://github.com/ThoKhang/CNM-be/pull/18) mới bổ sung điều phối. Luồng email tài khoản vẫn gửi trực tiếp. Giữ một yêu cầu từ trình duyệt cho mỗi thao tác hợp lệ.

1. Đăng ký bằng địa chỉ thử. Đối chiếu với Châu thư xác minh và đặt lại trên hộp thử. Kiểm [xác minh](../../web/src/features/auth/VerifyEmailPage.tsx) và [đặt lại mật khẩu](../../web/src/features/auth/ResetPasswordPage.tsx) với liên kết hợp lệ, hết hạn, dùng lại và mã cũ sau cấp lại. Giữ đếm ngược khi nhận 429 và phản hồi quên mật khẩu trung tính. Che mã trên ảnh và thanh địa chỉ.
2. Từ trang xe có tham số biến thể và từ `/gio-hang`, đăng nhập rồi đối chiếu đích. Đã có [bài kiểm tra giữ đường dẫn](../../web/tests/storefront.test.mjs). Xác nhận không tự thêm hàng hai lần.
3. Mở hai tab bằng tài khoản thử. Sau khi tài khoản bị khóa, thử yêu cầu đơn thật khi đã ghép API. Xác nhận đóng phiên qua [AuthContext](../../web/src/features/auth/AuthContext.tsx), xóa dữ liệu riêng và buộc đăng nhập lại khi phiên hết hiệu lực. Với 403 do thiếu quyền của tài khoản còn hoạt động, giữ phiên hợp lệ. Nếu API vẫn trả lỗi 403 chung, đối chiếu `GET /api/v1/me` trước khi kết luận bị khóa.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

<a id="kiem-tra-2712"></a>
## Lịch sử kiểm tra ngày 27/12/2026 trước PR #18

> Các nhận xét dưới đây ứng với SHA cũ. Đọc [việc hiện tại](#sau-pr-18) trước khi nhận việc.

**Bản kiểm tra** · [FE `41d2179`](https://github.com/ThoKhang/CNM/commit/41d217984ede3adeb88d3c124bf98012543bb015) · [BE `14af319`](https://github.com/ThoKhang/CNM-be/commit/14af3197607dfa4ca42cd5ce4d33a0259df11320) · Báo cáo chung ở thư mục DoAnCMN, tệp `KIEM-TRA-DEVELOP-27-12-2026.md`.

[PR FE #14](https://github.com/ThoKhang/CNM/pull/14) · [PR BE #12](https://github.com/ThoKhang/CNM-be/pull/12) · Đã kiểm tra với Chrome và Laravel trên MySQL riêng. Đăng nhập bằng tên hoặc email, đọc `/me`, chuyển đúng trang theo quyền và đăng xuất đã chạy. FE đạt lint, build và 52/52 test. Các bài trong [check-auth.cjs](../../web/scripts/check-auth.cjs) dùng phản hồi giả lập cho đổi mật khẩu và OAuth.

### Làm trước · FE-MH-1, FE-MH-6 · Giữ đúng xe qua bước đăng nhập

**Cách thấy lỗi.** Dùng DB thử đã có [xe mẫu](../../web/README.md#dữ-liệu-cho-trang-chi-tiết-sản-phẩm) và tài khoản khách hàng. Tại thời điểm kiểm tra, DB phát triển có 0 tài khoản và 0 sản phẩm. Mở cửa sổ chưa đăng nhập, vào `/san-pham/aero-r1`, thêm một xe, mở giỏ và chỉ tích **Aero R1 Carbon**. Bấm thanh toán, đăng nhập rồi chờ trang xác nhận tải xong. Dừng trước khi đặt đơn.

| Luồng đã thử | Sản phẩm khi xác nhận | Tổng gồm 30.000 ₫ vận chuyển |
| --- | --- | --- |
| Giỏ hàng trước PR tại `5aae155` | Aero R1 Carbon | 33.020.000 ₫ |
| Giỏ hàng sau PR tại `41d2179` | **Đi Học 01, sai xe** | **6.430.000 ₫** |
| Mua ngay sau PR | Aero R1 Carbon | 33.020.000 ₫ |

[App.tsx](../../web/src/App.tsx#L45) tạo lại `SessionRoutes` khi `key` đổi từ `guest` sang mã tài khoản. [demo.ts](../../web/src/demo.ts#L95) khởi tạo giỏ có sẵn Đi Học 01 được chọn. [Checkout](../../web/src/features/orders/Shopping.tsx#L245) đọc dòng đã chọn trong giỏ mới. Nhánh **Mua ngay** giữ được SKU qua URL nên cần kiểm cả hai luồng riêng.

**Cách sửa đề nghị**

1. Giữ cơ chế xóa thông tin riêng khi đổi tài khoản trong [AuthContext.tsx](../../web/src/features/auth/AuthContext.tsx). Đưa riêng giỏ khách ra ngoài phần bị tạo lại. Khi khách bấm thanh toán, lưu mã biến thể `ma_bien_the`, số lượng và trạng thái chọn của từng dòng. Nếu luồng phải tải lại trang, có thể lưu tạm theo tab. Bỏ dữ liệu Đi Học 01 tự chọn khỏi luồng mua thực tế.
2. Khi `/me` xác nhận đúng khách hàng, cùng Công Huy đọc `GET /api/v1/cart`. Đối chiếu theo mã biến thể và thống nhất số lượng khi trùng. [API giỏ hàng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/cart/CART_API_DOCUMENTATION.md) cộng thêm khi `POST /cart/items` gặp SKU cũ. Với dòng đã có, dùng `PATCH /cart/items/{id}` theo số lượng đích. `id` ở đây là ID dòng giỏ. Nếu mất phản hồi, đọc lại trước khi thử lại để tránh cộng hai lần.
3. Đồng bộ `da_chon` qua `PATCH /cart/items/{id}/selection`. Nếu tài khoản có sẵn dòng khác đang chọn, cho khách xác nhận trước khi thêm chúng vào lần thanh toán này. Chờ `POST /cart/validate` thành công và `co_the_thanh_toan` đúng mới mở bước xác nhận. Nếu hết hàng, đổi giá hoặc ghép lỗi, giữ lựa chọn và báo rõ dòng cần xử lý.
4. Chỉ xử lý một lần cho mỗi lần chuyển từ khách sang tài khoản. Đánh dấu các dòng đã ghép, xóa bản tạm khi xong và hủy dữ liệu chờ khi đăng xuất hoặc đổi chủ. Không sao chép địa chỉ, hồ sơ hay lịch sử giữa các tài khoản. Kiểm tra cả trường hợp hai tab cùng nhận cập nhật phiên.

**Điều kiện đạt.** Mở rộng [check-product.cjs](../../web/scripts/check-product.cjs#L74) hoặc viết ca trình duyệt riêng. Chờ đăng nhập hoàn tất và đọc nội dung trang, vì kiểm URL có thể đạt trước khi chuyển hướng. Trên máy tính và màn hình 390 px, kiểm đúng `AERO-R1-54` × 1, tổng 33.020.000 ₫ với bộ mẫu, không có Đi Học 01. Thử lại khi tài khoản đã có cùng SKU, khi tải lại trang, khi đăng xuất rồi đăng nhập tài khoản khác và khi bấm Mua ngay.

### Tiếp theo · FE-MH-2, FE-MH-3, FE-MH-5 · Hoàn thiện tài khoản

- **Đăng ký.** [Account.tsx](../../web/src/features/account/Account.tsx#L80) chỉ gọi `proceed()` rồi chuyển trang. Bỏ giá trị mẫu, gắn tên trường và gửi `ho_ten`, `ten_dang_nhap`, `email`, `mat_khau`, `mat_khau_confirmation` qua [HTTP client chung](../../web/src/lib/http/client.ts) đến `POST /api/v1/auth/register`. Chặn gửi lặp, chỉ báo tạo thành công sau 201. Không tự coi là đã đăng nhập hay báo đã gửi email. Khi nhận 422, giữ dữ liệu hợp lệ và báo lỗi từng trường. Kiểm tra đăng nhập được bằng tài khoản vừa tạo.
- **Đổi mật khẩu.** [Lệnh PATCH](../../web/src/features/auth/api.ts#L51) nhận 404 thật tại `/doi-mat-khau`. Trong lúc chờ `BE-MH-3`, ẩn hoặc vô hiệu hóa nút và giải thích bằng tiếng Việt. Khi BE sẵn sàng, kiểm tra sai mật khẩu hiện tại, xác nhận không khớp, đổi thành công và đăng nhập lại. Không hiển thị nguyên văn tên route hay ghi mật khẩu vào minh chứng.
- **Phân quyền.** Sau khi BE sửa thứ tự middleware, chạy lại T3 và T4. Khách hàng bị từ chối vào trang quản trị vẫn giữ phiên hợp lệ. Phiên bị khóa phải mất quyền ở cả hai tab. Google và Facebook chưa được kiểm chứng với nhà cung cấp thật. Xác minh email, gửi lại, quên và đặt lại mật khẩu vẫn cần nối API. Cập nhật [README](../../web/README.md#L38) về đăng nhập Sanctum khi bàn giao.

**Khi gửi PR.** Từ `CNM/web` chạy `npm.cmd run lint`, `npm.cmd test` và `npm.cmd run build`. Ghi riêng kết quả mô phỏng và kết quả với Laravel thật vào hai bảng bên dưới. Đính kèm ảnh giỏ trước và sau đăng nhập, SKU, tổng tiền, mã HTTP, hai SHA và phần còn vướng.

<details>
<summary>Lịch sử ngày 25/12/2026 · Xem tình trạng và kế hoạch trước khi ghép</summary>

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#mh)

### Phần đã làm và kết quả kiểm thử

Commit `646b9a9` bổ sung chuyển sáng tối, lưu lựa chọn, đồng bộ giữa các tab và hiệu ứng cửa hàng. [5 bài kiểm thử giao diện](../../web/tests/theme.test.mjs) đều đạt. Chức năng đồng bộ hiện áp dụng cho màu giao diện.

### Lỗi và giới hạn ghi nhận ngày 25/12

Thử đăng nhập trên [trang tài khoản](../../web/src/features/account/Account.tsx) thấy thông báo và chuyển trang nhưng không có yêu cầu đăng nhập tới Laravel. Có thể mở thẳng `/admin` ở bản mẫu. `POST /api/v1/auth/login` và `GET /api/v1/me` còn trả 404 ở BE. Chưa thể dùng giao diện này để xác nhận quyền hoặc thử khóa tài khoản.

### Kế hoạch tại ngày 25/12

1. Làm `FE-MH-1, 2, 6` cùng backend. Đọc `/me` trước khi vẽ trang riêng, đăng nhập bằng tên hoặc email, thoát, trở lại đúng trang và giữ SKU. Cho Châu và Công Huy thử hai tài khoản khác nhau.
2. Chặn khách và người dùng thường ở [đường dẫn quản trị](../../web/src/App.tsx). Thử T1, T3 và T4 với hai tab. Đăng xuất hoặc khóa ở tab A phải làm mất dữ liệu riêng ở B, kể cả khi phản hồi cũ đến muộn.
3. Tiếp tục `FE-MH-2–5` với OAuth, xác minh, khôi phục mật khẩu, quản lý tài khoản và lỗi phiên. Lưu kết quả T2 cho cả Google và Facebook, che thông tin tài khoản.

</details>

</details>

## Kết quả chịu trách nhiệm tại CNM

Quản lý đăng nhập nhiều tab, chuyển tài khoản, xóa dữ liệu riêng sau khi bị khóa, xác minh lại trước khi liên kết và hiển thị tiến trình gửi lại thư.

**Điều kiện nghiệm thu chung** — Đăng xuất ở tab A làm tab B mất dữ liệu riêng. Một sự kiện thư bị phát lại không gửi thêm thư đã thành công.

### Nhánh và commit của Phạm Minh Huy trên CNM

Dùng `featurefe/minhhuy-<chucnang>`. Giữ phần `featurefe/minhhuy-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `dangky`, `phanquyen`, `quenmatkhau`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau minhhuy phientaikhoan "Kiểm tra phiên tài khoản và liên kết email"
```

## Đầu vào và người cần phối hợp

NH giao HTTP client và router 20/12. NC giữ trang hồ sơ. Giao cho NC khối liên kết và đổi mật khẩu. CH cung cấp bảng lịch sử đơn cho trang admin.

<a id="pham-vi"></a>

## Việc phải giao tại FE

Ngày cạnh mã là lịch gốc. Phần in đậm ghi [tiến độ ngày 01/01/2027](#hien-tai). Ô đánh dấu dành cho thành viên tự xác nhận sau khi có minh chứng.

- [ ] **FE-MH-1 · 20–21/12** — **Đọc phiên và điều hướng theo vai trò đã chạy. Cần kiểm tra lại 403.** Định nghĩa AuthProvider hoặc hook đọc /me. Có trạng thái chưa biết phiên, khách, user, admin. Chuyển hướng lại đúng trang và giữ SKU sau đăng nhập.
- [ ] **FE-MH-2 · 22–24/12** — **Mật khẩu và đăng xuất đã đạt. Còn kiểm OAuth với tài khoản thử.** Làm form định danh username hoặc email, mật khẩu, nút Google và Facebook. Xử lý callback thành công, từ chối, thiếu email, sai quyền. Tạo cổng admin, thoát, gắn form hồ sơ NC và đổi mật khẩu.
- [ ] **FE-MH-3 · 25–26/12** — **Biểu mẫu đã chạy trên mô phỏng, còn kiểm đường dẫn trong thư.** Đăng ký, xác minh, gửi lại có đếm thời gian, quên và đặt lại. Nhúng danh sách nhà cung cấp, liên kết, gỡ có xác nhận. Cảnh báo nếu gỡ cách vào cuối.
- [ ] **FE-MH-4 · 27–28/12** — **A03-08 đã xem được 7 đơn qua 2 trang.** Trang quản trị tìm, lọc theo vai trò và trạng thái, xem chi tiết và đơn của đúng khách, tạo, sửa, khóa, mở và vô hiệu hóa theo quyết định B02. Có bước xác nhận.
- [ ] **FE-MH-5 · 02/01** — **Còn sửa kỳ vọng tại check-auth.cjs và kiểm đường dẫn sau Back.** Khi hết phiên hoặc bị khóa, xóa cache cá nhân và điều hướng an toàn. Kiểm giao diện lỗi 401, 403, 419, 422, 429 trên máy nhỏ.
- [ ] **FE-MH-6 · 24–28/12** — **Đã xử lý đổi chủ, còn kiểm đồng bộ phiên bị khóa trên hai tab.** Tách trạng thái chưa biết phiên, đang xác minh, hợp lệ, hết hạn và tài khoản bị khóa. Phát tín hiệu đăng xuất giữa các tab, không truyền cookie hoặc token. Khi nhận tín hiệu, hủy yêu cầu cũ, xóa cache và quay về đăng nhập. Cho phép gửi lại thư trong giới hạn server trả về.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Phạm Minh Huy qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K01 · Xác thực tài khoản (Authentication) | Toàn bộ 10 dòng | 26/12 |
| K02 · Quản lý tài khoản cá nhân | K02-04, K02-05 | 26/12 |
| A01 · Xác thực quản trị viên | A01-01, A01-02, A01-03, A01-05 | 24/12 |
| A03 · Quản lý người dùng | Toàn bộ 8 dòng | 28/12 |
| H01 · Gửi email qua Mailtrap | H01-10 | 02/01 |
| H04 · Bảo mật hệ thống | Toàn bộ 8 dòng | 02/01 |

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [ ] **FE-MH-T1** — Đăng nhập bằng cả tên và email rồi tải lại trang, phiên vẫn đúng. Thoát và dùng nút Back không lộ hồ sơ.
- [ ] **FE-MH-T2** — Từ chối Google hoặc Facebook, hiện đường quay lại. Hoàn thành cả hai lần đăng nhập thử thật.
- [ ] **FE-MH-T3** — User gõ URL admin bị chặn, admin khóa user và tab cũ mất quyền sau yêu cầu kế tiếp.

- [ ] **FE-MH-T4** — Mở hai tab, tải hồ sơ chậm ở tab B, đăng xuất từ tab A. Dữ liệu cũ không được vẽ lại. Ghi clip và mã HTTP khi gửi lại quá sớm.

**Bằng chứng cần có** — Ảnh đăng nhập hai nhà cung cấp đã che danh tính, clip chuyển vai trò, trạng thái link hết hạn và bảng người dùng sau khi lọc.

**Phần đưa vào báo cáo chung** — Vẽ luồng đăng nhập thường, OAuth và bảng quyền khách, user, admin. Trình bày một lần khóa tài khoản khi đang đăng nhập. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Tự kiểm mới nhất** · [02/01/2027 · Phiên, Back và quản trị tài khoản](#mh-0201). Giữ riêng kết quả kiểm tra chung và xác nhận của người duyệt.

**Kết quả hiện tại** · [Kiểm tra chung ngày 01/01/2027](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và người duyệt xác nhận riêng.

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 02/01/2027 · 23:06 (UTC+7) | `FE-MH-1..6`, `FE-MH-T1..T4` · `K01`, `K02-05`, `A03-08`, `B02`, `H04-01..08` | Kiểm lại [phiên](../../web/src/features/auth/sessionManager.ts), [lịch sử đơn](../../web/src/features/admin-users/AdminUserDetailModal.tsx) và ba script Chrome. Bổ sung phiếu này. | `featurefe/minhhuy-phientaikhoan` · `6187aeb` → `13abf7f` → `f54a15a` → `4a7290e` | Đối chiếu `e0349cd`, API mô phỏng | [Oxlint 0 lỗi, 3 cảnh báo, 257/257 bài Node đạt, build và các ca Chrome đạt](#mh-0201). | Trước 05/01 cùng Công Huy kiểm Laravel/MySQL, cùng Châu kiểm Mailtrap và OAuth thật. |
| 01/01/2027 (UTC+7) | Kiểm tra chung · FE-MH · A03-08, K02-05 | [Rà soát sau merge](#hien-tai) | `e0b9385` | `7abc19e` | Trang 2 có 2/7 đơn. Script xác thực dừng khi gỡ Google trả 403. | Sửa kiểm thử 403, kiểm OAuth và liên kết Mailtrap. |
| 31/12/2026 · 11:26 (UTC+7) | FE-MH-4, FE-MH-5, FE-MH-6 · A03-08, K01, K02, H04 | Kiểm tra phân trang, phiên, quyền và liên kết cuối trong [4 tệp test](#nhat-ky-mh-3112). | `featurefe/minhhuy-chot3112` · `4ed99b6` và Commit 2 kiểm thử, báo cáo | Đối chiếu `featurebe/minhhuy-chot3112` · `13322fb`, `db904ce`, `8e882bb` | [Tự kiểm](#mh-3112) · Lint 173 tệp, 196/196 bài đạt, build thành công. | 02/01/2027 · Kiểm tra hai tab, Mailtrap và OAuth trên môi trường chung. |
| 31/12/2026 (UTC+7) | Kiểm tra chung · FE-MH | [Sau khi ghép PR #38](#kiem-tra-3112) | `91af4a5` | `a6e655f` | Đăng nhập khách và admin đạt. Bài Chrome dừng ở dòng 734. | Sửa ba kỳ vọng, thử OAuth, thư và lịch sử trên 5 đơn. |
| 30/12/2026 (UTC+7) | Kiểm tra chung · FE-MH · K01, K02, A03, B02 | [Đối chiếu sau merge](#kiem-tra-3012) | `77d0f7e` | `4dd5d5a` | Đăng nhập và /me trả 200. Script dừng khi chờ chuyển hướng sau 403. Hai script quản trị người dùng đạt trên mô phỏng. | Phân biệt nguyên nhân 403, chạy lại toàn bộ script và OAuth thử. |
| 25/12/2026 · **Kiểm tra chung** | FE-MH-1, 2, 6 · K01, A01 | Đối chiếu giao diện và phiên tại `646b9a9` | `7954182` | `7dcdc53` | 5/5 test theme đạt. Chưa tạo phiên đăng nhập | Ghép `/me`, bảo vệ trang quản trị |
| 27/12/2026 · **Kiểm tra chung** | FE-MH-1, 2, 3, 5, 6 · K01, A01 | Kiểm tra đăng nhập, phân quyền và chuyển sang thanh toán | #14 · `41d2179` | #12 · `14af319` | 52/52 test FE. Tái hiện sai xe qua giỏ và 404 đổi mật khẩu | Sửa giữ giỏ trước, ghép API tài khoản sau |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-MH-1 đến FE-MH-6 · K01, A01, A03, H04 | [Đọc phiên, luồng xác thực và màn quản trị tài khoản](#sau-6-pr) | `c274890` | `d6ff801` | Đăng nhập quản trị được 200. Trang người dùng chưa gọi API. | Ghép 6 API, thử nhiều tab và OAuth. |
| 27/12/2026 · 23:22 | FE-MH-4, 5, 6 · A03-01, A03-03–05, B02 | [Danh sách, bộ lọc, phân trang và form tạo, sửa](../../web/src/features/admin-users/) thay dữ liệu mẫu trong Manage.tsx | `featurefe/minhhuy-quantriuser` · sau `e36ca0a` | Đối chiếu mã BE `47b5956`, chưa chạy Laravel | 104/104 test, lint, TypeScript và build đạt. Chrome với API mô phỏng ở 1440 và 390 px. | Commit 3 tiếp tục A03-02, A03-06–08 và vô hiệu hóa. Cần thử phiên thật và kiểm tra CORS cho Retry-After. |
| 27/12/2026 · 23:37 | FE-MH-4 · A03-01–08, B02 · FE-MH-T4 | Hoàn thiện [quản trị người dùng](../../web/src/features/admin-users/) với hồ sơ, tối đa 5 đơn, xác nhận khóa, mở khóa và vô hiệu hóa. Kiểm tra lại phiên khi nhận 403. | `featurefe/minhhuy-quantriuser` · sau `876b3ae` | Laravel `47b5956` và Sanctum trong container riêng với SQLite tạm | 110/110 test đạt, lint 0 cảnh báo và 0 lỗi, build thành công. Đã thử đủ 6 API quản trị và đăng xuất hai tab. | Chưa thử trên MySQL. BE chưa trả `tong_chi_tieu`, FE cộng tất cả các trang đơn `da_thanh_toan` của đúng tài khoản. BE chưa lưu lý do. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-MH-4, 5, 6 · A03, B02 | Đối chiếu bản ghép quản trị người dùng, kiểm hồ sơ có đơn chờ và tổng chi tiêu theo thanh toán. | [#24](https://github.com/ThoKhang/CNM/pull/24) · `6e7298b` | BE `7fc40ba` + dữ liệu 3D cục bộ | [API quản trị](../../web/src/features/admin-users/api.ts) trả 200 cho danh sách, chi tiết và truy vấn đơn. Bộ thao tác mô phỏng đạt. | Kiểm khóa hai tab và thiết bị nhỏ trước 02/01. |
| 28/12/2026 · 11:58 | FE-MH-6 · K01-03, H04-01, H04-02 | [Quản lý phiên](../../web/src/features/auth/sessionManager.ts) và [Axios](../../web/src/lib/http/client.ts) dùng `sessionEpoch` để loại phản hồi cũ. Đồng bộ khóa và đăng xuất, hủy yêu cầu, xóa cache riêng và chặn giỏ hàng ghi lại dữ liệu cũ. | `featurefe/minhhuy-dongbophien` · nền `5e6c683` | API mô phỏng | 137/137 test đạt, gồm 10 ca [đồng bộ phiên](../../web/tests/sessionSync.test.mjs). Lint 0 lỗi, 0 cảnh báo. Build thành công. | Cần đối chiếu với Công Huy trên Laravel khi khóa rồi mở lại tài khoản đang xem đơn. |
| 29/12/2026 · **Kiểm tra chung** | FE-MH-1 đến FE-MH-6 · rà soát | [sessionManager.ts](../../web/src/features/auth/sessionManager.ts) · Đăng nhập, quản trị và thu hồi phiên đã hoạt động. Cần kiểm tra đổi người dùng khi đang đặt đơn. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#hien-tai) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Phối hợp thử đổi chủ khi đặt đơn và hoàn tất bằng chứng đăng nhập ngoài. 30/12 · phiên, 02/01 · thư |
| 29/12/2026 · 18:10 | FE-MH-5, FE-MH-6 · K01-03, H04-01, H04-02 | Phân tách lỗi `401` hết phiên với `403` khóa tài khoản/thiếu quyền ([ApiError.ts](../../web/src/lib/http/ApiError.ts), [sessionManager.ts](../../web/src/features/auth/sessionManager.ts)); dọn sạch dữ liệu khi đổi chủ `A -> B` và truyền định danh cho checkout ([privateStorage.ts](../../web/src/features/auth/privateStorage.ts), [OrderCheckout.tsx](../../web/src/features/orders/OrderCheckout.tsx)); tách nhóm thương hiệu chính hãng và xe minh họa 3D ([brands.ts](../../web/src/features/catalog/brands.ts), [Home.tsx](../../web/src/features/catalog/Home.tsx), [Storefront.tsx](../../web/src/features/catalog/Storefront.tsx)); bổ sung ca test đổi chủ trong [sessionSync.test.mjs](../../web/tests/sessionSync.test.mjs). | `featurefe/minhhuy-phientaikhoan` (`e886aa1`, `2a6c9d4`, `5722708` + cập nhật test/báo cáo) | API mô phỏng trong unit test | 0 cảnh báo lint, 145/145 unit test đạt, build thành công. | Trước 30/12 và 02/01: cùng Công Huy thử 2 tab đổi tài khoản lúc đặt đơn trên trình duyệt thật với Laravel + MySQL và kiểm tra giao diện lỗi trên màn hình nhỏ. |
| 29/12/2026 · **Rà soát sau BE #44** | FE-MH-1 đến FE-MH-6 | Đã ghép quản lý phiên #33. Cần sửa các kỳ vọng cũ của script đăng nhập, đặc biệt với 403. | [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) | [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) | FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. [Chi tiết và cách kiểm](#hien-tai) | Kiểm hai tab cùng Công Huy, thử liên kết xác minh và đặt lại mật khẩu với Châu trên môi trường thử. |

<a id="nhat-ky-mh-3112"></a>

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| 02/01/2027 · `FE-MH-1..6`, `FE-MH-T1..T4` · `K01`, `K02-05`, `A03-08`, `B02`, `H04-01..08` | `featurefe/minhhuy-phientaikhoan` · `6187aeb` → `13abf7f` → `f54a15a` → `4a7290e`. Chạy lint, test, build rồi kiểm ba script trên Chrome với `playwright-core`. | Thu hồi đúng phiên, giữ phiên khi thiếu quyền, Back không lộ hồ sơ, lịch sử đơn đúng chủ. | Oxlint 0 lỗi, 3 cảnh báo. `node --test` 257/257 đạt. `vite build` thành công. `check-auth.cjs` đạt 7 nhóm, gỡ gặp 403 thiếu mã gọi lại `/me` đúng 1 lần. `check-admin-users.cjs` đạt 5 kích thước, gồm các ca `check-admin-user-actions.cjs` ở 3 kích thước. | Đạt với API mô phỏng. Chờ Laravel, Mailtrap và OAuth thật. | [URL, số lượt gọi và kết quả từng ca](#mh-0201) |
| K02-05 · 01/01/2027 | Gỡ Google nhận 403 không mã, sau đó `/me` trả 200 | Giữ phiên, báo lỗi | Đúng trên trang tài khoản, script đợi đăng nhập | Sai kỳ vọng của script | [Kiểm tra chung](#hien-tai) |
| FE-MH-4 · A03-08 · 31/12/2026 | Hồ sơ có 6 đơn. Gọi `GET /api/v1/admin/users/{ma_nguoi_dung}/orders` với `page=1` rồi `page=2`, `per_page=5`. | Hồ sơ tóm tắt 5 đơn. Lịch sử đủ 6 đơn, đúng chủ và thứ tự. | Hai trang trả 5 và 1 đơn. Đọc đúng `meta.page`, `per_page`, `total`, `last_page`. Lịch sử rỗng có 1 trang. Từ chối URL, chủ đơn hoặc phân trang sai. Lỗi 404 và 422 giữ `request_id`. | Đạt · API mô phỏng | [adminUsers.test.mjs](../../web/tests/adminUsers.test.mjs) |
| FE-MH-5, FE-MH-6 · K01, H04 · 31/12/2026 | Tài khoản khách gọi `GET /api/v1/admin/users` nhận `403 KHONG_CO_QUYEN`. | Giữ phiên và cache của khách. | Không phát tín hiệu đăng xuất, không tự gọi lại `/me`. Khi chủ động gọi `/me`, nhận 200 với đúng hồ sơ. Mã nghiệp vụ được ưu tiên khi thông báo mâu thuẫn. | Đạt · API mô phỏng | [http.test.mjs](../../web/tests/http.test.mjs) · [sessionSync.test.mjs](../../web/tests/sessionSync.test.mjs) |
| FE-MH-6 · K01, H04 · 31/12/2026 | Mô phỏng `403 TAI_KHOAN_BI_KHOA` và phiên cũ sau khi mở khóa nhận `401 CHUA_DANG_NHAP`. | Xóa cache riêng, yêu cầu đăng nhập lại và đồng bộ đúng lý do giữa các tab. | Phân biệt `LOCKED` và `EXPIRED`, giữ cache công khai. Phiên cũ gọi `/me` và `/orders` đều nhận 401, hồ sơ không được khôi phục. | Đạt · API mô phỏng | [sessionSync.test.mjs](../../web/tests/sessionSync.test.mjs) |
| FE-MH-5 · K02-05 · 31/12/2026 | Hồ sơ chưa có mật khẩu, chỉ liên kết Google. Thử riêng `DELETE /api/v1/me/social/google`. | Khóa nút gỡ và giữ phiên nếu API từ chối. | React kết xuất nút bị khóa. API trả `409 KHONG_THE_GO_PHUONG_THUC_CUOI`, giữ thông báo và mã tra cứu. `/me` trả 200 và vẫn còn Google. | Đạt · React và API mô phỏng | [oauth.test.mjs](../../web/tests/oauth.test.mjs) · [sessionSync.test.mjs](../../web/tests/sessionSync.test.mjs) |
| Phiên và quyền · 31/12/2026 | Gỡ Google trả 403 không mã, sau đó `/me` trả 200 | Giữ phiên và báo lỗi thao tác | Ở lại trang tài khoản, bài thử chờ về đăng nhập | Lỗi kỳ vọng | [Kết quả chung](#kiem-tra-3112) |
| FE-MH-T1 · 25/12/2026 | Đăng nhập lại sau khi có API và kiểm tra nút Quay lại | Theo T1 ở trên | Chưa tạo được phiên từ giao diện mẫu | Kiểm tra một phần | Xem kết quả chung |
| FE-MH-T2 | — | — | — | Chưa chạy | — |
| FE-MH-T3 · 25/12/2026 | Dùng phiên khách vào trang quản trị và thử khóa tài khoản | Theo T3 ở trên | Mở được trang mẫu, chưa thử với phiên thật | Kiểm tra một phần | Xem kết quả chung |
| FE-MH-T4 | — | — | — | Chưa chạy | — |
| FE-MH-T1, T3 · một phần · 25/12/2026 | Đăng nhập mẫu rồi mở trực tiếp `/admin` | Phiên thật và kiểm tra quyền | Không gọi login, vẫn mở được bản mẫu | Chưa đạt tích hợp | [Auth](../../web/src/features/account/Account.tsx) |
| FE-MH-T1 · 27/12/2026 | Chỉ chọn Aero R1 rồi đăng nhập tại bước thanh toán | Giữ đúng xe và số lượng | Đi Học 01 xuất hiện thay Aero R1. Mua ngay giữ đúng xe | Lỗi qua giỏ | [Đối chiếu 27/12](#kiem-tra-2712) |
| FE-MH-T3 · 27/12/2026 | Khách hàng vào admin, kiểm tra phiên admin sau khóa rồi mở lại | Chặn sai quyền và hủy phiên đã khóa | Chặn sai quyền đạt. Phiên admin cũ vẫn trả 200 sau mở khóa | Chờ BE sửa và thử lại | [Phiếu BE](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/pham-minh-huy.md#kiem-tra-2712) |
| FE-MH-4 · sau 6 PR · 27/12/2026 | Mở `/admin/nguoi-dung` bằng quản trị, xem Network | Danh sách đọc từ Laravel | Không có GET users, hiện mẫu | Chưa tích hợp | [Màn người dùng](../../web/src/features/admin/Manage.tsx#L39) |
| FE-MH-4, 5, 6 · 27/12/2026 | Từ web, chạy `npm run build` rồi `node scripts/check-admin-users.cjs` với Chrome và playwright-core | Hủy GET cũ, lọc và chuyển trang, bảo vệ vai trò theo B02, tải lại sau POST/PATCH | Đã kiểm tra cả lỗi 422, 429, 500, mã tra cứu và chặn gửi lặp. Khi trình duyệt không đọc được Retry-After, thời gian chờ mặc định là 60 giây. | Đạt với API mô phỏng | [Kịch bản](../../web/scripts/check-admin-users.cjs) · [Bảng 1440](mh/users-1440.png) · [Bảng 390](mh/users-390.png) · [Form 1440](mh/form-1440.png) · [Form 390](mh/form-390.png) |
| FE-MH-4 · A03, B02 · 27/12/2026 | Chrome 1280 × 900, đăng nhập admin và khách ở hai phiên riêng trên Laravel với SQLite tạm | Đọc đúng hồ sơ và đơn hàng, thu hồi phiên cũ, giữ lịch sử | GET danh sách và chi tiết 200, tạo 201, sửa 200, khóa và mở khóa 200, DELETE 200. Phiên khách cũ gọi /me nhận 401 cả sau khi mở khóa. Sau vô hiệu hóa vẫn có 6 đơn, hiện 5 đơn mới nhất và tổng 738.000 ₫. | Đạt trên dữ liệu thử | [Hồ sơ Laravel](mh/laravel-detail.png) |
| FE-MH-4 · A03-02, A03-06–08, B02 · 27/12/2026 | Chạy `node scripts/check-admin-users.cjs` sau build với Chrome và playwright-core, 360, 768 và 1280 px | Không tràn ngang, thao tác đúng tài khoản, báo lỗi có mã tra cứu | Đã thử Escape, hủy GET, 404 và thử lại, chặn tự thao tác và admin cuối, 403, 422, chống gửi lặp, làm mới bảng và hồ sơ | Đạt với API mô phỏng | [Kịch bản](../../web/scripts/check-admin-user-actions.cjs) · [Xác nhận 360](mh/confirm-360.png) · [Chi tiết 768](mh/detail-768.png) |
| FE-MH-T4 · 27/12/2026 | Chrome 1280 × 900, hai tab cùng phiên admin. Giữ chậm phản hồi GET hồ sơ 200 của Laravel ở tab B, đăng xuất từ A. | Hủy yêu cầu cũ, không hiện lại hồ sơ | Logout trả 200. Tab B hủy yêu cầu, về đăng nhập và không còn bảng hay hộp thoại sau khi thả phản hồi. | Đạt trên Laravel với SQLite tạm và với API mô phỏng | [Kịch bản hai tab mô phỏng](../../web/scripts/check-admin-user-actions.cjs) |
| FE-MH-4 · A03 · 28/12/2026 | Mở chi tiết khách sau khi tạo một đơn chưa thanh toán | Có đơn gần nhất, chưa cộng chi tiêu | Một đơn 15.020.000 đ, chi tiêu 0 đ | Đạt với API thật | [Chi tiết](../../web/src/features/admin-users/AdminUserDetailModal.tsx) |
| FE-MH-5 · điều hướng · 28/12/2026 | Mở tài khoản và bấm Địa chỉ giao hàng | Chuyển trang và xử lý trạng thái phiên | Một lần bị header che, chạy lại đạt. Hai cỡ màn hình với API thật đều bấm được | Theo dõi | [Kịch bản](../../web/scripts/check-auth.cjs#L77) |
| FE-MH-6 · T4 · 28/12/2026 | `node --test tests/sessionSync.test.mjs` và Chrome hai tab. Giữ phản hồi 200 của `/me` ở B rồi đăng xuất tại A. | B không khôi phục hồ sơ sau khi nhận phản hồi cũ | B hủy yêu cầu, về đăng nhập. Chỉ truyền `type` và `at`. Lỗi 401 đến muộn cũng không làm mất phiên mới. | Đạt với API mô phỏng | [Kiểm thử phiên](../../web/tests/sessionSync.test.mjs) · [Chrome](../../web/scripts/check-auth.cjs) |
| FE-MH-6 · T3, T4 · 28/12/2026 | Chrome 1280 × 900 với BroadcastChannel và 390 × 900 với storage. B chờ GET chi tiết đơn tại `/orders/MH42/payment`. A nhận 403 `TAI_KHOAN_BI_KHOA` từ giỏ hàng. | Hủy GET tại B, cả hai tab yêu cầu đăng nhập lại và báo đúng lý do | GET bị hủy. Cả hai tab về `/dang-nhap` và báo tài khoản bị khóa. Thả phản hồi chậm không hiện lại đơn. Kiểm thử riêng xác nhận 403 thiếu quyền vẫn giữ phiên khi `/me` hợp lệ. | Đạt với API mô phỏng | [Kiểm thử hủy yêu cầu và xóa cache](../../web/tests/sessionSync.test.mjs) |
| Thu hồi phiên · 29/12 | Mở hai tab và khóa từ quản trị | Yêu cầu kế tiếp mất quyền | Hai tab về đăng nhập, /me và /orders trả 401 | **Đạt** | [sessionSync.ts](../../web/src/features/auth/sessionSync.ts) · [Mốc kiểm tra](#hien-tai) |
| Đăng nhập ngoài · 29/12 | Kiểm tra OAuth và thư từ dịch vụ thử | Về đúng trang, đúng chủ | Chưa xác minh kết nối ngoài trong lượt này | **Chưa chạy** | [api.ts](../../web/src/features/auth/api.ts) · [Mốc kiểm tra](#hien-tai) |
| FE-MH-6 · Đổi chủ A → B lúc đặt hàng · 29/12/2026 | `npm --prefix web test` ([sessionSync.test.mjs](../../web/tests/sessionSync.test.mjs)) với A đang chờ `POST /api/v1/orders` và có cache giỏ, đơn, địa chỉ; tab khác cập nhật sang B | Tăng `sessionEpoch`, hủy yêu cầu chờ của A, xóa sạch cache riêng của A và không ghi đè phiên B khi phản hồi A trả muộn | Hủy yêu cầu, xóa cache riêng của A, giữ cache công khai và giữ nguyên phiên B; toàn bộ 145/145 test đạt, 0 cảnh báo lint, build thành công | **Đạt với API mô phỏng** | [sessionSync.test.mjs](../../web/tests/sessionSync.test.mjs) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Phạm Minh Huy | — | — | Chưa tự xác nhận |
| Trương Ngọc Châu | — | — | Chưa duyệt |
