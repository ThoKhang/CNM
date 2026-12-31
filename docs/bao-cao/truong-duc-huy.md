# FE-DH · Trương Đức Huy

**Chi tiết xe và quản trị hàng hóa, ảnh, kho**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trương Đức Huy](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/truong-duc-huy.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | **[Rà soát 01/01/2027](#hien-tai)** · Ưu tiên nối hai màn kho với API. Quản trị ảnh đã chạy trên dữ liệu thật. |
| Người duyệt đề xuất | Trần Công Huy (CH) |
| Tên dùng trên nhánh | `duchuy` |
| Nhánh FE mẫu | `featurefe/duchuy-quanlysanpham` |
| Commit và tiêu đề PR mẫu | `featurefe/duchuy-quanlysanpham: Đọc và cập nhật sản phẩm quản trị qua API` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 35–46 giờ |
| Phối hợp trong buổi tới | Công Huy đối chiếu giữ và trả hàng. Cùng Khang kiểm mã TDA2-A-50. Giữ riêng 10 tình huống B04 để chấm trước 04/01. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="hien-tai"></a>

## Việc cần làm sau khi ghép develop · 01/01/2027

[FE e0b9385](https://github.com/ThoKhang/CNM/commit/e0b93853d9c9f4d801f4c1e334b291a5affc5b61) · [BE 7abc19e](https://github.com/ThoKhang/CNM-be/commit/7abc19e7396639df264a9ea04dc8730cc0477de1) · [Sáu mã việc FE](#pham-vi) · [Nhật ký và minh chứng](#bao-cao)

**Ước tính chung hai repo · 40/48 mục có luồng chính, 8 mục một phần · 91,7%.** K06-01, K06-06, A07-06 và A08-01 đến A08-06 đã có luồng chính. A09-01 đến A09-08 chờ nối giao diện với kho. Mỗi mục hoàn thành một phần được tính 0,5 điểm. Mức này phản ánh tiến độ kỹ thuật. Nhóm vẫn cần nghiệm thu trên bản demo.

### Đã hoàn thành và kiểm tra

FE #47 và #48 đã bổ sung quản trị ảnh, sửa [thư viện ảnh theo biến thể](../../web/src/features/catalog/productSelection.ts) và [bảng màu](../../web/src/features/catalog/colorSwatch.ts). Kiểm đủ 31/31 nhãn màu và 184/184 URL ảnh. Giant Defy Advanced 2 đen hiển thị img1, img2, bản đỏ chỉ có img3. Tải thử ảnh SKU 108 đã thấy trên trang quản trị và trang khách. Các thao tác nhiều ảnh, đổi ảnh chính, thứ tự và xóa đã qua bộ thử mô phỏng.

Bản FE đã ghép đạt 214/214 kiểm thử Node, lint và build. Kết quả trình duyệt được ghi riêng.

### Lỗi hiện tại và việc chưa hoàn thành

**A09 còn dùng dữ liệu mẫu.** [Stock](../../web/src/features/admin/Manage.tsx) tính tồn trong trình duyệt và có sẵn các dòng lịch sử. Mở `/admin/kho` và `/admin/kho/lich-su` chỉ thấy gọi `/me`. Chưa thể dùng số hiển thị ở đây để xác nhận tồn thật. API đã trả 129 SKU.

### Thứ tự xử lý đề xuất

1. **FE-DH-4 · 01–02/01.** Thay dữ liệu mẫu bằng `GET /api/v1/admin/inventory`, truyền `q`, `trang_thai_ton`, `page`, `per_page`. Hiển thị phân trang từ `meta`, trạng thái chờ, trống và thử lại. Kiểm `sap_het`, `het_hang` và đặt lại trang khi đổi bộ lọc. Giữ mã biến thể dạng chuỗi.
2. Gửi JSON tới `POST /api/v1/admin/inventory/{variant}/movements` với đúng ba trường `loai_bien_dong`, `so_luong_thay_doi`, `ghi_chu`. Dùng `nhap_hang` cho số nguyên dương, `dieu_chinh` cho số nguyên khác 0. Bắt buộc có lý do. Khóa nút khi đang gửi. Sau 201 tải lại danh sách và lịch sử. Với 422 gắn lỗi đúng ô, 409 tải lại tồn và yêu cầu người dùng xem lại. Nếu mất phản hồi, kiểm sổ trước khi thử lại.
3. **FE-DH-5 và 6 · 03–04/01.** Đọc `GET /api/v1/admin/inventory/{variant}/history` theo SKU đang chọn. Hiển thị loại, chênh lệch, trước và sau, thời điểm, người thao tác và đơn liên quan. Thử hai tab, hai người mua chiếc cuối, giữ và trả hàng với Công Huy. Sau F5 phải khớp sổ. Bổ sung ca thử cho màn kho.

### Cách kiểm lại và điều kiện bàn giao

Từ `CNM/web`, dùng các lệnh dưới đây sau khi cài gói phụ thuộc.

```powershell
node --test tests/colorSwatch.test.mjs tests/product.test.mjs tests/adminProductImages.test.mjs
npm run build
node scripts/check-admin-product-images.cjs
```

Các lệnh trên bảo vệ phần ảnh, cần kiểm kho riêng trên API thử. Ghi Network của cả hai trang, một SKU đi qua nhập, điều chỉnh, đặt và hủy, cùng ảnh hai tab sau tải lại. Đối chiếu màu thật bằng mắt ở các SKU còn dùng ảnh chung.

Trước 05/01, bổ sung vào [nhật ký](#bao-cao) mã việc, SHA hai repo, kết quả thực tế, bằng chứng đã che dữ liệu và việc còn vướng. Khi duyệt ngày 06/01, chạy lại ca trọng tâm trên bản dự kiến chốt 07/01. Đề xuất dành 08–10/01 cho diễn tập và kiểm tra lại lỗi phát sinh.

---

> **Lịch sử đến 31/12/2026.** Các phần bên dưới ghi nhận từng phiên bản cũ. Dùng [việc sau merge ngày 01/01](#hien-tai) để chọn việc tiếp theo hoặc mở [bảng phân công đã cập nhật](#pham-vi).

<a id="kiem-tra-3112"></a>

## Hoàn thiện ảnh theo biến thể và nối quản trị kho · 31/12/2026

**Kiểm tra chung trên develop** · [FE 91af4a5](https://github.com/ThoKhang/CNM/commit/91af4a59e3d78cc9103d9beb3c3479f73478a52c) · [BE a6e655f](https://github.com/ThoKhang/CNM-be/commit/a6e655f085c46e37d5db46f7a15f3978d36444bd) · [Sáu mã việc FE](#pham-vi) · [Nhật ký](#bao-cao)

**Ước tính chung FE và BE · 82,3%**. Trong 48 yêu cầu có 31 mục đã có luồng chính, 17 mục một phần và 0 mục chưa tích hợp. Mỗi mục một phần tính 0,5 điểm. Đây là kết quả rà soát kỹ thuật, chưa thay thế nghiệm thu.

**Còn một phần** · K06-01, K06-06, A07-06, A08-01 đến A08-06, A09-01 đến A09-08.

### Đã hoàn thành và kiểm chứng

- [x] [BE #52](https://github.com/ThoKhang/CNM-be/pull/52) đã gán ảnh theo SKU. Với dữ liệu đã nạp, Giant Defy Advanced 2 đổi đúng ảnh chính từ `img1` cho GDF2-A-M đen sang `img3` cho GDF2-B-M đỏ. Kiểm phóng ảnh đạt tại 360, 768 và 1280 px.
- [x] Đã có quản trị sản phẩm, biến thể và kiểm lựa chọn khi sửa sản phẩm. Trên DB thử có 39 SKU được gắn ảnh riêng. Máy phát triển chưa nạp phần liên kết ảnh lúc kiểm tra. Đây là tình trạng dữ liệu cục bộ.

### Lỗi và việc chưa hoàn thành

[gallery()](../../web/src/features/catalog/productSelection.ts#L67) nối ảnh SKU với ảnh chung. Bản đen lặp `img1`, bản đỏ còn kèm `img1`. Có 23 SKU trùng đường dẫn giữa hai nhóm. [ColorDot](../../web/src/features/catalog/ColorDot.tsx) chưa có chấm màu cho 23/31 tên màu đang bán. [Ảnh, kho và lịch sử](../../web/src/features/admin/Manage.tsx) vẫn dùng dữ liệu mẫu.

### Các bước xử lý

1. **FE-DH-1 và 3.** Chọn liên tiếp đen → đỏ → đen, kiểm ảnh chính, ảnh thu nhỏ và phóng to. Ưu tiên ảnh đúng SKU, khử trùng theo `duong_dan_anh`, đặt lại ảnh đang chọn khi đổi biến thể. Chỉ ghép thêm ảnh chung phù hợp. Nếu thiếu ảnh riêng, dùng ảnh chung đúng mẫu và ghi rõ ảnh minh họa.

2. Bổ sung màu đã xác minh, kể cả màu phối như Đen phối kem. Luôn hiện tên khi chưa có mã màu. Đồng bộ thẻ danh sách, bộ chọn, URL `ma_bien_the` và ảnh trong [Product](../../web/src/features/catalog/Product.tsx#L193).

3. **A08.** Thay `DemoProductImages` bằng GET và POST `/api/v1/admin/products/{product}/images`. Dùng PATCH và DELETE trên từng ID ảnh để đổi thứ tự, gán SKU, chọn ảnh chính và xóa sau xác nhận. Đọc lại từ API sau khi lưu.

4. **FE-DH-4 đến 6.** Thay `Stock` bằng GET `/api/v1/admin/inventory`, hỗ trợ tìm và phân trang. Nhập hoặc điều chỉnh qua POST `/{variant}/movements` dưới đường dẫn này, đọc `/{variant}/history` rồi làm mới tồn. Khi mất phản hồi, kiểm lịch sử trước khi gửi lại.

### Kiểm tra lại và báo cáo

Thử SKU có ảnh riêng, ảnh lặp và chỉ có ảnh chung. Đối chiếu 2 tab khi nhập 2, giảm 1, giảm vượt tồn, mua và hủy. Không hiện số mẫu khi API lỗi. Lệnh kiểm ảnh cần web chạy ở cổng 5173 và dữ liệu mẫu.

Tại `CNM/web`, chạy các lệnh sau. Kịch bản trình duyệt cần Chrome và `playwright-core`.

```powershell
node --test tests/product.test.mjs tests/adminVariantForm.test.mjs
node scripts/check-product.cjs --images-only
```

Ghi thêm vào [nhật ký](#bao-cao) mã việc, PR hoặc SHA hai repo, dữ liệu thử, kết quả mong đợi và thực tế, minh chứng đã che thông tin riêng và phần còn vướng. Chỉ tự xác nhận các ca đã chạy.

---

<a id="kiem-tra-3012"></a>

## Lịch sử rà soát develop · 30/12/2026

> Các số liệu và ô việc dưới đây thuộc lần kiểm tra trước. Dùng [kết quả sau khi ghép PR #38](#hien-tai) để xác định việc cần làm tiếp.

**Bản đã kiểm tra** · [FE 77d0f7e](https://github.com/ThoKhang/CNM/commit/77d0f7e91b0fcb96ca27398dfc5bda34e287bf02) · [BE 4dd5d5a](https://github.com/ThoKhang/CNM-be/commit/4dd5d5ab4edd21fd49f76081e5abbb1ff9d9d828) · [Phạm vi](#pham-vi) · [Ghi kết quả](#bao-cao)

**Kết quả đã ghi nhận** · [FE #36](https://github.com/ThoKhang/CNM/pull/36) đã cập nhật kịch bản kiểm tra chi tiết xe. Kiểm tra phóng ảnh đạt ở 360, 768 và 1280 px. Các màn quản trị kho và ảnh còn dùng dữ liệu mẫu.

**Tiến độ chung của Trương Đức Huy ở hai repo** · 31/48 mục có luồng chính, 17 mục làm một phần, 0 mục thiếu tích hợp. Ước tính **82,3%** khi mỗi mục một phần tính 0,5 điểm. Đây là số liệu rà soát kỹ thuật, chưa có xác nhận nghiệm thu.

- Đang làm hoặc còn phải kiểm chứng · K06-01, K06-06, A07-06, A08-01 → A08-06, A09-01 → A09-08.

### 1. Thay kho mẫu bằng API quản trị · A09-01 → A09-08

- [ ] Đăng nhập admin, mở `/admin/kho` và `/admin/kho/lich-su`. [Stock](../../web/src/features/admin/Manage.tsx#L154) đang lấy dữ liệu mẫu. So tab Network với `GET /api/v1/admin/inventory` trên cùng máy. Số 129 là tổng của bản thử cài mới, không dùng làm hằng số cho mọi máy.
- [ ] Tạo lớp gọi API theo [mẫu quản lý sản phẩm](../../web/src/features/admin/products/api.ts). Truyền `q`, `trang_thai_ton`, `page`, `per_page`. Hỗ trợ `tat_ca`, `con_hang`, `sap_het`, `het_hang`. Khi đổi lọc, đưa về trang đầu và bỏ phản hồi của bộ lọc cũ. Phân biệt hết tồn với ngừng bán.
- [ ] Chọn đúng `ma_bien_the` rồi gọi `POST /api/v1/admin/inventory/{variant}/movements` với `loai_bien_dong`, `so_luong_thay_doi` và `ghi_chu`. Nhập kho dùng số nguyên dương, điều chỉnh dùng mức tăng hoặc giảm khác 0. Khóa nút khi gửi, giữ dữ liệu nếu 422 và đọc lại khi mất phản hồi trước khi thử tiếp.
- [ ] Sau lưu, làm mới danh sách và `GET /api/v1/admin/inventory/{variant}/history`. Thử nhập 2, điều chỉnh −1, giảm vượt tồn và hủy đơn giữ một xe. Kiểm tồn đầu, cuối, lý do và mã đơn ở tab thứ hai. Không hiện số mẫu khi gặp 403 hoặc lỗi mạng.

### 2. Quản trị ảnh và màu của từng SKU · A08, A07-06, K06-01, K06-06

- [ ] Thay [DemoProductImages](../../web/src/features/admin/Manage.tsx#L37) trong [Admin.tsx](../../web/src/features/admin/Admin.tsx#L41) bằng màn đọc và tải nhiều ảnh qua `/api/v1/admin/products/{product}/images`. Hỗ trợ sửa, gán biến thể, chọn ảnh chính, đổi thứ tự và xóa có xác nhận bằng API từng ảnh.
- [ ] Chọn hai màu có ảnh khác nhau, đổi qua lại, kiểm ảnh chính và thu phóng. Với SKU chưa có ảnh riêng, dùng ảnh chung của đúng sản phẩm. Xác nhận khi tắt bán hoặc đổi màu, thẻ xe và lựa chọn mua đồng bộ sau tải lại.

### Kiểm tra và bàn giao FE-DH

Chạy trong [CNM/web](../../web/README.md) sau khi cài phụ thuộc.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
node scripts/check-product.cjs --images-only
```

Lệnh kiểm ảnh cần Chrome, `playwright-core` và web đang chạy ở `localhost:5173`. Hai script [biến thể](../../web/scripts/check-admin-variants.cjs) và [tùy chọn](../../web/scripts/check-product-options.cjs) cần Chromium tương thích. Lưu thêm ảnh kho cùng dữ liệu API trước và sau. Kết quả giả lập giỏ không thay thế bước kiểm với Laravel.

Ghi thêm một dòng vào [nhật ký](#bao-cao) với mã yêu cầu, PR hoặc SHA hai repo, ca đạt và ca còn lỗi. Che dữ liệu cá nhân, khóa và thông tin phiên. Theo B05, nếu có thêm thư viện hoặc tài sản, ghi nguồn và cập nhật hướng dẫn cài đặt trong PR.

---

> **Lịch sử trước lần kiểm tra này** · Các ghi chú dưới đây phản ánh phiên bản tại thời điểm ghi. Dùng [kết quả mới nhất](#hien-tai) để xác định thứ tự xử lý.

<a id="ra-soat-2912"></a>

## Sau khi ghép BE #44 · 29/12/2026

**Bản develop** · FE [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) · BE [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) · [Sáu mã việc](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Nhật ký](#bao-cao)

| Đã xong chức năng chính | Còn một phần hoặc chờ kiểm chứng | Chưa có bản tích hợp hoặc bằng chứng |
|---|---|---|
| `FE-DH-1`, `FE-DH-2` | `FE-DH-3` | `FE-DH-4`, `FE-DH-5`, `FE-DH-6` |

**Đã làm và kiểm chứng.** Đã có trang chi tiết, chọn SKU, giá, tồn, số lượng và thao tác giỏ. Hai script kiểm danh sách lựa chọn sản phẩm và quản trị biến thể đạt trên Chrome với API mô phỏng. Thử ở 375 px trên Giant Escape 3 đã chọn được ảnh thứ hai, phóng to và đóng bằng Escape.

**Lỗi và phần chưa hoàn thành.** [check-product.cjs](../../web/scripts/check-product.cjs#L30) chờ “Xem ảnh 2” cho `di-hoc-01` chỉ có một ảnh. Hai slug `mu-v1` và `xe-mau-di-hoc-01` trả 404 trong bộ catalog thử. Ảnh chưa gắn SKU, [Manage.tsx](../../web/src/features/admin/Manage.tsx) còn dùng dữ liệu mẫu cho ảnh và kho.

### Việc cần làm tiếp

1. **30/12 · Tách dữ liệu kiểm thử.** Dùng `di-hoc-01` để kiểm trường hợp một ảnh. Dùng `giant-escape-3` có 7 ảnh trong bộ hiện tại để kiểm ảnh 2 và phóng to. Chọn một phụ kiện đang bán từ API, kiểm trước slug và mã SKU. Tách ca cố tình dùng slug sai để thử 404. Đổi cả URL chặn mạng và kết quả mong đợi tương ứng.
2. **30–31/12 · Nối ảnh.** Trong [Product.tsx](../../web/src/features/catalog/Product.tsx) ưu tiên ảnh SKU đang chọn rồi đến ảnh chung. Đặt lại ảnh khi đổi màu. Tại [Admin.tsx](../../web/src/features/admin/Admin.tsx) thay màn ảnh mẫu bằng danh sách và thao tác API sản phẩm. Kiểm thêm ảnh, xếp thứ tự, đặt ảnh chính, xóa và tải lại.
3. **Đến 02/01 · Kho.** Thay các mảng mẫu bằng tồn và lịch sử từ BE. Chỉ mở nhập và điều chỉnh có lý do cho admin. Sau lưu, đọc lại số trước và sau từ API. Khi API chưa có, hiển thị rõ trạng thái chưa hỗ trợ, tránh báo đã lưu.
4. Cùng Công Huy mở hai tài khoản mua cùng chiếc cuối. Tải lại sau xung đột. Kiểm lần giữ, trả và tên loại biến động trên màn lịch sử.

### Kiểm tra trước khi báo hoàn thành

FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. Chạy từ `CNM/web` sau khi cài thư viện. Hai script quản trị cần trình duyệt Playwright. Script chi tiết cần Vite ở cổng 5173, giỏ ở chế độ mock và API thử có dữ liệu đúng. Chuyển thư mục ảnh chụp sang vùng thử nếu cần giữ bằng chứng cũ.

```powershell
npm.cmd run build
node scripts/check-product-options.cjs
node scripts/check-admin-variants.cjs
node scripts/check-product.cjs
```

**Điều kiện đạt.** Kiểm 360, 768 và 1280 px. Xe một ảnh không đòi ảnh 2, xe nhiều ảnh điều khiển được bàn phím. Đổi SKU đổi đúng giá, tồn, ảnh và số lượng tối đa. F5 vẫn thấy kết quả quản trị đã lưu.

Ghi kết quả thực tế vào [nhật ký](#bao-cao) kèm hai mã commit và bằng chứng đã che dữ liệu. Gửi bản thảo cho Châu ngày 31/12, hoàn tất tự kiểm trước 05/01/2027, duyệt chéo 06/01 và chốt nội bộ 07/01.

> **Lịch sử trước BE #44.** Các nhận xét và việc dự kiến trong những lần rà soát bên dưới phản ánh phiên bản khi đó. Dùng [mục hiện tại](#hien-tai) và [sáu mã việc đã cập nhật](#pham-vi) để giao việc tiếp.

## Lịch sử rà soát ngày 29/12/2026 trước BE #44

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

**Việc dự kiến ở mốc cũ** · Nối quản trị ảnh, sửa nguồn danh mục và thử lại màu sau khi có ảnh SKU. **Mốc phối hợp dự kiến** · 30/12 · ảnh và kho.

| Phần rà soát | Kết quả |
| --- | --- |
| Đã thực hiện và kiểm tra | Đã hiển thị ảnh trên trang bán hàng sau khi gắn dữ liệu ảnh trong DB thử. Bộ chọn thay đổi SKU và giá. Logic gallery đã ưu tiên ảnh theo biến thể nếu API có ánh xạ. |
| Lỗi hoặc phần chưa đủ bằng chứng | Chọn GCT3-A-S màu đen rồi GCT3-B-M màu xanh vẫn thấy img1.jpg. Dữ liệu thử có 0 ảnh gắn SKU. Màn hình /admin/hinh-anh và /admin/kho còn dùng DemoProductImages và Stock. Danh mục và hãng trong ProductEditor phụ thuộc 50 sản phẩm đầu. |
| Phiên bản kiểm tra | FE [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) · BE [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac). Kiểm tra trên mã đã ghép từ trước, không có PR mới của thành viên ở repo này trong đợt 9 PR. |

### Hướng dẫn sửa và kiểm tra lại

[Product.tsx](../../web/src/features/catalog/Product.tsx) · [productSelection.ts](../../web/src/features/catalog/productSelection.ts) · [ProductEditor.tsx](../../web/src/features/admin/products/ProductEditor.tsx) · [Manage.tsx](../../web/src/features/admin/Manage.tsx)

1. Nhận hai SKU có ảnh đã xác minh từ BE. Trong gallery, đưa ảnh đúng biến thể lên đầu, đặt lại ảnh đang xem khi đổi SKU. Nếu thiếu ảnh thì giữ bìa chung, tránh gán ảnh màu khác cho SKU.
2. Thay DemoProductImages bằng danh sách ảnh theo sản phẩm. Gửi tệp, thứ tự, ảnh bìa và liên kết biến thể theo hợp đồng. Khi thêm, sửa hoặc xóa, tải lại danh sách rồi mở trang khách để đối chiếu.
3. Trong ProductEditor, tải dữ liệu độc lập từ `/categories` và `/brands`, xử lý phân trang và hãng trống. Thử chọn hãng chưa có sản phẩm trong 50 dòng đầu.
4. Thay Stock bằng API tồn và lịch sử khi BE bàn giao. Sau nhập hoặc điều chỉnh, tải lại tồn và lý do. Cùng Công Huy thử hai tab mua và hủy.
5. Tách dữ liệu kiểm tra `scripts/check-product.cjs`. Dùng xe Giant có nhiều ảnh cho thao tác “Xem ảnh 2”, giữ di-hoc-01 để kiểm tra một ảnh và ẩn điều hướng thừa.

**Điều kiện bàn giao** · Lưu hai ảnh màn hình có mã SKU, màu, giá và đường dẫn ảnh. Tải lại trang quản trị vẫn giữ thay đổi. Trang khách và kho cho cùng một số tồn sau hủy.

**Kiểm tra chung ngày 29/12** · Lint không có cảnh báo, 139/139 test đạt và build thành công. Đường dẫn API nghiệp vụ dùng tiền tố `/api/v1`.

**Phạm vi [nhật ký](#bao-cao)** · Các ca tích hợp tài khoản, đơn, thư và chat ghi theo lượt sau 9 PR (`aa4b193` và `bc2e99c`). Lượt sau hai bản sửa kiểm tra lại trang chủ, bộ lọc, ảnh và bộ test tự động. Các bước còn thiếu ở trên là hướng dẫn cho lần chạy tiếp theo.

<a id="moc-2812"></a>

<details>
<summary>Lịch sử ngày 28/12 · dùng để so sánh với kết quả mới</summary>

## Cập nhật ngày 28/12/2026

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao)

**Đã kiểm chứng.** FE #20 và #22 đã nối 5 API sản phẩm và 5 API biến thể. [Màn biến thể](../../web/src/features/admin/products/Variants.tsx) đọc đúng mẫu đã chọn. Ca Chrome về đổi xe, phân trang và gợi ý sau tải đạt. Chi tiết năm xe 3D đã hiển thị giá và ảnh, Đi Học 01 cỡ L tắt nút thêm khi hết hàng.

**Còn một lỗi gợi ý khác.** Tạo hãng chưa có xe rồi mở thẳng trang thêm sản phẩm. Hãng mới có trong API nhưng danh sách chỉ hiện bảy hãng cũ. [ProductEditor](../../web/src/features/admin/products/ProductEditor.tsx#L56) lấy 50 sản phẩm đầu và [productOptions](../../web/src/features/admin/products/productSupport.ts) dùng sản phẩm đã tải. Có thể nhập mã thủ công. [Quản lý ảnh và kho](../../web/src/features/admin/Manage.tsx) còn dùng mẫu. Ba khai báo thừa gây TS6133 đã được bỏ trên máy chung.

### Thứ tự xử lý đề xuất

1. **28–29/12 · FE-DH-2.** Dùng dữ liệu quản trị danh mục và hãng của Huỳnh với phân trang hoặc tìm theo tên. Giữ giá trị đang nhập khi tải lại. Kiểm hãng chưa có xe, mục ở trang sau và mở form trực tiếp. Bổ sung ca này vào [kịch bản gợi ý](../../web/scripts/check-product-options.cjs).
2. **29/12 · FE-DH-1, 3.** Thay `DemoProductImages` bằng quản lý ảnh theo đúng ID sản phẩm. Gọi GET danh sách và chi tiết, POST nhiều `hinh_anh[]`, PATCH phạm vi SKU, thứ tự hoặc ảnh chính, DELETE sau xác nhận. Làm mới ảnh quản trị lẫn chi tiết khách. T1–T2 đổi cỡ, đổi màu, bỏ ảnh SKU để kiểm ảnh chung. Giữ nút 3D cho xe tương ứng.
3. **29–30/12 · FE-DH-4, 6.** Ghép danh sách tồn theo SKU khi BE bàn giao, lọc hết và thấp, xác nhận nhập hoặc điều chỉnh có lý do. Hiện tồn trước, thay đổi, tồn sau và loại biến động. Không cập nhật số tồn khi API từ chối.
4. **30/12 · FE-DH-5.** T3–T4 dùng hai tab cùng Công Huy. Mua, hủy, thử hủy lại, tải lại lịch sử. Đối chiếu chỉ một lần trả tồn. Lưu ảnh SKU trước và sau cùng mã đơn thử, kiểm thêm điểm gắn mua ngay và đánh giá.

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
| `FE-DH-1` · Chi tiết xe | **Đã làm** | Chi tiết xe và sản phẩm liên quan gọi API theo slug. Có xem ảnh, thông số và chọn cấu hình. |
| `FE-DH-2` · Quản trị hàng hóa | **Một phần** | PR #20 nối đủ 5 API cấp sản phẩm, có 11 ca FE mới. Đã viết hàm gọi 5 API biến thể, màn hình còn dùng mẫu. |
| `FE-DH-3` · Cấu hình xe | **Một phần** | Chọn SKU đã cập nhật giá và tồn. Chưa ghép đầy đủ ảnh từng biến thể, mua ngay và đánh giá thật. |
| `FE-DH-4` · Kho | **Mẫu** | Có giao diện kho. Chưa thao tác nhập và điều chỉnh số tồn trong MySQL. |
| `FE-DH-5` · Đặt và hủy đơn | **Còn thiếu** | Chưa có bằng chứng đặt, hủy từ hai tab và đối chiếu sổ kho trên giao diện. |
| `FE-DH-6` · Lịch sử kho | **Mẫu** | Bảng lịch sử chưa đọc các lần nhập, điều chỉnh, giữ và trả kho thật. |

### Lỗi và phần còn vướng

**Đã kiểm tra trên Chrome.** [FE #20](https://github.com/ThoKhang/CNM/pull/20) thêm 11 ca kiểm thử. Danh sách tải 36 sản phẩm, 12 dòng mỗi trang. Tạo mẫu được 201, đổi giá từ 12.500.000 lên 13.700.000 đồng và tắt bán được 200. Mở lại đúng dữ liệu, xóa mẫu chưa có SKU được 204. Từ chối xóa mẫu có SKU bằng 409 là đúng. Ở 390 px danh sách không tràn ngang.

**Đã tái hiện ở form thêm.** Mở thẳng `/admin/san-pham/them` và chờ yêu cầu 50 dòng trả về 36 mẫu. Chưa gõ gì chỉ thấy 0 danh mục và 0 hãng. Đi từ danh sách thấy 4 và 3. Sau khi gõ một ký tự mới hiện đủ 8 và 7. [ProductEditor](../../web/src/features/admin/products/ProductEditor.tsx#L53) chưa dùng trực tiếp `choices.data`, còn [productOptions](../../web/src/features/admin/products/productSupport.ts#L5) đọc bộ nhớ đệm.

**Biến thể chưa ghép.** [Admin.tsx](../../web/src/features/admin/Admin.tsx#L25) đang dùng `DemoProductPage`. Mở `/admin/bien-the?xe=giant-contend-3` báo không tìm thấy, còn trang mặc định hiện SKU mẫu `DH01-DEN-M-275`. Không có yêu cầu đọc biến thể từ Laravel.

### Việc cần làm tiếp và cách kiểm tra

1. `FE-DH-2` · Để danh sách gợi ý cập nhật khi `choices.data` về. Thêm kiểm thử mở trực tiếp và từ trang danh sách, chưa gõ đã thấy đủ 8 danh mục con và 7 hãng trên bộ 36 mẫu. Khi Huỳnh có API riêng, thử thêm danh mục chưa có sản phẩm.
2. `FE-DH-2` · Từ màn chỉnh sửa truyền ID sản phẩm vào trang biến thể và nối [5 hàm đã có](../../web/src/features/admin/products/api.ts#L66). Tạo, sửa, xóa rồi tải lại. Hiện lỗi trùng mã, trùng tổ hợp và lý do phải ngừng bán khi không thể xóa.
3. `FE-DH-1`, `FE-DH-3` · Đổi màu và cỡ, kiểm đúng ảnh, giá, tồn và lượng tối đa. Thử T1, T2 khi hết hàng hoặc ảnh riêng không hợp lệ. Gắn mua ngay của Công Huy và đánh giá của Châu, giữ đúng SKU khi đăng nhập lại.
4. `FE-DH-4`, `FE-DH-6`, `FE-DH-5` · Ghép tìm SKU, lọc hết hàng, nhập và điều chỉnh có lý do. Phân biệt nhập, điều chỉnh, giữ và trả theo mã đơn. Chạy T3, T4 trên hai tab cùng Công Huy, lưu ảnh tồn và sổ trước, sau hủy.

Sau khi làm xong, ghi kết quả thực tế vào [báo cáo cá nhân](#bao-cao) theo đúng mã việc và ca đã chạy. Đính kèm ảnh giao diện, yêu cầu API và kích thước màn hình. Ghi rõ phần còn chờ và che thông tin riêng.

</details>

<a id="sau-pr-18"></a>

<details>
<summary>Lịch sử kiểm tra từ 25/12 đến trước đợt ghép 6 PR · Xem để đối chiếu</summary>

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [kết quả mới nhất](#hien-tai) để chọn việc tiếp theo.

## Phân công tại thời điểm 27/12/2026 · FE `0509d6d`

**FE-DH-3, 5 · Sản phẩm và tồn kho.** Chọn đúng SKU trên [trang xe](../../web/src/features/catalog/Product.tsx). Sao chép URL có `ma_bien_the`, đăng nhập và mở lại. So màu, cỡ, giá, tồn từ Laravel. Nếu hiện “Bản xem trước”, ghi nhận thiếu dữ liệu trước khi thử mua.

Cùng Công Huy thử mua chiếc cuối bằng hai phiên riêng, làm mới chi tiết rồi hủy hợp lệ. Đối chiếu số lượng hiển thị theo chuỗi 1 → 0 → 1. Phát lại thư thông báo không làm thay đổi tồn. Ghi rõ thao tác nào chạy qua API nếu chưa có nút trên web.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

<a id="kiem-tra-2712"></a>
## Lịch sử kiểm tra ngày 27/12/2026 trước PR #18

> Các nhận xét dưới đây ứng với SHA cũ. Đọc [việc hiện tại](#sau-pr-18) trước khi nhận việc.

**Bản kiểm tra** · [FE `41d2179`](https://github.com/ThoKhang/CNM/commit/41d217984ede3adeb88d3c124bf98012543bb015) · [BE `14af319`](https://github.com/ThoKhang/CNM-be/commit/14af3197607dfa4ca42cd5ce4d33a0259df11320) · Báo cáo chung ở thư mục DoAnCMN, tệp `KIEM-TRA-DEVELOP-27-12-2026.md`.

Đã có [PR BE #14 về sản phẩm](https://github.com/ThoKhang/CNM-be/pull/14), [PR BE #13 về lịch sử kho](https://github.com/ThoKhang/CNM-be/pull/13) và [PR FE #14 về đăng nhập](https://github.com/ThoKhang/CNM/pull/14). Hai PR của Đức Huy trong đợt này thuộc **backend**. [check-product.cjs](../../web/scripts/check-product.cjs) đã qua ở 360, 768 và 1280 px trên DB thử có dữ liệu. Chưa đủ bằng chứng để chốt phần quản trị từ giao diện.

### Làm trước · FE-DH-2 · Sản phẩm mới không hiện ở trang quản trị

**Cách tái hiện.** Đăng nhập admin trên DB thử đã nạp 6 sản phẩm. Tạo một mẫu tên riêng bằng `POST /api/v1/admin/products`, ghi lại `ma_san_pham` và xác nhận API chi tiết trả 200. Mở DevTools, chọn Network, tải lại `/admin/san-pham`. Lượt kiểm tra chỉ thấy yêu cầu hồ sơ `/me`, không thấy yêu cầu danh sách. Tìm theo tên mới không có kết quả. [Products](../../web/src/features/admin/Manage.tsx#L271) đang vẽ từ `bikes.map`.

**Cách sửa đề nghị**

1. Tạo hàm gọi danh sách, chi tiết, tạo, sửa và xóa trong `web/src/features/admin/`. Dùng [HTTP client](../../web/src/lib/http/client.ts) có sẵn CSRF và cookie, giữ [RequireAdmin](../../web/src/features/auth/RouteGuards.tsx). Lấy `ma_san_pham` làm khóa. Trang khách đọc theo slug, trang quản trị gọi theo ID. Đổi cả link sửa và phần đọc tham số của `ProductEditor` để tránh gửi slug vào API yêu cầu ID.
2. Thay danh sách cứng bằng `GET /api/v1/admin/products`. Truyền `q`, `trang_thai_ban`, `noi_bat`, `sort`, `page`, `per_page` theo [hợp đồng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md). Đọc `data` và `meta.total`, `meta.last_page`. Khi đổi bộ lọc, về trang 1. Tránh lọc hoặc chia trang lần nữa trên dữ liệu của một trang. Hiển thị riêng lúc tải, rỗng, lỗi và nút thử lại.
3. Khi tạo, gửi `ten_san_pham`, `duong_dan_tinh`, `ma_danh_muc`, `ma_thuong_hieu`, `gia_co_ban` cùng các cờ cần thiết. Chuyển giá thành số nguyên và cờ thành boolean. Khi sửa, đọc `GET /admin/products/{id}` rồi `PATCH` các trường đã đổi. Không gửi tồn hoặc giá SKU qua form mẫu. Chặn nhấn lưu lặp, gắn lỗi 422 vào từng trường, tải lại danh sách và chi tiết sau khi thành công.
4. Xác nhận trước khi xóa. `DELETE` trả 204 thì bỏ dòng và tải lại trang phù hợp. Gặp 409 vì đã có SKU, ảnh hoặc dữ liệu liên quan thì giữ dòng, đề nghị ngừng bán với `trang_thai_ban=false`. Khi API lỗi, không báo lưu thành công hoặc thay bằng danh sách tĩnh.

**Điều kiện đạt.** Tạo mẫu chưa có SKU trong giao diện, tải lại vẫn thấy đúng ID, đổi tên và cờ nổi bật, lọc, sửa và xóa mẫu thử. Đối chiếu Network và tải lại trang sau mỗi lần lưu. Thử xóa mẫu đang có SKU để xác nhận 409. Khách hàng thường bị chặn, admin hợp lệ dùng được. Tách công việc biến thể và ảnh vì năm API trên mới quản lý cấp mẫu.

### Phối hợp ngay · FE-DH-3 · Truyền đúng SKU sang giỏ

- [Purchase](../../web/src/features/catalog/Product.tsx#L305) còn dò mã, giá và tồn trong mảng `variants` mẫu. SKU chỉ có trong API có thể hiển thị nhưng không mua được. Cùng Công Huy thay phụ thuộc này bằng biến thể thực, `ma_bien_the` và số lượng hợp lệ. Kiểm cả mã mới ngoài bộ mẫu, mã sai, SKU 101 còn hàng và 102 hết hàng.
- [Minh Huy](pham-minh-huy.md#kiem-tra-2712) phụ trách giữ giỏ qua đăng nhập. Đức Huy đối chiếu đầu ra trang xe và nội dung trang xác nhận. Chỉ chọn một Aero R1 Carbon `AERO-R1-54`, bấm thanh toán rồi đăng nhập. Hiện trang đổi sang Đi Học 01, tổng 6.430.000 ₫. Với bộ mẫu phải giữ Aero R1 và 33.020.000 ₫ gồm phí giao hàng. **Mua ngay** đã giữ đúng xe. Thử riêng cả hai đường đi, chờ chuyển hướng xong mới kiểm SKU.
- Nếu health trả 200 nhưng trang chi tiết 404, kiểm tra [dữ liệu mẫu](../../web/README.md#dữ-liệu-cho-trang-chi-tiết-sản-phẩm). DB phát triển ở lần kiểm tra có 0 sản phẩm. Dùng DB thử đã nạp mẫu và tài khoản hợp lệ để xác minh luồng có dữ liệu.

### Sau khi có API kho · FE-DH-4 đến FE-DH-6

[Stock](../../web/src/features/admin/Manage.tsx#L544) đang đọc `variants`, `useDemo()` và mảng lịch sử cố định. Chốt với [phiếu BE](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/truong-duc-huy.md#kiem-tra-2712) ba API **dự kiến** gồm `GET /api/v1/admin/inventory`, `GET /api/v1/admin/inventory/{id}/history` và `POST /api/v1/admin/inventory/{id}/movements`. Chỉ cho admin nhập hoặc điều chỉnh có lý do. Sau khi ghi thành công, đọc lại tồn và lịch sử. Dòng giữ và trả do đơn hàng tạo chỉ để xem. Kiểm thao tác hủy lặp ở hai tab, tồn chỉ tăng một lần và lịch sử cùng mã đơn.

**Khi gửi PR.** Chạy `npm.cmd run lint`, `npm.cmd test` và `npm.cmd run build` tại `CNM/web`. Ghi vào nhật ký mã mẫu, SKU, ảnh sau tải lại, kết quả 201/200/204/409/422, các SHA và ca còn chờ BE. Che cookie, token và thông tin tài khoản.

<details>
<summary>Lịch sử ngày 25/12/2026 · Xem tình trạng và kế hoạch trước khi ghép</summary>

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#dh)

### Phần đã làm và kết quả kiểm thử

`FE-DH-1` và phần chọn SKU của `FE-DH-3` đã vào `develop` qua `11fc21a`. Trang [chi tiết xe](../../web/src/features/catalog/Product.tsx) đọc API, có ảnh, phóng to, thông số và sản phẩm liên quan. [3/3 bài kiểm thử](../../web/tests/product.test.mjs) đạt. Thử trên Chrome với xe `xe-mau-di-hoc-01`, khung M giá 6.400.000 ₫ còn 1 xe, khung L giá 7.200.000 ₫ hết hàng và nút mua bị khóa.

### Lỗi và giới hạn ghi nhận ngày 25/12

Khi MySQL phát triển chưa có xe mẫu, API chi tiết trả 404 dù health trả 200. Với DB thử đã nạp mẫu, trang đọc được xe. Trong `Purchase`, nút mua chỉ bật nếu mã, giá và tồn khớp dữ liệu mẫu React. Vì vậy SKU mới có thể hiện đúng thông tin nhưng chưa mua được. Chưa thấy lỗi chọn biến thể trong các ca đã chạy.

### Kế hoạch tại ngày 25/12

1. Dùng [hướng dẫn nạp mẫu](../../web/README.md#dữ-liệu-cho-trang-chi-tiết-sản-phẩm) trên DB phát triển. Ghép `FE-DH-2` với năm API quản trị mẫu sản phẩm trên nhánh BE `f5429a9` sau khi thống nhất phiên admin với Minh Huy. Không sửa tồn tại form giá.
2. Cùng Công Huy truyền `ma_bien_the` và số lượng thực sang giỏ hoặc mua ngay. Nhận khối đánh giá từ Châu. Thử lại T1 với SKU 101, 102, ID sai và một SKU chỉ có trong API.
3. Hoàn thiện biến thể, ảnh riêng và chung, kho và lịch sử giữ hoặc trả (`FE-DH-3–6`). Chụp T2–T4 sau khi mua và hủy trên hai tab, đối chiếu mã đơn và số tồn.

</details>

</details>

## Kết quả chịu trách nhiệm tại CNM

Trang chi tiết đổi cấu hình và ảnh, CRUD mẫu và SKU, thư viện ảnh, màn nhập hàng và bảng biến động theo SKU.

**Điều kiện nghiệm thu chung** — Ảnh thuộc đúng mẫu, mỗi phạm vi chỉ có một ảnh chính. Sổ tồn khớp tổng nhập, điều chỉnh, giữ và trả.

### Nhánh và commit của Trương Đức Huy trên CNM

Dùng `featurefe/duchuy-<chucnang>`. Giữ phần `featurefe/duchuy-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `bienthe`, `hinhanh`, `tonkho`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau duchuy quanlysanpham "Đọc và cập nhật sản phẩm quản trị qua API"
```

## Đầu vào và người cần phối hợp

NH giao phân loại và router. CH cung cấp hai nút thêm giỏ, mua ngay. NC cung cấp khối nhận xét. Giao thẻ, đường dẫn và lựa chọn SKU cho TK.

<a id="pham-vi"></a>

## Việc phải giao tại FE

Ngày cạnh mã là lịch gốc. Phần in đậm ghi [tiến độ ngày 01/01/2027](#hien-tai). Ô đánh dấu dành cho thành viên tự xác nhận sau khi có minh chứng.

- [x] **FE-DH-1 · 21–23/12** — **Chi tiết và phóng ảnh đã đạt trên ba kích thước.** Trang chi tiết theo slug, gallery có phóng ảnh, thông số, mô tả, hãng và xe liên quan. Định nghĩa trạng thái chọn SKU, ưu tiên ảnh riêng rồi ảnh chung.
- [ ] **FE-DH-2 · 24–25/12** — **Đã có quản trị sản phẩm và biến thể.** Admin quản lý mẫu và SKU. Form giá, màu, khung, bánh, trạng thái bán, cờ nổi bật, lọc và phân trang. Không cho thao tác form giá sửa trực tiếp số tồn.
- [ ] **FE-DH-3 · 26–28/12** — **Đã loại ảnh trùng và ảnh của màu khác, hỗ trợ 31 nhãn màu và nối quản trị ảnh.** Đổi tổ hợp tự cập nhật giá, ảnh, tồn, số lượng hợp lệ. Ẩn kích cỡ không áp dụng. Gắn đánh giá và hai nút CH. Làm admin tải nhiều ảnh, tiến trình lỗi, chọn ảnh chính, đổi thứ tự và xóa.
- [ ] **FE-DH-4 · 29/12** — **Còn thay dữ liệu mẫu của danh sách, nhập và điều chỉnh tồn.** Trang kho tìm SKU, lọc hết và tồn thấp, nhập/điều chỉnh có lý do, bảng lịch sử số trước, thay đổi, số sau và mã đơn.
- [ ] **FE-DH-5 · 30/12** — **Đã kiểm hủy trả tồn, còn kiểm hai người mua chiếc cuối trên giao diện.** Chạy mua và hủy trên hai tab cùng CH, tải lại tồn sau thay đổi. Ghi bằng chứng màn hình cho H03.
- [ ] **FE-DH-6 · 25–29/12** — **Cần đọc lịch sử thật theo mã biến thể và tải lại sau khi ghi.** Hiển thị tách biệt nhập, điều chỉnh thủ công và dòng giữ/trả từ đơn. Không thêm nút cho phép admin tự gửi lệnh giữ hoặc trả của đơn.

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

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [x] **FE-DH-T1** — Đổi 101 sang 102 đổi giá và tắt nút mua khi hết. Tổ hợp không có trong DB không được gửi.
- [ ] **FE-DH-T2** — Đổi ảnh chính riêng một màu không thay ảnh chung của mẫu. Hiện lỗi ảnh không hợp lệ.
- [ ] **FE-DH-T3** — Nhập và điều chỉnh có xác nhận. Số kho sau hủy chỉ tăng một lần.

- [ ] **FE-DH-T4** — Kiểm lại ảnh chung, ảnh SKU và lịch sử sau khi CH hủy đơn. Lưu ảnh màn kho có đúng mã đơn.

**Bằng chứng cần có** — Clip đổi SKU, form quản trị mẫu, bảng kho gắn mã đơn, trạng thái lỗi ảnh và ảnh trước/sau điều chỉnh.

**Phần đưa vào báo cáo chung** — Vẽ quan hệ mẫu, SKU, ảnh và sổ kho. Chứng minh giữ và trả SKU cuối bằng hai yêu cầu đồng thời. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Kết quả hiện tại** · [Kiểm tra chung ngày 01/01/2027](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và người duyệt xác nhận riêng.

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 01/01/2027 (UTC+7) | Kiểm tra chung · FE-DH · K06, A08, A09 | [Rà soát sau merge](#hien-tai) | `e0b9385` | `7abc19e` | Bộ ảnh và chấm màu đạt. Hai màn kho chỉ gọi lấy phiên. | Nối đủ A09-01 đến A09-08. |
| 31/12/2026 (UTC+7) | Kiểm tra chung · FE-DH | [Sau khi ghép PR #38](#kiem-tra-3112) | `91af4a5` | `a6e655f` | Đổi đúng ảnh chính cho hai màu trên DB thử. Phóng ảnh đạt 3 kích thước. | Bỏ ảnh lặp, bổ sung màu và nối ảnh, tồn, lịch sử với API. |
| 30/12/2026 (UTC+7) | Kiểm tra chung · FE-DH · K06, A07, A08, A09 | [Đối chiếu sau merge](#kiem-tra-3012) | `77d0f7e` | `4dd5d5a` | Zoom đạt tại 360, 768 và 1280 px. Kho hiển thị 7 dòng và 4 dòng lịch sử, API có 129 SKU trên dữ liệu thử. | Nối kho và quản trị ảnh rồi kiểm dữ liệu sau khi tải lại. |
| 25/12/2026 09:32 | FE-DH-1 · K06-01–11 và K06-13 | Chi tiết đọc API, gallery và chọn SKU | 81d3af7 + thay đổi DH cục bộ | b2c2a32 + thay đổi DH cục bộ | Chrome, xem dưới | Chờ ghép và duyệt, chưa tạo PR |
| 25/12/2026 · **Kiểm tra chung** | FE-DH-1, 3 · K06 | Ghép `c74e5e6` qua `11fc21a` | `7954182` | `7dcdc53` | 3/3 bài đạt, đã thử ảnh và hai biến thể với API | Nối quản trị, giỏ và đánh giá |
| 27/12/2026 · **Kiểm tra chung** | FE-DH-1, 2, 3, 4, 6 · K06, A06, H03 | Kiểm tra chi tiết, quản trị, giỏ và kho | `41d2179` | `14af319` gồm #14, #13 | Trang xe đạt ở 3 kích thước. Mẫu tạo qua API không hiện ở admin | Nối danh sách và form trước, phối hợp thử giỏ và kho |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-DH-1 đến FE-DH-6 · K06, A06, A07, A08, A09 | [FE #20 và Chrome trên MySQL thử](#sau-6-pr) | `c274890` | `d6ff801` | Đủ 5 API sản phẩm. Gợi ý thay đổi sau khi gõ. Trang biến thể chưa gọi API. | Sửa gợi ý, ghép biến thể, ảnh và kho. |
| 27/12/2026 21:50 | FE-DH-2 · A06-08 | [ProductEditor](../../web/src/features/admin/products/ProductEditor.tsx#L53) đọc `choices.data`, [productOptions](../../web/src/features/admin/products/productSupport.ts#L6) gộp theo mã với cache và mẫu đang sửa | `035a7f0` + sửa cục bộ | Đối chiếu `c64a506` | 85/85 test FE, lint và build đạt | Chờ API phân loại của Huỳnh để thử nhóm và hãng chưa có sản phẩm. |
| 27/12/2026 22:10 | FE-DH-2 · A06-08, A07-01–10 | Sửa gợi ý phân loại và nối 5 API biến thể | `06762ed`, `d2f3c2c` và phần CRUD cục bộ | `c64a506` trên Docker thử | [Nhật ký API](dh/a07-network.txt), 89/89 test FE | Chờ API phân loại của Huỳnh và review nhóm. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-DH-2, 3 · A06, A07, A08 | Đối chiếu bản ghép biến thể và gợi ý, kiểm chi tiết với bộ showroom trên máy chung. | [#22](https://github.com/ThoKhang/CNM/pull/22) · `cdebafb` | BE `7fc40ba` + dữ liệu 3D cục bộ | [Kịch bản biến thể](../../web/scripts/check-admin-variants.cjs) đạt. Còn thiếu gợi ý hãng chưa có xe và màn ảnh thật. | 29/12 ghép phân loại và ảnh. |
| 29/12/2026 · **Kiểm tra chung** | FE-DH-1 đến FE-DH-6 · rà soát | [Product.tsx](../../web/src/features/catalog/Product.tsx) · Chi tiết và thư viện ảnh đã tải được. Đổi màu còn dùng ảnh chung, quản trị ảnh và kho còn dùng mẫu. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#hien-tai) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Nối quản trị ảnh, sửa nguồn danh mục và thử lại màu sau khi có ảnh SKU. 30/12 · ảnh và kho |
| 29/12/2026 · **Rà soát sau BE #44** | FE-DH-1 đến FE-DH-6 | Chi tiết xe và quản trị SKU đã hoạt động. Cần sửa dữ liệu kiểm thử ảnh và nối quản trị ảnh, kho. | [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) | [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) | FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. [Chi tiết và cách kiểm](#hien-tai) | Đức Huy ghép API kho với giao diện, thử giành SKU cuối với Công Huy, kiểm danh mục với Huỳnh. |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| A09-01, A09-04 · 01/01/2027 | Mở kho và lịch sử trong Chrome | Đọc tồn và biến động từ API | Chỉ gọi `/me`, còn dữ liệu mẫu | Chưa tích hợp | [Kiểm tra chung](#hien-tai) |
| K06-01, K06-06 · 31/12/2026 | Đổi GDF2-A-M sang GDF2-B-M | Ảnh chính đúng màu, ảnh nhỏ không lặp | Ảnh chính đúng, bản đen lặp img1 | Đạt một phần | [Kết quả chung](#kiem-tra-3112) |
| FE-DH-T1 · 25/12 | Chrome, M → L, thử ID 999 | Đổi giá, khóa mua | 6.400.000đ còn 1 → 7.200.000đ hết, ID sai không có nút mua | Đạt tự kiểm | [M](dh/1280.jpg) · [L](dh/102.jpg) |
| FE-DH-T2 | — | — | — | Chưa chạy | — |
| FE-DH-T3 | — | — | — | Chưa chạy | — |
| FE-DH-T4 | — | — | — | Chưa chạy | — |
| FE-DH-T1 · kiểm tra lại · 25/12/2026 | Chrome mở xe mẫu đã nạp dữ liệu và chuyển M sang L | Cập nhật giá, tồn, khóa mua khi hết | M còn 1, L hết, giá đổi đúng | Đạt trên API thử | [Ảnh M](dh/1280.jpg) · [Ảnh L](dh/102.jpg) |
| FE-DH-2 · 27/12/2026 | Admin tạo mẫu bằng API rồi tải lại trang quản trị | Thấy đúng ID và tên mới | Không gọi API danh sách, không thấy mẫu | Chưa tích hợp | [Products](../../web/src/features/admin/Manage.tsx#L271) |
| FE-DH-2 · A06-08 · 27/12/2026 | Chromium 1280 × 720, mở thẳng trang thêm và đi từ danh sách, phản hồi mô phỏng theo 36 mẫu trong `catalog.php` | Đủ gợi ý trước khi nhập | Từ 0/0 và 4/3 lên 8 danh mục, 7 hãng ở cả hai luồng. Giữ dữ liệu đang nhập và lựa chọn khi sửa. | Đạt mô phỏng, chưa thử API trực tiếp trên DB 36 mẫu | [Kịch bản hồi quy](../../web/scripts/check-product-options.cjs) · [Test gộp theo mã](../../web/tests/adminProducts.test.mjs) |
| FE-DH-T1 · 27/12/2026 | Chạy `check-product.cjs` ở 360, 768, 1280 px | Chọn đúng ảnh, giá, trạng thái tồn | Các ca trong script đạt. Chưa kiểm hết chuyển phiên trong script | Đạt trong phạm vi script | [Kịch bản](../../web/scripts/check-product.cjs) |
| FE-DH-2 · sau 6 PR · 27/12/2026 | Mở form trực tiếp rồi từ danh sách, chờ tải, chưa nhập | 8 danh mục con, 7 hãng trên 36 mẫu | 0 và 0 hoặc 4 và 3, sau khi gõ mới đủ | Đã tái hiện | [Form thêm](../../web/src/features/admin/products/ProductEditor.tsx#L53) |
| FE-DH-2 · 27/12/2026 | Chromium, Laravel và MySQL thử, 36 mẫu | A06 hiện gợi ý ngay, A07 đọc và ghi đúng SKU | Hai lối vào đều có 8 danh mục con và 7 hãng. Biến thể trả 200, 201, 204, 409 và 422 đúng tình huống. | Đã tự kiểm cục bộ | [A06](dh/a06-options.txt) · [A07](dh/a07-network.txt) |
| FE-DH-2 · A06 · 28/12/2026 | Tạo hãng QA Brand 2812 chưa có xe, mở thẳng form thêm | Tìm được hãng mới | Có trong API hãng, không có trong bảy gợi ý của form | Lỗi tái hiện trên DB thử | [Nguồn gợi ý](../../web/src/features/admin/products/ProductEditor.tsx#L56) |
| FE-DH-T1 · showroom · 28/12/2026 | Mở Đi Học 01, chọn L và xem 3D | Hết hàng, khóa thêm giỏ, vẫn xem được mô hình | Đúng trên bộ 3D cục bộ. Xác định bằng SKU thay vì ID 101, 102 | Đạt phần đã thử | [Chi tiết xe](../../web/src/features/catalog/Product.tsx) |
| Ảnh trang khách · 29/12 | Mở các sản phẩm sau khi nạp liên kết | Có ảnh bìa | 41 sản phẩm có bìa, 184 ảnh giải mã được | **Đạt trên DB thử** | [Product.tsx](../../web/src/features/catalog/Product.tsx) · [Mốc kiểm tra](#hien-tai) |
| Đổi màu · 29/12 | Chọn GCT3-A-S rồi GCT3-B-M | Mã, giá và ảnh đúng biến thể | Mã và giá đổi, ảnh vẫn là img1.jpg | **Thiếu dữ liệu SKU** | [productSelection.ts](../../web/src/features/catalog/productSelection.ts) · [Mốc kiểm tra](#hien-tai) |
| Quản trị · 29/12 | Đối chiếu nguồn dữ liệu ở Manage.tsx | Đọc ghi qua API | Hai màn hình đang dùng dữ liệu mẫu | **Chưa nối** | [Manage.tsx](../../web/src/features/admin/Manage.tsx) · [Mốc kiểm tra](#hien-tai) |

### FE-DH-2 · Kiểm tra lại sau PR #20 · 27/12/2026

Dùng Chromium với Laravel ở cổng 18086 và MySQL 8.4 tạm, nạp 36 mẫu bằng `ShopCatalogSeeder`. Các mã dưới đây thuộc lần chạy trên DB thử. Nhật ký chỉ lưu đường dẫn, trạng thái HTTP và dữ liệu sản phẩm thử.

- **A06-08.** Form chỉ theo dõi `isError` và đọc cache, nên khi truy vấn thành công nó không cập nhật gợi ý đến lúc gõ. [Form](../../web/src/features/admin/products/ProductEditor.tsx) nay đọc `choices.data`, gộp theo mã với cache và lựa chọn hiện tại. Mở thẳng từng thấy 0 danh mục và 0 hãng, đi từ danh sách từng thấy 4 và 3. [Cả hai lần kiểm tra thật](dh/a06-options.txt) đều có 8 và 7 trước khi nhập. Vẫn cần API phân loại của Huỳnh cho danh mục và hãng chưa có sản phẩm.
- **A07-01–10.** Route cũ dùng dữ liệu mẫu. [Trang biến thể](../../web/src/features/admin/products/Variants.tsx) nhận mã sản phẩm từ A06, đổi slug khớp chính xác thành ID và cho chọn lại nếu thiếu mã. Với Giant Contend 3, `xe=12` tải 4 SKU. [Form](../../web/src/features/admin/products/VariantEditor.tsx) dùng chung lớp truy vấn cho hai GET danh sách và chi tiết, POST, PATCH và DELETE. Không có ô ghi tồn kho.
- **Sau khi tải lại.** [Nhật ký API](dh/a07-network.txt) ghi nhận SKU `DH-TEST-167506` (ID 231) được tạo một lần khi bấm lưu liên tiếp. Sửa giá từ 15.100.000 lên 16.400.000 đồng, màu xanh lá và khung XL. Tắt rồi bật bán, SKU khác vẫn đang bán. Xóa nhận 204, tải lại không còn dòng. ID 232 nhận giá 0 và hai kích thước không áp dụng, sau đó đổi SKU và bánh 29 rồi xóa.
- **Lỗi nghiệp vụ.** Trùng SKU, trùng tổ hợp lúc thêm và chỉ sửa màu đều trả 422 tại trường tương ứng. Xóa `GCT3-A-M` (ID 104, tồn 1) nhận 409, vẫn đang bán trước khi xác nhận ngừng bán riêng. Mở bán lại, tồn vẫn là 1. Trường hợp có đơn, giỏ, ảnh hoặc lịch sử kho đã kiểm tra bằng PHPUnit, giao diện dùng phản hồi mô phỏng cho lỗi có liên kết.
- **Hồi quy.** A06 thêm, sửa, xóa, lọc, phân trang. K06 mở chi tiết Giant Contend 3. Kiểm tra mở màn hình ảnh và kho hiện có. Frontend 89/89, lint và build đạt. Laravel `AdminProductVariantTest` 60/60, 718 phép kiểm tra. [Kịch bản A07 mô phỏng](../../web/scripts/check-admin-variants.cjs) kiểm tra thêm lỗi mạng, sai sản phẩm cha và đổi sản phẩm khi đang tải.

Minh chứng Chromium · [Danh sách 1440 px](dh/a07-1440.jpg) · [Chặn xóa 1440 px](dh/a07-blocked-1440.jpg) · [Chi tiết 1280 px](dh/a07-detail-1280.jpg) · [Trùng tổ hợp 1280 px](dh/a07-conflict-1280.jpg) · [Danh sách 390 px](dh/a07-390.jpg) · [Form 390 px](dh/a07-edit-390.jpg)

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
