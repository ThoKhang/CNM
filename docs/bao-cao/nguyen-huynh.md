# FE-NH · Nguyễn Huỳnh

**Khung React, trang chủ, bộ lọc, danh mục, hãng và dashboard**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Nguyễn Huỳnh](https://github.com/ThoKhang/CNM-be/blob/main/docs/bao-cao/nguyen-huynh.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/main/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/main/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/main/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | FE-NH-1 đã hoàn thành và tự kiểm, chờ duyệt |
| Người duyệt đề xuất | Trương Đức Huy (DH) |
| Tên dùng trên nhánh | `nguyenhuynh` |
| Nhánh FE mẫu | `featurefe/nguyenhuynh-timkiem` |
| Commit và tiêu đề PR mẫu | `featurefe/nguyenhuynh-timkiem: Giữ bộ lọc xe khi chuyển trang` |
| Giờ dự kiến | 22 giờ FE ở mức cơ sở, tổng hai repo 44–58 giờ |
| Giờ có thể làm ở FE và điều đang chờ | Chưa cập nhật |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

## Kết quả chịu trách nhiệm tại CNM

Đồng bộ bộ lọc với URL, hủy yêu cầu tìm cũ, phân trang ổn định, dashboard tự cập nhật theo kỳ và xử lý dữ liệu trả về sai thứ tự.

**Điều kiện nghiệm thu chung** — Bộ lọc cùng điều kiện trả cùng tập ứng viên ở API và chatbot. Đơn nhiều lần thử chỉ tính một lần thu.

### Nhánh và commit của Nguyễn Huỳnh trên CNM

Dùng `featurefe/nguyenhuynh-<chucnang>`. Giữ phần `featurefe/nguyenhuynh-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `trangchu`, `danhmuc`, `thongke`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/main/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau nguyenhuynh timkiem "Giữ bộ lọc xe khi chuyển trang"
```

## Đầu vào và người cần phối hợp

MH cung cấp /me và lỗi phiên. DH giao kiểu sản phẩm, NC/DQ/CH chốt trạng thái đơn và tiền. Giao router, quy tắc giao diện, client cho cả nhóm, vị trí widget cho TK.

## Việc phải giao tại FE

Hạn tháng 12 thuộc năm 2026, tháng 01 thuộc năm 2027. Đánh dấu sau khi có minh chứng trong phần báo cáo bên dưới.

- [x] **FE-NH-1 · 20–21/12** — Khởi tạo web, lockfile, router công khai và admin, HTTP client, layout, điều hướng, component nhập liệu, thông báo, modal và mẫu loading, lỗi, rỗng. Hướng dẫn cách thêm một route.
- [ ] **FE-NH-2 · 22–24/12** — Trang admin danh mục cha con và hãng có logo. Tạo, chi tiết, sửa, ẩn hiện, tìm, xác nhận xóa và giải thích khi bị chặn do dữ liệu liên quan.
- [ ] **FE-NH-3 · 25–27/12** — Đồng bộ từ khóa, danh mục, hãng, khoảng giá, màu, khung, bánh, còn hàng, sắp xếp và trang lên URL. Đổi tiêu chí về trang 1, loại phản hồi cũ, hiển thị giá đúng SKU.
- [ ] **FE-NH-4 · 28/12** — Hoàn banner, khối danh mục, hãng, mới, nổi bật, bán chạy và theo danh mục. Gắn thẻ vào trang DH. Chừa chỗ cho chat trên màn hình nhỏ.
- [ ] **FE-NH-5 · 31/12–02/01** — Card số liệu, biểu đồ tiền và đơn theo ngày, đơn cần xử lý, khách, sản phẩm, bán chạy, tồn thấp và hết. Ghi đơn vị, kỳ lọc và số đo tức thời.

- [ ] **FE-NH-6 · 25–27/12** — Giữ trạng thái tìm trên URL và khóa truy vấn. Trì hoãn gõ khoảng 250 ms, hủy yêu cầu cũ và chỉ render kết quả của tiêu chí mới nhất. Đồng bộ nút Back, reset phân trang khi đổi lọc. Chia sẻ cách biểu diễn bộ lọc cho TK.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Nguyễn Huỳnh qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K04 · Trang chủ | Toàn bộ 7 dòng | 28/12 |
| K05 · Tra cứu sản phẩm | Toàn bộ 14 dòng | 27/12 |
| A02 · Dashboard | Toàn bộ 13 dòng | 02/01 |
| A04 · Quản lý danh mục | Toàn bộ 8 dòng | 24/12 |
| A05 · Quản lý thương hiệu | Toàn bộ 8 dòng | 24/12 |

## Tình huống phải tự kiểm

- [ ] **FE-NH-T1** — Đổi bộ lọc, mở chi tiết rồi quay lại vẫn đúng trang và URL.
- [ ] **FE-NH-T2** — Lọc khung M với giá chỉ có ở L cho kết quả rỗng. Tắt hãng khiến xe biến mất.
- [ ] **FE-NH-T3** — Kỳ không có đơn vẫn render được biểu đồ và số 0. So tổng hiển thị với mẫu tính tay.

- [ ] **FE-NH-T4** — Gõ hai truy vấn liên tiếp, cố ý cho yêu cầu đầu trả sau. Chụp URL và kết quả cuối đúng truy vấn thứ hai, kể cả khi Back.

**Bằng chứng cần có** — Ảnh trang chủ và lọc trên mobile/desktop, URL có điều kiện, cảnh báo xóa bị chặn, dashboard có kỳ ngày và bảng đối chiếu.

**Phần đưa vào báo cáo chung** — Minh họa người dùng lọc cùng lúc nhiều điều kiện và giải thích cách đối chiếu doanh thu với các lần hoàn. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 20/12/2026 19:49 (UTC+7) | FE-NH-1 · Khung React dùng chung | [Hướng dẫn thêm route](../../web/README.md#5-thêm-một-route) và kiểm tra kết nối trên khung React hiện có | `0efff04` | `1ed5db5` (local) | Lint, build và 7/7 test đạt. Chrome mở được `/`, `/admin` và `/kiem-tra`. | Chờ duyệt |

Kiểm tra tích hợp FE-NH-1 chạy trên Chrome headless ở 764 × 485 và tải lại `/kiem-tra` ở 390 × 844. Vite dùng `http://localhost:5173`, Laravel dùng cổng 8080 và kết nối MySQL cục bộ ở cổng 3308. API trả HTTP 200 với `{"status":"ok"}` và cho phép origin của Vite. Trang hiển thị “Đã kết nối Laravel và MySQL.” Nút “Kiểm tra lại” gửi yêu cầu mới và nhận HTTP 200.

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-NH-T1 | — | — | — | Chưa chạy | — |
| FE-NH-T2 | — | — | — | Chưa chạy | — |
| FE-NH-T3 | — | — | — | Chưa chạy | — |
| FE-NH-T4 | — | — | — | Chưa chạy | — |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Nguyễn Huỳnh | — | — | Chưa tự xác nhận |
| Trương Đức Huy | — | — | Chưa duyệt |
