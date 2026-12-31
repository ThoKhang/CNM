# FE-NC · Trương Ngọc Châu

**Hồ sơ, địa chỉ, đánh giá, lịch sử thư và tổng hợp hình cho PDF**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trương Ngọc Châu](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/truong-ngoc-chau.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | **[Rà soát 01/01/2027](#hien-tai)** · Sửa ngày đánh giá và giờ gửi thư ở cả danh sách lẫn chi tiết, kiểm lại dữ liệu sau khi gửi. |
| Người duyệt đề xuất | Phạm Minh Huy (MH) |
| Tên dùng trên nhánh | `ngocchau` |
| Nhánh FE mẫu | `featurefe/ngocchau-lichsumail` |
| Commit và tiêu đề PR mẫu | `featurefe/ngocchau-lichsumail: Đối chiếu lịch sử email theo từng lượt gửi` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 35–46 giờ |
| Phối hợp trong buổi tới | Minh Huy lo Mailtrap và gửi lại. Quốc xử lý giao dịch Stripe. Châu kiểm thư thật, kể cả thanh toán và hoàn tiền, giữ riêng 10 tình huống B04 và phối hợp Khang chốt PDF. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="hien-tai"></a>

## Việc cần làm sau khi ghép develop · 01/01/2027

[FE e0b9385](https://github.com/ThoKhang/CNM/commit/e0b93853d9c9f4d801f4c1e334b291a5affc5b61) · [BE 7abc19e](https://github.com/ThoKhang/CNM-be/commit/7abc19e7396639df264a9ea04dc8730cc0477de1) · [Sáu mã việc FE](#pham-vi) · [Nhật ký và minh chứng](#bao-cao)

**Ước tính chung hai repo · 26/37 mục có luồng chính, 11 mục một phần · 85,1%.** Còn K11-06, A12-06, A14-01 và H01-01 đến H01-08. Lỗi nút đánh giá trên đơn đã được xử lý. Mỗi mục hoàn thành một phần được tính 0,5 điểm. Mức này phản ánh tiến độ kỹ thuật. Nhóm vẫn cần nghiệm thu trên bản demo.

### Đã hoàn thành và kiểm tra

Hồ sơ, địa chỉ, đánh giá theo dòng, lịch sử cá nhân, quản trị đánh giá và nhật ký email đã nối API. Sau khi gửi đánh giá 201, cờ dòng đơn đổi và liên kết viết lại đã biến mất nhờ FE #45 của Công Huy. Màn quản trị thư nhận 200, địa chỉ người nhận được che.

Bản FE đã ghép đạt 214/214 kiểm thử Node, lint và build. Kết quả trình duyệt được ghi riêng.

### Lỗi hiện tại và việc chưa hoàn thành

**Lỗi tái hiện tại K11-06, A12-06 và A14-01.** Đánh giá lúc 01:07:05 ngày 01/01 giờ Việt Nam hiện 31/12 trên trang khách và admin. Thư gửi lúc 01:07:07 hiện 18:07:07 ngày 31/12. API trả chuỗi thiếu múi giờ. Màn thư hiện chưa truyền hai mốc ngày trong truy vấn. Cần kiểm cả bộ lọc ở BE và cách hiển thị ở FE.

### Thứ tự xử lý đề xuất

1. **FE-NC-3, 4 và 6 · 01–02/01.** Sau khi BE trả ISO 8601 có `Z` hoặc độ lệch, tạo hàm dùng chung với `Intl.DateTimeFormat`, ngôn ngữ `vi-VN` và `timeZone: 'Asia/Ho_Chi_Minh'`. Áp dụng ở [đánh giá của tôi](../../web/src/features/orders/Orders.tsx) và [đánh giá, thư quản trị](../../web/src/features/admin/Operations.tsx), kể cả từng lần gửi. Không cộng thủ công 7 giờ. Xử lý ngày trống hoặc sai định dạng.
2. Giữ giá trị bộ lọc là ngày `YYYY-MM-DD` theo lịch Việt Nam. Với đánh giá, giữ cả hai ngày trong khóa truy vấn, đưa về trang 1 khi đổi lọc. Với lịch sử thư, đối chiếu trực tiếp API theo ngày để kiểm BE. Nếu thêm bộ lọc thời gian trên màn thư, truyền `tu_ngay` và `den_ngay` vào cả tham số và khóa truy vấn.
3. **FE-NC-1, 2 và 5 · 03–04/01.** Thử trình duyệt ở UTC và giờ Việt Nam. Đối chiếu ba màn với cùng một dữ liệu ngay trước và sau nửa đêm. Kiểm lại địa chỉ khi đặt hàng, xóa số điện thoại rồi đổi tên, gửi đánh giá và quay lại đơn. Chuẩn bị hình thư đã che thông tin và ảnh giao diện cho Khang đưa vào PDF.

### Cách kiểm lại và điều kiện bàn giao

Từ `CNM/web`, dùng các lệnh dưới đây sau khi cài gói phụ thuộc.

```powershell
node --test tests/reviews.test.mjs tests/profile.test.mjs tests/addresses.test.mjs
npm run lint
npm run build
```

Bổ sung ca thời gian cho hàm dùng chung. `2026-12-31T18:07:07Z` phải hiển thị 01:07:07 ngày 01/01/2027 ở cả hai múi giờ trình duyệt. Đính kèm ảnh danh sách và chi tiết cùng thời điểm gốc.

Trước 05/01, bổ sung vào [nhật ký](#bao-cao) mã việc, SHA hai repo, kết quả thực tế, bằng chứng đã che dữ liệu và việc còn vướng. Khi duyệt ngày 06/01, chạy lại ca trọng tâm trên bản dự kiến chốt 07/01. Đề xuất dành 08–10/01 cho diễn tập và kiểm tra lại lỗi phát sinh.

---

> **Lịch sử đến 31/12/2026.** Các phần bên dưới ghi nhận từng phiên bản cũ. Dùng [việc sau merge ngày 01/01](#hien-tai) để chọn việc tiếp theo hoặc mở [bảng phân công đã cập nhật](#pham-vi).

<a id="kiem-tra-3112"></a>

## Sửa ngày đánh giá, nhật ký thư và làm mới đơn sau khi gửi · 31/12/2026

**Kiểm tra chung trên develop** · [FE 91af4a5](https://github.com/ThoKhang/CNM/commit/91af4a59e3d78cc9103d9beb3c3479f73478a52c) · [BE a6e655f](https://github.com/ThoKhang/CNM-be/commit/a6e655f085c46e37d5db46f7a15f3978d36444bd) · [Sáu mã việc FE](#pham-vi) · [Nhật ký](#bao-cao)

**Ước tính chung FE và BE · 85,1%**. Trong 37 yêu cầu có 26 mục đã có luồng chính, 11 mục một phần và 0 mục chưa tích hợp. Mỗi mục một phần tính 0,5 điểm. Đây là kết quả rà soát kỹ thuật, chưa thay thế nghiệm thu.

**Còn một phần** · K11-06, A12-06, A14-01, H01-01 đến H01-08.

### Đã hoàn thành và kiểm chứng

- [x] [FE #42](https://github.com/ThoKhang/CNM/pull/42) đã sửa lưu hồ sơ. Xóa số rồi chỉ đổi tên vẫn nhận `null`. Trong lúc PATCH chậm, ô nhập bị khóa. Đổi tên admin, tải lại vẫn đúng. Đã thêm địa chỉ 201 trong luồng đặt hàng.
- [x] [FE #41](https://github.com/ThoKhang/CNM/pull/41) chặn mã dòng sai `?item=999999`, không còn chọn dòng đầu. Lịch sử cá nhân hiển thị nhận xét. [FE #40](https://github.com/ThoKhang/CNM/pull/40) đọc danh sách và chi tiết nhật ký từ API, địa chỉ người nhận được che.

### Lỗi và việc chưa hoàn thành

Lúc 01:32–01:33 ngày 31/12 giờ Việt Nam, thư và đánh giá lại hiển thị ngày 30/12. Lọc 31/12 trả 0, lọc 30/12 trả 1 ở mỗi trang. Khách đã gửi đánh giá vẫn có thể bấm nút viết ở chi tiết đơn. BE chặn lần hai bằng 422.

### Các bước xử lý

1. **FE-NC-3, 4 và 6.** Sau khi BE trả ISO 8601 có múi giờ, dùng chung bộ định dạng `vi-VN` với `timeZone` là `Asia/Ho_Chi_Minh`. Sửa [trang sản phẩm](../../web/src/features/catalog/Product.tsx#L516), [lịch sử cá nhân](../../web/src/features/orders/Orders.tsx#L351), [quản trị đánh giá](../../web/src/features/admin/Operations.tsx#L294), danh sách và chi tiết thư ở dòng 557, 623. Không tự cộng 7 giờ lần nữa.

2. Gửi `tu_ngay` và `den_ngay` theo ngày người dùng chọn. Để API chuyển khoảng lọc sang UTC. So cùng bản ghi ở danh sách, chi tiết và sau tải lại, kể cả khi trình duyệt đặt múi giờ khác.

3. Trong [xử lý gửi đánh giá](../../web/src/features/orders/Orders.tsx#L213), làm mới cả `orderDetailKey(id)` từ [orderApi](../../web/src/features/orders/orderApi.ts#L139) khi nhận 201 hoặc 422 `DA_DANH_GIA`. Phối hợp Công Huy để ẩn nút đúng dòng. Nếu 422 vì nội dung sai, giữ bản nháp và hiện lỗi trường.

4. **FE-NC-5.** Thu bằng chứng đã che người nhận cho tám loại thư. Ghi tách kết quả từng lần thử, kết quả cuối của sự kiện và việc thư đã đến hộp nhận hay mới ghi log.

### Kiểm tra lại và báo cáo

Dùng hai dòng đơn và hai tab, chỉ đánh giá dòng thứ hai. Kiểm lịch sử, điểm trung bình, màn admin, thông báo gửi trùng và ngày 31/12. Kiểm lại xóa số và đổi tên khi mạng chậm.

Tại `CNM/web`, chạy các lệnh sau.

```powershell
node --test tests/profile.test.mjs tests/addresses.test.mjs tests/reviews.test.mjs
```

Ghi thêm vào [nhật ký](#bao-cao) mã việc, PR hoặc SHA hai repo, dữ liệu thử, kết quả mong đợi và thực tế, minh chứng đã che thông tin riêng và phần còn vướng. Chỉ tự xác nhận các ca đã chạy.

---

<a id="kiem-tra-3012"></a>

## Lịch sử rà soát develop · 30/12/2026

> Các số liệu và ô việc dưới đây thuộc lần kiểm tra trước. Dùng [kết quả sau khi ghép PR #38](#hien-tai) để xác định việc cần làm tiếp.

**Bản đã kiểm tra** · [FE 77d0f7e](https://github.com/ThoKhang/CNM/commit/77d0f7e91b0fcb96ca27398dfc5bda34e287bf02) · [BE 4dd5d5a](https://github.com/ThoKhang/CNM-be/commit/4dd5d5ab4edd21fd49f76081e5abbb1ff9d9d828) · [Phạm vi](#pham-vi) · [Ghi kết quả](#bao-cao)

**Kết quả đã ghi nhận** · [FE #35](https://github.com/ThoKhang/CNM/pull/35) đã ghi được đánh giá cho dòng thứ hai, hiển thị lịch sử cá nhân và điểm 5/5 trên sản phẩm. Các bước cần sửa dưới đây tập trung vào hồ sơ và chọn đúng dòng.

**Tiến độ chung của Trương Ngọc Châu ở hai repo** · 13/37 mục có luồng chính, 18 mục làm một phần, 6 mục thiếu tích hợp. Ước tính **59,5%** khi mỗi mục một phần tính 0,5 điểm. Đây là số liệu rà soát kỹ thuật, chưa có xác nhận nghiệm thu.

- Đang làm hoặc còn phải kiểm chứng · K02-02, K06-12, K11-01, K11-04 → K11-06, A12-01 → A12-02, A12-04, H01-01 → H01-09.
- Chưa có luồng thực tế đầy đủ · A01-04, A14-01 → A14-05.

### 1. Sửa ngay việc ghi lại số đã xóa và mất nội dung đang gõ · K02-02

- [ ] Đăng nhập tài khoản thử. Lưu số điện thoại, tải lại trang, xóa số và lưu. Phản hồi trả `null` nhưng ô vẫn hiện số cũ. Chỉ sửa tên rồi lưu lần nữa, số cũ bị gửi trở lại. Trong [Account.tsx](../../web/src/features/account/Account.tsx#L110), tách hồ sơ đăng nhập khỏi hồ sơ mẫu. Khi đã có phiên, lấy bản nháp nếu có, tiếp đến là `user.so_dien_thoai` và cuối cùng là chuỗi rỗng. Giữ nguyên chuỗi rỗng lúc sửa và gửi giá trị xóa theo hợp đồng API.
- [ ] Làm chậm `PATCH /api/v1/me` khoảng 950 ms, bấm lưu rồi gõ tên khác. Phản hồi cũ đang xóa phần mới gõ. Chụp giá trị lúc gửi, chỉ dọn trường chưa bị sửa tiếp hoặc khóa trường khi đang lưu. Nếu lưu lỗi, giữ bản nháp và báo đúng trường. Đổi tài khoản phải bỏ bản nháp cũ.
- [ ] Tải lại và đọc `GET /api/v1/me`. Số vẫn trống sau lần đổi tên. Tên sửa sau cùng phải còn trên ô nhập hoặc đã được lưu đúng.

### 2. Chặn đánh giá nhầm sản phẩm · K06-12, K11, A12

- [ ] Mở đơn đã giao có hai sản phẩm, sửa liên kết thành `?item=999999`. [Orders.tsx](../../web/src/features/orders/Orders.tsx#L223) đang chọn `dong[0]` khi không khớp. Nếu có mã sai, hiện thông báo và chặn gửi. Nếu thiếu mã và có nhiều dòng, yêu cầu chọn. Trước khi gửi, đối chiếu lại mã chi tiết với đơn hiện tại.
- [ ] Cùng Công Huy chỉ cho phép đánh giá dòng của chính khách, đã giao và chưa đánh giá. Sau HTTP 201 cập nhật dòng, danh sách cá nhân và điểm sản phẩm. Khi gặp 422 do trùng, tải lại trạng thái. Thử thêm tải lại trang và quay về bằng nút Back.
- [ ] Dùng [reviewApi.ts](../../web/src/features/orders/reviewApi.ts) để nối phân trang ở [trang sản phẩm](../../web/src/features/catalog/Product.tsx) và [quản trị](../../web/src/features/admin/Operations.tsx). Thêm bộ lọc sản phẩm, đưa về trang đầu khi đổi lọc. Tách kiểu dữ liệu công khai để trang sản phẩm vẫn chạy khi BE bỏ mã đơn và mã người dùng.

### 3. Thay dữ liệu mẫu quản trị · A01-04, A14-01 → A14-05

- [ ] Trong [AdminProfile](../../web/src/features/admin/Dashboard.tsx), nối thông tin tài khoản thật sau khi xác nhận quyền sửa. Giữ riêng phần đổi mật khẩu. Trong [MailLog](../../web/src/features/admin/Operations.tsx#L357), thay 8 dòng mẫu bằng danh sách, bộ lọc loại và trạng thái, chi tiết và lý do lỗi đã che. Khi API chưa có, hiển thị chưa khả dụng. Thử danh sách rỗng, từ chối quyền và lỗi tải.

### Kiểm tra và bàn giao FE-NC

Chạy trong [CNM/web](../../web/README.md) sau khi cài phụ thuộc.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Đính kèm hai lần lưu hồ sơ, trường hợp mã sai không phát sinh POST và ảnh trang 2 sau lọc. Kiểm tra khách, admin và người chưa đăng nhập. Cùng Khang thử mở bản bàn giao trên máy khác theo B06.

Ghi thêm một dòng vào [nhật ký](#bao-cao) với mã yêu cầu, PR hoặc SHA hai repo, ca đạt và ca còn lỗi. Che dữ liệu cá nhân, khóa và thông tin phiên. Theo B05, nếu có thêm thư viện hoặc tài sản, ghi nguồn và cập nhật hướng dẫn cài đặt trong PR.

---

> **Lịch sử trước lần kiểm tra này** · Các ghi chú dưới đây phản ánh phiên bản tại thời điểm ghi. Dùng [kết quả mới nhất](#hien-tai) để xác định thứ tự xử lý.

<a id="ra-soat-2912"></a>

## Sau khi ghép BE #44 · 29/12/2026

**Bản develop** · FE [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) · BE [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) · [Sáu mã việc](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Nhật ký](#bao-cao)

| Đã xong chức năng chính | Còn một phần hoặc chờ kiểm chứng | Chưa có bản tích hợp hoặc bằng chứng |
|---|---|---|
| `FE-NC-1` | `FE-NC-2` | `FE-NC-3`, `FE-NC-4`, `FE-NC-5`, `FE-NC-6` |

**Đã làm và kiểm chứng.** Trang khách đã đọc và cập nhật tên, số điện thoại, ảnh đại diện và địa chỉ qua API. Đã tạo địa chỉ trong luồng đặt và dùng lại khi mua. Kiểm thử trước đó xác nhận thay ảnh, chặn tệp sai định dạng hoặc quá lớn.

**Lỗi và phần chưa hoàn thành.** Đã tái hiện hai lỗi. Sau khi lưu số, tải lại rồi xóa, `/me` trả `null` nhưng form hiện số cũ. Chỉ đổi tên rồi lưu khiến số quay lại DB. Khi phản hồi PATCH chậm, nội dung gõ thêm trong lúc chờ cũng bị xóa. Hồ sơ quản trị, đánh giá và lịch sử thư còn dùng mẫu.

### Việc cần làm tiếp

1. **30/12 · Số bị khôi phục.** Tại [Account.tsx](../../web/src/features/account/Account.tsx#L111) tách tài khoản có phiên khỏi dữ liệu mẫu. Đọc `draftSoDienThoai ?? (user ? (user.so_dien_thoai ?? '') : profile.phone)`. Giá trị rỗng khi lưu vẫn gửi `null`. Kiểm ô nhập, dữ liệu gửi PATCH và GET sau khi tải lại.
2. **30/12 · Sửa khi mạng chậm.** Giữ phản hồi PATCH vài giây, gõ tiếp sau lúc bấm lưu. Khóa ô trong lúc gửi hoặc lưu bản chụp lúc gửi rồi chỉ xóa bản nháp nếu người dùng chưa sửa thêm. Giữ kiểm tra chủ phiên. Khi 422, giữ nội dung và hiển thị lỗi theo trường.
3. **31/12 · Hồ sơ và đánh giá.** Nối hồ sơ tại [Dashboard.tsx](../../web/src/features/admin/Dashboard.tsx) với `/me`. Kiểm menu và ảnh sau tải lại. Với Công Huy, lấy mã dòng đơn đã giao để hiện nút đánh giá, khóa khi đang gửi, tải lại nhận xét và sao trung bình sau thành công.
4. **Đến 02/01 · Quản trị.** Nối [Operations.tsx](../../web/src/features/admin/Operations.tsx) với API đánh giá và nhật ký gửi khi BE sẵn sàng. Nhóm các lần gửi theo mã sự kiện, hiển thị trạng thái thật. Thu hình tám thư đã che dữ liệu, ghi nguồn và kiểm PDF mở được.

### Kiểm tra trước khi báo hoàn thành

FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. Chạy từ `CNM/web` sau khi cài thư viện. Các bài hiện có kiểm tra địa chỉ và HTTP. Cần bổ sung ca riêng cho hai lỗi hồ sơ.

```powershell
node --test tests/addresses.test.mjs tests/http.test.mjs
npm.cmd run build
```

**Điều kiện đạt.** Sau xóa số → F5 → đổi tên → F5, cả ô số và API vẫn trống. Phản hồi cũ không xóa bản nháp mới. Kiểm thêm đổi tài khoản lúc lưu, màn hình nhỏ, lỗi 422 và ảnh không hợp lệ.

Ghi kết quả thực tế vào [nhật ký](#bao-cao) kèm hai mã commit và bằng chứng đã che dữ liệu. Gom bản thảo của nhóm ngày 31/12, hoàn tất tự kiểm trước 05/01/2027, duyệt chéo 06/01 và chốt nội bộ 07/01.

> **Lịch sử trước BE #44.** Các nhận xét và việc dự kiến trong những lần rà soát bên dưới phản ánh phiên bản khi đó. Dùng [mục hiện tại](#hien-tai) và [sáu mã việc đã cập nhật](#pham-vi) để giao việc tiếp.

## Lịch sử rà soát ngày 29/12/2026 trước BE #44

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

<a id="sau-merge-2912"></a>

**Bắt đầu ở FE-NC-2.** Sửa việc ghi lại số đã xóa trước, rồi xử lý phản hồi chậm và dùng chung form cho quản trị. [FE #29](https://github.com/ThoKhang/CNM/pull/29) ở `9e91b50` đã ghép với [BE #38](https://github.com/ThoKhang/CNM-be/pull/38) trên BE `668fa96`. Các đường dẫn API dưới đây dùng tiền tố `/api/v1`.

| Mã việc | Đã làm và kiểm chứng | Phần còn lại |
| --- | --- | --- |
| FE-NC-1 · K03 | [Sổ địa chỉ](../../web/src/features/account/AddressBook.tsx) đã dùng API. Checkout dùng được ID địa chỉ đã lưu từ đợt trước. | Thử đổi mặc định ở hai tab và xóa địa chỉ đã chọn khi checkout đang mở. |
| FE-NC-2 · K02-01 đến 03 | [Hồ sơ khách](../../web/src/features/account/Account.tsx#L99) đã gọi PATCH, tải ảnh và đọc lại tài khoản. Tên và số hợp lệ còn sau tải lại. Ảnh mới hiện ở form và thanh bên. | Xử lý bốn vấn đề bên dưới. A01-04 phía quản trị còn thiếu tích hợp. |
| FE-NC-3, 4 · K06-12, K11 | Có giao diện nhận xét và màn hình quản trị mẫu. | Nối đánh giá theo dòng đã giao, điểm trung bình, bộ lọc, lịch sử khách và quản trị. |
| FE-NC-4, 5, 6 · H01 | Có giao diện nhật ký mẫu. | Nối dữ liệu từng lượt gửi, đối chiếu tám thư, tổng hợp minh chứng và PDF. |

### Sửa hồ sơ theo thứ tự

#### 1. Số điện thoại đã xóa tự xuất hiện và có thể được lưu lại

1. Đăng nhập tài khoản thử có số điện thoại. Nếu đang trống, nhập số hợp lệ, lưu rồi **tải lại trang** để phiên mở với số đó.
2. Xóa số và lưu. Trong Network, `PATCH /me` trả 200 và `GET /me` có `data.so_dien_thoai = null`. Ô nhập vẫn hiện số cũ. Chỉ sửa tên và lưu tiếp sẽ gửi lại số cũ vào MySQL.
3. Tại [Account.tsx dòng 111](../../web/src/features/account/Account.tsx#L111), `profile.phone` được khởi tạo từ [dữ liệu lúc mở phiên](../../web/src/demo.ts#L99). Khi đặt lại bản nháp, `null` từ máy chủ làm form lấy lại giá trị ban đầu. Chỉ dùng hồ sơ mẫu khi thực sự ở chế độ mẫu. Có thể tách giá trị như sau.

```tsx
const savedPhone = user ? (user.so_dien_thoai ?? '') : profile.phone
const soDienThoai = draftSoDienThoai ?? savedPhone
```

4. Giữ chuỗi rỗng khi khách đang sửa. Khi xóa, gửi `so_dien_thoai: null`. Nếu chỉ gửi trường thay đổi, bỏ trường số trong yêu cầu sửa riêng tên. Sau hai lần lưu và F5, ô phải trống và `GET /me` vẫn trả `null`.

#### 2. Phản hồi chậm làm mất phần vừa nhập

Làm chậm PATCH 1,5 giây trên môi trường thử. Lưu tên A rồi nhập B trước khi nhận phản hồi. [Đoạn đặt lại bản nháp](../../web/src/features/account/Account.tsx#L133) làm mất B.

- Dùng chung trạng thái bận cho hai ô sửa, nút lưu và chọn tệp khi `saving` hoặc `uploadingAvatar` bật. Chặn gửi lặp trong hàm xử lý, mở lại trong `finally`. Nếu muốn cho sửa tiếp, chỉ xóa bản nháp khi nó còn khớp giá trị đã gửi.
- Thử cả 200, 422 và lỗi mạng. Khi lỗi phải giữ nội dung khách đã nhập. Khi đổi tài khoản, bỏ phản hồi của phiên cũ. Kiểm tra chỉ có một PATCH cho một lần bấm.

#### 3. Hồ sơ quản trị chưa lưu

Tại `/admin/ho-so`, bấm lưu không gửi PATCH. F5 làm mất nội dung. [AdminProfile](../../web/src/features/admin/Dashboard.tsx#L7) đang gọi thông báo mẫu. Tách phần đọc hồ sơ, lưu và tải ảnh của khách thành hook hoặc form dùng chung. Lấy tài khoản hiện hành từ `useAuth`, dùng [HTTP client](../../web/src/lib/http/client.ts), chỉ gửi `ho_ten` và `so_dien_thoai`. Đặt email và tên đăng nhập ở chế độ chỉ đọc. Giữ phần đổi mật khẩu riêng.

Sau lưu, đồng bộ tài khoản với dữ liệu trả về. Thử bằng tài khoản admin, kiểm Network có PATCH 200, F5 vẫn thấy tên mới và vai trò giữ nguyên. Đăng nhập lại bằng khách để kiểm hai hồ sơ tách biệt.

#### 4. Ảnh ngang bị ép vuông

Ảnh 120 × 62 hiển thị 42 × 42 với `object-fit: fill`. Trong [CSS tài khoản](../../web/src/features/account/account.css), áp dụng `object-fit: cover` và `object-position: center` cho `img.avatar`. Giữ khung vuông, dùng chữ cái khi thiếu ảnh. Kiểm cả thanh bên, [menu quản trị](../../web/src/features/admin/Layout.tsx#L75), menu khách và vị trí dùng hồ sơ ở checkout. Khi gửi lỗi, trả về ảnh đã lưu và chỉ hiển thị một thông báo rõ ràng. Thử ở 375 px và desktop với ảnh ngang, dọc, tệp sai loại và ảnh lớn hơn 2 MB.

### Làm tiếp sau hồ sơ

1. **FE-NC-1** · Dùng hai địa chỉ thật trên DB thử. Sau đổi mặc định, tải lại checkout. Nếu địa chỉ đang chọn đã bị xóa, làm mới danh sách và yêu cầu chọn lại trước khi báo giá.
2. **FE-NC-3, 4** · Theo [hợp đồng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md#L40), nhận `ma_chi_tiet_don_hang` từ Công Huy. Trong [lịch sử cá nhân](../../web/src/features/orders/Orders.tsx#L183) chỉ mở form 1–5 sao cho dòng đã giao, chưa đánh giá. Sau POST thành công, khóa đúng dòng, tải lại lịch sử và [điểm trang xe](../../web/src/features/catalog/Product.tsx#L451). Thử hai dòng độc lập, đơn chưa giao và gửi trùng. Phối hợp BE trước khi đánh dấu đã nối.
3. **FE-NC-4, 6** · Thay dữ liệu mẫu của [Ratings và MailLog](../../web/src/features/admin/Operations.tsx#L164). Lọc sao, sản phẩm và ngày. Với thư, nhóm theo `ma_su_kien`, xếp theo `lan_thu`. Hiển thị riêng trạng thái cuối và kết quả từng lượt. Kiểm một lần lỗi rồi thành công vẫn thấy đủ hai dòng, chỉ quản trị được đọc.
4. **FE-NC-5** · Gom bản thảo ngày 31/12, đối chiếu tám thư với BE ngày 02/01, bổ sung ảnh đã che thông tin cá nhân trước 05/01. Ghi rõ phiên bản, màn hình mẫu hay API thật, thử mở PDF và kiểm liên kết.

### Kiểm tra trước khi gửi lại

Từ `CNM/web` chạy `npm run lint`, `npm test` và `npm run build`. Bản sau merge đã đạt lint, 139/139 bài và build. PR #29 chưa bổ sung bài tự động cho form. Thêm ca hồi quy cho cả hai lần lưu số và phản hồi đến chậm. Ghi riêng kết quả Chrome, trạng thái API và ảnh trước/sau F5 vào [nhật ký](#bao-cao).

---

> **Lịch sử trước đợt ghép này.** Các mục từ 28/12 trở về trước phản ánh phiên bản cũ. Xem [việc hiện tại](#hien-tai) và [nhật ký sau merge](#bao-cao) khi bắt đầu làm.

<a id="moc-2812"></a>

<details>
<summary>Lịch sử ngày 28/12 · dùng để so sánh với kết quả mới</summary>

## Cập nhật ngày 28/12/2026

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao)

**Đã kiểm chứng.** [AddressBook](../../web/src/features/account/AddressBook.tsx) và [addressApi](../../web/src/features/account/addressApi.ts) đọc danh sách, thêm, sửa, xóa, đặt mặc định. Màn địa chỉ gọi API thành công. Đã có bản xem trước tám loại thư và giao diện quản trị nhận xét, lịch sử thư.

**Việc còn vướng.** Luồng đặt hàng thật ở `CartCheckout` chưa dùng địa chỉ vừa lưu. Hồ sơ và ảnh trên [Account](../../web/src/features/account/Account.tsx) còn lưu ở React. Nhận xét và lịch sử thư quản trị ở [Operations](../../web/src/features/admin/Operations.tsx) đang hiển thị mẫu. Chưa thể dùng các bản xem trước để xác nhận khách đã nhận email.

### Thứ tự xử lý đề xuất

1. **28–29/12 · FE-NC-1, 3.** Tách phần chọn địa chỉ dùng lại cho checkout. Sau khi lưu, trả `ma_dia_chi` từ API cho Công Huy, cập nhật danh sách và xin báo giá lại. T1 thử hai địa chỉ, đổi mặc định, tạo địa chỉ ngay khi mua, tải lại, xóa và mô phỏng mất mạng. Không tự lấy địa chỉ mẫu khi phiên hết hạn.
2. **29–30/12 · FE-NC-2, 3.** Nối cập nhật hồ sơ và ảnh sau khi chốt API. Kiểm lại bằng tải lại trang. Với đánh giá, truyền ID dòng mua đã giao, cho chọn 1–5 sao, hiển thị kết quả lưu và lỗi trùng. T2 thử đơn có hai dòng và đơn chưa giao, đồng bộ phần nhận xét trang xe.
3. **30/12–02/01 · FE-NC-4, 5, 6.** Nối lọc đánh giá và nhật ký theo mã sự kiện, loại thư, kết quả. T3–T4 mở một mã có lần đầu lỗi tạm thời và lần hai thành công, hiện đủ hai dòng đúng thứ tự và chỉ một kết quả cuối. Cùng Minh Huy đối chiếu tám mẫu với thư thử, che địa chỉ và liên kết riêng trước khi lưu minh chứng.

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
| `FE-NC-1` · Địa chỉ | **Một phần** | Đã nối danh sách, thêm, sửa, xóa và đổi địa chỉ mặc định. Còn bước tự chọn địa chỉ vừa lưu khi đặt hàng. |
| `FE-NC-2` · Hồ sơ | **Một phần** | Có trang hồ sơ khách và quản trị, xem trước ảnh, đã gắn phần đổi mật khẩu. Thay đổi hồ sơ còn ở trình duyệt. |
| `FE-NC-3` · Đánh giá trên trang xe | **Mẫu** | Có khu vực hiển thị nhận xét trên trang sản phẩm. Chưa lấy điểm và danh sách từ đơn đã giao. |
| `FE-NC-4` · Quản trị | **Mẫu** | Có màn quản trị đánh giá và nhật ký thư. Chưa thao tác trên dữ liệu thật. |
| `FE-NC-5` · Minh chứng thư | **Một phần** | Có 8 mẫu thư xem trước. Cần ảnh đối chiếu với thư đã nhận và cập nhật PDF. |
| `FE-NC-6` · Lịch sử gửi | **Còn thiếu** | Cần nhóm lịch sử theo mã sự kiện và hiển thị từng lần gửi, trạng thái chờ, dừng hoặc cần xác minh. |

### Lỗi và phần còn vướng

**Cần kiểm tra khi mất mạng hoặc hết phiên.** [AddressBook](../../web/src/features/account/AddressBook.tsx#L89) có thể tạo ID tạm, hiện thông báo xem trước rồi trả kết quả qua `finish(localSaved)`. Chưa có bằng chứng mất dữ liệu trên máy chủ. Khi ghép đặt hàng, cần bảo đảm chỉ ID từ [API địa chỉ](../../web/src/features/account/addressApi.ts) được dùng trong báo giá.

**Còn thiếu tích hợp.** [Hồ sơ khách](../../web/src/features/account/Account.tsx#L79) và [hồ sơ quản trị](../../web/src/features/admin/Dashboard.tsx#L11) chưa lưu thay đổi vào MySQL. [Các mẫu thư](../../web/src/features/support/mailData.ts) cho thấy nội dung dự kiến. Chưa có căn cứ xác nhận cả 8 thư đã tới hộp nhận.

### Việc cần làm tiếp và cách kiểm tra

1. `FE-NC-1` · Thử T1 với hai địa chỉ, đổi mặc định và thêm địa chỉ ngay tại bước đặt hàng. Chọn ID do Laravel trả về, tải lại phải giữ đúng lựa chọn. Ngắt mạng khi thêm, sửa, xóa và đặt mặc định. Ở chế độ API cần giữ bản nháp, báo chưa lưu và chặn chọn ID tạm.
2. `FE-NC-2` · Nối `PATCH /me` và `POST /me/avatar` khi BE sẵn sàng. Cập nhật ảnh trên menu, trang khách và quản trị sau khi lưu. Thử ảnh lỗi, hết phiên và tải lại. Giữ riêng phần đổi mật khẩu, liên kết xã hội của Minh Huy.
3. `FE-NC-3`, `FE-NC-4` · Cùng Công Huy thử T2 với đơn đã giao có hai dòng và đơn chưa giao. Mỗi dòng đã giao được chấm 1–5 sao một lần. Giao khối điểm trung bình và lọc sao cho Đức Huy. Kiểm tra tìm, lọc theo ngày, sản phẩm và sao ở Admin.
4. `FE-NC-6`, `FE-NC-5` · Ghép `/admin/mail-logs`. T3, T4 lọc thư lỗi, mở một sự kiện có hai lượt, thấy đúng kết quả từng lượt và thông tin đã che. Đối chiếu 8 loại thư với Mailtrap, tách ảnh mẫu và ảnh đã nhận trong PDF. Cùng Khang kiểm tra bộ nộp B06.

Sau khi làm xong, ghi kết quả thực tế vào [báo cáo cá nhân](#bao-cao) theo đúng mã việc và ca đã chạy. Đính kèm ảnh giao diện, yêu cầu API và kích thước màn hình. Ghi rõ phần còn chờ và che thông tin riêng.

</details>

<a id="sau-pr-18"></a>

<details>
<summary>Lịch sử kiểm tra từ 25/12 đến trước đợt ghép 6 PR · Xem để đối chiếu</summary>

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [kết quả mới nhất](#hien-tai) để chọn việc tiếp theo.

## Phân công tại thời điểm 27/12/2026 · FE `0509d6d`

**FE-NC-4, 5, 6 · A14-01 đến A14-05.** [Mẫu email](../../web/src/features/support/Mail.tsx) giúp kiểm bố cục. Bằng chứng gửi là thư trong hộp thử và lịch sử phía BE.

1. Tại `/admin/email`, thay dữ liệu mẫu ở [MailLog](../../web/src/features/admin/Operations.tsx) sau khi API quản trị sẵn sàng. Chốt với BE mã sự kiện, số lượt, loại thư, giờ, kết quả từng lượt và trạng thái chung. Chi tiết cần che địa chỉ và nguyên nhân lỗi nhạy cảm.
2. Lọc theo loại và kết quả. Với một thư lỗi tạm rồi thành công, phải thấy hai lượt và một kết quả cuối thành công. Hiển thị riêng trường hợp cần đối soát. Không tự phát lại thư khi tải trang, đổi bộ lọc hoặc mở chi tiết.
3. Kiểm admin, khách và phiên hết hạn. Ghi trạng thái trống, đang tải và lỗi API. Đính kèm ảnh quản trị và ảnh Mailtrap đã che dữ liệu với cùng mã thử. Nếu chỉ có mẫu, ghi rõ chờ API và chưa đánh dấu A14 đạt.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#nc)

### Phần đã làm và kết quả kiểm thử

`cf51ae5` đã vào `develop` qua `9426a05`. [Sổ địa chỉ](../../web/src/features/account/AddressBook.tsx) hỗ trợ thêm, sửa, xóa, đặt mặc định và hiển thị lỗi từng trường. [4/4 bài địa chỉ](../../web/tests/addresses.test.mjs) đạt, gồm chọn lại địa chỉ thứ hai ở checkout. Mã hiện tại nằm trong `CNM/web`. Ghi chú `CNM-be/web` ở nhật ký 20/12 mô tả thời điểm trước khi ghép.

### Lỗi và giới hạn hiện tại

Đăng nhập mẫu rồi mở `/tai-khoan/dia-chi`, API trả 401 vì chưa có phiên Sanctum. [Lớp gọi API](../../web/src/features/account/addressApi.ts) cho xem trước khi gặp 401, 419 hoặc mất mạng. Các thay đổi trong chế độ đó mất khi tải lại. Chưa xác minh được việc lưu địa chỉ từ trình duyệt vào MySQL.

### Việc còn lại theo thứ tự ưu tiên

1. Cùng Minh Huy tách rõ xem mẫu và sử dụng API. Hết phiên thì yêu cầu đăng nhập lại, lỗi mạng cho phép thử lại. Chỉ báo lưu thành công sau khi máy chủ xác nhận.
2. Với Công Huy, tạo hai địa chỉ, chọn địa chỉ thứ hai, tải lại trang rồi mở `/thanh-toan`. T1 phải trả đúng ID đã lưu. Kiểm tra lỗi 422 và trường hợp không có địa chỉ. Kiểm tra tài khoản khóa không thấy dữ liệu cũ.
3. Làm hồ sơ, ảnh đại diện, đánh giá theo dòng đơn, quản trị đánh giá và nhật ký email (`FE-NC-2–6`). Thử T2–T4. Gom ảnh cho PDF, ghi rõ ảnh nào dùng dữ liệu mẫu, ảnh nào dùng API.

</details>

## Kết quả chịu trách nhiệm tại CNM

Hồ sơ, địa chỉ, đánh giá theo dòng mua và bộ lọc nhật ký mail, hiển thị kết quả từng lần gửi do MH điều phối.

**Điều kiện nghiệm thu chung** — Địa chỉ mặc định duy nhất, chỉ chủ dòng đã giao được đánh giá. Đối chiếu đủ tám mẫu trong Mailtrap.

### Nhánh và commit của Trương Ngọc Châu trên CNM

Dùng `featurefe/ngocchau-<chucnang>`. Giữ phần `featurefe/ngocchau-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `hoso`, `danhgia`, `email`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau ngocchau lichsumail "Đối chiếu lịch sử email theo từng lượt gửi"
```

## Đầu vào và người cần phối hợp

MH cung cấp /me cùng component liên kết, đổi mật khẩu. CH nhúng địa chỉ mới và nút đánh giá trong đơn đã giao. DH nhúng nhận xét tại chi tiết. Thu ảnh có chú thích của cả nhóm.

<a id="pham-vi"></a>

## Việc phải giao tại FE

Ngày cạnh mã là lịch gốc. Phần in đậm ghi [tiến độ ngày 01/01/2027](#hien-tai). Ô đánh dấu dành cho thành viên tự xác nhận sau khi có minh chứng.

- [ ] **FE-NC-1 · 21–23/12** — **Đã dùng địa chỉ thật khi đặt hàng.** Trang địa chỉ thêm, sửa, xóa, đặt mặc định, chọn địa chỉ mới ngay khi checkout. Hiển thị lỗi trường và trạng thái chưa có địa chỉ. Quận/huyện theo hợp đồng chung.
- [ ] **FE-NC-2 · 24–26/12** — **Đã sửa xóa số, lưu chậm và hồ sơ admin.** Kiểm lại xóa số, lưu chậm và đổi ảnh. Kiểm thông tin A01-04 sau tải lại. Phối hợp Minh Huy về liên kết mạng xã hội và đổi mật khẩu.
- [ ] **FE-NC-3 · 27–28/12** — **Đã nối đánh giá, điểm trung bình và lọc theo sao.** Khối nhận xét chi tiết cho DH, trung bình, số sao và lọc. Đồng bộ lựa chọn địa chỉ với form CH. Góp FAQ cho TK.
- [ ] **FE-NC-4 · 29–30/12** — **Đã chặn đánh giá lại trên đơn. Còn lỗi ngày ở lịch sử khách và quản trị.** Màn hình admin lịch sử mail và chi tiết lỗi đã che dữ liệu. Làm đánh giá từ dòng đã giao, chặn gửi trùng, lịch sử cá nhân và admin lọc theo ngày, sao, sản phẩm.
- [ ] **FE-NC-5 · 31/12–02/01** — **Cần bằng chứng nhận thư, ảnh cho PDF và kiểm bản dựng với Khang.** Đối chiếu tám loại email với trạng thái hiển thị. Gom ảnh và viết chú thích theo từng kịch bản. Ghi rõ hình nào là mô phỏng, hình nào là dữ liệu thật trong môi trường thử.
- [ ] **FE-NC-6 · 25–29/12** — **Đã đọc lịch sử và chi tiết thư. Còn lệch giờ hiển thị.** Hiển thị từng lần gửi trong nhật ký theo cùng mã sự kiện. Phân biệt đang đợi thử lại, lỗi đã dừng và trường hợp phải xác minh. Nhận thông tin từ cơ chế của MH.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Trương Ngọc Châu qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K02 · Quản lý tài khoản cá nhân | K02-01, K02-02, K02-03 | 26/12 |
| K03 · Quản lý địa chỉ giao hàng | Toàn bộ 5 dòng | 23/12 |
| K06 · Chi tiết sản phẩm | K06-12 | 28/12 |
| K08 · Đặt hàng (Checkout) | K08-03 | 26/12 |
| K11 · Đánh giá sản phẩm | Toàn bộ 6 dòng | 30/12 |
| A01 · Xác thực quản trị viên | A01-04 | 24/12 |
| A12 · Quản lý đánh giá | Toàn bộ 6 dòng | 30/12 |
| A14 · Quản lý email | Toàn bộ 5 dòng | 29/12 |
| H01 · Gửi email qua Mailtrap | H01-01, H01-02, H01-03, H01-04, H01-05, H01-06, H01-07, H01-08, H01-09 | 02/01 |

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [ ] **FE-NC-2 · Hồi quy hồ sơ** — Xóa số rồi chỉ sửa tên, tải lại vẫn trống. Không mất bản nháp khi PATCH chậm. Hồ sơ khách và admin lưu được, ảnh thay đúng và không méo. Đính kèm kết quả cho từng vai trò.

- [ ] **FE-NC-T1** — Đặt mặc định địa chỉ thứ hai và mở lại checkout được đúng lựa chọn.
- [ ] **FE-NC-T2** — Đơn chưa giao chưa hiện nút đánh giá, đơn đã giao có hai dòng đánh giá độc lập.
- [ ] **FE-NC-T3** — Lọc mail thất bại và đánh giá theo sao cho đúng kết quả. Không lộ token trong chi tiết hoặc ảnh.

- [ ] **FE-NC-T4** — Lọc lịch sử cùng mã sự kiện sau một lần thất bại rồi thành công, chỉ thấy thông báo đã ẩn dữ liệu nhạy cảm.

**Bằng chứng cần có** — Ảnh hồ sơ và địa chỉ đã che dữ liệu, clip đánh giá từng dòng, trang lọc thư và chỉ mục các hình dùng cho PDF.

**Phần đưa vào báo cáo chung** — Viết phần hồ sơ, đánh giá và email. Biên tập mục lục, thống nhất hình minh họa, kiểm ERD, phiên bản, liên kết và xuất PDF đã kiểm tra cùng TK. Tổng hợp bản đầu từ cả nhóm ngày 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Kết quả hiện tại** · [Kiểm tra chung ngày 01/01/2027](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và người duyệt xác nhận riêng.

Đã khôi phục hai dòng tự báo cáo và kiểm thử của Châu từ [272a965](https://github.com/ThoKhang/CNM/commit/272a9653532fe6891c5bdb2b011ffb4c98b275a9). Các ghi chú chờ PR hoặc chờ kiểm tra ở hai dòng đó thuộc thời điểm trước merge. Phần ký xác nhận cuối phiếu dành cho thành viên và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 01/01/2027 (UTC+7) | Kiểm tra chung · FE-NC · K11-06, A12-06, A14-01 | [Rà soát sau merge](#hien-tai) | `e0b9385` | `7abc19e` | Đánh giá và thư ghi sau nửa đêm vẫn hiện ngày hôm trước. | Sửa hiển thị sau khi thống nhất định dạng giờ với BE. |
| 31/12/2026 (UTC+7) | Kiểm tra chung · FE-NC | [Sau khi ghép PR #38](#kiem-tra-3112) | `91af4a5` | `a6e655f` | Đã sửa hồ sơ, chặn mã dòng sai, nối nhật ký thư và quản trị đánh giá. | Sửa múi giờ và làm mới chi tiết đơn sau khi đánh giá. |
| 30/12/2026 (UTC+7) | Kiểm tra chung · FE-NC · K02, K06, K11, A01, A12, A14 | [Đối chiếu sau merge](#kiem-tra-3012) | `77d0f7e` | `4dd5d5a` | Xóa số vẫn hiện số cũ. Mã dòng lạ chọn sản phẩm đầu. Gửi dòng đúng được 201, gửi trùng trả 422. | Sửa hồ sơ, chọn đúng dòng và phân trang. Hai màn admin còn dùng mẫu. |
| 20/12/2026 | `FE-NC-1` · `K03-01..05`, `K08-03` | Triển khai tại `CNM-be/web/src` (`demo.ts`, `addressModel.ts`, `addressApi.ts`, `AddressBook.tsx`, `Account.tsx`, `Shopping.tsx`, `account.css`, `tests/addresses.test.mjs`): trang địa chỉ thêm/sửa/xóa/đặt mặc định, bỏ ô nhập quận/huyện trên UI theo bộ máy 2 cấp (gửi `quan_huyen: null`), hiển thị lỗi từng trường (validation + `422`), trạng thái chưa có địa chỉ ở cả trang địa chỉ và checkout, chọn địa chỉ mới ngay khi checkout, đồng bộ mặc định khi mở lại checkout (`FE-NC-T1`). | Chưa commit trên `CNM` (đang ở `CNM-be/web` nhánh `featurebe/ngocchau-diachi`) | `BE-NC-1` cục bộ (`http://localhost:8080`, fallback xem trước khi `401`) | `oxlint`: **0 cảnh báo, 0 lỗi**; `node --test`: **11/11 đạt**; `tsc -b && vite build`: **thành công**. | Chờ đồng bộ mã FE sang `CNM` nhánh `featurefe/ngocchau-diachi` và test E2E với đăng nhập MH thật. |
| 25/12/2026 · **Kiểm tra chung** | FE-NC-1 · K03, K08-03 | Đồng bộ mã vào CNM qua `cf51ae5`, `9426a05` | `7954182` | `7dcdc53` | 4/4 bài đạt. Giao diện chuyển sang xem trước khi API trả 401 | Kiểm tra phiên và lưu địa chỉ sau tải lại |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-NC-1 đến FE-NC-6 · K02, K03, K08-03, K11, A12, A14 | [Đọc sổ địa chỉ và kiểm tra nguồn dữ liệu các màn](#sau-6-pr) | `c274890` | `d6ff801` | Có 5 thao tác địa chỉ. Xem trước khi mất mạng có thể trả ID tạm. | Thử T1 trước khi giao checkout, nối hồ sơ, đánh giá và lịch sử. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-NC-1, 3 · K03, K08-03 | Xác nhận phần sổ địa chỉ đã nằm trong CNM, cập nhật mốc sau báo cáo ở thư mục thử cũ. | [#7](https://github.com/ThoKhang/CNM/pull/7) · tích hợp `9426a05` | BE `7fc40ba` + dữ liệu 3D cục bộ | [Gọi API](../../web/src/features/account/addressApi.ts) từ sổ địa chỉ. Màn chọn ở checkout thật còn thiếu. | 29/12 giao ID địa chỉ vừa lưu cho Công Huy. |
| 29/12/2026 · **Kiểm tra chung** | FE-NC-1 đến FE-NC-6 · rà soát | [AddressBook.tsx](../../web/src/features/account/AddressBook.tsx) · Địa chỉ dùng được khi đặt hàng. Hồ sơ, đánh giá và lịch sử thư còn dữ liệu mẫu hoặc thiếu giao diện. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#kiem-tra-3112) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Hoàn thiện hồ sơ, đánh giá, nhật ký thật và gom bản thảo minh chứng. 31/12 · bản thảo, 02/01 · thư |
| 29/12/2026 | `FE-NC-2` · `K02-01..03`, `A01-04` | Nhánh `featurefe/ngocchau-hoso`: nối [Account.tsx](../../web/src/features/account/Account.tsx) với `PATCH /api/v1/me` và `POST /api/v1/me/avatar`, đồng bộ `useAuth().refreshMe(true)`, hiển thị avatar trên sidebar và form, xử lý lỗi `422` theo từng trường. | Nhánh `featurefe/ngocchau-hoso` | `BE-NC-2` (`featurebe/ngocchau-hoso`, `8455186`) | `oxlint`: **0 cảnh báo, 0 lỗi** (145 tệp); `Account.tsx` không lỗi TS. | Chờ ảnh minh chứng sau test tay trên trình duyệt và duyệt PR. |
| 29/12/2026 · **Sau merge** | FE-NC-2 · K02, A01-04 | Kiểm hồ sơ khách và quản trị bằng Chrome với Laravel và MySQL thử riêng. | [#29](https://github.com/ThoKhang/CNM/pull/29) · `9e91b50` | [#38](https://github.com/ThoKhang/CNM-be/pull/38) · BE `668fa96` | Lint, build và 139/139 bài đạt. Đã thử lưu, thay ảnh và lỗi 422. | [Sửa bốn vấn đề](#sau-merge-2912) trước khi chốt hồ sơ. |
| 29/12/2026 · **Rà soát sau BE #44** | FE-NC-1 đến FE-NC-6 | Đã ghép hồ sơ và địa chỉ khách. Ưu tiên sửa hai lỗi mất dữ liệu khi lưu, sau đó nối hồ sơ admin, đánh giá và lịch sử thư. | [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) | [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) | FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. [Chi tiết và cách kiểm](#hien-tai) | Châu kiểm tài khoản với Minh Huy, địa chỉ và dòng hàng với Công Huy. Thu bằng chứng tám thư của nhóm. |
| 29/12/2026 | `FE-NC-3, 4` · `K06-12`, `K11`, `A12` | Nhánh `featurefe/ngocchau-danhgia`: thêm [reviewApi.ts](../../web/src/features/orders/reviewApi.ts), nối đánh giá theo sản phẩm tại [Product.tsx](../../web/src/features/catalog/Product.tsx) (sao trung bình, thống kê, lọc sao), thêm nút đánh giá cho đơn `da_giao` tại [OrderViews.tsx](../../web/src/features/orders/OrderViews.tsx), nối gửi đánh giá & lịch sử cá nhân tại [Orders.tsx](../../web/src/features/orders/Orders.tsx), nối quản trị đánh giá tại [Operations.tsx](../../web/src/features/admin/Operations.tsx). | Nhánh `featurefe/ngocchau-danhgia` | `BE-NC-3, 4` (`featurebe/ngocchau-danhgia`) | `oxlint`: **0 cảnh báo, 0 lỗi** (156 tệp); `node --test`: **162/162 đạt**; `tsc -b && vite build`: **thành công** (6.34s). | Chụp ảnh minh chứng `FE-NC-T2` trên trình duyệt và tạo PR. |
| 30/12/2026 | `FE-NC-4, 6` · `A14-01..05` | Nhánh `featurefe/ngocchau-lichsumail`: thêm [mailLogApi.ts](../../web/src/features/support/mailLogApi.ts), nối `MailLog` trong [Operations.tsx](../../web/src/features/admin/Operations.tsx) với `GET /api/v1/admin/mail-logs` và `GET /api/v1/admin/mail-logs/{id}`, lọc theo mã sự kiện, mã đơn, loại thư, kết quả lượt gửi, trạng thái sự kiện, phân trang và hiển thị `cac_lan_thu`. | Nhánh `featurefe/ngocchau-lichsumail` (`f9964d4`) | `BE-NC-4, 6` (`featurebe/ngocchau-lichsumail`, `7f24434`) | `oxlint`: **0 cảnh báo, 0 lỗi** (166 tệp); `node --test`: **172/172 đạt**; `tsc -b && vite build`: **thành công** (3.91s). | Tạo và duyệt PR vào `develop`. |
| 30/12/2026 | `FE-NC-3, 4` · `K06-12`, `K11`, `A12` | Nhánh `featurefe/ngocchau-danhgia`: sửa [Orders.tsx](../../web/src/features/orders/Orders.tsx) chặn `?item=` không khớp (không rơi về `dong[0]`), yêu cầu chọn dòng khi đơn có nhiều sản phẩm; tách [reviewModel.ts](../../web/src/features/orders/reviewModel.ts) & `PublicReviewItem` trong [reviewApi.ts](../../web/src/features/orders/reviewApi.ts); thêm phân trang ở [Product.tsx](../../web/src/features/catalog/Product.tsx) & [Operations.tsx](../../web/src/features/admin/Operations.tsx) + lọc mã sản phẩm; viết `tests/reviews.test.mjs`. | Nhánh `featurefe/ngocchau-danhgia` (`00a8510`) | `BE-NC-3, 4` (`featurebe/ngocchau-danhgia`, `3f4be42`) | `oxlint`: **0 cảnh báo, 0 lỗi** (167 tệp); `node --test`: **175/175 đạt** (3 ca `reviews.test.mjs`); `tsc -b && vite build`: **thành công** (3.91s). | Tạo và duyệt PR vào `develop`. |
| 30/12/2026 | `FE-NC-2` · `K02-02`, `A01-04` | Nhánh `featurefe/ngocchau-hoso`: tách [profileModel.ts](../../web/src/features/account/profileModel.ts) & [profileApi.ts](../../web/src/features/account/profileApi.ts), sửa [Account.tsx](../../web/src/features/account/Account.tsx) không rơi về số mẫu khi `so_dien_thoai = null`, giữ nháp khi PATCH chậm & đổi tài khoản, nối [AdminProfile](../../web/src/features/admin/Dashboard.tsx) với `PATCH /me` & `POST /me/avatar`, viết `tests/profile.test.mjs`. | Nhánh `featurefe/ngocchau-hoso` (`3993fca`) | `BE-NC-2` (`featurebe/ngocchau-hoso`, `ca27d9f`) | `oxlint`: **0 cảnh báo, 0 lỗi** (168 tệp); `node --test`: **175/175 đạt** (3 ca `profile.test.mjs`); `tsc -b && vite build`: **thành công** (5.73s). | Tạo và duyệt PR vào `develop`. |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| A14-01 · 01/01/2027 | Xem thư hủy ở danh sách và từng lượt | 01:07:07 ngày 01/01 theo giờ Việt Nam | 18:07:07 ngày 31/12 ở cả hai nơi | Lỗi múi giờ | [Kiểm tra chung](#hien-tai) |
| K11-06, A12-06, A14-01 · 31/12/2026 | Tạo đánh giá và thư sau nửa đêm Việt Nam | Hiện ngày 31/12 tại danh sách và chi tiết | Hai màn hiển thị 30/12, lọc ngày 31 không thấy | Lỗi ngày giờ | [Kết quả chung](#kiem-tra-3112) |
| FE-NC-T1 · 20/12/2026 | Chạy `tests/addresses.test.mjs` (`FE-NC-T1`) + bật Vite `http://localhost:5173` (mô phỏng khi chưa có đăng nhập MH) | Đặt mặc định địa chỉ thứ 2 → mở lại `/thanh-toan` chọn đúng địa chỉ thứ 2 | `node --test` đạt 11/11 (`applyDefaultAddress` + `resolveDefaultAddress` chọn đúng id `'2'`); đang mở Vite để test tay trên trình duyệt | Đạt unit test (mô phỏng; chờ E2E sau khi có login MH) | `CNM-be/web/tests/addresses.test.mjs` |
| FE-NC-T2 | — | — | — | Chưa chạy | — |
| FE-NC-T3 | — | — | — | Chưa chạy | — |
| FE-NC-T4 | — | — | — | Chưa chạy | — |
| FE-NC-T1 · một phần · 25/12/2026 | `node --test tests/addresses.test.mjs` từ `web/`, mở sổ khi chưa có phiên | Đúng địa chỉ mặc định và biết trạng thái lưu | Hàm chọn đúng ID, Chrome nhận 401 rồi xem trước | Đạt kiểm thử hàm, chờ phiên thật | [Bài kiểm tra](../../web/tests/addresses.test.mjs) |
| FE-NC-1 · sau 6 PR · 27/12/2026 | Rà nhánh ngoại tuyến của biểu mẫu địa chỉ | Chỉ chuyển ID đã lưu cho checkout | Có nhánh lưu cục bộ và hiển thị xem trước | Cần chạy T1 trên trình duyệt | [Xử lý mất mạng](../../web/src/features/account/AddressBook.tsx#L89) |
| FE-NC-T1 · một phần · 28/12/2026 | Tạo địa chỉ thử qua API, mở sổ địa chỉ ở 390 px | Đọc được danh sách và có thể chọn khi đặt | POST 201, GET 200. Checkout thật chưa có bước chọn | Đạt phần sổ địa chỉ | [Sổ địa chỉ](../../web/src/features/account/AddressBook.tsx) |
| Địa chỉ · 29/12 | Tạo địa chỉ, đọc lại rồi chọn khi báo giá | Đúng ID vừa tạo | POST 201, GET 200, checkout dùng được | **Đạt** | [AddressBook.tsx](../../web/src/features/account/AddressBook.tsx) · [Mốc kiểm tra](#hien-tai) |
| Đánh giá và thư · 29/12 | Đọc nguồn Ratings và MailLog | Có dữ liệu truy xuất từ máy chủ | Còn dữ liệu mẫu, chưa thể kiểm đủ qua UI | **Chưa nối** | [Operations.tsx](../../web/src/features/admin/Operations.tsx) · [Mốc kiểm tra](#hien-tai) |
| FE-NC-2 · 29/12/2026 | Chạy `npm run lint` (`oxlint`) trong `node:24-alpine` và kiểm tra TS cho [Account.tsx](../../web/src/features/account/Account.tsx) | Không lỗi lint, không lỗi TS ở luồng hồ sơ/ảnh | `oxlint` 0 cảnh báo, 0 lỗi (145 tệp); Vite dev server mở tại `http://localhost:5173` nối `http://127.0.0.1:8080` | Đạt lint; chờ ảnh chụp test tay trên trình duyệt | [Account.tsx](../../web/src/features/account/Account.tsx) |
| K02 · Sau merge 29/12 | Chrome 1366 × 850, lưu tên và số rồi F5. Nhập số sai. | Giữ dữ liệu hợp lệ, từ chối số sai | PATCH 200, tải lại đúng. Số sai trả 422 và có lỗi trường. | Đạt | [Form](../../web/src/features/account/Account.tsx#L114) |
| K02 · Sau merge 29/12 | Xóa số sau F5, lưu, rồi chỉ sửa tên. Thử riêng PATCH trễ 1,5 giây. | Số tiếp tục trống, không mất thay đổi mới | Số cũ bị gửi lại. Phản hồi trước xóa thay đổi mới. | **Hai lỗi FE** | [Cách tái hiện](#sau-merge-2912) |
| K02-03 · Sau merge 29/12 | Thay PNG bằng WebP, tải tệp chữ và ảnh trên 2 MB. Kiểm thêm 375 × 820. | Chỉ giữ ảnh hợp lệ, không méo | Ảnh cũ 404, mới 200, hai tệp lỗi 422. Trang không tràn ngang ở 375 px, ảnh ngang bị ép vuông. | Đạt lưu, lỗi hiển thị | [Tải ảnh](../../web/src/features/account/Account.tsx#L154) |
| A01-04 · Sau merge 29/12 | Mở hồ sơ quản trị, sửa tên, lưu và F5 | Có PATCH và giữ tên mới | Không có PATCH, tên trở lại giá trị ban đầu | **Chưa nối** | [AdminProfile](../../web/src/features/admin/Dashboard.tsx#L23) |
| FE-NC-T2 · 29/12/2026 | Chạy `oxlint`, `node --test` và `tsc -b && vite build` trong `node:24-alpine` cho luồng đánh giá | Không lỗi lint, không lỗi TS/build, toàn bộ test Node đạt | `oxlint` 0 cảnh báo, 0 lỗi (156 tệp); `node --test` **162/162 đạt**; `vite build` thành công | Đạt kiểm thử tự động; chờ test E2E trình duyệt | [reviewApi.ts](../../web/src/features/orders/reviewApi.ts) |
| FE-NC-T3, T4 · 30/12/2026 | Nối `MailLog` với `/api/v1/admin/mail-logs*`, lọc sự kiện/trạng thái và xem `cac_lan_thu` | Hiển thị danh sách thật, các lần thử theo mã sự kiện và thông báo lỗi đã che | `oxlint` 0 cảnh báo, 0 lỗi (166 tệp); `node --test` **172/172 đạt**; `tsc -b && vite build` thành công | Đạt kiểm thử tự động | [mailLogApi.ts](../../web/src/features/support/mailLogApi.ts) |
| FE-NC-T2 · bổ sung 30/12/2026 | Chặn `?item=999999`, yêu cầu chọn dòng khi có nhiều sản phẩm, phân trang & lọc sản phẩm (`tests/reviews.test.mjs`) | Không chọn nhầm `dong[0]`, phân trang và lọc hoạt động đúng | `oxlint` 0 cảnh báo, 0 lỗi (167 tệp); `node --test` **175/175 đạt**; `tsc -b && vite build` thành công | Đạt kiểm thử tự động | [reviews.test.mjs](../../web/tests/reviews.test.mjs) |
| FE-NC-2 · bổ sung 30/12/2026 | Kiểm `resolveProfileValues` (số đã xóa `null`), `reconcileDraftAfterSave` (PATCH chậm) và `AdminProfile` (`tests/profile.test.mjs`) | Không khôi phục số cũ, không mất nội dung gõ thêm, `AdminProfile` lưu qua API | `oxlint` 0 cảnh báo, 0 lỗi (168 tệp); `node --test` **175/175 đạt**; `tsc -b && vite build` thành công | Đạt kiểm thử tự động | [profile.test.mjs](../../web/tests/profile.test.mjs) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trương Ngọc Châu | — | — | Chưa tự xác nhận |
| Phạm Minh Huy | — | — | Chưa duyệt |
