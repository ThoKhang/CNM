# FE-CH · Trần Công Huy

**Hành động mua, giỏ, xác nhận đơn và giao hàng**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trần Công Huy](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-cong-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Giỏ API đã hoạt động. Trang thanh toán mới xem lại dòng hàng, chưa tạo đơn thật. Lịch sử và chi tiết đơn còn dùng mẫu. |
| Người duyệt đề xuất | Lê Duy Quốc (DQ) |
| Tên dùng trên nhánh | `conghuy` |
| Nhánh FE mẫu | `featurefe/conghuy-dathang` |
| Commit và tiêu đề PR mẫu | `featurefe/conghuy-dathang: Khôi phục đơn khi mất kết nối` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 47–61 giờ |
| Phối hợp trong buổi tới | Ghép địa chỉ của Châu, giữ SKU từ Đức Huy, nhận phiên từ Minh Huy và giao mã đơn thật cho Quốc. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="sau-pr-18"></a>

## Việc tiếp theo ngày 27/12/2026 · FE `0509d6d`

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

## Việc phải giao tại FE

Các mốc dưới đây là kế hoạch gốc. Trạng thái in đậm ghi nhận đến 25/12/2026. Chỉ đánh dấu khi đủ minh chứng cho toàn bộ đầu việc.

- [ ] **FE-CH-1 · 21–24/12** — **Thêm và sửa giỏ đã nối API, mua ngay còn dùng mẫu.** Tạo nút thêm và mua ngay dùng chung với DH. Giỏ có chỉnh lượng, xóa một dòng, chọn một số hoặc tất cả, bỏ toàn bộ có xác nhận. Hiển thị tổng phần chọn, giá thay đổi và hết hàng.
- [ ] **FE-CH-2 · 25–26/12** — **API báo giá đã có, FE chưa ghép.** Checkout hiển thị sản phẩm, địa chỉ mặc định, thêm mới tại chỗ, ghi chú, phí và tổng từ quote. Vô hiệu nút đang gửi, giữ khóa khi mất kết nối. Chuyển mã đơn cho DQ.
- [ ] **FE-CH-3 · 27–28/12** — **Có nút mua thử.** Tích hợp cả hai nút tại chi tiết và mua ngay không làm mất giỏ. Xử lý báo giá hết hạn, xác nhận lại trước khi thay đổi tổng. Màn hình lịch sử theo tài khoản.
- [ ] **FE-CH-4 · 29–30/12** — **Giao diện mẫu.** Danh sách và chi tiết đơn, tìm mã, lọc, timeline, yêu cầu hủy, lý do, mua lại theo giá mới. Trang admin lọc ngày, trạng thái đơn và tiền, hiển thị thao tác hợp lệ.
- [ ] **FE-CH-5 · 30/12** — **Chưa ghép trạng thái thật.** Kết hợp DQ để tránh báo thành công trước xác nhận. Khi trạng thái đã đổi ở tab khác thì tải mới và giải thích xung đột.

- [ ] **FE-CH-6 · 25–30/12** — **Chưa khôi phục đơn.** Lưu mã ý định và trạng thái chờ theo phiên tài khoản, không lưu địa chỉ hay bí mật. Nếu mất phản hồi, gửi lại đúng khóa cùng nội dung khi còn dữ liệu, nếu đã tải lại thì tra đơn theo khóa qua API của chủ. Đổi nội dung phải xác nhận báo giá mới.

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

## Tình huống phải tự kiểm

- [ ] **FE-CH-T1** — Chọn 1 trong 2 dòng và gửi lặp, chỉ có một đơn và dòng chưa chọn còn trong giỏ.
- [ ] **FE-CH-T2** — Tồn hoặc giá đổi khi đang xác nhận thì dừng và hiện lựa chọn mới.
- [ ] **FE-CH-T3** — Hủy hợp lệ, chuyển đang giao, đơn đã giao bị chặn hủy. Mua lại SKU tắt bán có thông báo.

- [ ] **FE-CH-T4** — Ngắt mạng sau khi BE commit rồi tải lại. Khôi phục đúng đơn, không tạo thêm hoặc hiển thị dữ liệu của user cũ. Ghi cả tab thứ hai.

**Bằng chứng cần có** — Video chọn dòng và mua ngay, ảnh báo giá thay đổi, timeline của khách và admin gắn cùng mã đơn, bảng kết quả gửi lặp.

**Phần đưa vào báo cáo chung** — Vẽ quy trình checkout, lịch sử đơn, cơ chế chống đặt lặp và cách xử lý khi hết hạn trùng lúc Stripe trả kết quả. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 · **Kiểm tra chung** | FE-CH-1, 2, 5 · K07, K08 | Kiểm tra luồng mua mẫu và giới hạn của `Shopping.tsx` | `7954182` | `7dcdc53` | K07 mẫu đạt. Đơn vẫn mang mã XD-DEMO | Nối API giỏ, sau đó báo giá và đặt đơn |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-CH-T1 | — | — | — | Chưa chạy | — |
| FE-CH-T2 | — | — | — | Chưa chạy | — |
| FE-CH-T3 | — | — | — | Chưa chạy | — |
| FE-CH-T4 | — | — | — | Chưa chạy | — |
| FE-CH-1 · K07 · 25/12/2026 | `node --test tests/shopping.test.mjs` từ `web/` | Không gộp sai SKU hoặc vượt tồn | Bài K07 đạt trên dữ liệu mẫu | Chưa kiểm lưu giỏ thật | [Bài thử K07](../../web/tests/shopping.test.mjs) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trần Công Huy | — | — | Chưa tự xác nhận |
| Lê Duy Quốc | — | — | Chưa duyệt |
