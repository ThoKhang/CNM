# FE-DH · Trương Đức Huy

**Chi tiết xe và quản trị hàng hóa, ảnh, kho**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trương Đức Huy](https://github.com/ThoKhang/CNM-be/blob/main/docs/bao-cao/truong-duc-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/main/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/main/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/main/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Chưa có báo cáo thực hiện |
| Người duyệt đề xuất | Trần Công Huy (CH) |
| Tên dùng trên nhánh | `duchuy` |
| Nhánh FE mẫu | `featurefe/duchuy-sanpham` |
| Commit và tiêu đề PR mẫu | `featurefe/duchuy-sanpham: Đổi ảnh theo màu xe đã chọn` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 35–46 giờ |
| Giờ có thể làm ở FE và điều đang chờ | Chưa cập nhật |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

## Kết quả chịu trách nhiệm tại CNM

Trang chi tiết đổi cấu hình và ảnh, CRUD mẫu và SKU, thư viện ảnh, màn nhập hàng và bảng biến động theo SKU.

**Điều kiện nghiệm thu chung** — Ảnh thuộc đúng mẫu, mỗi phạm vi chỉ có một ảnh chính. Sổ tồn khớp tổng nhập, điều chỉnh, giữ và trả.

### Nhánh và commit của Trương Đức Huy trên CNM

Dùng `featurefe/duchuy-<chucnang>`. Giữ phần `featurefe/duchuy-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `bienthe`, `hinhanh`, `tonkho`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/main/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau duchuy sanpham "Đổi ảnh theo màu xe đã chọn"
```

## Đầu vào và người cần phối hợp

NH giao phân loại và router. CH cung cấp hai nút thêm giỏ, mua ngay. NC cung cấp khối nhận xét. Giao thẻ, đường dẫn và lựa chọn SKU cho TK.

## Việc phải giao tại FE

Hạn tháng 12 thuộc năm 2026, tháng 01 thuộc năm 2027. Đánh dấu sau khi có minh chứng trong phần báo cáo bên dưới.

- [ ] **FE-DH-1 · 21–23/12** — Trang chi tiết theo slug, gallery có phóng ảnh, thông số, mô tả, hãng và xe liên quan. Định nghĩa trạng thái chọn SKU, ưu tiên ảnh riêng rồi ảnh chung.
- [ ] **FE-DH-2 · 24–25/12** — Admin quản lý mẫu và SKU. Form giá, màu, khung, bánh, trạng thái bán, cờ nổi bật, lọc và phân trang. Không cho thao tác form giá sửa trực tiếp số tồn.
- [ ] **FE-DH-3 · 26–28/12** — Đổi tổ hợp tự cập nhật giá, ảnh, tồn, số lượng hợp lệ. Ẩn kích cỡ không áp dụng. Gắn đánh giá và hai nút CH. Làm admin tải nhiều ảnh, tiến trình lỗi, chọn ảnh chính, đổi thứ tự và xóa.
- [ ] **FE-DH-4 · 29/12** — Trang kho tìm SKU, lọc hết và tồn thấp, nhập/điều chỉnh có lý do, bảng lịch sử số trước, thay đổi, số sau và mã đơn.
- [ ] **FE-DH-5 · 30/12** — Chạy mua và hủy trên hai tab cùng CH, tải lại tồn sau thay đổi. Ghi bằng chứng màn hình cho H03.

- [ ] **FE-DH-6 · 25–29/12** — Hiển thị tách biệt nhập, điều chỉnh thủ công và dòng giữ/trả từ đơn. Không thêm nút cho phép admin tự gửi lệnh giữ hoặc trả của đơn.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Trương Đức Huy qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K06 · Chi tiết sản phẩm | K06-01, K06-02, K06-03, K06-04, K06-05, K06-06, K06-07, K06-08, K06-09, K06-10, K06-11, K06-13 | 28/12 |
| A06 · Quản lý sản phẩm | Toàn bộ 11 dòng | 25/12 |
| A07 · Quản lý biến thể sản phẩm | Toàn bộ 10 dòng | 25/12 |
| A08 · Quản lý hình ảnh sản phẩm | Toàn bộ 6 dòng | 28/12 |
| A09 · Quản lý kho hàng | Toàn bộ 8 dòng | 29/12 |
| H03 · Xử lý đơn hàng và tồn kho | H03-10 | 30/12 |

## Tình huống phải tự kiểm

- [ ] **FE-DH-T1** — Đổi 101 sang 102 đổi giá và tắt nút mua khi hết. Tổ hợp không có trong DB không được gửi.
- [ ] **FE-DH-T2** — Đổi ảnh chính riêng một màu không thay ảnh chung của mẫu. Hiện lỗi ảnh không hợp lệ.
- [ ] **FE-DH-T3** — Nhập và điều chỉnh có xác nhận. Số kho sau hủy chỉ tăng một lần.

- [ ] **FE-DH-T4** — Kiểm lại ảnh chung, ảnh SKU và lịch sử sau khi CH hủy đơn. Lưu ảnh màn kho có đúng mã đơn.

**Bằng chứng cần có** — Clip đổi SKU, form quản trị mẫu, bảng kho gắn mã đơn, trạng thái lỗi ảnh và ảnh trước/sau điều chỉnh.

**Phần đưa vào báo cáo chung** — Vẽ quan hệ mẫu, SKU, ảnh và sổ kho. Chứng minh giữ và trả SKU cuối bằng hai yêu cầu đồng thời. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| — | — | — | — | — | — | — |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-DH-T1 | — | — | — | Chưa chạy | — |
| FE-DH-T2 | — | — | — | Chưa chạy | — |
| FE-DH-T3 | — | — | — | Chưa chạy | — |
| FE-DH-T4 | — | — | — | Chưa chạy | — |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trương Đức Huy | — | — | Chưa tự xác nhận |
| Trần Công Huy | — | — | Chưa duyệt |
