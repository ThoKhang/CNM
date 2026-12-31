# FE-CH · Trần Công Huy

**Hành động mua, giỏ, xác nhận đơn và giao hàng**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trần Công Huy](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-cong-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | **[Rà soát 01/01/2027](#hien-tai)** · Lỗi nút đánh giá đã xử lý. Kiểm đơn nhiều dòng, hai tab và khôi phục đơn khi thanh toán gián đoạn. |
| Người duyệt đề xuất | Lê Duy Quốc (DQ) |
| Tên dùng trên nhánh | `conghuy` |
| Nhánh FE mẫu | `featurefe/conghuy-dathang` |
| Commit và tiêu đề PR mẫu | `featurefe/conghuy-dathang: Khôi phục đơn khi mất kết nối` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 47–61 giờ |
| Phối hợp trong buổi tới | Châu kiểm đánh giá, Quốc kiểm thu và hoàn, Đức Huy đối chiếu sổ kho. Cùng Khang kiểm lại ca chuyển tài khoản. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="hien-tai"></a>

## Việc cần làm sau khi ghép develop · 01/01/2027

[FE e0b9385](https://github.com/ThoKhang/CNM/commit/e0b93853d9c9f4d801f4c1e334b291a5affc5b61) · [BE 7abc19e](https://github.com/ThoKhang/CNM-be/commit/7abc19e7396639df264a9ea04dc8730cc0477de1) · [Sáu mã việc FE](#pham-vi) · [Nhật ký và minh chứng](#bao-cao)

**Ước tính chung hai repo · 47/47 mục có luồng chính · 100%.** K10-04 và A10-02 đã qua kiểm tra lại. Còn thử liên thông với thanh toán và kho. Mỗi mục hoàn thành một phần được tính 0,5 điểm. Mức này phản ánh tiến độ kỹ thuật. Nhóm vẫn cần nghiệm thu trên bản demo.

### Đã hoàn thành và kiểm tra

Đã có giỏ, mua ngay, báo giá, đặt và hủy đơn. FE #45 ghép với BE 88e56e0. Trên đơn thử đã giao, dòng vừa gửi đánh giá không còn liên kết viết ở cả [trang khách](../../web/src/features/orders/CustomerOrders.tsx) và [trang admin](../../web/src/features/admin/AdminOrders.tsx). Script đơn hàng mô phỏng đạt ở 375 và 1440 px, gồm xung đột 409 và hai tab gửi cùng dòng.

Bản FE đã ghép đạt 214/214 kiểm thử Node, lint và build. Kết quả trình duyệt được ghi riêng.

### Lỗi hiện tại và việc chưa hoàn thành

**Không tái hiện lỗi nút đánh giá.** Chưa kiểm trọn vòng thanh toán bên ngoài đến giao hàng vì thiếu cấu hình Stripe trên máy. Đơn kiểm đánh giá được đặt trạng thái đã giao trong DB thử. Lỗi hiển thị ngày đánh giá của khách do Châu phụ trách.

### Thứ tự xử lý đề xuất

1. **FE-CH-4 và 5 · 01–02/01.** Dùng đơn đã giao có hai dòng A và B. Chủ đơn gửi A ở tab 1, trở lại chi tiết rồi F5. A phải ẩn nút, B còn nút. Admin và người khác không được viết. Nếu tái hiện, kiểm `canReview`, `line.da_danh_gia === false`, khóa bộ nhớ đệm theo mã đơn và việc tải lại sau 201 hoặc 422 trùng.
2. **FE-CH-1 đến 3.** Thử đặt từ giỏ và mua ngay. Thay giá, địa chỉ hoặc tồn trước khi xác nhận. Nếu báo giá hết hiệu lực, lấy báo giá mới và cho người mua xem lại tổng. Thử mất phản hồi ngay khi tạo đơn, tra cứu đơn đã tạo bằng cùng khóa của lần đặt, tránh tạo đơn thứ hai.
3. **FE-CH-5 và 6 · 03–04/01.** Mở cùng đơn ở hai tab. Cho tab A hủy hoặc đổi trạng thái rồi thao tác ở B. Khi gặp 409, đọc lại đơn trước khi cho thao tác tiếp. Thử nhánh 503 thiếu Stripe, nút xem đơn và hủy. Khi Quốc có Sandbox, so đơn sau thanh toán và sau tải lại.

### Cách kiểm lại và điều kiện bàn giao

Từ `CNM/web`, dùng các lệnh dưới đây sau khi cài gói phụ thuộc.

```powershell
node --test tests/shopping.test.mjs tests/pendingOrder.test.mjs tests/reviews.test.mjs
npm run build
node scripts/check-orders.cjs
```

Script Chrome cần `playwright-core`. Ghi trạng thái từng dòng trước và sau gửi, phản hồi 201 và 422, kết quả của hai tab cùng số đơn sinh ra. Dùng dữ liệu thử, che tên, số điện thoại và địa chỉ.

Trước 05/01, bổ sung vào [nhật ký](#bao-cao) mã việc, SHA hai repo, kết quả thực tế, bằng chứng đã che dữ liệu và việc còn vướng. Khi duyệt ngày 06/01, chạy lại ca trọng tâm trên bản dự kiến chốt 07/01. Đề xuất dành 08–10/01 cho diễn tập và kiểm tra lại lỗi phát sinh.

---

> **Lịch sử đến 31/12/2026.** Các phần bên dưới ghi nhận từng phiên bản cũ. Dùng [việc sau merge ngày 01/01](#hien-tai) để chọn việc tiếp theo hoặc mở [bảng phân công đã cập nhật](#pham-vi).

<a id="tu-kiem-3012"></a>

## Tự kiểm FE-CH · 30/12/2026

Bản làm việc dựa trên FE `8d00f3c` và BE `c412581`. Checkout hiển thị phương thức thẻ qua Stripe. Khi Laravel xác nhận Stripe chưa sẵn sàng qua mã `503 STRIPE_CHUA_SAN_SANG`, khách có thể mở chi tiết để hủy hoặc thử thanh toán sau. Với `202`, các lượt gửi lại dùng cùng khóa. Với `409 THANH_TOAN_CHUA_RO`, trang tải lại trạng thái từ máy chủ và mở được trang kiểm tra thanh toán.

| Ca Chrome | Kết quả ở 375 px và 1440 px |
| --- | --- |
| Đặt một phần giỏ, đổi địa chỉ, mất phản hồi rồi đổi A → B → A | Địa chỉ mới cần báo giá mới. Khách B không thấy gợi ý. Khách A tra đúng đơn `XD-TEST-1` trị giá 2.030.000 đ sau một lần POST. Dòng còn lại vẫn ở giỏ. |
| Mua ngay khi giá thay đổi | Xác nhận lại báo giá và tạo `XD-TEST-2` trị giá 2.530.000 đ. Mua ngay giữ nguyên giỏ. |
| 503, 202 và 409 khi hủy | 503 hiển thị hướng xử lý và không khởi động tự kiểm tra. 202 giữ khóa qua các lượt thử. Xung đột hủy giữ nguyên trạng thái theo API, có liên kết kiểm tra thanh toán. |
| Hai phiên khách và quản trị | Sau cập nhật ở quản trị, chi tiết khách hiển thị bước mới khi quay lại. Chi tiết quản trị tải lại sau 409. Hai bên hiển thị cùng tổng 2.530.000 đ. |

Các ca bảng trên dùng [script Chrome với API mô phỏng](../../web/scripts/check-orders.cjs). Toàn bộ 163 bài Node, Oxlint, kiểm tra kiểu và build đều đạt. Chạy `node scripts/check-orders.cjs` từ `web` sau khi build, với Chrome và `playwright-core` có sẵn.

Trên Laravel và MySQL thử, Chrome tạo đơn từ một dòng giỏ `XD…JGBDAJ` (2.030.000 đ) rồi chủ động ngắt phản hồi sau HTTP 201. Sau khi đổi A → B → A, B nhận 404 khi đọc đơn. A khôi phục đúng mã và địa chỉ đã chọn. Đơn Mua ngay `XD…NLBN1H` (2.030.000 đ) giữ dòng chưa mua trong giỏ. Hai yêu cầu thanh toán đồng thời của đơn Mua ngay chỉ tạo một phiên Stripe Sandbox.

Stripe Sandbox xác nhận đã thu 2.030.000 đ. Chuyển tiếp sự kiện Sandbox `evt…LrjFpJ` vào webhook localhost hai lần cho đúng một khoản thu được chốt. Phiên khách và phiên quản trị cùng hiển thị đơn Mua ngay đã giao. Đơn từ giỏ mở được phiên thử, sau đó hủy thành công hai lần với cùng mã. Chrome chưa xác nhận được lượt tự quay về localhost từ trang Stripe. Kết quả thu được đối chiếu qua API và kiểm lại trong trang thanh toán của ứng dụng.

<a id="kiem-tra-3112"></a>

## Giới hạn nút đánh giá đúng vai trò và dòng đơn · 31/12/2026

**Kiểm tra chung trên develop** · [FE 91af4a5](https://github.com/ThoKhang/CNM/commit/91af4a59e3d78cc9103d9beb3c3479f73478a52c) · [BE a6e655f](https://github.com/ThoKhang/CNM-be/commit/a6e655f085c46e37d5db46f7a15f3978d36444bd) · [Sáu mã việc FE](#pham-vi) · [Nhật ký](#bao-cao)

**Ước tính chung FE và BE · 97,9%**. Trong 47 yêu cầu có 45 mục đã có luồng chính, 2 mục một phần và 0 mục chưa tích hợp. Mỗi mục một phần tính 0,5 điểm. Đây là kết quả rà soát kỹ thuật, chưa thay thế nghiệm thu.

**Còn một phần** · K10-04, A10-02.

### Đã hoàn thành và kiểm chứng

- [x] [FE #38](https://github.com/ThoKhang/CNM/pull/38) đã ghép với xử lý Stripe của Quốc. [check-orders.cjs](../../web/scripts/check-orders.cjs) đạt ở 375 và 1440 px trên API mô phỏng, gồm đổi tài khoản, khôi phục ý định đặt hàng và tải trạng thái mới sau xung đột.
- [x] Trên Laravel thử, báo giá 200, tạo đơn 201, Stripe thiếu khóa trả 503, khách theo liên kết hủy thành công 200. Tồn GES3-A-M trở về 6.

### Lỗi ghi nhận trên bản rà soát

[OrderItems](../../web/src/features/orders/OrderViews.tsx#L83) chỉ kiểm `da_giao`. Trên đơn thử đã giao, admin thấy liên kết đánh giá. Khách gửi 201 rồi quay lại vẫn thấy liên kết, gửi lại bị API từ chối 422. Hai lỗi này thuộc K10-04 và A10-02.

### Các bước xử lý

1. **FE-CH-4.** Đề nghị BE trả `da_danh_gia` theo từng `ma_chi_tiet_don_hang`. Thêm trường vào kiểu dữ liệu dùng cho dòng đơn. Nếu chưa biết trạng thái, tạm ẩn thao tác và tải lại dữ liệu.

2. Truyền quyền viết từ [CustomerOrders](../../web/src/features/orders/CustomerOrders.tsx#L139) vào `OrderItems`, mặc định tắt ở [AdminOrders](../../web/src/features/admin/AdminOrders.tsx#L103). Chỉ cho viết với đúng chủ, đã giao và dòng chưa có đánh giá. Giữ đúng mã dòng trong tham số `item`.

3. Cùng Châu làm mới `orderDetailKey(id)` sau 201 và 422 `DA_DANH_GIA`. Kiểm đơn hai dòng, chỉ đánh giá dòng thứ hai, mở lại tab cũ rồi tải lại. Chỉ dòng đầu còn nút viết.

### Kiểm tra lại và báo cáo

Thêm vào kiểm thử trình duyệt các ca admin, khách khác, chưa giao, đã giao một phần đánh giá và hai tab gửi cùng lúc. Kiểm lại nhánh Stripe 503 và mất phản hồi để bảo toàn luồng vừa ghép.

Tại `CNM/web`, chạy các lệnh sau. Kịch bản trình duyệt cần Chrome và `playwright-core`.

```powershell
node --test tests/pendingOrder.test.mjs tests/shopping.test.mjs tests/reviews.test.mjs
node scripts/check-orders.cjs
```

Ghi thêm vào [nhật ký](#bao-cao) mã việc, PR hoặc SHA hai repo, dữ liệu thử, kết quả mong đợi và thực tế, minh chứng đã che thông tin riêng và phần còn vướng. Chỉ tự xác nhận các ca đã chạy.

### Kiểm thử sau khi gộp `develop`

Kiểm lại với FE `d535196` trong bản gộp. Trang viết đánh giá giữ bước chọn dòng khi có nhiều dòng đủ điều kiện và đọc chung dữ liệu với trang chi tiết đơn. Khi hai tab gửi cùng dòng, frontend tải lại chi tiết sau phản hồi `422 DA_DANH_GIA` để cập nhật nút đánh giá.

Oxlint, TypeScript, Vite build và **187/187 bài Node** đều đạt.

Chrome 375 px và 1440 px với API mô phỏng đều đạt. Hai tab gửi cùng dòng lần lượt nhận `201` và `422 DA_DANH_GIA`. Sau khi tải lại, khách chỉ còn nút đánh giá ở dòng đầu. Ca khách khác, đơn chưa giao, Stripe trả `503` và mất phản hồi đặt đơn cũng đã qua.

---

<a id="kiem-tra-3012"></a>

## Lịch sử rà soát develop · 30/12/2026

> Các số liệu và ô việc dưới đây thuộc lần kiểm tra trước. Dùng [kết quả sau khi ghép PR #38](#hien-tai) để xác định việc cần làm tiếp.

**Bản đã kiểm tra** · [FE 77d0f7e](https://github.com/ThoKhang/CNM/commit/77d0f7e91b0fcb96ca27398dfc5bda34e287bf02) · [BE 4dd5d5a](https://github.com/ThoKhang/CNM-be/commit/4dd5d5ab4edd21fd49f76081e5abbb1ff9d9d828) · [Phạm vi](#pham-vi) · [Ghi kết quả](#bao-cao)

**Kết quả đã ghi nhận** · [FE #30](https://github.com/ThoKhang/CNM/pull/30) đã có giỏ và luồng đặt hàng. Với Laravel thử, khách đặt được đơn, hủy rồi mua lại. Tạo đơn trả 201, hủy và mua lại đều trả 200.

**Tiến độ chung của Trần Công Huy ở hai repo** · 40/47 mục có luồng chính, 7 mục làm một phần, 0 mục thiếu tích hợp. Ước tính **92,6%** khi mỗi mục một phần tính 0,5 điểm. Đây là số liệu rà soát kỹ thuật, chưa có xác nhận nghiệm thu.

- Đang làm hoặc còn phải kiểm chứng · K08-08, K10-04, A10-02, A10-07 → A10-09, H03-02.

### 1. Sửa nút viết đánh giá trên chi tiết đơn · K10-04, A10-02

- [ ] Chuẩn bị đơn đã giao gồm hai dòng, khách đã đánh giá một dòng. Mở cùng đơn bằng admin. [AdminOrders](../../web/src/features/admin/AdminOrders.tsx#L102) gọi [OrderItems](../../web/src/features/orders/OrderViews.tsx#L83) nên admin nhìn thấy hai liên kết đánh giá. Ở trang khách, dòng đã gửi cũng còn nút và gửi lặp bị 422.
- [ ] Cho `OrderItems` mặc định chỉ hiển thị sản phẩm. Từ [CustomerOrders](../../web/src/features/orders/CustomerOrders.tsx) truyền hành động đánh giá khi đơn thuộc phiên hiện tại, đã giao và dòng chưa được đánh giá. Ghép bằng `ma_chi_tiet_don_hang`, kể cả hai dòng cùng tên xe. Trang admin không truyền hành động này.
- [ ] Thống nhất với Châu nguồn trạng thái từng dòng. Khi chưa tải xong trạng thái, chờ dữ liệu. Sau khi đánh giá hoặc quay lại tab, tải lại phần đã đổi. Kiểm khách thấy đúng một nút, admin thấy 0, sau lần gửi cuối hai bên đều thấy 0.

### 2. Thống nhất bước đặt hàng · K08-08

- [ ] [OrderCheckout](../../web/src/features/orders/OrderCheckout.tsx#L150) đang chuyển trang dựa trên đơn trả về. Tái hiện tình huống chọn COD vẫn mở Stripe bằng luồng mua ngay. Quốc xử lý [PaymentMethods](../../web/src/features/payment/PaymentMethods.tsx). Công Huy kiểm lại nội dung xác nhận, báo giá và điều hướng ở cả giỏ lẫn mua ngay. Chỉ hiển thị phương thức đã được hỗ trợ.
- [ ] Với dữ liệu thử `GES3-A-M`, kiểm một xe 8.490.000 ₫ và phí giao 30.000 ₫ ra 8.520.000 ₫. Đổi số lượng, địa chỉ hoặc để báo giá hết hạn phải lấy lại báo giá. Bấm đúp hoặc mất phản hồi sau đặt thì tra đơn theo [pendingOrder](../../web/src/features/orders/pendingOrder.ts) trước khi gửi lại.

### 3. Xác nhận, giao và hủy · A10-07 → A10-09, H03-02

- [ ] Cho hai admin mở cùng đơn. Một người xác nhận, người kia thử dùng trạng thái cũ. Tải lại chi tiết và lịch sử khi xung đột. Đi lần lượt đến đang giao, đã giao. Thử riêng đơn hết hạn và trường hợp `THANH_TOAN_CHUA_RO`. Chỉ hiển thị đã hủy sau khi máy chủ xác nhận.

### Kiểm tra và bàn giao FE-CH

Chạy trong [CNM/web](../../web/README.md) sau khi cài phụ thuộc.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Bổ sung ca khôi phục đơn vào [pendingOrder.test.mjs](../../web/tests/pendingOrder.test.mjs). Lưu ảnh hai vai trò, mã phản hồi báo giá và đặt, cùng số đơn thực khi nhấp hai lần. Phân biệt đặt thành công với đã trả tiền.

Ghi thêm một dòng vào [nhật ký](#bao-cao) với mã yêu cầu, PR hoặc SHA hai repo, ca đạt và ca còn lỗi. Che dữ liệu cá nhân, khóa và thông tin phiên. Theo B05, nếu có thêm thư viện hoặc tài sản, ghi nguồn và cập nhật hướng dẫn cài đặt trong PR.

<a id="kiem-thu-danh-gia-don"></a>

### Kết quả thực hiện trên nhánh `featurefe/conghuy-danhgiadonhang`

| Mã việc | Kết quả Chrome với API mô phỏng |
| --- | --- |
| K10-04, A10-02 | Đơn đã giao có hai dòng cùng tên xe và một dòng đã được đánh giá. Khách thấy đúng một nút, Admin thấy 0 nút trong danh sách sản phẩm của đơn. Đường dẫn tới dòng đã đánh giá hoặc mã dòng sai không mở form. Gửi dòng còn lại xong, khách thấy 0 nút. |
| K08-08, FE-CH-6 | Báo giá 8.490.000 ₫ cộng 30.000 ₫ phí giao thành 8.520.000 ₫. Đổi địa chỉ, đổi số lượng, giá thay đổi và báo giá hết hạn đều được kiểm tra. Bấm đặt hai lần rồi chặn phản hồi chỉ gửi một POST. Đổi A → B → A, chỉ A tra lại được đơn. Mua ngay giữ dòng hàng còn lại trong giỏ. |
| A10-07 → A10-09, H03-02 | Hai phiên Admin mở cùng đơn. Yêu cầu xác nhận cũ nhận 409 sau khi Admin còn lại bắt đầu giao. Danh sách thao tác được tải lại theo trạng thái mới. Khách chỉ thấy đơn đã hủy sau khi API xác nhận. |

Chrome đạt ở 375 px và 1440 px với [script kiểm đơn](../../web/scripts/check-orders.cjs). Oxlint, TypeScript và build đạt. **173/173 test Node đạt**. Đặt `ORDER_SCREENSHOTS` thành đường dẫn thư mục ảnh trước khi chạy script để lưu ảnh khách và Admin từ dữ liệu mô phỏng.

---

> **Lịch sử trước lần kiểm tra này** · Các ghi chú dưới đây phản ánh phiên bản tại thời điểm ghi. Dùng [kết quả mới nhất](#hien-tai) để xác định thứ tự xử lý.

<a id="ra-soat-2912"></a>

## Sau khi ghép BE #44 · 29/12/2026

**Bản develop** · FE [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) · BE [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) · [Sáu mã việc](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Nhật ký](#bao-cao)

| Đã xong chức năng chính | Còn một phần hoặc chờ kiểm chứng | Chưa có bản tích hợp hoặc bằng chứng |
|---|---|---|
| `FE-CH-1`, `FE-CH-2`, `FE-CH-3`, `FE-CH-4`, `FE-CH-6` | `FE-CH-5` | — |

**Đã làm và kiểm chứng.** [FE #30](https://github.com/ThoKhang/CNM/pull/30) đã nối báo giá, địa chỉ, đặt đơn, lịch sử, hủy, mua lại và đơn quản trị. Giỏ và Mua ngay đều tạo đơn. Thử chặn phản hồi 201 rồi F5 và đổi A → B → A cho thấy B không thấy gợi ý, A tra được đúng đơn bằng một lần POST tạo đơn.

**Lỗi và phần chưa hoàn thành.** Lỗi lẫn yêu cầu khôi phục giữa A và B đã qua ca thử. Nút sang trang thanh toán đã hoạt động ở chế độ mặc định. Hai lỗi còn thấy khi đi qua checkout là chọn COD nhưng sang Stripe và báo mất phản hồi khi cổng trả 503 rõ ràng. Quốc sửa phần thanh toán, Công Huy kiểm đường đi và trạng thái đơn.

### Việc cần làm tiếp

1. **30/12 · Kiểm hai cách mua.** Với [OrderCheckout.tsx](../../web/src/features/orders/OrderCheckout.tsx) và [BuyNowCheckout.tsx](../../web/src/features/orders/BuyNowCheckout.tsx), thử giỏ có hai dòng, chỉ chọn một, sau đó thử Mua ngay. Đổi địa chỉ hoặc thay giá trước khi xác nhận. Phải báo giá lại khi dữ liệu cũ không còn hợp lệ, không xóa dòng ngoài lựa chọn.
2. Trong [pendingOrder.ts](../../web/src/features/orders/pendingOrder.ts) giữ khóa theo chủ. Ngắt mạng sau khi máy chủ lưu đơn, tải lại, đổi tài khoản rồi đăng nhập lại. Nếu xuất hiện đơn sai chủ, kiểm khóa truy vấn và bỏ phản hồi của phiên cũ. Dùng `/orders/lookup` trước khi cho đặt lại.
3. **30–31/12 · Phối hợp Quốc.** Sau 503 của #44, lối về chi tiết và hủy vẫn phải dùng được. Với `THANH_TOAN_CHUA_RO` giữ trạng thái từ máy chủ, hiện hướng dẫn kiểm lại. Không tự đánh dấu đã hủy ở trình duyệt.
4. **Đến 02/01 · Hai tab.** Mở [CustomerOrders.tsx](../../web/src/features/orders/CustomerOrders.tsx) và [AdminOrders.tsx](../../web/src/features/admin/AdminOrders.tsx) ở hai phiên. Chuyển bước bên admin khi khách còn xem. Nếu trạng thái cũ, kiểm tải lại danh sách và chi tiết khi lấy tiêu điểm, sau thao tác hoặc sau 409.

### Kiểm tra trước khi báo hoàn thành

FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. Chạy từ `CNM/web` sau khi cài thư viện.

```powershell
node --test tests/pendingOrder.test.mjs tests/shopping.test.mjs tests/addresses.test.mjs
```

**Điều kiện đạt.** Ghi một đơn từ giỏ và một đơn Mua ngay. Hai bên cùng mã và tổng, không lặp đơn sau mất phản hồi, một lần hủy, giỏ cũ giữ nguyên khi Mua ngay.

Ghi kết quả thực tế vào [nhật ký](#bao-cao) kèm hai mã commit và bằng chứng đã che dữ liệu. Gửi bản thảo cho Châu ngày 31/12, hoàn tất tự kiểm trước 05/01/2027, duyệt chéo 06/01 và chốt nội bộ 07/01.

> **Lịch sử trước BE #44.** Các nhận xét và việc dự kiến trong những lần rà soát bên dưới phản ánh phiên bản khi đó. Dùng [mục hiện tại](#hien-tai) và [sáu mã việc đã cập nhật](#pham-vi) để giao việc tiếp.

## Kết quả triển khai và kiểm thử trước BE #44

| Mã việc | Kết quả trên bản làm việc |
| --- | --- |
| FE-CH-1, FE-CH-2, FE-CH-3 | Giỏ và Mua ngay dùng cùng màn hình địa chỉ, báo giá và xác nhận. Mua ngay gửi đúng mã biến thể và số lượng, giữ nguyên các dòng giỏ. Khi giá hoặc báo giá thay đổi, khách phải xem báo giá mới trước khi đặt lại. |
| FE-CH-4, FE-CH-5 | Khách tìm, lọc, xem tiến trình, hủy có lý do và mua lại. Quản trị tìm theo mã, lọc ngày và trạng thái, xác nhận, giao, hoàn tất hoặc hủy theo trạng thái máy chủ. Màn chi tiết tải lại khi lấy tiêu điểm, định kỳ trong tab và khi thao tác trả lỗi. |
| FE-CH-6 | Mỗi tài khoản chỉ lưu mã lần đặt của mình. Khi tải lại, dùng API tra đơn. Khi gửi lại trong cùng trang hoặc xin báo giá mới sau khi tra chưa có kết quả, giữ cùng khóa để máy chủ xử lý chống trùng. |

**Kiểm thử tự động** · Lint, kiểm tra kiểu và build thành công. 140/140 test đạt, gồm ca tách mã khôi phục giữa hai tài khoản. Trên Chrome với API mô phỏng, đã thử Mua ngay khi đổi giá, mất phản hồi, đổi tài khoản cùng tab, khôi phục đơn, nút thanh toán mặc định, hủy, mua lại và tải trạng thái quản trị ở tab thứ hai. Thu và hoàn tiền bằng Stripe Sandbox cần được đối chiếu khi bàn giao.

## Lịch sử rà soát ngày 29/12/2026 trước BE #44

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

**Việc dự kiến ở mốc cũ** · Tách đơn chờ theo tài khoản và sửa liên kết thanh toán trước khi thử lại mua ngay. **Mốc phối hợp dự kiến** · 30/12 · đơn, 02/01 · thư.

| Phần rà soát | Kết quả |
| --- | --- |
| Đã thực hiện và kiểm tra | Từ giỏ đã lấy địa chỉ, báo giá, tạo và mở lại đơn thật. Bản `e2af8a5` xử lý `showProfile` trong Account và import thừa trong cart. Lint và build đã qua. |
| Lỗi hoặc phần chưa đủ bằng chứng | Sau khi máy chủ tạo đơn nhưng trình duyệt mất phản hồi, đăng xuất A rồi vào B trên cùng tab vẫn gợi ý khôi phục đơn A. API trả 404 cho B. Đây là lỗi trạng thái giao diện, chưa thấy B đọc được đơn A. |
| Phiên bản kiểm tra | FE [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) · BE [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac). PR trong đợt này [#27](https://github.com/ThoKhang/CNM/pull/27). |

### Hướng dẫn sửa và kiểm tra lại

[OrderCheckout.tsx](../../web/src/features/orders/OrderCheckout.tsx) · [orderApi.ts](../../web/src/features/orders/orderApi.ts) · [CustomerOrders.tsx](../../web/src/features/orders/CustomerOrders.tsx) · [api.ts](../../web/src/features/payment/api.ts)

1. Trong OrderCheckout, chỉ đọc `velo7.pending-order` sau khi xác định `ma_nguoi_dung`. Tách khóa theo chủ đơn, bỏ qua bản ghi cũ thiếu chủ và xóa thông báo khi đổi người dùng. Chỉ lưu dữ liệu tối thiểu để tra lại đơn.
2. Gắn mỗi lần gửi hoặc tra cứu với người đang đăng nhập. Bỏ qua phản hồi đến sau khi đổi tài khoản. Khi A quay lại, tra bằng mã ý định cũ và dùng lại `Idempotency-Key` nếu phải gửi lại. Xóa bản chờ của A sau khi xác nhận đơn.
3. Trong CustomerOrders, dùng cùng giá trị chế độ đã chuẩn hóa với payment/api.ts. Yêu cầu Quốc xuất giá trị dùng chung. Để thử trước khi sửa, tạm đặt `VITE_PAYMENT_MODE=api` trong `web/.env.local` và khởi động lại Vite để thử.
4. Tách mua ngay khỏi giỏ. Báo giá với `nguon=mua_ngay`, `ma_dia_chi` và một phần tử `dong` gồm `ma_bien_the`, `so_luong`. Chuyển `ma_bao_gia` sang bước tạo đơn. Giá đổi hoặc báo giá quá hạn thì yêu cầu xác nhận lại.
5. Nối nút hủy có lý do và mua lại trong đơn khách. Thay dữ liệu mẫu Sales ở `admin/Operations.tsx` bằng danh sách đơn, gọi chuyển trạng thái rồi tải lại từ API.

**Điều kiện bàn giao** · Dùng hai tài khoản cùng tab và hai tab của A. B không thấy lời nhắc và không tra đơn A. A khôi phục đúng một đơn. Kiểm tra cả khi bỏ biến cấu hình, khi chọn mua ngay và khi giỏ còn dòng chưa chọn.

**Kiểm tra chung ngày 29/12** · Lint không có cảnh báo, 139/139 test đạt và build thành công. Đường dẫn API nghiệp vụ dùng tiền tố `/api/v1`.

**Phạm vi [nhật ký](#bao-cao)** · Các ca tích hợp tài khoản, đơn, thư và chat ghi theo lượt sau 9 PR (`aa4b193` và `bc2e99c`). Lượt sau hai bản sửa kiểm tra lại trang chủ, bộ lọc, ảnh và bộ test tự động. Các bước còn thiếu ở trên là hướng dẫn cho lần chạy tiếp theo.

<a id="moc-2812"></a>

<details>
<summary>Lịch sử ngày 28/12 · dùng để so sánh với kết quả mới</summary>

## Cập nhật ngày 28/12/2026

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao)

**Đã kiểm chứng.** [Giỏ hàng](../../web/src/features/cart/Cart.tsx) có đủ 9 thao tác API. Thêm Giant Contend 3 qua API trả 201. Trên Chrome, chọn dòng và kiểm tra giỏ đều trả 200. Bộ xử lý đơn bên BE đã tạo, tra và hủy được đơn thử.

**Chặn mua hàng.** Chọn một dòng còn hàng rồi bấm **Tiếp tục thanh toán**. Tại `/thanh-toan`, [CartCheckout](../../web/src/features/cart/Cart.tsx#L235) chỉ cho quay về giỏ. [Đơn khách](../../web/src/features/orders/Orders.tsx) và [đơn quản trị](../../web/src/features/admin/Operations.tsx) vẫn đọc `useDemo`. Cùng tài khoản, trang Stripe thấy một đơn 15.020.000 đ nhưng trang đơn khách hiện ba đơn Đi Học 01 mẫu.

### Thứ tự xử lý đề xuất

1. **28–29/12 · FE-CH-1, 2.** Từ [địa chỉ](../../web/src/features/account/addressApi.ts), lấy `ma_dia_chi` mặc định hoặc vừa lưu. Gửi `POST /api/v1/checkout/quote` với `nguon=gio_hang` và `dong` gồm đúng `ma_chi_tiet_gio_hang`, `so_luong` đã chọn. Hiện tiền hàng, phí, tổng, hạn và cho sửa ghi chú. Đổi địa chỉ hay số lượng thì xin báo giá mới.
2. **29/12 · FE-CH-6.** Thêm `ma_bao_gia` khi gọi `POST /api/v1/orders`. Tạo một `Idempotency-Key` cho một lần xác nhận, lưu theo tài khoản, khóa nút khi gửi. Mất phản hồi thì gọi `POST /api/v1/orders/lookup` với `khoa_yeu_cau_dat_hang`. Chỉ bỏ khóa khi đã rõ kết quả hoặc khách chủ động đổi ý định. Chuyển đến `/orders/{ma_hien_thi_don_hang}/payment`.
3. **29–30/12 · FE-CH-3.** Cùng Đức Huy ghép mua ngay ở [Product](../../web/src/features/catalog/Product.tsx), dùng `nguon=mua_ngay` và `ma_bien_the`. Giữ nguyên giỏ. Đổi giá, hết hạn hoặc thiếu tồn thì dừng, hiện giá mới và xin xác nhận lại.
4. **30/12 · FE-CH-4, 5.** Nối danh sách, chi tiết, hủy có lý do, mua lại và chuyển bước quản trị. Khi đổi tab hoặc gặp xung đột, lấy lại đơn từ API. T1–T4 cần cho thấy chọn 1/2 dòng, gửi lặp chỉ tạo 1 đơn, giữ dòng kia, không hủy đơn đã giao và khôi phục đúng mã sau mất mạng.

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
| `FE-CH-1` · Giỏ hàng | **Một phần** | Đã nối 9 API giỏ gồm thêm, sửa số lượng, chọn, xóa, tính tổng và kiểm tra trước khi mua. Nút mua ngay chưa tạo đơn thật. |
| `FE-CH-2` · Đặt hàng | **Một phần** | Màn hình đặt hàng đọc được các dòng đã chọn và tổng tiền. Chưa chọn địa chỉ, báo giá và xác nhận đơn qua API. |
| `FE-CH-3` · Mua ngay | **Mẫu** | Chưa hoàn thiện mua ngay khi đổi giá, thiếu tồn hoặc báo giá hết hạn. |
| `FE-CH-4` · Quản lý đơn | **Mẫu** | Danh sách và chi tiết đơn của khách, quản trị vẫn đọc dữ liệu mẫu. |
| `FE-CH-5` · Nhiều tab | **Còn thiếu** | Chưa đồng bộ trạng thái từ máy chủ khi hai tab xử lý cùng đơn. |
| `FE-CH-6` · Khôi phục đơn | **Còn thiếu** | Chưa lưu khóa lần đặt theo tài khoản và dùng `/orders/lookup` khi mất phản hồi. |

### Lỗi và phần còn vướng

**Luồng mua đang dừng ở `/thanh-toan`.** Đăng nhập khách, chọn SKU có tồn, thêm giỏ và chọn dòng. [CartCheckout](../../web/src/features/cart/Cart.tsx#L235) đọc các dòng được chọn rồi [hiện thông báo đang hoàn thiện](../../web/src/features/cart/Cart.tsx#L267). Chưa có yêu cầu báo giá hoặc tạo đơn, nên Quốc chưa nhận được mã đơn từ giao diện này.

**Các màn hình còn dùng mẫu.** [Đơn của khách](../../web/src/features/orders/Orders.tsx#L26) và [đơn quản trị](../../web/src/features/admin/Operations.tsx#L18) chưa đọc dữ liệu Laravel. [Bộ gọi giỏ](../../web/src/features/cart/api.ts) đã có. Hai ca lỗi phiên BE cũ đã qua kiểm thử sau PR #21.

### Việc cần làm tiếp và cách kiểm tra

1. `FE-CH-1`, `FE-CH-2` · Ghép địa chỉ mặc định hoặc ID vừa lưu của Châu, ghi chú và `POST /checkout/quote`. Hiện giá, phí giao, tổng và hạn báo giá. Khóa nút trong lúc chờ `POST /orders`. T1 chọn một trong hai dòng, gửi lặp vẫn chỉ tạo một đơn, giữ dòng còn lại và giao mã đơn cho Quốc.
2. `FE-CH-6` · Lưu `khoa_yeu_cau_dat_hang` theo tài khoản. Với T4, ngắt mạng sau lúc BE đã lưu và gọi `POST /orders/lookup` khi kết nối lại. Nếu chưa tìm thấy thì vẫn giữ khóa cũ cho cùng nội dung. Không tạo đơn mới chỉ vì lần tra đầu trả 404.
3. `FE-CH-3` · Ghép mua ngay ở [Purchase](../../web/src/features/catalog/Product.tsx). Gửi đúng SKU và số lượng, giữ nguyên giỏ. Với T2, nếu giá, tồn hoặc hạn báo giá thay đổi, dừng và yêu cầu xác nhận lại.
4. `FE-CH-4`, `FE-CH-5` · Ghép 4 API khách để xem danh sách, chi tiết, hủy, mua lại và 3 API quản trị để xem danh sách, chi tiết, chuyển bước. Thử T3, chặn hủy đơn đã giao. Khi tab khác đã đổi đơn, tải trạng thái mới và chỉ báo đã trả tiền sau khi BE xác nhận.

Sau khi làm xong, ghi kết quả thực tế vào [báo cáo cá nhân](#bao-cao) theo đúng mã việc và ca đã chạy. Đính kèm ảnh giao diện, yêu cầu API và kích thước màn hình. Ghi rõ phần còn chờ và che thông tin riêng.

</details>

<a id="sau-pr-18"></a>

<details>
<summary>Lịch sử kiểm tra từ 25/12 đến trước đợt ghép 6 PR · Xem để đối chiếu</summary>

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [kết quả mới nhất](#hien-tai) để chọn việc tiếp theo.

## Phân công tại thời điểm 27/12/2026 · FE `0509d6d`

**FE-CH-1 đến 6 · Tạo đơn và kiểm tra trạng thái sau khi gửi thư**

1. Dùng `VITE_CART_MODE=api`. Đăng nhập, chọn một trong hai dòng giỏ, đổi số lượng, tải lại. Đối chiếu tổng với API và giữ dòng chưa chọn. Kiểm 409 khi giá hoặc tồn thay đổi.
2. Trong [CartCheckout](../../web/src/features/cart/Cart.tsx), lấy địa chỉ từ `GET /api/v1/me/addresses`. Gửi nguồn mua, địa chỉ, các dòng cùng số lượng đến `POST /api/v1/checkout/quote`. Hiện phí, tổng và hạn báo giá từ máy chủ. Trường hợp [Mua ngay](../../web/src/features/catalog/Product.tsx) dùng mã biến thể, không làm thay đổi giỏ.
3. Xác nhận qua `POST /api/v1/orders` với `ma_bao_gia` và `Idempotency-Key`. Chặn nhấp lặp. Nếu mất phản hồi, tra `POST /api/v1/orders/lookup` bằng khóa ban đầu. Giao mã hiển thị cho Quốc. Nối [lịch sử và chi tiết](../../web/src/features/orders/Orders.tsx) với API và kiểm lại sau tải trang.
4. Cùng Châu thử một đơn đang giao và một đơn hủy. Đối chiếu mốc trên màn hình với lịch sử đơn và mã sự kiện. Lỗi gửi thư không được khiến giao diện báo đặt hàng thất bại hoặc tạo thêm đơn.

**Bằng chứng** gồm mã đơn thử, tổng VND, số dòng giỏ sau đặt và kết quả tải lại. Ghi rõ bước dừng nếu mới xem được giỏ. Không dùng chế độ `mock` để ký xác nhận đơn thật.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#ch)

### Phần đã làm và kết quả kiểm thử

Có thể chọn dòng, đổi số lượng, vào trang thanh toán và thử đặt đơn trên [giao diện chung](../../web/src/features/orders/Shopping.tsx). Bài K07 trong [shopping.test.mjs](../../web/tests/shopping.test.mjs) đạt với dữ liệu mẫu. Đã có phần chọn biến thể của Đức Huy và chọn địa chỉ của Châu. Commit `87d4a21` của Công Huy ở CNM là hàm và kiểm thử SQL. Chưa thấy thay đổi React riêng của Công Huy để nối API giỏ.

### Lỗi và giới hạn hiện tại

Thao tác giỏ và đặt đơn chưa ghi vào API giỏ và đơn. `Shopping.tsx` tạo mã `XD-DEMO-…` trong bộ nhớ và tự đổi trạng thái tiền ở trang kết quả mẫu. Tải lại trang không khôi phục được đơn vừa tạo từ MySQL. Phần này tách biệt với trang Stripe của Quốc.

### Việc còn lại theo thứ tự ưu tiên

1. Làm `FE-CH-1` trước. Dùng phiên của Minh Huy gọi `/api/v1/cart`, thêm theo mã biến thể từ Đức Huy, cập nhật lượng, chọn dòng và lấy tổng từ BE. Thử đăng nhập hai khách, tải lại và xác nhận giỏ tách biệt.
2. Nối báo giá, địa chỉ mặc định của Châu, đặt hàng và tra lại theo khóa (`FE-CH-2, 3, 6`). Gửi mã đơn BE cho Quốc. Thử T1, T2, T4 với hai dòng, giá thay đổi và ngắt mạng sau khi gửi.
3. Hoàn thiện danh sách, chi tiết, hủy, mua lại, quản trị và cập nhật trạng thái tiền từ BE (`FE-CH-4, 5`). Chạy T3. Đơn đã giao phải bị chặn hủy.

</details>

## Kết quả chịu trách nhiệm tại CNM

Giỏ chọn dòng, mua ngay và checkout có báo giá. Khôi phục đúng ý định đặt sau mất kết nối, xử lý thay đổi giá, theo dõi và xử lý đơn nhiều trạng thái.

**Điều kiện nghiệm thu chung** — Hai khách mua chiếc cuối chỉ một đơn thành công. Mất phản hồi rồi gửi lại vẫn ra đơn cũ, không trừ thêm tồn.

### Nhánh và commit của Trần Công Huy trên CNM

Dùng `featurefe/conghuy-<chucnang>`. Giữ phần `featurefe/conghuy-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `giohang`, `baogia`, `huydon`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau conghuy dathang "Khôi phục đơn khi mất kết nối"
```

## Đầu vào và người cần phối hợp

DH gửi SKU được chọn. NC giao form địa chỉ 23/12. DQ nhận mã đơn và giữ màn hình trả tiền. Cung cấp khối lịch sử đơn theo user cho MH và liên kết theo dõi cho TK.

<a id="pham-vi"></a>

## Việc phải giao tại FE

Ngày cạnh mã là lịch gốc. Phần in đậm ghi [tiến độ ngày 01/01/2027](#hien-tai). Ô đánh dấu dành cho thành viên tự xác nhận sau khi có minh chứng.

- [ ] **FE-CH-1 · 21–24/12** — **Đã có giỏ và mua ngay.** Tạo nút thêm và mua ngay dùng chung với DH. Giỏ có chỉnh lượng, xóa một dòng, chọn một số hoặc tất cả, bỏ toàn bộ có xác nhận. Hiển thị tổng phần chọn, giá thay đổi và hết hàng.
- [ ] **FE-CH-2 · 25–26/12** — **Đã tạo đơn từ báo giá và địa chỉ qua API.** Checkout hiển thị sản phẩm, địa chỉ mặc định, thêm mới tại chỗ, ghi chú, phí và tổng từ quote. Vô hiệu nút đang gửi, giữ khóa khi mất kết nối. Chuyển mã đơn cho DQ.
- [ ] **FE-CH-3 · 27–28/12** — **Đã thử mua ngay, thay đổi giá và khôi phục đơn.** Tích hợp cả hai nút tại chi tiết và mua ngay không làm mất giỏ. Xử lý báo giá hết hạn, xác nhận lại trước khi thay đổi tổng. Màn hình lịch sử theo tài khoản.
- [ ] **FE-CH-4 · 29–30/12** — **Đã ẩn nút đánh giá cho admin và cho dòng khách đã gửi.** Danh sách và chi tiết đơn, tìm mã, lọc, timeline, yêu cầu hủy, lý do, mua lại theo giá mới. Trang admin lọc ngày, trạng thái đơn và tiền, hiển thị thao tác hợp lệ.
- [ ] **FE-CH-5 · 30/12** — **Đã thử xung đột 409 và hai tab đánh giá bằng mô phỏng. Chờ thử Sandbox.** Kết hợp DQ để tránh báo thành công trước xác nhận. Khi trạng thái đã đổi ở tab khác thì tải mới và giải thích xung đột.
- [ ] **FE-CH-6 · 25–30/12** — **Đã có tra cứu theo chủ và xử lý mất phản hồi.** Lưu mã ý định và trạng thái chờ theo phiên tài khoản, không lưu địa chỉ hay bí mật. Nếu mất phản hồi, gửi lại đúng khóa cùng nội dung khi còn dữ liệu, nếu đã tải lại thì tra đơn theo khóa qua API của chủ. Đổi nội dung phải xác nhận báo giá mới.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Trần Công Huy qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K06 · Chi tiết sản phẩm | K06-14, K06-15 | 28/12 |
| K07 · Quản lý giỏ hàng | Toàn bộ 9 dòng | 24/12 |
| K08 · Đặt hàng (Checkout) | K08-01, K08-02, K08-04, K08-05, K08-06, K08-07, K08-08, K08-09 | 26/12 |
| K10 · Quản lý đơn hàng cá nhân | Toàn bộ 8 dòng | 30/12 |
| A10 · Quản lý đơn hàng | Toàn bộ 12 dòng | 30/12 |
| H03 · Xử lý đơn hàng và tồn kho | H03-01, H03-02, H03-03, H03-04, H03-05, H03-06, H03-08, H03-09 | 30/12 |

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [ ] **FE-CH-T1** — Chọn 1 trong 2 dòng và gửi lặp, chỉ có một đơn và dòng chưa chọn còn trong giỏ.
- [ ] **FE-CH-T2** — Tồn hoặc giá đổi khi đang xác nhận thì dừng và hiện lựa chọn mới.
- [ ] **FE-CH-T3** — Hủy hợp lệ, chuyển đang giao, đơn đã giao bị chặn hủy. Mua lại SKU tắt bán có thông báo.

- [ ] **FE-CH-T4** — Ngắt mạng sau khi BE commit rồi tải lại. Khôi phục đúng đơn, không tạo thêm hoặc hiển thị dữ liệu của user cũ. Ghi cả tab thứ hai.

**Bằng chứng cần có** — Video chọn dòng và mua ngay, ảnh báo giá thay đổi, timeline của khách và admin gắn cùng mã đơn, bảng kết quả gửi lặp.

**Phần đưa vào báo cáo chung** — Vẽ quy trình checkout, lịch sử đơn, cơ chế chống đặt lặp và cách xử lý khi hết hạn trùng lúc Stripe trả kết quả. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Kết quả hiện tại** · [Kiểm tra chung ngày 01/01/2027](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và người duyệt xác nhận riêng.

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 01/01/2027 (UTC+7) | Kiểm tra chung · FE-CH · K10-04, A10-02 | [Rà soát sau merge](#hien-tai) | `e0b9385` | `7abc19e` | Đã ẩn liên kết đánh giá trên dòng đã gửi và ở admin. Hai kích thước qua script mô phỏng. | Thử đơn nhiều dòng và Sandbox với Quốc. |
| 31/12/2026 (UTC+7) | Kiểm tra chung · FE-CH | [Sau khi ghép PR #38](#kiem-tra-3112) | `91af4a5` | `a6e655f` | PR #38 đạt 375 và 1440 px. Laravel tạo và hủy đơn thành công. | Giới hạn nút theo vai trò và trạng thái từng dòng cùng Châu. |
| 30/12/2026 | K08-08, K10-04, A10-02, A10-07 → A10-09 | [Kết quả thực hiện](#kiem-thu-danh-gia-don) | `featurefe/conghuy-danhgiadonhang` | `featurebe/conghuy-danhgiadonhang` | 173/173 test, lint, build và hai ca Chrome đạt | Đối chiếu lại trên cặp FE/BE sau tích hợp. |
| 30/12/2026 (UTC+7) | Kiểm tra chung · FE-CH · K08, K10, A10 | [Đối chiếu sau merge](#kiem-tra-3012) | `77d0f7e` | `4dd5d5a` | Đặt 201, hủy và mua lại 200. Chi tiết đơn admin vẫn có hai nút viết đánh giá trên đơn đã giao. | Giới hạn nút theo quyền và dòng. Kiểm cả hai đường đặt đơn. |
| 25/12/2026 · **Kiểm tra chung** | FE-CH-1, 2, 5 · K07, K08 | Kiểm tra luồng mua mẫu và giới hạn của `Shopping.tsx` | `7954182` | `7dcdc53` | K07 mẫu đạt. Đơn vẫn mang mã XD-DEMO | Nối API giỏ, sau đó báo giá và đặt đơn |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-CH-1 đến FE-CH-6 · K06-14, K06-15, K07, K08, K10, A10 | [Rà giỏ, checkout và hai màn hình đơn hàng](#sau-6-pr) | `c274890` | `d6ff801` | Giỏ có 9 API, checkout mới đọc giỏ. Chưa giao mã đơn cho Quốc. | Ghép 3 API đặt và tra đơn trước, tiếp theo 7 API quản lý đơn. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-CH-1 · K06, K07 | Nối thêm xe từ chi tiết, đổi số lượng, chọn, bỏ, xóa, đọc tóm tắt và kiểm giỏ. | [#18](https://github.com/ThoKhang/CNM/pull/18) · `10bb108`, tích hợp `0509d6d` | BE `7fc40ba` + dữ liệu 3D cục bộ | [Bộ gọi giỏ](../../web/src/features/cart/api.ts) và kiểm tra Chrome với tài khoản khách. | 29/12 ghép mua ngay và địa chỉ. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-CH-2, 4, 6 · K08, K10, A10 | Đã hiển thị sản phẩm đã chọn và tạm tính ở màn kiểm tra đơn. Đối chiếu lịch sử với trang Stripe. | `cdebafb` | BE `7fc40ba` + dữ liệu 3D cục bộ | Đọc được giỏ. [Bước tạo đơn](#moc-2812) và lịch sử thật chưa hoàn thành. | 29–30/12 bàn giao đơn và ca mất kết nối cho Quốc. |
| 29/12/2026 · **Kiểm tra chung** | FE-CH-1 đến FE-CH-6 · rà soát | [OrderCheckout.tsx](../../web/src/features/orders/OrderCheckout.tsx) · Đã đặt đơn từ giỏ. Còn lỗi khôi phục khi đổi tài khoản và nút thanh toán khi thiếu cấu hình. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#hien-tai) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Tách đơn chờ theo tài khoản và sửa liên kết thanh toán trước khi thử lại mua ngay. 30/12 · đơn, 02/01 · thư |
| 29/12/2026 · **Rà soát sau BE #44** | FE-CH-1 đến FE-CH-6 | Mua ngay, giỏ, đặt đơn, tra lại theo chủ và quản trị đơn đã ghép. Cần thử đồng bộ hai tab với thanh toán. | [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) | [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) | FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. [Chi tiết và cách kiểm](#hien-tai) | Cùng Quốc thử 503 và 202, cùng Minh Huy thử chuyển phiên, cùng Châu kiểm đổi địa chỉ trước khi đặt. |
| 29/12/2026 · **Hoàn thiện FE-CH-5** | FE-CH-4, FE-CH-5 · K10-07, A10-01..12 | Bổ sung `refetchOnWindowFocus: 'always'` cho danh sách đơn khách & quản trị, làm mới cả danh sách lẫn chi tiết sau lỗi 409 tại [CustomerOrders.tsx](../../web/src/features/orders/CustomerOrders.tsx) & [AdminOrders.tsx](../../web/src/features/admin/AdminOrders.tsx); thêm hướng dẫn & liên kết kiểm tra thanh toán khi gặp `THANH_TOAN_CHUA_RO` trong [OrderViews.tsx](../../web/src/features/orders/OrderViews.tsx). | `develop` (chưa commit) | `develop` (chưa commit) | Oxlint **0 lỗi/0 cảnh báo**, **162/162** Node tests đạt (10/10 bài CH), Vite build thành công (`727ms`). | Chờ chạy phối hợp 2 tab trên Stripe Sandbox cùng Quốc và nộp bản thảo PDF cho Châu ngày 31/12. |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| K10-04, A10-02 · 01/01/2027 | Mở lại đơn đã giao sau đánh giá bằng khách và admin | Không hiện nút viết lại trên dòng đã gửi | Cả hai màn đều có 0 liên kết viết đánh giá trên đơn thử | Đạt | [Kiểm tra chung](#hien-tai) |
| K10-04 và A10-02 · 31/12/2026 | Mở dòng đã đánh giá bằng khách và admin | Không hiện nút viết cho cả hai | Cả hai màn vẫn có liên kết viết | Lỗi hiển thị | [Kết quả chung](#kiem-tra-3112) |
| FE-CH-T1 | — | — | — | Chưa chạy | — |
| FE-CH-T2 | — | — | — | Chưa chạy | — |
| FE-CH-T3 | — | — | — | Chưa chạy | — |
| FE-CH-T4 | — | — | — | Chưa chạy | — |
| FE-CH-1 · K07 · 25/12/2026 | `node --test tests/shopping.test.mjs` từ `web/` | Không gộp sai SKU hoặc vượt tồn | Bài K07 đạt trên dữ liệu mẫu | Chưa kiểm lưu giỏ thật | [Bài thử K07](../../web/tests/shopping.test.mjs) |
| FE-CH-2 · sau 6 PR · 27/12/2026 | Đối chiếu CartCheckout và các thao tác sau khi chọn dòng | Có báo giá và xác nhận tạo đơn | Chỉ thấy phần xem lại và thông báo đang hoàn thiện | Chưa tích hợp | [CartCheckout](../../web/src/features/cart/Cart.tsx#L235) |
| FE-CH-T1 · một phần · 28/12/2026 | Chọn một Giant Contend 3 rồi tiếp tục thanh toán | Xem báo giá, xác nhận, nhận mã đơn | Giỏ báo 14.990.000 đ, kiểm tra 200, chưa gọi báo giá hay tạo đơn | Bị chặn tại FE | [CartCheckout](../../web/src/features/cart/Cart.tsx#L267) |
| Đặt từ giỏ · 29/12 | Thêm hàng rồi báo giá và tạo đơn | Một đơn đúng tổng | 201 → 200 → 201, tổng 15.020.000 đ | **Đạt** | [OrderCheckout.tsx](../../web/src/features/orders/OrderCheckout.tsx) · [Mốc kiểm tra](#hien-tai) |
| Đổi tài khoản · 29/12 | Mất phản hồi sau tạo, A ra và B vào cùng tab | B không được nhắc khôi phục | Còn lời nhắc, B tra 404, A tra 200 | **Lỗi FE** | [OrderCheckout.tsx](../../web/src/features/orders/OrderCheckout.tsx) · [Mốc kiểm tra](#hien-tai) |
| Liên kết trả tiền · 29/12 | Bỏ cấu hình rồi bật api và tải lại | Chế độ mặc định nhất quán | Thiếu liên kết khi bỏ biến, mở được khi đặt api | **Lỗi FE** | [CustomerOrders.tsx](../../web/src/features/orders/CustomerOrders.tsx) · [Mốc kiểm tra](#hien-tai) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trần Công Huy | — | — | Chưa tự xác nhận |
| Lê Duy Quốc | — | — | Chưa duyệt |
