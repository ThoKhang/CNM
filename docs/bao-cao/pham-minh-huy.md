# FE-MH · Phạm Minh Huy

**Đăng nhập, đăng ký, liên kết xã hội và quản trị tài khoản**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Phạm Minh Huy](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/pham-minh-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Đã có giao diện sáng tối. Ưu tiên thay đăng nhập mẫu bằng phiên Sanctum và kiểm quyền khi vào trang quản trị. |
| Người duyệt đề xuất | Trương Ngọc Châu (NC) |
| Tên dùng trên nhánh | `minhhuy` |
| Nhánh FE mẫu | `featurefe/minhhuy-dangnhap` |
| Commit và tiêu đề PR mẫu | `featurefe/minhhuy-dangnhap: Đồng bộ đăng nhập giữa các tab` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 45–59 giờ |
| Phối hợp trong buổi tới | Cùng Nguyễn Huỳnh gắn kiểm tra phiên vào router. Giao trạng thái người dùng cho Châu, Công Huy và Quốc. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#mh)

### Phần đã làm và kết quả kiểm thử

Commit `646b9a9` bổ sung chuyển sáng tối, lưu lựa chọn, đồng bộ giữa các tab và hiệu ứng cửa hàng. [5 bài kiểm thử giao diện](../../web/tests/theme.test.mjs) đều đạt. Chức năng đồng bộ hiện áp dụng cho màu giao diện.

### Lỗi và giới hạn hiện tại

Thử đăng nhập trên [trang tài khoản](../../web/src/features/account/Account.tsx) thấy thông báo và chuyển trang nhưng không có yêu cầu đăng nhập tới Laravel. Có thể mở thẳng `/admin` ở bản mẫu. `POST /api/v1/auth/login` và `GET /api/v1/me` còn trả 404 ở BE. Chưa thể dùng giao diện này để xác nhận quyền hoặc thử khóa tài khoản.

### Việc còn lại theo thứ tự ưu tiên

1. Làm `FE-MH-1, 2, 6` cùng phần BE của mình. Đọc `/me` trước khi vẽ trang riêng, đăng nhập bằng tên hoặc email, thoát, trở lại đúng trang và giữ SKU. Cho Châu và Công Huy thử hai tài khoản khác nhau.
2. Chặn khách và người dùng thường ở [đường dẫn quản trị](../../web/src/App.tsx). Thử T1, T3 và T4 với hai tab. Đăng xuất hoặc khóa ở tab A phải làm mất dữ liệu riêng ở B, kể cả khi phản hồi cũ đến muộn.
3. Tiếp tục `FE-MH-2–5` với OAuth, xác minh, khôi phục mật khẩu, quản lý tài khoản và lỗi phiên. Lưu kết quả T2 cho cả Google và Facebook, che thông tin tài khoản.

## Kết quả chịu trách nhiệm tại CNM

Quản lý đăng nhập nhiều tab, chuyển tài khoản, xóa dữ liệu riêng sau khi bị khóa, xác minh lại trước khi liên kết và hiển thị tiến trình gửi lại thư.

**Điều kiện nghiệm thu chung** — Đăng xuất ở tab A làm tab B mất dữ liệu riêng. Một sự kiện thư bị phát lại không gửi thêm thư đã thành công.

### Nhánh và commit của Phạm Minh Huy trên CNM

Dùng `featurefe/minhhuy-<chucnang>`. Giữ phần `featurefe/minhhuy-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `dangky`, `phanquyen`, `quenmatkhau`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau minhhuy dangnhap "Đồng bộ đăng nhập giữa các tab"
```

## Đầu vào và người cần phối hợp

NH giao HTTP client và router 20/12. NC giữ trang hồ sơ. Giao cho NC khối liên kết và đổi mật khẩu. CH cung cấp bảng lịch sử đơn cho trang admin.

## Việc phải giao tại FE

Các mốc dưới đây là kế hoạch gốc. Trạng thái in đậm ghi nhận đến 25/12/2026. Chỉ đánh dấu khi đủ minh chứng cho toàn bộ đầu việc.

- [ ] **FE-MH-1 · 20–21/12** — **Chưa nối API.** Định nghĩa AuthProvider hoặc hook đọc /me. Có trạng thái chưa biết phiên, khách, user, admin. Chuyển hướng lại đúng trang và giữ SKU sau đăng nhập.
- [ ] **FE-MH-2 · 22–24/12** — **Mẫu giao diện.** Làm form định danh username hoặc email, mật khẩu, nút Google và Facebook. Xử lý callback thành công, từ chối, thiếu email, sai quyền. Tạo cổng admin, thoát, gắn form hồ sơ NC và đổi mật khẩu.
- [ ] **FE-MH-3 · 25–26/12** — **Mẫu giao diện.** Đăng ký, xác minh, gửi lại có đếm thời gian, quên và đặt lại. Nhúng danh sách nhà cung cấp, liên kết, gỡ có xác nhận. Cảnh báo nếu gỡ cách vào cuối.
- [ ] **FE-MH-4 · 27–28/12** — **Mẫu giao diện.** Trang quản trị tìm, lọc theo vai trò và trạng thái, xem chi tiết và đơn của đúng khách, tạo, sửa, khóa, mở và vô hiệu hóa theo quyết định B02. Có bước xác nhận.
- [ ] **FE-MH-5 · 02/01** — **Chưa kiểm đủ.** Khi hết phiên hoặc bị khóa, xóa cache cá nhân và điều hướng an toàn. Kiểm giao diện lỗi 401, 403, 419, 422, 429 trên máy nhỏ.

- [ ] **FE-MH-6 · 24–28/12** — **Chưa có đồng bộ phiên.** Tách trạng thái chưa biết phiên, đang xác minh, hợp lệ, hết hạn và tài khoản bị khóa. Phát tín hiệu đăng xuất giữa các tab, không truyền cookie hoặc token. Khi nhận tín hiệu, hủy yêu cầu cũ, xóa cache và quay về đăng nhập. Cho phép gửi lại thư trong giới hạn server trả về.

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

## Tình huống phải tự kiểm

- [ ] **FE-MH-T1** — Đăng nhập bằng cả tên và email rồi tải lại trang, phiên vẫn đúng. Thoát và dùng nút Back không lộ hồ sơ.
- [ ] **FE-MH-T2** — Từ chối Google hoặc Facebook, hiện đường quay lại. Hoàn thành cả hai lần đăng nhập thử thật.
- [ ] **FE-MH-T3** — User gõ URL admin bị chặn, admin khóa user và tab cũ mất quyền sau yêu cầu kế tiếp.

- [ ] **FE-MH-T4** — Mở hai tab, tải hồ sơ chậm ở tab B, đăng xuất từ tab A. Dữ liệu cũ không được vẽ lại. Ghi clip và mã HTTP khi gửi lại quá sớm.

**Bằng chứng cần có** — Ảnh đăng nhập hai nhà cung cấp đã che danh tính, clip chuyển vai trò, trạng thái link hết hạn và bảng người dùng sau khi lọc.

**Phần đưa vào báo cáo chung** — Vẽ luồng đăng nhập thường, OAuth và bảng quyền khách, user, admin. Trình bày một lần khóa tài khoản khi đang đăng nhập. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 · **Kiểm tra chung** | FE-MH-1, 2, 6 · K01, A01 | Đối chiếu giao diện và phiên tại `646b9a9` | `7954182` | `7dcdc53` | 5/5 test theme đạt. Chưa tạo phiên đăng nhập | Ghép `/me`, bảo vệ trang quản trị |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-MH-T1 · 25/12/2026 | Đăng nhập lại sau khi có API và kiểm tra nút Quay lại | Theo T1 ở trên | Chưa tạo được phiên từ giao diện mẫu | Kiểm tra một phần | Xem kết quả chung |
| FE-MH-T2 | — | — | — | Chưa chạy | — |
| FE-MH-T3 · 25/12/2026 | Dùng phiên khách vào trang quản trị và thử khóa tài khoản | Theo T3 ở trên | Mở được trang mẫu, chưa thử với phiên thật | Kiểm tra một phần | Xem kết quả chung |
| FE-MH-T4 | — | — | — | Chưa chạy | — |
| FE-MH-T1, T3 · một phần · 25/12/2026 | Đăng nhập mẫu rồi mở trực tiếp `/admin` | Phiên thật và kiểm tra quyền | Không gọi login, vẫn mở được bản mẫu | Chưa đạt tích hợp | [Auth](../../web/src/features/account/Account.tsx) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Phạm Minh Huy | — | — | Chưa tự xác nhận |
| Trương Ngọc Châu | — | — | Chưa duyệt |
