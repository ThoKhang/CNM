# FE-DQ · Lê Duy Quốc

**Checkout, kết quả, thử lại và màn hình đối soát**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Lê Duy Quốc](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/le-duy-quoc.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | **[Tự kiểm Sandbox 01/01/2027](#tu-kiem-0101)** · Đã chạy lại bốn trạng thái thanh toán và hoàn tiền. Chờ người duyệt. |
| Người duyệt đề xuất | Trần Văn Thọ Khang (TK) |
| Tên dùng trên nhánh | `duyquoc` |
| Nhánh FE mẫu | `featurefe/duyquoc-thanhtoan` |
| Commit và tiêu đề PR mẫu | `featurefe/duyquoc-thanhtoan: Hiển thị kết quả thanh toán Stripe` |
| Giờ dự kiến | 17 giờ FE ở mức cơ sở, tổng hai repo 45–59 giờ |
| Phối hợp trong buổi tới | Công Huy đối chiếu trạng thái đơn, Đức Huy xem sổ kho, Huỳnh kiểm doanh thu. Châu xác nhận thư thanh toán, hoàn tiền và đính chính. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="hien-tai"></a>

## Việc cần làm sau khi ghép develop · 01/01/2027

[FE e0b9385](https://github.com/ThoKhang/CNM/commit/e0b93853d9c9f4d801f4c1e334b291a5affc5b61) · [BE 7abc19e](https://github.com/ThoKhang/CNM-be/commit/7abc19e7396639df264a9ea04dc8730cc0477de1) · [Sáu mã việc FE](#pham-vi) · [Nhật ký và minh chứng](#bao-cao)

**Ước tính chung hai repo · 28/28 mục có luồng chính · 100%.** K09-01 và K09-03 đã xác minh trên máy demo với Stripe Sandbox tối 01/01/2027, xem [kết quả tự kiểm](#tu-kiem-0101). Lần rà soát chung trước đó ghi 26/28 mục, 96,4%. Mức này phản ánh tiến độ kỹ thuật. Chờ người duyệt nghiệm thu.

### Đã hoàn thành và kiểm tra

FE #49 phân biệt khoản hoàn chưa rõ kết quả với khoản đã chuyển sang thất bại. Đã có nút thanh toán, kết quả theo đơn, trang quản trị thanh toán và webhook. Hai trang quản trị đã gọi API 200. Phiếu cá nhân ngày 31/12 có kết quả Sandbox cho hai tab, từ chối thẻ, thu và hoàn. Lần kiểm chung 01/01 thử nhánh 503 trên API tạm.

Bản FE đã ghép đạt 214/214 kiểm thử Node, lint và build. Kết quả trình duyệt được ghi riêng.

### Lỗi hiện tại và việc chưa hoàn thành

**Đã xử lý tối 01/01 · K09-01 và K09-03 chưa được kiểm trên máy demo trong lần kiểm chung.** Khi thiếu khóa, `STRIPE_CHUA_SAN_SANG` chặn mở phiên. Đây là vấn đề cấu hình. Ca hoàn đã thành công rồi chuyển sang thất bại mới có bằng chứng mô phỏng cho phần thư đính chính.

<a id="tu-kiem-0101"></a>

**Tự kiểm tối 01/01/2027 trên máy demo (máy của Quốc)** · FE `527da64` · BE `c99e5ba`. Chrome, Laravel Docker, Stripe Sandbox và `stripe listen`.

- **K09-01, K09-03 · đạt trên Sandbox.** Ảnh [thiếu cấu hình](dq/thieu-cau-hinh-375.png), [thẻ bị từ chối](dq/the-bi-tu-choi-375.png), [thanh toán thành công](dq/thanh-toan-thanh-cong-375.png), [hoàn chờ đối soát](dq/admin-hoan-cho-doi-soat-1440.png).
- **Hoàn chưa rõ** đã thử với trạng thái do Laravel ghi, không còn dùng phản hồi giả lập ở trình duyệt. Lời nhắc nói rõ nút đối soát sẽ gửi lại đúng yêu cầu cũ nếu Stripe chưa nhận.
- **Hoàn bị đảo** đã có dữ liệu Sandbox, xem [phiếu BE](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/le-duy-quoc.md#tu-kiem-0101).
- **Còn lại.** Chờ người duyệt nghiệm thu.

### Thứ tự xử lý đề xuất

1. **FE-DQ-1, 2 và 6 · 01–02/01.** Kiểm [CheckoutButton](../../web/src/features/payment/CheckoutButton.tsx) và [PaymentMethods](../../web/src/features/payment/PaymentMethods.tsx). Khi 503, cho khách xem hoặc hủy đơn. Thử lựa chọn phương thức chưa hỗ trợ, bảo đảm không mở Stripe ngoài ý muốn. Với 202 hoặc mất mạng, giữ ý định đang xử lý và đọc lại đơn trước khi gửi tiếp.
2. **FE-DQ-3 · 03–04/01.** Sau khi BE có Sandbox, mở cùng đơn ở hai tab. Dùng thẻ thử bị từ chối rồi thanh toán lại bằng thẻ thử thành công. Trên [trang kết quả](../../web/src/features/payment/OrderPaymentPage.tsx), kiểm số tiền, thông báo, nút thử lại, F5 và Back. Lấy trạng thái từ API thay vì xác định đã thu qua URL quay về.
3. **FE-DQ-4 và 5.** Ở [chi tiết thanh toán](../../web/src/features/payment/AdminPaymentDetailPage.tsx), thử hoàn đồng thời. Khi `can_kiem_tra`, khóa lần hoàn mới và hiển thị lý do cần đối soát. Khi kết quả hoàn bị đảo, tải lại giao dịch, lịch sử và báo cáo, kiểm thông báo cùng Châu. Nếu Sandbox chưa trả sự kiện đảo, ghi rõ ca mô phỏng.

### Cách kiểm lại và điều kiện bàn giao

Từ `CNM/web`, dùng các lệnh dưới đây sau khi cài gói phụ thuộc.

```powershell
node --test tests/payment.test.mjs tests/pendingOrder.test.mjs
npm run lint
npm run build
```

Ghi ảnh bốn trạng thái thiếu cấu hình, thẻ bị từ chối, thanh toán thành công và hoàn chờ đối soát. Ghi số lần tạo phiên và số khoản thu. Che thông tin thẻ, URL phiên và tài khoản. Tách biên bản chạy thật trên Sandbox khỏi kiểm thử mô phỏng.

Trước 05/01, bổ sung vào [nhật ký](#bao-cao) mã việc, SHA hai repo, kết quả thực tế, bằng chứng đã che dữ liệu và việc còn vướng. Khi duyệt ngày 06/01, chạy lại ca trọng tâm trên bản dự kiến chốt 07/01. Đề xuất dành 08–10/01 cho diễn tập và kiểm tra lại lỗi phát sinh.

---

> **Lịch sử đến 31/12/2026.** Các phần bên dưới ghi nhận từng phiên bản cũ. Dùng [việc sau merge ngày 01/01](#hien-tai) để chọn việc tiếp theo hoặc mở [bảng phân công đã cập nhật](#pham-vi).

<a id="kiem-tra-3112"></a>

## Kiểm lại kết quả thanh toán trên bản đã ghép · 31/12/2026

**Kiểm tra chung trên develop** · [FE 91af4a5](https://github.com/ThoKhang/CNM/commit/91af4a59e3d78cc9103d9beb3c3479f73478a52c) · [BE a6e655f](https://github.com/ThoKhang/CNM-be/commit/a6e655f085c46e37d5db46f7a15f3978d36444bd) · [Sáu mã việc FE](#pham-vi) · [Nhật ký](#bao-cao)

**Ước tính chung FE và BE · 96,4%**. Trong 28 yêu cầu có 26 mục đã có luồng chính, 2 mục một phần và 0 mục chưa tích hợp. Mỗi mục một phần tính 0,5 điểm. Đây là kết quả rà soát kỹ thuật, chưa thay thế nghiệm thu.

**Còn một phần** · K09-01, K09-03.

### Đã hoàn thành và kiểm chứng

- [x] [FE #43](https://github.com/ThoKhang/CNM/pull/43) được giữ khi ghép [#38](https://github.com/ThoKhang/CNM/pull/38). Chỉ Stripe được chọn. COD, MoMo và chuyển khoản bị khóa. Màn thanh toán cho xem hoặc hủy đơn khi gặp 503 `STRIPE_CHUA_SAN_SANG`.
- [x] Đã thử tạo và hủy đơn bằng Laravel thiếu khóa. Kịch bản Chrome mô phỏng ở 375 và 1440 px đạt. [Nhật ký cá nhân](#bao-cao) có bằng chứng Sandbox trước lần kiểm chung về thanh toán, hai tab, hết hạn và hoàn tiền.

### Lỗi và việc chưa hoàn thành

K09-01 và K09-03 còn cần kiểm trên bản ghép có cấu hình thử. API máy phát triển chưa có khóa Stripe nên 503 là kết quả dự kiến. Chưa ghi nhận lại lỗi chọn COD rồi vẫn chuyển sang Stripe.

### Các bước xử lý

1. **FE-DQ-1 và 6.** Giữ [PaymentMethods](../../web/src/features/payment/PaymentMethods.tsx) chỉ cho chọn Stripe. Kiểm chuột, bàn phím, tải lại và nhấn đúp. Ở [CheckoutButton](../../web/src/features/payment/CheckoutButton.tsx), với 503 có mã thiếu cấu hình, dừng tự kiểm và cho xem hoặc hủy đơn.

2. **FE-DQ-2 và 3.** Khi BE đã có Sandbox, thử thẻ bị từ chối và thử lại thành công. Với 202, 503 chưa rõ hoặc mất mạng, giữ khóa cùng ý định, tra kết quả trước khi cho tạo lần mới. Không suy ra đã thu từ đường dẫn quay về. Đổi tài khoản ở tab thứ hai để kiểm không dùng lại khóa của người khác.

3. **FE-DQ-4 và 5.** Đối chiếu khách, quản trị và webhook sau thanh toán. Thử hoàn một lần, nhấn lặp và mất phản hồi. Kiểm lại khi trạng thái hoàn từ thành công chuyển thất bại. Cùng Châu thống nhất nội dung thông báo tương ứng.

### Kiểm tra lại và báo cáo

Ghi ảnh màn hình nhỏ và lớn, mã đơn đã che, số yêu cầu, trạng thái API trước và sau. Phân biệt kết quả mô phỏng, Laravel thiếu cấu hình và Sandbox. Script dưới đây chỉ kiểm luồng đơn với API mô phỏng.

Tại `CNM/web`, chạy các lệnh sau. Kịch bản trình duyệt cần Chrome và `playwright-core`.

```powershell
node --test tests/payment.test.mjs
node scripts/check-orders.cjs
```

Ghi thêm vào [nhật ký](#bao-cao) mã việc, PR hoặc SHA hai repo, dữ liệu thử, kết quả mong đợi và thực tế, minh chứng đã che thông tin riêng và phần còn vướng. Chỉ tự xác nhận các ca đã chạy.

---

<a id="kiem-tra-3012"></a>

## Lịch sử rà soát develop · 30/12/2026

> Các số liệu và ô việc dưới đây thuộc lần kiểm tra trước. Dùng [kết quả sau khi ghép PR #38](#hien-tai) để xác định việc cần làm tiếp.

**Bản đã kiểm tra** · [FE 77d0f7e](https://github.com/ThoKhang/CNM/commit/77d0f7e91b0fcb96ca27398dfc5bda34e287bf02) · [BE 4dd5d5a](https://github.com/ThoKhang/CNM-be/commit/4dd5d5ab4edd21fd49f76081e5abbb1ff9d9d828) · [Phạm vi](#pham-vi) · [Ghi kết quả](#bao-cao)

**Kết quả đã ghi nhận** · [FE #32](https://github.com/ThoKhang/CNM/pull/32) đã có trang thanh toán, quản trị giao dịch và webhook. Đã kiểm bước chuyển từ đơn tới thanh toán bằng Laravel thiếu khóa. Chưa thử thu hoặc hoàn trên Stripe Sandbox.

**Tiến độ chung của Lê Duy Quốc ở hai repo** · 17/28 mục có luồng chính, 11 mục làm một phần, 0 mục thiếu tích hợp. Ước tính **80,4%** khi mỗi mục một phần tính 0,5 điểm. Đây là số liệu rà soát kỹ thuật, chưa có xác nhận nghiệm thu.

- Đang làm hoặc còn phải kiểm chứng · K09-01 → K09-03, K09-05 → K09-06, K09-08, A11-06 → A11-08, H02-01, H02-08.

### 1. Chỉ cho chọn phương thức có thể thanh toán · K09-01, K08-08

- [ ] Đăng nhập khách, mua ngay Giant Escape 3, chọn COD, xem báo giá rồi đặt. Nút COD vẫn được chọn trong khi trang báo thanh toán qua Stripe. Sau HTTP 201 trình duyệt tới `/orders/{mã}/payment`. Chưa phát sinh khoản thu.
- [ ] Trong [PaymentMethods.tsx](../../web/src/features/payment/PaymentMethods.tsx), bỏ lựa chọn cục bộ cho COD, MoMo và chuyển khoản hoặc vô hiệu hóa kèm lý do. K09 hiện chỉ mô tả Stripe. Thống nhất một giá trị được hỗ trợ giữa bước chọn, phần xác nhận và [OrderCheckout](../../web/src/features/orders/OrderCheckout.tsx). Xóa trạng thái lựa chọn cũ khi quay lại trang.
- [ ] Thử cả giỏ và mua ngay, màn hình nhỏ, bàn phím, tải lại và Back. Khách phải biết sẽ dùng Stripe từ trước khi đặt. Mỗi lượt xác nhận chỉ tạo một đơn.

### 2. Phân biệt lỗi cấu hình với kết quả chưa xác định · K09-02 → K09-06

- [ ] Dùng Laravel thử thiếu cấu hình. Bấm thanh toán, kiểm `POST /api/v1/orders/{ma}/checkout-session`. Với `503 STRIPE_CHUA_SAN_SANG`, [CheckoutButton](../../web/src/features/payment/CheckoutButton.tsx) hiện “Lần trước chưa nhận được phản hồi” dù đã nhận lỗi cụ thể.
- [ ] Giữ mã lỗi từ [API](../../web/src/features/payment/api.ts) qua [lớp xử lý lỗi](../../web/src/features/payment/errors.ts). Ưu tiên thông báo Stripe tạm chưa sẵn sàng, cho xem đơn và kiểm tra lại sau. Chỉ dọn trạng thái chờ của yêu cầu đã biết chắc chưa mở phiên. Không áp dụng nhánh này cho mọi 503.
- [ ] Với 202, mất mạng hoặc phiên chưa rõ kết quả, khóa thao tác trùng, đọc lại giao dịch của đơn và dùng lại khóa của lần gửi nếu cần. Kiểm hai tab, tải lại, đổi tài khoản, hết hạn, quay lại từ Stripe trước khi webhook tới. [Trang thanh toán](../../web/src/features/payment/OrderPaymentPage.tsx) phải căn cứ vào trạng thái BE.

### 3. Đối soát và hoàn tiền · K09-08, A11-06 → A11-08

- [ ] Mở [chi tiết quản trị](../../web/src/features/payment/AdminPaymentDetailPage.tsx) với giao dịch thử đã thu. Đối soát, xác nhận hoàn toàn phần, khóa nút trong lúc chờ rồi tải lại. So sánh trang khách, admin và lịch sử webhook ở trạng thái chờ, thành công, thất bại. Danh sách trả 200 nhưng trống chưa chứng minh luồng hoàn.

### Kiểm tra và bàn giao FE-DQ

Chạy trong [CNM/web](../../web/README.md) sau khi cài phụ thuộc.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Bổ sung ca 503 có mã, 503 chưa biết kết quả và 202 vào [payment.test.mjs](../../web/tests/payment.test.mjs). Đính kèm ảnh trước đặt, sau lỗi, trạng thái cuối và số lần tạo đơn, mở phiên. Ghi riêng kết quả kiểm thử mô phỏng và Sandbox.

Ghi thêm một dòng vào [nhật ký](#bao-cao) với mã yêu cầu, PR hoặc SHA hai repo, ca đạt và ca còn lỗi. Che dữ liệu cá nhân, khóa và thông tin phiên. Theo B05, nếu có thêm thư viện hoặc tài sản, ghi nguồn và cập nhật hướng dẫn cài đặt trong PR.

---

> **Lịch sử trước lần kiểm tra này** · Các ghi chú dưới đây phản ánh phiên bản tại thời điểm ghi. Dùng [kết quả mới nhất](#hien-tai) để xác định thứ tự xử lý.

<a id="ra-soat-2912"></a>

## Sau khi ghép BE #44 · 29/12/2026

**Bản develop** · FE [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) · BE [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) · [Sáu mã việc](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Nhật ký](#bao-cao)

| Đã xong chức năng chính | Còn một phần hoặc chờ kiểm chứng | Chưa có bản tích hợp hoặc bằng chứng |
|---|---|---|
| `FE-DQ-2`, `FE-DQ-3`, `FE-DQ-4`, `FE-DQ-5` | `FE-DQ-1`, `FE-DQ-6` | — |

**Đã làm và kiểm chứng.** [FE #32](https://github.com/ThoKhang/CNM/pull/32) đã có trang trả tiền theo đơn, kết quả, lịch sử, thử lại, quản trị giao dịch và webhook. FE #30 đã ghép nút ở đơn khách. Nhật ký của Quốc có bằng chứng thử hai tab, thu và hoàn trên Sandbox ở bản trước.

**Lỗi và phần chưa hoàn thành.** Chọn COD sau khi xem báo giá vẫn tạo đơn 201 và hiện “Thẻ qua Stripe”. MoMo và chuyển khoản cũng chỉ thay đổi trạng thái trong component. Khi BE trả `503 STRIPE_CHUA_SAN_SANG`, FE còn báo mất phản hồi và tự kiểm tra dù chưa có giao dịch mới.

### Việc cần làm tiếp

1. **30/12 · Sửa lựa chọn.** Trong [PaymentMethods.tsx](../../web/src/features/payment/PaymentMethods.tsx) chỉ cho chọn Stripe. Ẩn hoặc khóa ba cách chưa hỗ trợ và ghi “Chưa hỗ trợ”. Kiểm cả chỗ gọi trong [OrderCheckout.tsx](../../web/src/features/orders/OrderCheckout.tsx). Không thêm trường phương thức vào API khi chưa có hợp đồng.
2. **30/12 · Sửa thông báo.** Trong [types.ts](../../web/src/features/payment/types.ts) và [errors.ts](../../web/src/features/payment/errors.ts) nhận diện đúng cặp mã 503 và `STRIPE_CHUA_SAN_SANG`. Hiện thông điệp cố định “Thanh toán Stripe tạm thời chưa sẵn sàng. Bạn có thể thử lại sau hoặc hủy đơn.” Giữ nội dung chung cho lỗi máy chủ lạ.
3. Trong [CheckoutButton.tsx](../../web/src/features/payment/CheckoutButton.tsx) xóa khóa chờ thuộc lần mở bị từ chối rõ ràng, bỏ lời nhắc mất phản hồi và tránh khởi động vòng kiểm tra cho riêng lỗi này. Nếu mất mạng hoặc nhận 202, giữ khóa cũ, đọc trạng thái trước khi thử lại.
4. **31/12–02/01 · Kiểm lại với Công Huy trên API mới.** Thử từ giỏ và Mua ngay ở 375 px, 1440 px. Sau khi cấu hình Sandbox, mở hai tab rồi thử trả, hủy ở Stripe, trở lại và hoàn. Ghi bằng chứng trạng thái và mã đơn đã che.

### Kiểm tra trước khi báo hoàn thành

FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. Chạy từ `CNM/web` sau khi cài thư viện.

```powershell
node --test tests/payment.test.mjs tests/pendingOrder.test.mjs
```

**Điều kiện đạt.** Bổ sung ca 503 có mã, 503 lạ, 202 và mất mạng vào [payment.test.mjs](../../web/tests/payment.test.mjs). Khách chỉ chọn được phương thức đã hỗ trợ. Lỗi thiếu cấu hình không để lại cảnh báo chờ sai, hai tab không tạo hai khoản thu.

Ghi kết quả thực tế vào [nhật ký](#bao-cao) kèm hai mã commit và bằng chứng đã che dữ liệu. Gửi bản thảo cho Châu ngày 31/12, hoàn tất tự kiểm trước 05/01/2027, duyệt chéo 06/01 và chốt nội bộ 07/01.

> **Lịch sử trước BE #44.** Các nhận xét và việc dự kiến trong những lần rà soát bên dưới phản ánh phiên bản khi đó. Dùng [mục hiện tại](#hien-tai) và [sáu mã việc đã cập nhật](#pham-vi) để giao việc tiếp.

## Lịch sử rà soát ngày 29/12/2026 trước BE #44

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

**Việc dự kiến ở mốc cũ** · Giao cấu hình dùng chung cho Công Huy, thử hai tab và lưu kết quả Sandbox. **Mốc phối hợp dự kiến** · 30/12 · thu và hoàn.

| Phần rà soát | Kết quả |
| --- | --- |
| Đã thực hiện và kiểm tra | Khi đặt chế độ api, mở được đường dẫn thanh toán từ đơn thật ở 390 px. Trang quản trị thanh toán và webhook gọi được dữ liệu với quyền quản trị. |
| Lỗi hoặc phần chưa đủ bằng chứng | CustomerOrders chỉ hiện nút khi biến môi trường đúng bằng api trong khi payment/api.ts mặc định dùng API. Khi thiếu biến, khách có thể không thấy lối thanh toán. Công Huy phụ trách chỗ gọi ở đơn khách. |
| Phiên bản kiểm tra | FE [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) · BE [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac). PR đã ghép trước đợt này [#21](https://github.com/ThoKhang/CNM/pull/21). |
| Tự kiểm sau rà soát · nhánh `featurefe/duyquoc-ketquathanhtoan` | Bước 1 dùng bản sửa của Công Huy, không sửa trùng `CustomerOrders`. Bước 2 và 4 đạt trên Sandbox. Bước 3 đạt phần quay về, khách rời trang và kết quả cuối, còn phiên hết hạn mới chạy mô phỏng. [Kết quả](#bao-cao). |

### Hướng dẫn sửa và kiểm tra lại

[api.ts](../../web/src/features/payment/api.ts) · [OrderPaymentPage.tsx](../../web/src/features/payment/OrderPaymentPage.tsx) · [AdminPaymentsPage.tsx](../../web/src/features/payment/AdminPaymentsPage.tsx) · [AdminWebhooksPage.tsx](../../web/src/features/payment/AdminWebhooksPage.tsx) · [CustomerOrders.tsx](../../web/src/features/orders/CustomerOrders.tsx)

1. Xuất một giá trị chế độ thanh toán đã chuẩn hóa từ payment/api.ts và để CustomerOrders dùng chung. Thử khi bỏ biến, đặt `VITE_PAYMENT_MODE=api` và chọn chế độ mẫu. Khởi động lại Vite sau từng lần đổi.
2. Mở cùng đơn đủ điều kiện ở hai tab trên 390 px và desktop. Bấm thanh toán rồi tải lại. Kiểm tra điều hướng đúng đơn và tái sử dụng phiên còn hạn. Đơn đã thu hoặc đã hủy không được mở thêm lượt.
3. Trong Stripe Sandbox, lần lượt thử quay về trước webhook, khách hủy và phiên hết hạn. Chỉ hiện thành công sau khi API xác nhận. Hiện thời điểm tải gần nhất và dừng truy vấn lặp khi trạng thái kết thúc.
4. Trong quản trị, tìm theo mã đơn, đối soát khoản thu và kiểm tra sự kiện được phép thử lại. Sau hoàn, tải lại lịch sử và đối chiếu với Huỳnh và Châu.

**Điều kiện bàn giao** · Ghi màn hình cả khi thiếu cấu hình và khi bật API, thời điểm trước và sau webhook, cùng một mã đơn được che. Không ghi dữ liệu thanh toán vào minh chứng.

**Kiểm tra chung ngày 29/12** · Lint không có cảnh báo, 139/139 test đạt và build thành công. Đường dẫn API nghiệp vụ dùng tiền tố `/api/v1`.

**Phạm vi [nhật ký](#bao-cao)** · Các ca tích hợp tài khoản, đơn, thư và chat ghi theo lượt sau 9 PR (`aa4b193` và `bc2e99c`). Lượt sau hai bản sửa kiểm tra lại trang chủ, bộ lọc, ảnh và bộ test tự động. Các bước còn thiếu ở trên là hướng dẫn cho lần chạy tiếp theo.

<a id="moc-2812"></a>

<details>
<summary>Lịch sử ngày 28/12 · dùng để so sánh với kết quả mới</summary>

## Cập nhật ngày 28/12/2026

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao)

**Đã kiểm chứng.** FE #21 đã ghép giao diện thanh toán khách, lịch sử, giao dịch và webhook quản trị. [Cấu hình API](../../web/src/features/payment/api.ts#L140) chỉ dùng dữ liệu mô phỏng khi chủ động chọn `VITE_PAYMENT_MODE=mock`. Trang thanh toán đã đọc đơn Giant Contend 3, cỡ S, 14.990.000 đ cộng 30.000 đ phí. Giữ nguyên báo cáo cá nhân và các ca mô phỏng đã lưu ở cuối phiếu.

**Chưa thể khởi đầu từ giỏ thật.** Màn kiểm tra đơn của Công Huy chưa tạo đơn. Có thể thử bằng đơn tạo qua API trong DB thử. Chrome đã kiểm được bước đọc đơn và lịch sử thanh toán. Kết quả Sandbox ngày 27/12 ở phiếu BE không xác nhận toàn bộ thao tác từ trình duyệt ngày 28/12.

### Thứ tự xử lý đề xuất

1. **29/12 · FE-DQ-1, 2.** Nhận `ma_hien_thi_don_hang` và mở `/orders/{ma}/payment`. So số lượng, ảnh, biến thể, phí, hạn và tổng với đơn. Trong [CheckoutButton](../../web/src/features/payment/CheckoutButton.tsx), khóa nút khi chờ, dùng URL do Laravel trả. T1 kiểm vào trang kết quả khi đơn chưa trả vẫn hiển thị đúng trạng thái.
2. **30/12 · FE-DQ-3, 6.** T2, T4 đóng và mở lại tab, chuyển sang tab cũ sau khi thu hoặc hoàn, thử hết hạn và phản hồi chậm. Làm mới trạng thái trước khi bật nút, dừng hỏi định kỳ khi đã có kết luận. Không tạo lại phiên khi chỉ tải lại kết quả.
3. **Trước 02/01 · FE-DQ-4, 5.** Trên Sandbox, tìm đúng giao dịch ở [quản trị](../../web/src/features/payment/AdminPaymentsPage.tsx), mở chi tiết, đối soát rồi thử T3 gửi hoàn lặp có lý do. Kiểm chỉ một yêu cầu được chấp nhận. Đối chiếu lịch sử ở [webhook](../../web/src/features/payment/AdminWebhooksPage.tsx), ghi mã đã che và kết quả sau tải lại.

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
| `FE-DQ-1` · Mở phiên | **Mẫu** | Có nút thanh toán và trang quay về. Đang dùng máy chủ mô phỏng. |
| `FE-DQ-2` · Đọc kết quả | **Một phần** | Đã viết mã đọc trạng thái định kỳ. Chưa nhận mã đơn từ giao diện đặt hàng thật. |
| `FE-DQ-3` · Thử lại | **Mẫu** | Có giao diện chờ, thất bại, hết hạn, thử lại và theo dõi hoàn tiền. |
| `FE-DQ-4` · Quản trị giao dịch | **Một phần** | Trang quản trị có mã tìm giao dịch, xem chi tiết, đối soát và hoàn tiền. Chưa bật luồng gọi Laravel trong lần thử. |
| `FE-DQ-5` · Webhook | **Một phần** | Có bảng sự kiện webhook, xem chi tiết và thao tác xử lý lại trong chế độ mô phỏng. |
| `FE-DQ-6` · Đối soát | **Cần thử** | Có giao diện so sánh kết quả. Chưa kiểm chứng sau khi đóng, mở hoặc chuyển tab trên đơn thật. |

### Lỗi và phần còn vướng

**Chưa chạy với Stripe Sandbox.** [Bộ gọi thanh toán](../../web/src/features/payment/api.ts#L114) dùng mô phỏng nếu chưa bật `VITE_PAYMENT_MODE=api`. Đã có 9 lời gọi cho phiên, trạng thái đơn, quản trị giao dịch và webhook. [Kiểm thử FE](../../web/tests/payment.test.mjs) chạy với dữ liệu mô phỏng. Chưa có căn cứ kết luận giao dịch Stripe bị lỗi.

**Hai lối vào quản trị.** [Màn cũ](../../web/src/features/admin/Operations.tsx#L14) ở `/admin/thanh-toan` còn dùng dữ liệu mẫu, trong khi [App.tsx](../../web/src/App.tsx#L131) có `/admin/payments` và `/admin/webhooks`. Kiểm tra cả menu lẫn [danh sách màn hình](../../web/src/ScreenIndex.tsx) để tránh người thử vào hai nguồn dữ liệu khác nhau.

### Việc cần làm tiếp và cách kiểm tra

1. `FE-DQ-1`, `FE-DQ-2` · Dùng một đơn còn hạn từ Công Huy. Cấu hình BE ở Stripe Sandbox, bật `VITE_PAYMENT_MODE=api` trên máy FE thử và khởi động lại Vite. Kiểm tra Network khi mở phiên và đọc trạng thái. Chặn bấm lặp, chỉ mở URL do BE trả.
2. `FE-DQ-2`, `FE-DQ-3` · Thử T1, T2 khi truy cập thẳng URL thành công, bị từ chối, hết hạn, đóng tab và mở lại. [Trang kết quả](../../web/src/features/payment/OrderPaymentPage.tsx) chỉ xác nhận thu khi Laravel đã ghi nhận. Dừng kiểm tra định kỳ sau giới hạn và chỉ cho thử lại nếu còn hợp lệ.
3. `FE-DQ-4`, `FE-DQ-5` · Thống nhất đường dẫn quản trị, ghép tìm kiếm, lọc, chi tiết, đối soát và webhook. Mở trực tiếp rồi tải lại vẫn có cùng mã giao dịch. Kiểm tra quyền khi xử lý lại sự kiện và khi API từ chối.
4. `FE-DQ-4`, `FE-DQ-6` · Thử T3, T4 với hoàn toàn phần có lý do, bấm lặp và mở hai tab. Hiển thị thời điểm cập nhật, kết quả của shop và Stripe. Tải lại tab cũ phải thấy trạng thái mới, chỉ một yêu cầu hoàn có hiệu lực. Bàn giao ảnh đã che cho Châu.

Sau khi làm xong, ghi kết quả thực tế vào [báo cáo cá nhân](#bao-cao) theo đúng mã việc và ca đã chạy. Đính kèm ảnh giao diện, yêu cầu API và kích thước màn hình. Ghi rõ phần còn chờ và che thông tin riêng.

</details>

<a id="sau-pr-18"></a>

<details>
<summary>Lịch sử kiểm tra từ 25/12 đến trước đợt ghép 6 PR · Xem để đối chiếu</summary>

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [kết quả mới nhất](#hien-tai) để chọn việc tiếp theo.

## Phân công tại thời điểm 27/12/2026 · FE `0509d6d`

**FE-DQ-2, 3, 6 · Thử kết quả thanh toán và hoàn tiền.** Chọn chế độ API trong môi trường Stripe thử. Dùng mã đơn thật từ Công Huy tại [trang thanh toán](../../web/src/features/payment/OrderPaymentPage.tsx).

1. Quay lại từ Stripe trước khi webhook xác nhận. Hiển thị trạng thái dựa trên dữ liệu BE. Chưa báo thành công chỉ vì trình duyệt đã trở về.
2. Tải lại trang và đối chiếu lịch sử khi phía BE phát lại thông báo thu rồi hoàn. Kết quả, số tiền và mã lần giao dịch không thay đổi do gửi lại thông báo. Lỗi thư không làm xuất hiện yêu cầu thanh toán lần hai.
3. Ghi riêng kết quả mô phỏng và Sandbox. Châu đối chiếu thư H01-03, H01-08. Nếu chưa có đơn từ React, ghi nguồn tạo đơn thử qua API.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#dq)

### Phần đã làm và kết quả kiểm thử

`c15ff29` đã có trên `main` qua [PR #9](https://github.com/ThoKhang/CNM/pull/9), sau đó được ghép vào `develop` tại `5a63788`. Đã mở trang `/thanh-toan/stripe` và `/admin/webhooks`. [21/21 bài thanh toán](../../web/tests/payment.test.mjs) đạt, gồm T1–T4 với dữ liệu mô phỏng, thử lại, chặn hoàn lặp và giới hạn số lần hỏi trạng thái.

### Lỗi và giới hạn hiện tại

Chưa có lỗi trong bộ thử FE của mô-đun Stripe. Hiện [trang thanh toán](../../web/src/features/payment/PaymentHub.tsx) mặc định chạy `mock`. Luồng mua mẫu trong `Shopping.tsx` tạo đơn `XD-DEMO-…` và tự đổi trạng thái tiền. Chưa có bằng chứng người dùng đặt đơn, trả tiền và đọc lại kết quả từ Laravel trên cùng phiên. 48 lỗi đã ghi ở phiếu BE nằm ở bước tạo người dùng thử.

### Việc còn lại theo thứ tự ưu tiên

1. Thống nhất với Công Huy mã đơn từ `POST /orders` và đưa người dùng tới `/orders/:ma/payment`. Dùng phiên của Minh Huy. Bật `VITE_PAYMENT_MODE=api` khi đủ hai đầu vào, giữ khóa Stripe bí mật tại BE.
2. Chạy lại T1 và T2 trên môi trường Stripe thử nghiệm. Mở thẳng trang kết quả trước khi thanh toán phải còn chờ. Tải lại và đổi tab phải đọc trạng thái mới từ BE. Dừng hỏi khi rời trang.
3. Thử T3 và T4 trên hai tab admin. Đối chiếu một yêu cầu hoàn duy nhất, trạng thái hoàn và lịch sử webhook. Lưu bằng chứng quyền khách, người dùng và admin sau khi che thông tin.

</details>

## Kết quả chịu trách nhiệm tại CNM

Màn hình phục hồi phiên thanh toán, dừng truy vấn đúng lúc, dòng thời gian thu/hoàn, so sánh DB với Stripe và cảnh báo lệch.

**Điều kiện nghiệm thu chung** — Phát lại sự kiện theo thứ tự khác vẫn có cùng kết quả cuối. Khoản thu muộn vào đối soát, không mở lại đơn hủy.

### Nhánh và commit của Lê Duy Quốc trên CNM

Dùng `featurefe/duyquoc-<chucnang>`. Giữ phần `featurefe/duyquoc-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `webhook`, `doisoat`, `hoantien`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau duyquoc thanhtoan "Hiển thị kết quả thanh toán Stripe"
```

## Đầu vào và người cần phối hợp

CH giao mã đơn, tổng, hạn và lịch sử. MH cung cấp quyền. NC nhận thông báo khi kết quả đã xác minh. Dùng mã trạng thái BE để thống nhất nhãn.

<a id="pham-vi"></a>

## Việc phải giao tại FE

Ngày cạnh mã là lịch gốc. Phần in đậm ghi [tiến độ ngày 01/01/2027](#hien-tai). Ô đánh dấu dành cho thành viên tự xác nhận sau khi có minh chứng.

- [x] **FE-DQ-1 · 21–22/12** — **Đã sửa lựa chọn phương thức và thông báo 503.** Thiết kế nút mở Stripe Checkout từ đơn, chặn bấm lặp. Chỉ nhận URL phiên từ BE, không thu dữ liệu thẻ trong React. Làm trang quay về thành công hoặc hủy trên dữ liệu mẫu.
- [x] **FE-DQ-2 · 25–27/12** — **Đã có kết quả theo đơn và bằng chứng hai tab trên Sandbox.** Nối đơn thật, trạng thái chờ, polling giới hạn, dừng khi rời trang. Mất mạng hoặc đóng tab vẫn mở lại được đơn. Kiểm hạn và nút kiểm tra lại.
- [x] **FE-DQ-3 · 28–30/12** — **Đã hiển thị khoản hoàn chưa rõ và hoàn bị đảo. Đã kiểm lại trên máy demo.** Hiển thị thất bại, hết hạn, thử lại hợp lệ, lịch sử từng lần trả và theo dõi hoàn. Không tự xác nhận thanh toán từ query URL.
- [x] **FE-DQ-4 · 31/12–02/01** — **Đã có kết quả Sandbox của cá nhân. Cần đối chiếu đợt merge mới với Huỳnh.** Trang admin tìm mã Stripe, lọc, xem lần thử, đối soát, cảnh báo tiền lệch, xác nhận hoàn toàn phần có lý do và trạng thái đang chờ.
- [x] **FE-DQ-5 · 02/01** — **Đã có danh sách và xử lý lại webhook.** Bảng sự kiện webhook, chi tiết lỗi an toàn, chỉ mở xử lý lại cho sự kiện phù hợp. Khóa nút khi đang gửi và hiển thị kết quả từ BE.
- [x] **FE-DQ-6 · 27/12–02/01** — **Đã tách lỗi thiếu cấu hình với trường hợp chưa rõ phản hồi.** Hiển thị thời điểm cập nhật gần nhất, tiền và trạng thái cục bộ cạnh kết quả đối soát Stripe đã rút gọn. Khi quay lại tab, đọc trạng thái mới trước khi cho trả hoặc hoàn. Phân biệt đang chờ, lệch và đã xử lý.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Lê Duy Quốc qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K09 · Thanh toán (Stripe) | Toàn bộ 8 dòng | 30/12 |
| A11 · Quản lý thanh toán | Toàn bộ 11 dòng | 02/01 |
| H02 · Xử lý thanh toán Stripe | Toàn bộ 8 dòng | 30/12 |
| H03 · Xử lý đơn hàng và tồn kho | H03-07 | 30/12 |

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [x] **FE-DQ-T1** — Vào trực tiếp trang thành công khi chưa trả, màn hình vẫn chờ hoặc chưa thanh toán.
- [x] **FE-DQ-T2** — Đóng tab, tải lại từ đơn đúng kết quả, thử lại khi đã chốt bị chặn.
- [x] **FE-DQ-T3** — Bấm hoàn hai lần chỉ có một yêu cầu, thư và giao diện chỉ báo hoàn sau khi có kết quả.

- [x] **FE-DQ-T4** — Cho hai tab cùng mở một giao dịch, tab A hoàn tiền, tab B làm mới. Không phát yêu cầu hoàn thứ hai và có lịch sử giải thích.

**Bằng chứng cần có** — Ảnh ba trạng thái thanh toán, clip trở lại sau khi đóng tab, giao diện thử lại, đối soát và hoàn toàn phần có mã thử đã rút gọn.

**Phần đưa vào báo cáo chung** — Vẽ ba bên trình duyệt, Laravel, Stripe. Minh họa xác minh webhook, chống lặp, luồng hoàn, trạng thái bất thường và giới hạn môi trường thử. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Kết quả hiện tại** · [Kiểm tra chung ngày 01/01/2027](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và người duyệt xác nhận riêng.

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 01/01/2027 (UTC+7) | Kiểm tra chung · FE-DQ · K09-01, K09-03, A11 | [Rà soát sau merge](#hien-tai) | `e0b9385` | `7abc19e` | Trang thanh toán và webhook quản trị trả 200. Có giao diện trạng thái hoàn mới. | Thử thẻ từ chối và thành công trên bản demo. |
| 31/12/2026 (UTC+7) | Kiểm tra chung · FE-DQ | [Sau khi ghép PR #38](#kiem-tra-3112) | `91af4a5` | `a6e655f` | Chỉ Stripe có thể chọn. 503 hiện đúng thông báo và có đường hủy đơn. | Xác nhận thanh toán thành công và bị từ chối trên bản ghép có Sandbox. |
| 30/12/2026 (UTC+7) | Kiểm tra chung · FE-DQ · K09, A11 | [Đối chiếu sau merge](#kiem-tra-3012) | `77d0f7e` | `4dd5d5a` | COD vẫn mở trang chờ Stripe. 503 có mã cấu hình lại hiện thông báo mất phản hồi. | Chặn lựa chọn chưa hỗ trợ, kiểm lại chuyển hướng và thu hoàn Sandbox. |
| 21/12/2026 (UTC+7) | FE-DQ-1…FE-DQ-6 · K09, A11, H02 | Thêm `src/features/payment`: lớp API Laravel (CSRF Sanctum, khóa chống lặp, ánh xạ lỗi) và bản mô phỏng bám luật BE. Trang đơn, trang quay về Stripe, quản trị giao dịch, chi tiết đối soát và hoàn, bảng webhook. Sửa `App.tsx`, `Modal.tsx`, `.env.example`, `README.md`. Thêm `tests/payment.test.mjs` | Chưa commit | `462870f` (đối chiếu route và TrinhBay) | lint sạch, 24/24 test đạt, build đạt. Chạy trên mô phỏng | Chưa có ảnh màn hình và clip. Chưa chạy với Laravel thật (chờ đăng nhập, đơn) |
| 25/12/2026 · **Kiểm tra chung** | FE-DQ-1–6 · K09, A11 | Mô-đun `c15ff29` đã ghép tại `5a63788` | `7954182` | `7dcdc53` | 21/21 bài mô phỏng đạt, gồm T1–T4 | Chờ phiên, mã đơn, Stripe thử nghiệm |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-DQ-1 đến FE-DQ-6 · K09, A11, H02 | [Đối chiếu chế độ gọi API và liên kết quản trị](#sau-6-pr) | `c274890` | `d6ff801` | 9 hàm đã có, mặc định mô phỏng. Có lối vào quản trị cũ. | Bật môi trường thử, ghép đơn, đối chiếu thu và hoàn. |
| 27/12/2026 20:00 (UTC+7) | FE-DQ-1, FE-DQ-2, FE-DQ-4, FE-DQ-5, FE-DQ-6 · K09, A11, H02 | **Một lối vào quản trị.** `/admin/payments`, `/admin/payments/:id`, `/admin/webhooks` chuyển vào `AdminLayout` (`Admin.tsx`), menu có mục Thanh toán và Webhook Stripe (`Layout.tsx`). `/admin/thanh-toan` chuyển sang `/admin/payments`, `/admin/thanh-toan/:ma` mở bảng lọc theo mã, `/admin/thanh-toan/webhook` sang `/admin/webhooks`. Bỏ `Transactions`, `Webhooks` dữ liệu mẫu trong `Operations.tsx`, đơn mẫu A10 mở giao dịch lọc theo mã. Cập nhật `ScreenIndex.tsx`. **Mặc định gọi Laravel.** `VITE_PAYMENT_MODE` mặc định `api`, mock phải đặt rõ, mọi trang có nhãn nguồn dữ liệu (`api.ts`, `ui.tsx`, `.env.example`, `README.md`). **Đơn thật.** Thêm `listMyOrders` (`GET /orders?trang_thai_don_hang=cho_thanh_toan`) cho `/thanh-toan/stripe`, `orderPaymentPath` để Công Huy chuyển tới sau `POST /orders`. **Đối soát.** Lưu kết quả Stripe gần nhất theo tab kèm `ngay_doi_soat`, tải lại vẫn thấy, đánh dấu cũ khi có lần đối soát hoặc sự kiện mới hơn. Hộp thoại hoàn tự khóa nếu tab khác đã tạo yêu cầu hoàn. Thêm 4 bài vào `tests/payment.test.mjs` | `featurefe/duyquoc-doisoat` | `featurebe/duyquoc-thongbaotien` (đã chạy Sandbox ở BE) | lint sạch, `tsc -b` sạch, 88/88 test (25/25 bài thanh toán), build đạt. Mô phỏng | Chưa bấm thử trên trình duyệt với Laravel và Stripe Sandbox. Chờ đơn từ checkout của Công Huy, tạm tạo đơn thử qua API. Ảnh đã che cho Châu chưa có |
| 29/12/2026 · **Kiểm tra chung** | FE-DQ-1 đến FE-DQ-6 · rà soát | [api.ts](../../web/src/features/payment/api.ts) · Trang thanh toán và quản trị mở được. Cần thống nhất điều kiện hiện nút và thử lại luồng Stripe Sandbox. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#hien-tai) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Giao cấu hình dùng chung cho Công Huy, thử hai tab và lưu kết quả Sandbox. 30/12 · thu và hoàn |
| 29/12/2026 (UTC+7) | FE-DQ-2, FE-DQ-3 · K09, H02 | **Tiền đến muộn.** Khoản đã thu nhưng không chốt hiện “Đã nhận tiền, đang chờ cửa hàng xử lý” và khóa nút trả, trước đây chỉ báo đơn đã hủy hoặc cho trả lần hai. Lời nhắn khi quay về từ Stripe theo trạng thái BE. **Hai tab.** Nhận 202 `dang_tao` thì gửi lại cùng khóa tối đa 3 lần, tab khác tự đọc lại khi kết quả đổi, bấm Back từ Stripe không kẹt nút. Bỏ mã `khong_ap_dung` khỏi tên phụ kiện, sửa ô tóm tắt bị hẹp ở 390 px. `status.ts`, `OrderPaymentPage.tsx`, `CheckoutButton.tsx`, `orderItems.ts`, `payment.css` | `featurefe/duyquoc-ketquathanhtoan` | `featurebe/duyquoc-doisoat` (`739a719`) | lint sạch, `tsc -b` sạch, 153/153 test, build đạt | Chưa thử phiên hết hạn và tiền đến muộn từ giao diện trên Sandbox |
| 29/12/2026 (UTC+7) | FE-DQ-4, FE-DQ-5, FE-DQ-6 · A11 | Bản đối soát đã lưu thành “Đã cũ” sau khi hoàn, vì BE không đổi `ngay_doi_soat` khi hoàn. Hiện lý do BE đưa ra với 502 `STRIPE_TU_CHOI`. Nhắc hoàn khoản thu không chốt. Khóa nút theo từng sự kiện webhook và hiện kết quả ngay trong chi tiết. Bản mô phỏng khép cảnh báo và giữ dấu `lech` như BE. `AdminPaymentDetailPage.tsx`, `AdminWebhooksPage.tsx`, `errors.ts`, `mockServer.ts` | `featurefe/duyquoc-ketquathanhtoan` | `featurebe/duyquoc-doisoat` (`739a719`) | Như trên. Ghép thử với `featurefe/conghuy-hoanthiencheckout` không xung đột, 154/154 test | Châu và Huỳnh đối chiếu đơn `XD-20261229-CRUI…` |
| 29/12/2026 (UTC+7) | FE-DQ-1, FE-DQ-2 · K08, K09 | **Luồng từ giỏ.** Đặt hàng xong tới thẳng `/orders/{mã}/payment`, có báo “Đặt hàng thành công” kèm hạn trả và nút “Xem đơn hàng”. Đơn khôi phục đã trả hoặc đã hủy vẫn về chi tiết đơn. Thêm `payment/mode.ts` giống bản của Công Huy. Sửa `OrderCheckout.tsx` thuộc phần Công Huy | `featurefe/duyquoc-luongthanhtoan` | `featurebe/duyquoc-doisoat` (`739a719`) | lint, build đạt, 155/155 test. Chrome 390 px, đơn thật từ giỏ tới Stripe, rời trang rồi trả tiếp từ chi tiết đơn đều đạt | Báo Công Huy chỗ chuyển trang trong `OrderCheckout.tsx` |
| 29/12/2026 · **Rà soát sau BE #44** | FE-DQ-1 đến FE-DQ-6 | Đặt đơn đã tới trang thanh toán. Cần ẩn các phương thức chưa hỗ trợ và thông báo khi Stripe chưa sẵn sàng. | [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) | [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) | FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. [Chi tiết và cách kiểm](#hien-tai) | Quốc sửa phần thanh toán, Công Huy kiểm cả hai lối vào. Khang đã ghép bản sửa BE #44. |
| 31/12/2026 (UTC+7) | FE-DQ-1 · K09-01, K08-08 | **Chỉ chọn được Stripe.** COD, MoMo, chuyển khoản bị khóa và ghi “Chưa hỗ trợ”, bỏ trạng thái lựa chọn cục bộ. Một giá trị `checkoutMethod` dùng cho bước chọn, tóm tắt trước khi đặt và trang trả tiền. Trang trả tiền hiện tổng cần trả cả khi chưa có lần thu. `methods.ts`, `PaymentMethods.tsx`, `OrderPaymentPage.tsx`, `OrderCheckout.tsx` (phần Công Huy) | `featurefe/duyquoc-kiemthugiaodich` | `featurebe/duyquoc-kiemthugiaodich` (`cb3da70`) | lint sạch, 181/181 test, build đạt. Chrome 375 và 1440 px | Công Huy xem chỗ thêm trong `OrderCheckout.tsx` |
| 31/12/2026 (UTC+7) | FE-DQ-1, FE-DQ-2, FE-DQ-6 · K09-02 → K09-06 | **Tách 503 có mã khỏi kết quả chưa rõ.** `503 STRIPE_CHUA_SAN_SANG` báo đúng lý do, bỏ khóa chờ, không tự hỏi, có lối xem hoặc hủy đơn. 503 lạ, mất mạng và 202 giữ khóa, khóa nút tới khi đọc xong trạng thái BE. Không mở phiên khi đọc trạng thái lỗi. Lời nhắc gửi lại chỉ hiện khi BE chưa có phiên. Dừng tự hỏi với 401, 403, 404, 419, 429. `errors.ts`, `types.ts`, `CheckoutButton.tsx`, `OrderPaymentPage.tsx`, `mockServer.ts` | `featurefe/duyquoc-kiemthugiaodich` | `featurebe/duyquoc-kiemthugiaodich` (`cb3da70`) | Thêm 9 bài, có bài chạy qua lớp gọi Laravel với adapter giả | Chưa thử đổi tài khoản giữa lúc chờ trên trình duyệt |
| 31/12/2026 (UTC+7) | FE-DQ-3, FE-DQ-4 · K09-08, A11-06 → A11-08 | **Hoàn tiền.** Đọc trạng thái lỗi thì không mở hộp hoàn. Mất phản hồi khi gửi hoàn thì đọc lại và khóa nút nếu BE đã ghi yêu cầu. Khách thấy lời giải thích khi hoàn thất bại sau lúc từng báo thành công. `AdminPaymentDetailPage.tsx`, `status.ts` | `featurefe/duyquoc-kiemthugiaodich` | `featurebe/duyquoc-kiemthugiaodich` (`cb3da70`) | Như trên, một vòng thu và hoàn trên Sandbox | Hoàn thất bại (thẻ thử 5126) chưa chạy qua giao diện trên Sandbox |
| 31/12/2026 (UTC+7) | FE-DQ-2, FE-DQ-3, FE-DQ-4 · K09-05, K09-06, A11-07 | Chạy nốt trên trình duyệt ba ca còn thiếu ở các dòng trên: đổi tài khoản giữa lúc chờ, phiên hết hạn, hoàn thất bại 5126. Không phải sửa mã | `featurefe/duyquoc-kiemthugiaodich` (`196e516`) | `featurebe/duyquoc-kiemthugiaodich` (`cb3da70`) | Đạt cả ba, xem nhật ký kiểm thử | Tiền đến muộn mới kiểm giao diện bằng mô phỏng. Khoản hoàn 5126 để ở trạng thái thất bại làm dữ liệu đối chiếu |
| 31/12/2026 20:15 (UTC+7) | FE-DQ-3, FE-DQ-4 · K09-08, A11-06 → A11-08 | **Khớp phần hoàn tiền mới của BE.** `can_kiem_tra` hiện “Chưa rõ kết quả hoàn”, khóa hoàn lần hai và nhắc đối soát, trước đây hiện như đang xử lý bình thường. Hoàn thất bại, kể cả khi bị đảo từ thành công, có hướng dẫn tạo yêu cầu mới. Khách có khoản đến muộn hoàn lỗi biết tiền chưa về. `status.ts`, `AdminPaymentDetailPage.tsx`. **Nhãn thư** `hoan_tien_that_bai` là “Hoàn tiền chưa thành công”, đúng tiêu đề thư của BE. `mailLogApi.ts` (phần Châu) | `featurefe/duyquoc-hoantien` (`d9cd18f`) | `featurebe/duyquoc-hoantien` (`3a9c84a`) | lint sạch, 190/190 test (thêm 3 bài), build đạt | Châu xem nhãn thư trong `mailLogApi.ts` |
| 31/12/2026 20:15 (UTC+7) | FE-DQ-1, FE-DQ-2 · K09-01, K09-03 | Chạy lại thẻ bị từ chối, trả lại thành công, đổi tài khoản và hoàn tiền trên bản đã ghép `develop` (`d535196`). Không phải sửa mã | `featurefe/duyquoc-hoantien` (`d9cd18f`) | `featurebe/duyquoc-hoantien` (`3a9c84a`) | Đạt trên Sandbox, xem nhật ký kiểm thử | Chờ người duyệt xác nhận K09-01, K09-03 |
| 01/01/2027 (UTC+7) | FE-DQ-1 đến FE-DQ-4, FE-DQ-6 · K09-01, K09-03, K09-08, A11-06 → A11-08 | Chạy lại thiếu cấu hình, từ chối, thành công, hoàn đồng thời và hoàn chưa rõ trên `develop` mới. Sửa lời nhắc đối soát cho khớp bản sửa của BE. `AdminPaymentDetailPage.tsx` | `featurefe/duyquoc-nghiemthusandbox` (`527da64`) trên `1380355` | `featurebe/duyquoc-nghiemthusandbox` (`c99e5ba`) | 232/232 kiểm thử Node, lint không lỗi (3 cảnh báo ở phần trang chủ), build đạt. Xem nhật ký kiểm thử | Chờ người duyệt nghiệm thu |
| 01/01/2027 (UTC+7) | FE-DQ-4 · A11-01 | Bản mô phỏng lọc giao dịch theo ngày Việt Nam, khớp BE sau khi Huỳnh chốt UTC+7. Màn hình và cách gọi API không đổi. `mockServer.ts` | `featurefe/duyquoc-nghiemthusandbox` (`a74f7e0`) | `featurebe/duyquoc-nghiemthusandbox` (`6243bab`) | Thêm một ca biên ngày, 233/233 kiểm thử Node, lint không lỗi, build đạt | Chờ người duyệt nghiệm thu |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| A11 · 01/01/2027 | Mở quản trị thanh toán và webhook | Gọi được hai API có quyền | Cả hai phản hồi 200 | Đạt phần đọc | [Kiểm tra chung](#hien-tai) |
| K09-01 và K09-03 · 31/12/2026 | Mở thanh toán khi Laravel thiếu khóa | Không báo mất mạng, có đường hủy | Đúng thông báo, hủy đơn 200 | Đạt nhánh 503, chờ Sandbox | [Kết quả chung](#kiem-tra-3112) |
| FE-DQ-T1 · 21/12 | Đơn 0001 chưa trả. Mở `payment-result?session_id=…` trực tiếp | Báo chưa hoặc đang chờ thanh toán | `unpaid`, sau khi tạo phiên là `open`, không hiện thành công | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |
| FE-DQ-T2 · 21/12 | Trả đơn 0001, tạo phiên bản mới cùng storage (đóng tab), gửi tạo phiên lần nữa | Đã thanh toán, nút trả ẩn, BE chặn | `paid`, `canPay = false`, 409 `SAI_TRANG_THAI` | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |
| FE-DQ-T3 · 21/12 | Gửi hai yêu cầu hoàn cùng khóa cùng lúc cho đơn 0002 | Một yêu cầu, chỉ báo hoàn khi Stripe xác nhận | Một `ma_yeu_cau_hoan`, `202` rồi `thanh_cong` sau sự kiện, trạng thái lần thu đổi sau đó | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |
| FE-DQ-T4 · 21/12 | Hai phiên bản cùng storage. Tab A hoàn, tab B đọc lại rồi cố hoàn với khóa khác | Tab B bị khóa nút, có lịch sử, không có yêu cầu thứ hai | `canRefund` trả lý do, 409 `DA_CO_YEU_CAU_HOAN`, vẫn một dòng hoàn | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |
| FE-DQ-T1–T4 · kiểm tra lại · 25/12/2026 | Từ `web/` chạy `node --test tests/payment.test.mjs` | Không tự chốt từ URL, không thu hoặc hoàn lặp | 21/21 bài trong tệp đạt | Đạt mô phỏng | [Kiểm thử Stripe](../../web/tests/payment.test.mjs) |
| FE-DQ-2 · sau 6 PR · 27/12/2026 | Rà paymentMode và luồng nhận mã đơn | Gọi Laravel với mã đơn từ checkout | Chế độ mặc định dùng mock, checkout chưa tạo đơn | Chưa thử Sandbox | [Cấu hình FE](../../web/src/features/payment/api.ts#L114) |
| FE-DQ-4, FE-DQ-5 · 27/12/2026 | Rà route sau khi gộp: `/admin/thanh-toan`, `/admin/thanh-toan/XD-…`, `/admin/thanh-toan/webhook`, `/admin/payments/:id` nằm trong `AdminLayout` | Một nguồn dữ liệu, tải lại giữ mã giao dịch | Ba đường dẫn cũ chuyển hướng `replace`, trang chi tiết đọc `:id` từ URL. `legacyAdminPaymentPath` có test | Đạt (`tsc`, test). Chưa mở trên trình duyệt | [Admin.tsx](../../web/src/features/admin/Admin.tsx) |
| FE-DQ-2 · 27/12/2026 | `node --test tests/payment.test.mjs`, mock: đọc đơn của tôi, trả đơn 0001, chờ webhook rồi đọc lại | Chỉ đơn còn chờ trả, đơn đã trả biến mất | Như mong đợi | Đạt (mô phỏng) | [Kiểm thử Stripe](../../web/tests/payment.test.mjs) |
| FE-DQ-6, FE-DQ-T4 · 27/12/2026 | Mock hai tab cùng storage. Tab A đối soát, lưu kết quả, tab B đối soát lại, tab A đọc lại | Tab A thấy kết quả Stripe đã cũ, không dùng để cảnh báo lệch | `savedReconcileState` từ `fresh` sang `stale` | Đạt (mô phỏng) | Như trên |
| FE-DQ-1…T4 · **Stripe Sandbox qua giao diện** · 27/12/2026 | Vite `VITE_PAYMENT_MODE=api` + Laravel Docker + `stripe listen`, đơn thử còn hạn | T1–T4 trên đơn thật | — | Chưa chạy. BE đã đạt Sandbox ngày 27/12 ở phiếu BE | — |
| K09, A11 · kiểm tra chung · 28/12/2026 | Mở trang Stripe của khách có đơn chờ, sau đó xem giao dịch và webhook bằng admin | Đọc đúng đơn và trạng thái từ API | Đúng 15.020.000 đ, chưa thanh toán. Hai danh sách quản trị trả 200 | Đạt bước đọc, chưa gọi Stripe lần này | [Trang trả tiền](../../web/src/features/payment/OrderPaymentPage.tsx) |
| Vào thanh toán · 29/12 | Mở đơn thật ở 390 px với api | Mở đúng đơn | Đã vào trang theo mã đơn | **Đạt** | [OrderPaymentPage.tsx](../../web/src/features/payment/OrderPaymentPage.tsx) · [Mốc kiểm tra](#hien-tai) |
| Mặc định · 29/12 | Bỏ biến chế độ rồi mở lại đơn đủ điều kiện | Hiện lối thanh toán như mặc định API | Không có liên kết ở CustomerOrders | **Lỗi tích hợp** | [CustomerOrders.tsx](../../web/src/features/orders/CustomerOrders.tsx) · [Mốc kiểm tra](#hien-tai) |
| Stripe · 29/12 | Thanh toán và hoàn lại trên Sandbox | Hai tab khớp API | Chưa chạy giao dịch ngoài mới trong đợt này | **Chưa chạy** | [api.ts](../../web/src/features/payment/api.ts) · [Mốc kiểm tra](#hien-tai) |
| Mặc định · chạy lại · 29/12/2026 | Bản ghép thử với nhánh Công Huy, bỏ biến `VITE_PAYMENT_MODE`, Chrome 390 px, đơn thật | Có lối thanh toán | Có nút “Đi đến thanh toán” | **Đạt** trên bản ghép thử, `develop` chờ ghép nhánh Công Huy | [CustomerOrders.tsx](../../web/src/features/orders/CustomerOrders.tsx) |
| FE-DQ-T1 · **Stripe Sandbox** · 29/12/2026 | Đơn `XD-20261229-CRUI…` 269.000 đ, 390 px. Mở thẳng `payment-result?session_id=…` khi chưa trả | Không báo thành công | “Chưa thanh toán”, sau khi mở phiên là “Đang chờ thanh toán” | **Đạt** | Chrome tự động, Laravel Docker, `stripe listen` |
| FE-DQ-1, FE-DQ-T2 · **Stripe Sandbox** · 29/12/2026 | Hai tab bấm trả cùng lúc, một tab bấm Back, tab kia trả bằng thẻ thử 4242 | Một phiên, trả xong không mở thêm | HTTP 200 và 201, cùng mã phiên, một lần thử. Back về còn nút tiếp tục. Trả xong báo thành công, 0 lần hỏi thêm trong 6 giây, cố mở lại nhận `409 SAI_TRANG_THAI` | **Đạt** | Như trên |
| Hai tab khách · 29/12/2026 | Tab A trả xong rồi quay về, tab B đang mở cùng đơn | Tab B tự cập nhật | Lần đầu trên Sandbox tab B không đổi do webhook tới trước khi trang kết quả mở. Đã sửa, chạy lại tab B báo thành công và ẩn nút | **Đạt** (chạy lại bằng mô phỏng) | [OrderPaymentPage.tsx](../../web/src/features/payment/OrderPaymentPage.tsx) |
| FE-DQ-T3, FE-DQ-T4 · **Stripe Sandbox** · 29/12/2026 | Quản trị 1440 px, hai tab cùng giao dịch. Tìm theo mã đơn, đối soát, bấm đúp nút hoàn ở tab A | Một yêu cầu hoàn, tab B khóa | Một yêu cầu 201, hoàn `thanh_cong` 269.000 đ, `khop`. Bản đối soát trước hoàn thành “Đã cũ”. Tab B khóa nút. 4 sự kiện, mỗi sự kiện xử lý 1 lần. Khách thấy “Đã hoàn tiền” | **Đạt** | Như trên |
| FE-DQ-3, FE-DQ-5 · 29/12/2026 | Đơn hủy có tiền đến muộn, đơn thất bại, quá hạn, đang tạo phiên. Hoàn khoản muộn. Bấm đúp “Xử lý lại” một webhook lỗi | Đúng trạng thái, không trả hoặc xử lý lặp | Như mong đợi, cảnh báo khép sau hoàn, không lỗi JavaScript | Đạt (mô phỏng). Sandbox **chưa chạy** các ca này | [Kiểm thử Stripe](../../web/tests/payment.test.mjs) |
| FE-DQ-1 · 31/12/2026 | Chrome 1440 px, `khach01`, mua ngay Giant Escape 3. Bấm COD và MoMo, dùng phím mũi tên, tải lại, bấm đúp Đặt hàng, Back | Luôn là Stripe, một đơn | Ba cách còn lại bị khóa. Một `POST /orders` 201. Back không quay lại bước đặt. Không tràn ngang ở 375 px | **Đạt** | Chrome tự động, Laravel Docker |
| 503 có mã · 31/12/2026 | Đơn `XD-20261230-8QMF…`, Laravel chạy không có `STRIPE_SECRET`. Bấm đúp thanh toán, chờ, tải lại, bấm lại, rồi hủy đơn | Báo Stripe chưa sẵn sàng, không để lại trạng thái chờ | Mỗi lượt bấm một `503 STRIPE_CHUA_SAN_SANG` với khóa mới. Không còn khóa chờ, 0 lần tự hỏi trong 7 giây, 0 lần thu. Hủy đơn 200 | **Đạt** (Laravel thật) | Như trên |
| 503 lạ, 202, mất phản hồi · 31/12/2026 | Đơn từ giỏ `XD-20261230-GMS7…` 269.000 đ, 375 px. Trả 503 không mã, rồi 202 `dang_tao`, rồi bỏ phản hồi sau khi BE đã tạo phiên | Giữ một khóa, đọc trạng thái BE | 6 lần gửi cùng một khóa. Sau khi mất phản hồi, trang tự chuyển sang “Tiếp tục thanh toán trên Stripe” | **Đạt** (503 lạ, 202 và mất phản hồi giả lập ở trình duyệt, phiên thật) | Như trên |
| FE-DQ-T1, FE-DQ-T2 · **Stripe Sandbox** · 31/12/2026 | Cùng đơn. Mở thẳng trang kết quả khi chưa trả, hai tab bấm trả cùng lúc, Back từ Stripe, trả bằng thẻ thử 4242 | Một phiên, một lần thu | “Chưa thanh toán” khi mở thẳng. Hai tab cùng mã phiên. Trả xong cả hai tab báo thành công và ẩn nút | **Đạt** (Sandbox) | Như trên |
| FE-DQ-T3, FE-DQ-T4 · **Stripe Sandbox** · 31/12/2026 | Quản trị 1440 px. Đối soát, bấm đúp hoàn và bỏ phản hồi sau khi BE ghi. Tab B tải lại | Một yêu cầu hoàn, ba nơi khớp nhau | `complete`, `paid` 269.000 đ, khớp. Một lần gửi hoàn, nút tự khóa, tab B khóa. 4 sự kiện đã xử lý. Khách thấy “Đã hoàn tiền” | **Đạt** (Sandbox) | Như trên |
| Đổi tài khoản · 31/12/2026 | Chrome, `khach01` có khóa chờ sau 503 lạ rồi đăng xuất, `khach02` mở cùng đơn. Lặp lại khi yêu cầu mở phiên đang gửi và tài khoản đổi ở tab khác | Không dùng khóa hay phiên của người khác | Khóa chờ bị xóa, `khach02` nhận “Không tìm thấy đơn hàng”, không có nút trả. Tab cũ không tự sang Stripe. `khach01` trở lại tiếp tục đúng phiên, vẫn một lần thu | **Đạt** (503 giả lập, phiên thật) | Chrome tự động, Laravel Docker |
| Phiên hết hạn · **Stripe Sandbox** · 31/12/2026 | Rời Stripe, đóng phiên bằng API Stripe để không phải chờ hết giờ, bấm kiểm tra lại rồi thử lại, 375 px | Báo hết hạn, mở phiên mới hợp lệ | “Phiên thanh toán đã hết hạn”, 0 lần tự hỏi thêm trong 4 giây. Phiên mới khác mã, lần cũ `het_han`. Hủy đơn 200 | **Đạt** (Sandbox) | Như trên |
| Hoàn thất bại · **Stripe Sandbox** · 31/12/2026 | Đơn `XD-20261230-YPQ6…`, thẻ thử 5126, hoàn từ quản trị. Khoảng hai phút sau Stripe chuyển `succeeded` thành `failed` | Khách và quản trị cùng thấy lý do, hoàn lại được | Quản trị hiện “Hoàn thất bại”, cảnh báo chưa xử lý, nút hoàn mở lại. Webhook `refund.failed` đã xử lý. Khách thấy khoản thu vẫn ghi nhận kèm giải thích, không có nút trả | **Đạt** (Sandbox) | Như trên |
| Kịch bản đơn · 31/12/2026 | `node scripts/check-orders.cjs` ở 375 và 1440 px | Khôi phục đúng chủ, hủy được, 503 có mã báo đúng | Cả hai kích thước chạy hết, không lỗi JavaScript | Đạt (mô phỏng) | [check-orders.cjs](../../web/scripts/check-orders.cjs) |
| FE-DQ-1, K09-01 · **Stripe Sandbox** · 31/12/2026 | Chrome 375 px, `khach01`, mua ngay CamelBak Podium 24oz. Bấm COD, dùng phím mũi tên, tải lại, bấm đúp Đặt hàng và nút trả | Luôn là Stripe, một đơn, một phiên | Ba cách còn lại bị khóa. Một `POST /orders`. Đơn `XD-20261231-A8ON…` 269.000 đ, không tràn ngang | **Đạt** (Sandbox) | [Ảnh](dq/phuong-thuc-375.png) |
| K09-03, FE-DQ-T1 · **Stripe Sandbox** · 31/12/2026 | Cùng đơn. Mở thẳng trang kết quả khi chưa trả. Trả bằng thẻ thử 0002, quay lại đơn, trả lại bằng thẻ thử 4242 | Không báo thành công khi chưa thu, trả lại được | “Chưa thanh toán”. Stripe báo thẻ bị từ chối, đơn vẫn “Đang chờ thanh toán” và tiếp tục đúng phiên. Sau đó báo thành công, nút trả ẩn, tab thứ hai tự cập nhật | **Đạt** (Sandbox) | Chrome tự động, Laravel Docker, `stripe listen` |
| FE-DQ-T3, FE-DQ-T4 · **Stripe Sandbox** · 31/12/2026 | Quản trị 1440 px, hai tab. Đối soát rồi bấm đúp hoàn ở tab A | Một yêu cầu hoàn, tab B khóa, khách thấy đã hoàn | `complete`, `paid`, khớp Stripe. Một `POST` hoàn, `thanh_cong` 269.000 đ. Tab B khóa nút. 4 sự kiện đã xử lý | **Đạt** (Sandbox) | [Ảnh](dq/khach-da-hoan-1440.png) |
| Đổi tài khoản · 31/12/2026 | `khach01` có khóa chờ sau hai lần 503 lạ, tab khác đăng xuất rồi đăng nhập `khach02`, mở cùng đơn | Không dùng khóa của người khác | Hai lần gửi cùng khóa. Khóa chờ bị xóa, `khach02` nhận “Không tìm thấy đơn hàng”, tab cũ mất nút trả. Đơn thử đã hủy | **Đạt** (503 giả lập) | Như trên |
| Hoàn bị đảo · 31/12/2026 | Đơn `XD-20261230-YPQ6…` đã hoàn thất bại từ thẻ thử 5126. Mở ở quản trị 1440 px và khách 375 px | Nêu lý do, hoàn lại được | Hiện “Yêu cầu hoàn #8 không thành công”, nút hoàn mở lại. Khách thấy giải thích | **Đạt** (dữ liệu Sandbox đã có) | [Quản trị](dq/admin-hoan-that-bai-1440.png) · [Khách](dq/khach-hoan-that-bai-375.png) |
| Hoàn chưa rõ · 31/12/2026 | Đổi trạng thái trong phản hồi API thành `can_kiem_tra` | Khóa hoàn lần hai, không báo đã hoàn | Nút khóa, nhắc đối soát. Khách thấy “Đang hoàn tiền” kèm lý do đang đối chiếu | Đạt (phản hồi giả lập). Sandbox **chưa chạy** | [Kiểm thử Stripe](../../web/tests/payment.test.mjs) |
| Nhãn thư hoàn thất bại · 31/12/2026 | `/admin/email`, lọc loại thư `hoan_tien_that_bai` | Có nhãn, API nhận bộ lọc | “Hoàn tiền chưa thành công”, API trả 200 | Đạt phần nhãn và bộ lọc. Chưa thử với thư thật | [mailLogApi.ts](../../web/src/features/support/mailLogApi.ts) |
| FE-DQ-1, FE-DQ-2, K09-01, K09-03 · **Stripe Sandbox** · 01/01/2027 | Chrome 375 px và 1440 px, `khach01`, mua ngay CamelBak Podium 24oz. Bấm COD, MoMo, chuyển khoản và bấm đúp Đặt hàng. Mở thẳng trang kết quả khi chưa trả. Hai trình duyệt bấm trả cùng lúc, thẻ thử 0002 rồi 4242, F5 | Luôn là Stripe, một đơn, một phiên, một thu | Ba cách còn lại bị khóa, một `POST /orders`. “Chưa thanh toán” khi mở thẳng. Cùng mã phiên. Sau từ chối vẫn “Đang chờ thanh toán” và tiếp tục đúng phiên. Trả xong báo thành công, F5 giữ kết quả, không còn nút trả. Không tràn ngang | **Đạt** (Sandbox) | [Từ chối](dq/the-bi-tu-choi-375.png) · [Thành công](dq/thanh-toan-thanh-cong-375.png) |
| Đồng bộ tab · **Stripe Sandbox** · 01/01/2027 | Một tab cùng trình duyệt và một trình duyệt khác đang mở đơn khi khách trả xong | Không còn mời trả lại | Tab cùng trình duyệt tự cập nhật. Trình duyệt khác giữ trạng thái cũ tới khi được chọn lại, sau đó báo thành công | **Đạt** (Sandbox) | Chrome tự động |
| Thiếu cấu hình · 01/01/2027 | Laravel không có khóa Stripe, 375 px. Bấm đúp thanh toán, chờ 5 giây, mở đơn và hủy | Báo đúng lý do, hủy được | Một yêu cầu 503, không tự hỏi lại, không có lần thu. Hủy 200 | **Đạt** (Laravel thật) | [Ảnh](dq/thieu-cau-hinh-375.png) |
| FE-DQ-4, FE-DQ-T3, FE-DQ-T4 · **Stripe Sandbox** · 01/01/2027 | Hai phiên quản trị 1440 px cùng mở hộp hoàn, bấm đúp gửi cùng lúc | Một khoản hoàn | 201 và 409, cả hai nút hoàn khóa. Khách thấy “Đã hoàn tiền”, không còn nút trả | **Đạt** (Sandbox) | Chrome tự động |
| Hoàn chưa rõ · **Stripe Sandbox** · 01/01/2027 | Laravel ghi `can_kiem_tra` do giả lập mất kết nối tới Stripe. Mở ở quản trị và khách, rồi bấm đối soát | Khóa hoàn lần hai, đối soát ra kết quả | Nút hoàn khóa, hiện “Chưa rõ kết quả hoàn”. Khách thấy “Đang hoàn tiền”. Sau đối soát cả hai nơi chuyển sang đã hoàn | **Đạt** (Sandbox, bước mất mạng là mô phỏng) | [Ảnh](dq/admin-hoan-cho-doi-soat-1440.png) |

### Chốt bàn giao

- [x] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [x] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Lê Duy Quốc | 31/12/2026 | FE `89a1396` · BE `ac54362` | Đã tự kiểm lint, build, test và Stripe Sandbox. Còn trạng thái hoàn chưa rõ mới thử bằng phản hồi giả lập |
| Trần Văn Thọ Khang | — | — | Chưa duyệt |
