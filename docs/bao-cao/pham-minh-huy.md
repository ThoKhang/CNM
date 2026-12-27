# FE-MH · Phạm Minh Huy

**Đăng nhập, đăng ký, liên kết xã hội và quản trị tài khoản**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Phạm Minh Huy](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/pham-minh-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Đăng nhập, đăng ký, xác minh và đổi mật khẩu đã nối Laravel. Đăng nhập từ xe hoặc giỏ đã giữ đường dẫn. Còn kiểm tra phiên đã khóa ở đơn hàng và thư nhận qua Mailtrap. |
| Người duyệt đề xuất | Trương Ngọc Châu (NC) |
| Tên dùng trên nhánh | `minhhuy` |
| Nhánh FE mẫu | `featurefe/minhhuy-phientaikhoan` |
| Commit và tiêu đề PR mẫu | `featurefe/minhhuy-phientaikhoan: Kiểm tra phiên tài khoản và liên kết email` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 45–59 giờ |
| Phối hợp trong buổi tới | Công Huy sửa phiên API đơn. Châu đối chiếu liên kết xác minh và đặt lại mật khẩu. Khang chạy lại kiểm thử giao diện. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="sau-pr-18"></a>

## Việc tiếp theo ngày 27/12/2026 · FE `0509d6d`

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

1. Làm `FE-MH-1, 2, 6` cùng phần BE của mình. Đọc `/me` trước khi vẽ trang riêng, đăng nhập bằng tên hoặc email, thoát, trở lại đúng trang và giữ SKU. Cho Châu và Công Huy thử hai tài khoản khác nhau.
2. Chặn khách và người dùng thường ở [đường dẫn quản trị](../../web/src/App.tsx). Thử T1, T3 và T4 với hai tab. Đăng xuất hoặc khóa ở tab A phải làm mất dữ liệu riêng ở B, kể cả khi phản hồi cũ đến muộn.
3. Tiếp tục `FE-MH-2–5` với OAuth, xác minh, khôi phục mật khẩu, quản lý tài khoản và lỗi phiên. Lưu kết quả T2 cho cả Google và Facebook, che thông tin tài khoản.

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

## Việc phải giao tại FE

Các mốc dưới đây là kế hoạch gốc. Trạng thái in đậm cập nhật đến 27/12/2026. Chỉ đánh dấu khi đủ minh chứng cho toàn bộ đầu việc.

- [ ] **FE-MH-1 · 20–21/12** — **Đã giữ đích đăng nhập ở xe và giỏ. Kiểm tra lại khi đổi tài khoản.** Định nghĩa AuthProvider hoặc hook đọc /me. Có trạng thái chưa biết phiên, khách, user, admin. Chuyển hướng lại đúng trang và giữ SKU sau đăng nhập.
- [ ] **FE-MH-2 · 22–24/12** — **Đăng nhập và đổi mật khẩu đã chạy. OAuth mới thử mô phỏng.** Làm form định danh username hoặc email, mật khẩu, nút Google và Facebook. Xử lý callback thành công, từ chối, thiếu email, sai quyền. Tạo cổng admin, thoát, gắn form hồ sơ NC và đổi mật khẩu.
- [ ] **FE-MH-3 · 25–26/12** — **Đã nối API, còn xác nhận thư nhận thực tế.** Đăng ký, xác minh, gửi lại có đếm thời gian, quên và đặt lại. Nhúng danh sách nhà cung cấp, liên kết, gỡ có xác nhận. Cảnh báo nếu gỡ cách vào cuối.
- [ ] **FE-MH-4 · 27–28/12** — **Mẫu giao diện.** Trang quản trị tìm, lọc theo vai trò và trạng thái, xem chi tiết và đơn của đúng khách, tạo, sửa, khóa, mở và vô hiệu hóa theo quyết định B02. Có bước xác nhận.
- [ ] **FE-MH-5 · 02/01** — **Chưa kiểm đủ.** Khi hết phiên hoặc bị khóa, xóa cache cá nhân và điều hướng an toàn. Kiểm giao diện lỗi 401, 403, 419, 422, 429 trên máy nhỏ.

- [ ] **FE-MH-6 · 24–28/12** — **Đã có đồng bộ tab, cần thử lại với phiên thật bị khóa.** Tách trạng thái chưa biết phiên, đang xác minh, hợp lệ, hết hạn và tài khoản bị khóa. Phát tín hiệu đăng xuất giữa các tab, không truyền cookie hoặc token. Khi nhận tín hiệu, hủy yêu cầu cũ, xóa cache và quay về đăng nhập. Cho phép gửi lại thư trong giới hạn server trả về.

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
| 27/12/2026 · **Kiểm tra chung** | FE-MH-1, 2, 3, 5, 6 · K01, A01 | Kiểm tra đăng nhập, phân quyền và chuyển sang thanh toán | #14 · `41d2179` | #12 · `14af319` | 52/52 test FE. Tái hiện sai xe qua giỏ và 404 đổi mật khẩu | Sửa giữ giỏ trước, ghép API tài khoản sau |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-MH-T1 · 25/12/2026 | Đăng nhập lại sau khi có API và kiểm tra nút Quay lại | Theo T1 ở trên | Chưa tạo được phiên từ giao diện mẫu | Kiểm tra một phần | Xem kết quả chung |
| FE-MH-T2 | — | — | — | Chưa chạy | — |
| FE-MH-T3 · 25/12/2026 | Dùng phiên khách vào trang quản trị và thử khóa tài khoản | Theo T3 ở trên | Mở được trang mẫu, chưa thử với phiên thật | Kiểm tra một phần | Xem kết quả chung |
| FE-MH-T4 | — | — | — | Chưa chạy | — |
| FE-MH-T1, T3 · một phần · 25/12/2026 | Đăng nhập mẫu rồi mở trực tiếp `/admin` | Phiên thật và kiểm tra quyền | Không gọi login, vẫn mở được bản mẫu | Chưa đạt tích hợp | [Auth](../../web/src/features/account/Account.tsx) |
| FE-MH-T1 · 27/12/2026 | Chỉ chọn Aero R1 rồi đăng nhập tại bước thanh toán | Giữ đúng xe và số lượng | Đi Học 01 xuất hiện thay Aero R1. Mua ngay giữ đúng xe | Lỗi qua giỏ | [Đối chiếu 27/12](#kiem-tra-2712) |
| FE-MH-T3 · 27/12/2026 | Khách hàng vào admin, kiểm tra phiên admin sau khóa rồi mở lại | Chặn sai quyền và hủy phiên đã khóa | Chặn sai quyền đạt. Phiên admin cũ vẫn trả 200 sau mở khóa | Chờ BE sửa và thử lại | [Phiếu BE](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/pham-minh-huy.md#kiem-tra-2712) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Phạm Minh Huy | — | — | Chưa tự xác nhận |
| Trương Ngọc Châu | — | — | Chưa duyệt |
