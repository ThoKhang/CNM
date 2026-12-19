# FE-CH · Trần Công Huy

**Hành động mua, giỏ, xác nhận đơn và giao hàng**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trần Công Huy](https://github.com/ThoKhang/CNM-be/blob/main/docs/bao-cao/tran-cong-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/main/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/main/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/main/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Chưa có báo cáo thực hiện |
| Người duyệt đề xuất | Lê Duy Quốc (DQ) |
| Tên dùng trên nhánh | `conghuy` |
| Nhánh FE mẫu | `featurefe/conghuy-dathang` |
| Commit và tiêu đề PR mẫu | `featurefe/conghuy-dathang: Khôi phục đơn khi mất kết nối` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 47–61 giờ |
| Giờ có thể làm ở FE và điều đang chờ | Chưa cập nhật |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

## Kết quả chịu trách nhiệm tại CNM

Giỏ chọn dòng, mua ngay và checkout có báo giá. Khôi phục đúng ý định đặt sau mất kết nối, xử lý thay đổi giá, theo dõi và xử lý đơn nhiều trạng thái.

**Điều kiện nghiệm thu chung** — Hai khách mua chiếc cuối chỉ một đơn thành công. Mất phản hồi rồi gửi lại vẫn ra đơn cũ, không trừ thêm tồn.

### Nhánh và commit của Trần Công Huy trên CNM

Dùng `featurefe/conghuy-<chucnang>`. Giữ phần `featurefe/conghuy-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `giohang`, `baogia`, `huydon`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/main/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau conghuy dathang "Khôi phục đơn khi mất kết nối"
```

## Đầu vào và người cần phối hợp

DH gửi SKU được chọn. NC giao form địa chỉ 23/12. DQ nhận mã đơn và giữ màn hình trả tiền. Cung cấp khối lịch sử đơn theo user cho MH và liên kết theo dõi cho TK.

## Việc phải giao tại FE

Hạn tháng 12 thuộc năm 2026, tháng 01 thuộc năm 2027. Đánh dấu sau khi có minh chứng trong phần báo cáo bên dưới.

- [ ] **FE-CH-1 · 21–24/12** — Tạo nút thêm và mua ngay dùng chung với DH. Giỏ có chỉnh lượng, xóa một dòng, chọn một số hoặc tất cả, bỏ toàn bộ có xác nhận. Hiển thị tổng phần chọn, giá thay đổi và hết hàng.
- [ ] **FE-CH-2 · 25–26/12** — Checkout hiển thị sản phẩm, địa chỉ mặc định, thêm mới tại chỗ, ghi chú, phí và tổng từ quote. Vô hiệu nút đang gửi, giữ khóa khi mất kết nối. Chuyển mã đơn cho DQ.
- [ ] **FE-CH-3 · 27–28/12** — Tích hợp cả hai nút tại chi tiết và mua ngay không làm mất giỏ. Xử lý báo giá hết hạn, xác nhận lại trước khi thay đổi tổng. Màn hình lịch sử theo tài khoản.
- [ ] **FE-CH-4 · 29–30/12** — Danh sách và chi tiết đơn, tìm mã, lọc, timeline, yêu cầu hủy, lý do, mua lại theo giá mới. Trang admin lọc ngày, trạng thái đơn và tiền, hiển thị thao tác hợp lệ.
- [ ] **FE-CH-5 · 30/12** — Kết hợp DQ để tránh báo thành công trước xác nhận. Khi trạng thái đã đổi ở tab khác thì tải mới và giải thích xung đột.

- [ ] **FE-CH-6 · 25–30/12** — Lưu mã ý định và trạng thái chờ theo phiên tài khoản, không lưu địa chỉ hay bí mật. Nếu mất phản hồi, gửi lại đúng khóa cùng nội dung khi còn dữ liệu, nếu đã tải lại thì tra đơn theo khóa qua API của chủ. Đổi nội dung phải xác nhận báo giá mới.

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

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | — |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-CH-T1 | — | — | — | Chưa chạy | — |
| FE-CH-T2 | — | — | — | Chưa chạy | — |
| FE-CH-T3 | — | — | — | Chưa chạy | — |
| FE-CH-T4 | — | — | — | Chưa chạy | — |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trần Công Huy | — | — | Chưa tự xác nhận |
| Lê Duy Quốc | — | — | Chưa duyệt |
