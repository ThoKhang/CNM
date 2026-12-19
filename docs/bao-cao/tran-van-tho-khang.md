# FE-TK · Trần Văn Thọ Khang

**Trợ lý mua xe, lịch sử và màn hình nhân viên**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trần Văn Thọ Khang](https://github.com/ThoKhang/CNM-be/blob/main/docs/bao-cao/tran-van-tho-khang.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/main/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/main/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/main/docs/08-hop-dong-api.md) · [RAG](https://github.com/ThoKhang/CNM-be/blob/main/docs/06-chatbot-rag.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Chưa có báo cáo thực hiện |
| Người duyệt đề xuất | Nguyễn Huỳnh (NH) |
| Tên dùng trên nhánh | `thokhang` |
| Nhánh FE mẫu | `featurefe/thokhang-chatbot` |
| Commit và tiêu đề PR mẫu | `featurefe/thokhang-chatbot: Hiển thị thẻ xe và nguồn tư vấn` |
| Giờ dự kiến | 17 giờ FE ở mức cơ sở, tổng hai repo 47–62 giờ |
| Giờ có thể làm ở FE và điều đang chờ | Chưa cập nhật |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

## Kết quả chịu trách nhiệm tại CNM

Chat theo ngữ cảnh nhiều lượt, thẻ đúng SKU, dẫn nguồn, gửi lại không nhân đôi, tiếp quản và đo từ khi nhấn gửi đến khi thấy kết quả.

**Điều kiện nghiệm thu chung** — B04 có bộ đo độc lập, Hit@4, độ đúng, p95, tỷ lệ dự phòng. Đơn riêng không phát sinh cuộc gọi AI.

### Nhánh và commit của Trần Văn Thọ Khang trên CNM

Dùng `featurefe/thokhang-<chucnang>`. Giữ phần `featurefe/thokhang-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `truyhoi`, `tuvan`, `hotro`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/main/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau thokhang chatbot "Hiển thị thẻ xe và nguồn tư vấn"
```

## Đầu vào và người cần phối hợp

NH chừa vùng widget, MH cung cấp trạng thái phiên, DH cung cấp URL và mã SKU, CH cung cấp trang đơn. NC kiểm tính dễ hiểu của nguồn và phản hồi thiếu dữ liệu.

## Việc phải giao tại FE

Hạn tháng 12 thuộc năm 2026, tháng 01 thuộc năm 2027. Đánh dấu sau khi có minh chứng trong phần báo cáo bên dưới.

- [ ] **FE-TK-1 · 20–22/12** — Vẽ luồng tư vấn và chuyển người thật. Chốt payload với BE. Dựng widget bàn phím dùng được, nội dung an toàn, nút đóng và trạng thái chờ.
- [ ] **FE-TK-2 · 25–28/12** — Tích hợp phiên mới, lịch sử phân trang, tải tiếp, gửi với mã chống lặp, giữ đúng thứ tự. Dọn cache khi đổi người. Gắn widget vào giao diện chung NH.
- [ ] **FE-TK-3 · 29–30/12** — Hiện trích dẫn theo nhãn, thẻ SKU, giá VND và link sản phẩm do server trả. Thêm phản hồi thiếu cỡ, hết hàng, yêu cầu đăng nhập khi tra đơn và liên kết đơn riêng.
- [ ] **FE-TK-4 · 31/12–02/01** — Yêu cầu nhân viên, nhãn chờ, admin tìm và nhận phiên, trả lời trực tiếp, đóng phiên. Chặn bot chen lời, polling có dừng, xử lý timeout, 429 và retry.
- [ ] **FE-TK-5 · 03–06/01** — Chạy ca E2E với hai tài khoản và khách. Kiểm bản build trên máy mới, ghi mã FE tương thích BE và kết quả demo. Gửi ảnh và giới hạn thực cho NC.

- [ ] **FE-TK-6 · 27/12–04/01** — Lưu ý định hiển thị theo phiên, hiển thị tiêu chí đang hiểu và cho sửa từng tiêu chí. Gắn ID yêu cầu cho từng lượt, bỏ phản hồi cũ sau đổi phiên. Đo từ bấm gửi đến thẻ/câu có ích và kết quả hoàn chỉnh, tách trường hợp rút gọn.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Trần Văn Thọ Khang qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K12 · Chatbot tư vấn | Toàn bộ 11 dòng | 02/01 |
| A13 · Quản lý chatbot | Toàn bộ 5 dòng | 02/01 |

## Tình huống phải tự kiểm

- [ ] **FE-TK-T1** — Chọn thẻ xe đúng SKU, nhãn mở đúng nguồn. Không có bảng cỡ thì không khẳng định kích thước.
- [ ] **FE-TK-T2** — Đổi tài khoản, quay lại tab, mở ID phiên khác đều không lộ lịch sử.
- [ ] **FE-TK-T3** — Hai lần gửi cùng mã không nhân đôi. Khi admin nhận phiên chỉ hiện lời nhân viên, đóng rồi tạo phiên mới được.

- [ ] **FE-TK-T4** — Đổi tiêu chí rồi chuyển phiên khi đang chờ, chat cũ không hiện nhầm. Gửi bảng p50/p95 theo luồng và clip chọn nguồn cho NC.

**Bằng chứng cần có** — Clip hội thoại có nguồn, từ chối chéo tài khoản, chuyển người thật, trạng thái mạng lỗi và phiên bản FE dùng khi demo.

**Phần đưa vào báo cáo chung** — Mô tả kho nguồn, chọn đoạn, cơ chế ngăn lộ đơn, kết quả đánh giá và giới hạn. Tổng hợp cặp commit, cách dựng lại và biên bản bàn giao với NC. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | — |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-TK-T1 | — | — | — | Chưa chạy | — |
| FE-TK-T2 | — | — | — | Chưa chạy | — |
| FE-TK-T3 | — | — | — | Chưa chạy | — |
| FE-TK-T4 | — | — | — | Chưa chạy | — |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trần Văn Thọ Khang | — | — | Chưa tự xác nhận |
| Nguyễn Huỳnh | — | — | Chưa duyệt |
