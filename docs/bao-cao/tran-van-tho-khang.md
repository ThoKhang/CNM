# FE-TK · Trần Văn Thọ Khang

**Trợ lý mua xe, lịch sử và màn hình nhân viên**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trần Văn Thọ Khang](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-van-tho-khang.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md) · [RAG](https://github.com/ThoKhang/CNM-be/blob/develop/docs/06-chatbot-rag.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Giao diện chung đã khôi phục tại `0509d6d`, lint, build và 73/73 test đạt. Luồng tạo đơn và nhật ký thư còn chờ tích hợp. |
| Người duyệt đề xuất | Nguyễn Huỳnh (NH) |
| Tên dùng trên nhánh | `thokhang` |
| Nhánh FE mẫu | `featurefe/thokhang-chatbot` |
| Commit và tiêu đề PR mẫu | `featurefe/thokhang-chatbot: Hiển thị thẻ xe và nguồn tư vấn` |
| Giờ dự kiến | 17 giờ FE ở mức cơ sở, tổng hai repo 47–62 giờ |
| Phối hợp trong buổi tới | Nhận cặp SHA từ Minh Huy, Công Huy và Châu. Huỳnh kiểm tra độc lập bản sạch. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="sau-pr-18"></a>

## Việc tiếp theo ngày 27/12/2026 · FE `0509d6d`

**FE-TK-5 · Kiểm tra trước khi ghép.** Chạy lint, test và build từ `CNM/web`. Kiểm [bài tải trang chủ](../../web/tests/storefront.test.mjs) và [khung cửa hàng](../../web/src/features/catalog/ShopPanels.tsx) trên Chrome ở màn hình nhỏ và lớn. Đăng nhập từ trang xe, tăng số lượng, đối chiếu huy hiệu giỏ và làm mới trang.

Khi nhóm nối xong, đi từ đơn qua thanh toán đến `/admin/email` bằng tài khoản đúng vai trò. So mã hiển thị đơn với trạng thái BE và hộp thử. Ghi rõ URL nào dùng dữ liệu mẫu, lỗi còn mở và SHA thực tế. Kết quả 73/73 là mốc FE, không xác nhận gửi SMTP.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#tk)

### Phần đã làm và kết quả kiểm thử

`4dc5ace` và `9b16354` tạo khung React, thư viện giao diện và luồng chat mẫu. Các commit `11fc21a`, `9426a05`, `5a63788` đã ghép sản phẩm, địa chỉ và thanh toán. Lint, build và 40/40 bài kiểm thử FE đạt. Lần kiểm tra Chrome trên cùng mã ứng dụng đã mở 82 đường dẫn ở 390 và 1440 px, không thấy lỗi JavaScript hay tràn ngang toàn trang.

### Lỗi và giới hạn hiện tại

Trong `/tu-van`, [hàm example](../../web/src/features/support/Chat.tsx) chọn câu trả lời và xe từ dữ liệu cục bộ. Thao tác hỏi, xem lịch sử và chuyển nhân viên chưa dùng API hội thoại. `GET /api/v1/chat/sessions` trả 404. Kiểm tra hiển thị 82 trang chưa đánh giá độ chính xác hoặc thời gian trả lời của RAG.

### Việc còn lại theo thứ tự ưu tiên

1. Chốt dữ liệu phiên, tin nhắn, nguồn và lỗi với BE. Làm `FE-TK-1, 2, 6` với bộ lọc của Huỳnh. Mỗi lượt gửi có mã riêng, gửi lại cùng mã không tạo thêm tin, đổi tài khoản phải xóa lịch sử cũ khỏi giao diện.
2. Hiện nguồn đã duyệt, thẻ đúng SKU và giá từ máy chủ. Cùng Đức Huy thử xe hết hàng, thiếu bảng cỡ. Cùng Châu thử chuyển nhân viên, ngừng phản hồi bot sau khi tiếp quản. Kiểm tra T1–T3 bằng hai tài khoản và một khách.
3. Chạy T4, đo p50 và p95 theo từng luồng. Ghi thời gian đến câu đầu tiên có ích và đến khi hoàn tất. Gửi Châu video, giới hạn và cặp phiên bản FE, BE đã thử trên máy khác.

## Kết quả chịu trách nhiệm tại CNM

Chat theo ngữ cảnh nhiều lượt, thẻ đúng SKU, dẫn nguồn, gửi lại không nhân đôi, tiếp quản và đo từ khi nhấn gửi đến khi thấy kết quả.

**Điều kiện nghiệm thu chung** — B04 có bộ đo độc lập, Hit@4, độ đúng, p95, tỷ lệ dự phòng. Đơn riêng không phát sinh cuộc gọi AI.

### Nhánh và commit của Trần Văn Thọ Khang trên CNM

Dùng `featurefe/thokhang-<chucnang>`. Giữ phần `featurefe/thokhang-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `truyhoi`, `tuvan`, `hotro`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau thokhang chatbot "Hiển thị thẻ xe và nguồn tư vấn"
```

## Đầu vào và người cần phối hợp

NH chừa vùng widget, MH cung cấp trạng thái phiên, DH cung cấp URL và mã SKU, CH cung cấp trang đơn. NC kiểm tính dễ hiểu của nguồn và phản hồi thiếu dữ liệu.

## Việc phải giao tại FE

Các mốc dưới đây là kế hoạch gốc. Trạng thái in đậm ghi nhận đến 25/12/2026. Chỉ đánh dấu khi đủ minh chứng cho toàn bộ đầu việc.

- [ ] **FE-TK-1 · 20–22/12** — **Có trang tư vấn mẫu.** Vẽ luồng tư vấn và chuyển người thật. Chốt payload với BE. Dựng widget bàn phím dùng được, nội dung an toàn, nút đóng và trạng thái chờ.
- [ ] **FE-TK-2 · 25–28/12** — **Chưa có phiên thật.** Tích hợp phiên mới, lịch sử phân trang, tải tiếp, gửi với mã chống lặp, giữ đúng thứ tự. Dọn cache khi đổi người. Gắn widget vào giao diện chung NH.
- [ ] **FE-TK-3 · 29–30/12** — **Thẻ xe mẫu, thiếu nguồn.** Hiện trích dẫn theo nhãn, thẻ SKU, giá VND và link sản phẩm do server trả. Thêm phản hồi thiếu cỡ, hết hàng, yêu cầu đăng nhập khi tra đơn và liên kết đơn riêng.
- [ ] **FE-TK-4 · 31/12–02/01** — **Mới có chuyển người mẫu.** Yêu cầu nhân viên, nhãn chờ, admin tìm và nhận phiên, trả lời trực tiếp, đóng phiên. Chặn bot chen lời, polling có dừng, xử lý timeout, 429 và retry.
- [ ] **FE-TK-5 · 03–06/01** — **Đã thử hiển thị, còn kiểm tra liên thông.** Chạy ca E2E với hai tài khoản và khách. Kiểm bản build trên máy mới, ghi mã FE tương thích BE và kết quả demo. Gửi ảnh và giới hạn thực cho NC.

- [ ] **FE-TK-6 · 27/12–04/01** — **Chưa có bộ lọc hội thoại.** Lưu ý định hiển thị theo phiên, hiển thị tiêu chí đang hiểu và cho sửa từng tiêu chí. Gắn ID yêu cầu cho từng lượt, bỏ phản hồi cũ sau đổi phiên. Đo từ bấm gửi đến thẻ/câu có ích và kết quả hoàn chỉnh, tách trường hợp rút gọn.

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

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 · **Kiểm tra chung** | FE-TK-1, 5 · K12, A13 | Đã tích hợp FE, cập nhật hướng dẫn ở `a68cc9b` | `7954182` | `7dcdc53` | 40/40 bài FE đạt. Đã xem 82 đường dẫn ở hai cỡ. Chat dùng kịch bản | Nối phiên và nguồn, đo T4 |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-TK-T1 | — | — | — | Chưa chạy | — |
| FE-TK-T2 | — | — | — | Chưa chạy | — |
| FE-TK-T3 | — | — | — | Chưa chạy | — |
| FE-TK-T4 | — | — | — | Chưa chạy | — |
| FE-TK-1, 5 · kiểm tra nền · 25/12/2026 | Chrome 390 và 1440 px, mở `/tu-van` và thư viện giao diện | Hiển thị trang và nhận diện nguồn dữ liệu | Có giao diện tư vấn, câu trả lời cục bộ | Đạt hiển thị, chưa kiểm RAG | [Mã chat](../../web/src/features/support/Chat.tsx) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trần Văn Thọ Khang | — | — | Chưa tự xác nhận |
| Nguyễn Huỳnh | — | — | Chưa duyệt |
