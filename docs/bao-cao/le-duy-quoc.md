# FE-DQ · Lê Duy Quốc

**Checkout, kết quả, thử lại và màn hình đối soát**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Lê Duy Quốc](https://github.com/ThoKhang/CNM-be/blob/main/docs/bao-cao/le-duy-quoc.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/main/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/main/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/main/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Đang thực hiện · FE-DQ-1 đến FE-DQ-6 đã có mã và test trên dữ liệu mô phỏng, chưa ghép đăng nhập và đơn thật |
| Người duyệt đề xuất | Trần Văn Thọ Khang (TK) |
| Tên dùng trên nhánh | `duyquoc` |
| Nhánh FE mẫu | `featurefe/duyquoc-thanhtoan` |
| Commit và tiêu đề PR mẫu | `featurefe/duyquoc-thanhtoan: Hiển thị kết quả thanh toán Stripe` |
| Giờ dự kiến | 17 giờ FE ở mức cơ sở, tổng hai repo 45–59 giờ |
| Giờ có thể làm ở FE và điều đang chờ | Chờ MH mở đăng nhập Sanctum và CH mở API đơn để chạy `VITE_PAYMENT_MODE=api` với dữ liệu thật, chờ khóa `sk_test_` để chụp Checkout VND |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

## Kết quả chịu trách nhiệm tại CNM

Màn hình phục hồi phiên thanh toán, dừng truy vấn đúng lúc, dòng thời gian thu/hoàn, so sánh DB với Stripe và cảnh báo lệch.

**Điều kiện nghiệm thu chung** — Phát lại sự kiện theo thứ tự khác vẫn có cùng kết quả cuối. Khoản thu muộn vào đối soát, không mở lại đơn hủy.

### Nhánh và commit của Lê Duy Quốc trên CNM

Dùng `featurefe/duyquoc-<chucnang>`. Giữ phần `featurefe/duyquoc-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `webhook`, `doisoat`, `hoantien`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/main/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau duyquoc thanhtoan "Hiển thị kết quả thanh toán Stripe"
```

## Đầu vào và người cần phối hợp

CH giao mã đơn, tổng, hạn và lịch sử. MH cung cấp quyền. NC nhận thông báo khi kết quả đã xác minh. Dùng mã trạng thái BE để thống nhất nhãn.

## Việc phải giao tại FE

Hạn tháng 12 thuộc năm 2026, tháng 01 thuộc năm 2027. Đánh dấu sau khi có minh chứng trong phần báo cáo bên dưới.

- [ ] **FE-DQ-1 · 21–22/12** — Thiết kế nút mở Stripe Checkout từ đơn, chặn bấm lặp. Chỉ nhận URL phiên từ BE, không thu dữ liệu thẻ trong React. Làm trang quay về thành công hoặc hủy trên dữ liệu mẫu.
- [ ] **FE-DQ-2 · 25–27/12** — Nối đơn thật, trạng thái chờ, polling giới hạn, dừng khi rời trang. Mất mạng hoặc đóng tab vẫn mở lại được đơn. Kiểm hạn và nút kiểm tra lại.
- [ ] **FE-DQ-3 · 28–30/12** — Hiển thị thất bại, hết hạn, thử lại hợp lệ, lịch sử từng lần trả và theo dõi hoàn. Không tự xác nhận thanh toán từ query URL.
- [ ] **FE-DQ-4 · 31/12–02/01** — Trang admin tìm mã Stripe, lọc, xem lần thử, đối soát, cảnh báo tiền lệch, xác nhận hoàn toàn phần có lý do và trạng thái đang chờ.
- [ ] **FE-DQ-5 · 02/01** — Bảng sự kiện webhook, chi tiết lỗi an toàn, chỉ mở xử lý lại cho sự kiện phù hợp. Khóa nút khi đang gửi và hiển thị kết quả từ BE.

- [ ] **FE-DQ-6 · 27/12–02/01** — Hiển thị thời điểm cập nhật gần nhất, tiền và trạng thái cục bộ cạnh kết quả đối soát Stripe đã rút gọn. Khi quay lại tab, đọc trạng thái mới trước khi cho trả hoặc hoàn. Phân biệt đang chờ, lệch và đã xử lý.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Lê Duy Quốc qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K09 · Thanh toán (Stripe) | Toàn bộ 8 dòng | 30/12 |
| A11 · Quản lý thanh toán | Toàn bộ 11 dòng | 02/01 |
| H02 · Xử lý thanh toán Stripe | Toàn bộ 8 dòng | 30/12 |
| H03 · Xử lý đơn hàng và tồn kho | H03-07 | 30/12 |

## Tình huống phải tự kiểm

- [ ] **FE-DQ-T1** — Vào trực tiếp trang thành công khi chưa trả, màn hình vẫn chờ hoặc chưa thanh toán.
- [ ] **FE-DQ-T2** — Đóng tab, tải lại từ đơn đúng kết quả, thử lại khi đã chốt bị chặn.
- [ ] **FE-DQ-T3** — Bấm hoàn hai lần chỉ có một yêu cầu, thư và giao diện chỉ báo hoàn sau khi có kết quả.

- [ ] **FE-DQ-T4** — Cho hai tab cùng mở một giao dịch, tab A hoàn tiền, tab B làm mới. Không phát yêu cầu hoàn thứ hai và có lịch sử giải thích.

**Bằng chứng cần có** — Ảnh ba trạng thái thanh toán, clip trở lại sau khi đóng tab, giao diện thử lại, đối soát và hoàn toàn phần có mã thử đã rút gọn.

**Phần đưa vào báo cáo chung** — Vẽ ba bên trình duyệt, Laravel, Stripe. Minh họa xác minh webhook, chống lặp, luồng hoàn, trạng thái bất thường và giới hạn môi trường thử. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 21/12/2026 (UTC+7) | FE-DQ-1…FE-DQ-6 · K09, A11, H02 | Thêm `src/features/payment`: lớp API Laravel (CSRF Sanctum, khóa chống lặp, ánh xạ lỗi) và bản mô phỏng bám luật BE. Trang đơn, trang quay về Stripe, quản trị giao dịch, chi tiết đối soát và hoàn, bảng webhook. Sửa `App.tsx`, `Modal.tsx`, `.env.example`, `README.md`. Thêm `tests/payment.test.mjs` | Chưa commit | `462870f` (đối chiếu route và TrinhBay) | lint sạch, 24/24 test đạt, build đạt. Chạy trên mô phỏng | Chưa có ảnh màn hình và clip. Chưa chạy với Laravel thật (chờ đăng nhập, đơn) |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-DQ-T1 · 21/12 | Đơn 0001 chưa trả. Mở `payment-result?session_id=…` trực tiếp | Báo chưa hoặc đang chờ thanh toán | `unpaid`, sau khi tạo phiên là `open`, không hiện thành công | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |
| FE-DQ-T2 · 21/12 | Trả đơn 0001, tạo phiên bản mới cùng storage (đóng tab), gửi tạo phiên lần nữa | Đã thanh toán, nút trả ẩn, BE chặn | `paid`, `canPay = false`, 409 `SAI_TRANG_THAI` | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |
| FE-DQ-T3 · 21/12 | Gửi hai yêu cầu hoàn cùng khóa cùng lúc cho đơn 0002 | Một yêu cầu, chỉ báo hoàn khi Stripe xác nhận | Một `ma_yeu_cau_hoan`, `202` rồi `thanh_cong` sau sự kiện, trạng thái lần thu đổi sau đó | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |
| FE-DQ-T4 · 21/12 | Hai phiên bản cùng storage. Tab A hoàn, tab B đọc lại rồi cố hoàn với khóa khác | Tab B bị khóa nút, có lịch sử, không có yêu cầu thứ hai | `canRefund` trả lý do, 409 `DA_CO_YEU_CAU_HOAN`, vẫn một dòng hoàn | Đạt (mô phỏng, `npm.cmd test`) | `tests/payment.test.mjs` |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Lê Duy Quốc | — | — | Chưa tự xác nhận |
| Trần Văn Thọ Khang | — | — | Chưa duyệt |
