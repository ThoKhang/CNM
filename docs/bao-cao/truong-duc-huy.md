# FE-DH · Trương Đức Huy

**Chi tiết xe và quản trị hàng hóa, ảnh, kho**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trương Đức Huy](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/truong-duc-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Trang chi tiết xe đã ghép vào develop. Cần nối quản trị sản phẩm và thay thao tác mua thử bằng giỏ thật. |
| Người duyệt đề xuất | Trần Công Huy (CH) |
| Tên dùng trên nhánh | `duchuy` |
| Nhánh FE mẫu | `featurefe/duchuy-sanpham` |
| Commit và tiêu đề PR mẫu | `featurefe/duchuy-sanpham: Đổi ảnh theo màu xe đã chọn` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 35–46 giờ |
| Phối hợp trong buổi tới | Nhận bộ lọc từ Nguyễn Huỳnh, thao tác giỏ từ Công Huy và khối đánh giá từ Châu. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#dh)

### Phần đã làm và kết quả kiểm thử

`FE-DH-1` và phần chọn SKU của `FE-DH-3` đã vào `develop` qua `11fc21a`. Trang [chi tiết xe](../../web/src/features/catalog/Product.tsx) đọc API, có ảnh, phóng to, thông số và sản phẩm liên quan. [3/3 bài kiểm thử](../../web/tests/product.test.mjs) đạt. Thử trên Chrome với xe `xe-mau-di-hoc-01`, khung M giá 6.400.000 ₫ còn 1 xe, khung L giá 7.200.000 ₫ hết hàng và nút mua bị khóa.

### Lỗi và giới hạn hiện tại

Khi MySQL phát triển chưa có xe mẫu, API chi tiết trả 404 dù health trả 200. Với DB thử đã nạp mẫu, trang đọc được xe. Trong `Purchase`, nút mua chỉ bật nếu mã, giá và tồn khớp dữ liệu mẫu React. Vì vậy SKU mới có thể hiện đúng thông tin nhưng chưa mua được. Chưa thấy lỗi chọn biến thể trong các ca đã chạy.

### Việc còn lại theo thứ tự ưu tiên

1. Dùng [hướng dẫn nạp mẫu](../../web/README.md#dữ-liệu-cho-trang-chi-tiết-sản-phẩm) trên DB phát triển. Ghép `FE-DH-2` với năm API quản trị mẫu sản phẩm trên nhánh BE `f5429a9` sau khi thống nhất phiên admin với Minh Huy. Không sửa tồn tại form giá.
2. Cùng Công Huy truyền `ma_bien_the` và số lượng thực sang giỏ hoặc mua ngay. Nhận khối đánh giá từ Châu. Thử lại T1 với SKU 101, 102, ID sai và một SKU chỉ có trong API.
3. Hoàn thiện biến thể, ảnh riêng và chung, kho và lịch sử giữ hoặc trả (`FE-DH-3–6`). Chụp T2–T4 sau khi mua và hủy trên hai tab, đối chiếu mã đơn và số tồn.

## Kết quả chịu trách nhiệm tại CNM

Trang chi tiết đổi cấu hình và ảnh, CRUD mẫu và SKU, thư viện ảnh, màn nhập hàng và bảng biến động theo SKU.

**Điều kiện nghiệm thu chung** — Ảnh thuộc đúng mẫu, mỗi phạm vi chỉ có một ảnh chính. Sổ tồn khớp tổng nhập, điều chỉnh, giữ và trả.

### Nhánh và commit của Trương Đức Huy trên CNM

Dùng `featurefe/duchuy-<chucnang>`. Giữ phần `featurefe/duchuy-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `bienthe`, `hinhanh`, `tonkho`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau duchuy sanpham "Đổi ảnh theo màu xe đã chọn"
```

## Đầu vào và người cần phối hợp

NH giao phân loại và router. CH cung cấp hai nút thêm giỏ, mua ngay. NC cung cấp khối nhận xét. Giao thẻ, đường dẫn và lựa chọn SKU cho TK.

## Việc phải giao tại FE

Các mốc dưới đây là kế hoạch gốc. Trạng thái in đậm ghi nhận đến 25/12/2026. Chỉ đánh dấu khi đủ minh chứng cho toàn bộ đầu việc.

- [x] **FE-DH-1 · 21–23/12** — **Đã tự kiểm.** Trang chi tiết theo slug, gallery có phóng ảnh, thông số, mô tả, hãng và xe liên quan. Định nghĩa trạng thái chọn SKU, ưu tiên ảnh riêng rồi ảnh chung.
- [ ] **FE-DH-2 · 24–25/12** — **Chưa nối quản trị.** Admin quản lý mẫu và SKU. Form giá, màu, khung, bánh, trạng thái bán, cờ nổi bật, lọc và phân trang. Không cho thao tác form giá sửa trực tiếp số tồn.
- [ ] **FE-DH-3 · 26–28/12** — **Đã có chọn SKU.** Đổi tổ hợp tự cập nhật giá, ảnh, tồn, số lượng hợp lệ. Ẩn kích cỡ không áp dụng. Gắn đánh giá và hai nút CH. Làm admin tải nhiều ảnh, tiến trình lỗi, chọn ảnh chính, đổi thứ tự và xóa.
- [ ] **FE-DH-4 · 29/12** — **Giao diện mẫu.** Trang kho tìm SKU, lọc hết và tồn thấp, nhập/điều chỉnh có lý do, bảng lịch sử số trước, thay đổi, số sau và mã đơn.
- [ ] **FE-DH-5 · 30/12** — **Chưa thử đồng thời.** Chạy mua và hủy trên hai tab cùng CH, tải lại tồn sau thay đổi. Ghi bằng chứng màn hình cho H03.

- [ ] **FE-DH-6 · 25–29/12** — **Chưa nối sổ kho.** Hiển thị tách biệt nhập, điều chỉnh thủ công và dòng giữ/trả từ đơn. Không thêm nút cho phép admin tự gửi lệnh giữ hoặc trả của đơn.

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

- [x] **FE-DH-T1** — Đổi 101 sang 102 đổi giá và tắt nút mua khi hết. Tổ hợp không có trong DB không được gửi.
- [ ] **FE-DH-T2** — Đổi ảnh chính riêng một màu không thay ảnh chung của mẫu. Hiện lỗi ảnh không hợp lệ.
- [ ] **FE-DH-T3** — Nhập và điều chỉnh có xác nhận. Số kho sau hủy chỉ tăng một lần.

- [ ] **FE-DH-T4** — Kiểm lại ảnh chung, ảnh SKU và lịch sử sau khi CH hủy đơn. Lưu ảnh màn kho có đúng mã đơn.

**Bằng chứng cần có** — Clip đổi SKU, form quản trị mẫu, bảng kho gắn mã đơn, trạng thái lỗi ảnh và ảnh trước/sau điều chỉnh.

**Phần đưa vào báo cáo chung** — Vẽ quan hệ mẫu, SKU, ảnh và sổ kho. Chứng minh giữ và trả SKU cuối bằng hai yêu cầu đồng thời. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 09:32 | FE-DH-1 · K06-01–11 và K06-13 | Chi tiết đọc API, gallery và chọn SKU | 81d3af7 + thay đổi DH cục bộ | b2c2a32 + thay đổi DH cục bộ | Chrome, xem dưới | Chờ ghép và duyệt, chưa tạo PR |
| 25/12/2026 · **Kiểm tra chung** | FE-DH-1, 3 · K06 | Ghép `c74e5e6` qua `11fc21a` | `7954182` | `7dcdc53` | 3/3 bài đạt, đã thử ảnh và hai biến thể với API | Nối quản trị, giỏ và đánh giá |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-DH-T1 · 25/12 | Chrome, M → L, thử ID 999 | Đổi giá, khóa mua | 6.400.000đ còn 1 → 7.200.000đ hết, ID sai không có nút mua | Đạt tự kiểm | [M](dh/1280.jpg) · [L](dh/102.jpg) |
| FE-DH-T2 | — | — | — | Chưa chạy | — |
| FE-DH-T3 | — | — | — | Chưa chạy | — |
| FE-DH-T4 | — | — | — | Chưa chạy | — |
| FE-DH-T1 · kiểm tra lại · 25/12/2026 | Chrome mở xe mẫu đã nạp dữ liệu và chuyển M sang L | Cập nhật giá, tồn, khóa mua khi hết | M còn 1, L hết, giá đổi đúng | Đạt trên API thử | [Ảnh M](dh/1280.jpg) · [Ảnh L](dh/102.jpg) |

### FE-DH-1 · Kết quả tự kiểm

Ghép `featurefe/duchuy-sanpham` với `featurebe/duchuy-sanpham` theo hai nền develop ở bảng. Trong `web`, `src/App.tsx` giữ route [chi tiết](http://localhost:5173/san-pham/xe-mau-di-hoc-01). Đã tách trang khỏi `src/features/catalog/Storefront.tsx` sang `Product.tsx`, bổ sung `productSelection.ts`, `catalog.css` và trường ID tùy chọn cho dòng giỏ trong `sample.ts`. Liên kết cũ từ danh sách, chatbot và màn demo đi qua `di-hoc-01` rồi chuyển sang slug API, giữ `?khung=L`.

- K06-01–05 và K06-13 dùng Axios, TanStack Query và Laravel với MySQL 8.4.11 thật. Chrome ở [360](dh/360.jpg), [768](dh/768.jpg), [1280](dh/1280.jpg) không tràn ngang. Ảnh riêng xe3 của 101 đứng trước ảnh chung urban, 102 chỉ có ảnh chung. Enter mở phóng to, Escape đóng. Chuyển sang City S1 từ gợi ý, quay lại khi phản hồi chậm hủy yêu cầu cũ. Slug thiếu hiện 404. Riêng lỗi 503 được mô phỏng, thử lại tải thành công từ API thật.
- K06-06–11 kiểm M/L trên trình duyệt, tăng số lượng City lên 2, khóa tăng khi chạm tồn, ẩn khung và bánh của [mũ V1](http://localhost:5173/san-pham/mu-v1). [Test lựa chọn](../../web/tests/product.test.mjs) dùng dữ liệu mô phỏng nhiều màu và cỡ bánh để kiểm tổ hợp không tồn tại, SKU ẩn và số lượng sai. Lint, build đạt, 10/10 test Node đạt.
- Chạy BE theo phiếu BE-DH-1 tại localhost cổng 8080, sau đó trong `CNM/web` chạy `npm.cmd ci`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`, `npm.cmd run dev`. Chạy [kịch bản Chrome](../../web/scripts/check-product.cjs) từ terminal PowerShell thứ hai trong cùng thư mục, có Chrome cài sẵn. Kịch bản ghi lại ảnh minh chứng.

```powershell
npm.cmd install --prefix "$env:TEMP\dh-browser" playwright-core
$env:NODE_PATH="$env:TEMP\dh-browser\node_modules"
node scripts/check-product.cjs
```

Chưa nghiệm thu K06-12, 14, 15. NC cần nối đánh giá vào Reviews. CH cần thay luồng demo của Purchase bằng giỏ và mua ngay thật. Đã thử thêm City số lượng 2 vào giỏ mô phỏng và kiểm URL mua ngay có ma_bien_the=101 và sl=1. Giỏ ban đầu đã chứa 1 chiếc 101 nên không cho thêm quá tồn. Chỉ bật mua thử nếu mã, giá và tồn khớp dữ liệu demo. NH cần nối danh sách thật, giữ slug và thống nhất lọc theo ID biến thể. Chưa thực hiện quản trị, kho, checkout hay thanh toán, chưa đánh dấu bảng kiểm chung.

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trương Đức Huy | — | — | Chưa tự xác nhận |
| Trần Công Huy | — | — | Chưa duyệt |
