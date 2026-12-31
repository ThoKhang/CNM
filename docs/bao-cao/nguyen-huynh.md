# FE-NH · Nguyễn Huỳnh

**Khung React, trang chủ, bộ lọc, danh mục, hãng và dashboard**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Nguyễn Huỳnh](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/nguyen-huynh.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | **[Rà soát 01/01/2027](#hien-tai)** · Đã sửa lỗi ngày trên dashboard. Kiểm số liệu thu, hoàn và bộ lọc khi thao tác nhanh. |
| Người duyệt đề xuất | Trương Đức Huy (DH) |
| Tên dùng trên nhánh | `nguyenhuynh` |
| Nhánh FE mẫu | `featurefe/nguyenhuynh-timkiem` |
| Commit và tiêu đề PR mẫu | `featurefe/nguyenhuynh-timkiem: Giữ bộ lọc xe khi chuyển trang` |
| Giờ dự kiến | 22 giờ FE ở mức cơ sở, tổng hai repo 44–58 giờ |
| Phối hợp trong buổi tới | Quốc đối chiếu thu và hoàn, Công Huy xác nhận ngày giao, Đức Huy và Khang đối chiếu SKU. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="hien-tai"></a>

## Việc cần làm sau khi ghép develop · 01/01/2027

[FE e0b9385](https://github.com/ThoKhang/CNM/commit/e0b93853d9c9f4d801f4c1e334b291a5affc5b61) · [BE 7abc19e](https://github.com/ThoKhang/CNM-be/commit/7abc19e7396639df264a9ea04dc8730cc0477de1) · [Sáu mã việc FE](#pham-vi) · [Nhật ký và minh chứng](#bao-cao)

**Ước tính chung hai repo · 50/50 mục có luồng chính · 100%.** A02-12 đã được sửa. Còn kiểm tra tích hợp và đối chiếu số liệu trước khi duyệt. Mỗi mục hoàn thành một phần được tính 0,5 điểm. Mức này phản ánh tiến độ kỹ thuật. Nhóm vẫn cần nghiệm thu trên bản demo.

### Đã hoàn thành và kiểm tra

FE #44 đã sửa A02-12 ở [AdminDashboard](../../web/src/features/admin/AdminDashboard.tsx). Chọn 01/01/2025 đến 02/01/2026 nhận 422 và ô “Đến ngày” có `aria-invalid=true`. Sửa ngày cuối thành 01/01/2026 nhận 200 và bỏ trạng thái lỗi. Trang chủ, tìm kiếm, lọc, quản trị danh mục, hãng và dashboard đã có luồng chính.

Bản FE đã ghép đạt 214/214 kiểm thử Node, lint và build. Kết quả trình duyệt được ghi riêng.

### Lỗi hiện tại và việc chưa hoàn thành

**Chưa thấy lỗi mới chặn chức năng.** Cần đối chiếu số liệu khi giao dịch khác kỳ, thử đổi bộ lọc liên tục và kiểm giao diện nhỏ. Không mở lại việc sửa thông báo A02-12 nếu ca 366 và 367 ngày vẫn đạt.

### Thứ tự xử lý đề xuất

1. **FE-NH-5 · 01–02/01.** Chọn hai ngày A và B có giao dịch thu ở A, hoàn ở B. Lần lượt xem A, B và cả kỳ. So các ô tổng, từng điểm biểu đồ với `/api/v1/admin/dashboard` và trang thanh toán. Khi sai, giữ nguyên tham số ngày, so dữ liệu JSON với số đã định dạng trước khi đổi công thức.
2. **FE-NH-2, 3 và 6.** Trong [Storefront](../../web/src/features/catalog/Storefront.tsx), thử tìm mã đầy đủ và tiền tố, chọn màu, cỡ, đổi trang rồi Back. So SKU và ảnh trên thẻ với trang chi tiết. Giả lập mạng chậm, đổi lọc hai lần. Nếu dữ liệu cũ ghi đè, kiểm khóa truy vấn có đủ tham số, đặt lại trang khi đổi điều kiện và loại phản hồi cũ.
3. **FE-NH-1 và 4 · 03–04/01.** Dùng bàn phím ở 375 và 1440 px. Kiểm trang chủ, danh mục xe, bộ lọc, chat nổi, danh mục và hãng vừa đổi trạng thái. Kiểm cả màn hình chưa có kết quả và thử lại khi lỗi mạng.

### Cách kiểm lại và điều kiện bàn giao

Từ `CNM/web`, dùng các lệnh dưới đây sau khi cài gói phụ thuộc.

```powershell
node --test tests/catalog.test.mjs tests/catalog-api.test.mjs tests/storefront.test.mjs
npm run lint
npm run build
```

Ghi hai ảnh ô ngày ở biên 366 và 367 ngày, ba bộ tổng A, B, A+B và một ví dụ SKU sau khi Back. Nếu chỉ sai sau khi điều hướng, ghi chuỗi thao tác và URL đầy đủ.

Trước 05/01, bổ sung vào [nhật ký](#bao-cao) mã việc, SHA hai repo, kết quả thực tế, bằng chứng đã che dữ liệu và việc còn vướng. Khi duyệt ngày 06/01, chạy lại ca trọng tâm trên bản dự kiến chốt 07/01. Đề xuất dành 08–10/01 cho diễn tập và kiểm tra lại lỗi phát sinh.

---

> **Lịch sử đến 31/12/2026.** Các phần bên dưới ghi nhận từng phiên bản cũ. Dùng [việc sau merge ngày 01/01](#hien-tai) để chọn việc tiếp theo hoặc mở [bảng phân công đã cập nhật](#pham-vi).

<a id="kiem-tra-3112"></a>

## Hoàn thiện bộ lọc ngày của dashboard · 31/12/2026

**Kiểm tra chung trên develop** · [FE 91af4a5](https://github.com/ThoKhang/CNM/commit/91af4a59e3d78cc9103d9beb3c3479f73478a52c) · [BE a6e655f](https://github.com/ThoKhang/CNM-be/commit/a6e655f085c46e37d5db46f7a15f3978d36444bd) · [Sáu mã việc FE](#pham-vi) · [Nhật ký](#bao-cao)

**Ước tính chung FE và BE · 99,0%**. Trong 50 yêu cầu có 49 mục đã có luồng chính, 1 mục một phần và 0 mục chưa tích hợp. Mỗi mục một phần tính 0,5 điểm. Đây là kết quả rà soát kỹ thuật, chưa thay thế nghiệm thu.

**Còn một phần** · A02-12.

### Đã hoàn thành và kiểm chứng

- [x] Trang chủ, danh sách xe, danh mục, thương hiệu và dashboard đã gọi API. Các trang quản trị danh mục, hãng và tổng quan trả 200 trên Chrome.
- [x] A02-01 và A02-10 đã có căn cứ đối chiếu thu và hoàn khác kỳ. API nhận 366 ngày, từ chối 367 ngày theo quy tắc.

### Lỗi và việc chưa hoàn thành

[AdminDashboard.tsx](../../web/src/features/admin/AdminDashboard.tsx#L69) đặt cảnh báo dưới cả biểu mẫu. Người dùng khó biết cần sửa ngày nào. Chưa phát hiện lỗi chặn mua xe ở phần này.

### Các bước xử lý

1. **FE-NH-5.** Từ 01/01/2025 đến 01/01/2026, bấm Áp dụng và lưu tổng cùng biểu đồ. Đổi ngày cuối sang 02/01/2026 để tạo 422. Gắn thông báo khoảng quá dài vào ô Đến ngày, liên kết bằng `aria-describedby` và đặt `aria-invalid` khi sai.

2. Giữ hai giá trị đã nhập. Khi sửa kỳ, xóa thông báo liên quan và thử gửi lại. Giữ lỗi mạng hoặc lỗi toàn trang ngoài trường ngày. Kiểm phản hồi cũ không thay kết quả kỳ mới.

3. **FE-NH-3, 4 và 6.** Tìm `DH01-DEN-` và `DH01-DEN-M-275`, đối chiếu SKU với Khang. Chọn màu và cỡ, đổi nhanh rồi bấm Back. So ảnh trên thẻ với cấu hình chi tiết và kiểm nút chat không che bộ lọc khi thu nhỏ.

### Kiểm tra lại và báo cáo

Thử ở 375 và 1440 px bằng bàn phím. Khoảng hợp lệ tải đúng dữ liệu, khoảng 367 ngày chỉ rõ cách sửa. Ghi ảnh trước và sau khi sửa cùng tham số ngày.

Tại `CNM/web`, chạy các lệnh sau.

```powershell
node --test tests/catalog.test.mjs tests/catalog-api.test.mjs tests/storefront.test.mjs
```

Ghi thêm vào [nhật ký](#bao-cao) mã việc, PR hoặc SHA hai repo, dữ liệu thử, kết quả mong đợi và thực tế, minh chứng đã che thông tin riêng và phần còn vướng. Chỉ tự xác nhận các ca đã chạy.

---

<a id="kiem-tra-3012"></a>

## Lịch sử rà soát develop · 30/12/2026

> Các số liệu và ô việc dưới đây thuộc lần kiểm tra trước. Dùng [kết quả sau khi ghép PR #38](#hien-tai) để xác định việc cần làm tiếp.

**Bản đã kiểm tra** · [FE 77d0f7e](https://github.com/ThoKhang/CNM/commit/77d0f7e91b0fcb96ca27398dfc5bda34e287bf02) · [BE 4dd5d5a](https://github.com/ThoKhang/CNM-be/commit/4dd5d5ab4edd21fd49f76081e5abbb1ff9d9d828) · [Phạm vi](#pham-vi) · [Ghi kết quả](#bao-cao)

**Kết quả đã ghi nhận** · Trang chủ, danh sách, lọc xe và dashboard đã dùng API. [BE #48](https://github.com/ThoKhang/CNM-be/pull/48) lưu bằng chứng 13 tiêu chí thống kê trên bộ dữ liệu thử trước đợt ghép. Cần đối chiếu lại với giao dịch của Quốc.

**Tiến độ chung của Nguyễn Huỳnh ở hai repo** · 47/50 mục có luồng chính, 3 mục làm một phần, 0 mục thiếu tích hợp. Ước tính **97,0%** khi mỗi mục một phần tính 0,5 điểm. Đây là số liệu rà soát kỹ thuật, chưa có xác nhận nghiệm thu.

- Đang làm hoặc còn phải kiểm chứng · A02-01, A02-10, A02-12.

### 1. Xác nhận ba tiêu chí còn mở · A02-01, A02-10, A02-12

- [ ] Dùng [biên bản bàn giao của Huỳnh](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/nh/ban-giao-30-12.md) làm mốc. PR BE #48 bổ sung minh chứng của phiên bản trước. Chạy lại trên phiên bản hiện tại, ghi cả khoảng ngày và bộ dữ liệu.
- [ ] Trong [AdminDashboard](../../web/src/features/admin/AdminDashboard.tsx#L52), chọn khoảng 366 ngày gồm hai đầu, sau đó tăng thêm một ngày. Kỳ đầu cần trả 200. Kỳ 367 ngày trả 422 cho `den_ngay`. Hiện thông báo ở dưới cả biểu mẫu. Đây là điểm cần thống nhất về cách hiển thị. Nếu nhóm chọn hiển thị sát trường, đọc `error.errors.den_ngay` và gắn mô tả lỗi với ô “Đến ngày”. Giữ cảnh báo chung cho lỗi mạng.
- [ ] Sửa ngày về hợp lệ rồi gửi lại. Kiểm hết cảnh báo, không còn biểu đồ kỳ cũ gắn với ngày mới. Thử ở 390 và 1280 px. Dùng mẫu thu 1.500.000 ₫ ngày 28/12 và hoàn 200.000 ₫ ngày 29/12. Kiểm riêng từng ngày lần lượt 1.500.000 ₫ và −200.000 ₫, tổng hai ngày 1.300.000 ₫. Cùng Quốc đối chiếu một ca khác bằng giao dịch Sandbox khi có.

### 2. Kiểm lại trang chủ và danh mục sau khi đổi bộ mẫu · K04, K05

- [ ] Tại [Storefront](../../web/src/features/catalog/Storefront.tsx) và [useCatalog](../../web/src/features/catalog/useCatalog.ts), chọn lọc 27,5″ khi đang ở trang 2. URL và truy vấn cần dùng `27.5`, giữ điều kiện còn hàng và về trang đầu. Đổi nhanh hãng, màu, khung và giá. Làm chậm yêu cầu đầu, mở chi tiết rồi Back. Kết quả cuối phải khớp bộ lọc và URL.
- [ ] Tìm `DH01-DEN-` trên danh sách và chat. Danh sách đã trả Đi Học 01. Gửi Khang tập SKU đúng và trường hợp hết hàng để kiểm tra nhánh hiểu tiền tố bên chatbot.
- [ ] Cùng Đức Huy kiểm [thẻ xe](../../web/src/features/catalog/CatalogCard.tsx) khi tắt SKU rẻ nhất. So giá, ảnh và liên kết biến thể. Tại [trang chủ](../../web/src/features/catalog/Home.tsx), kiểm thứ tự bán chạy theo số xe đã giao và thử mở widget chat trên màn nhỏ.

### Kiểm tra và bàn giao FE-NH

Chạy trong [CNM/web](../../web/README.md) sau khi cài phụ thuộc.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Bổ sung ca lọc vào [catalog.test.mjs](../../web/tests/catalog.test.mjs) và [catalog-api.test.mjs](../../web/tests/catalog-api.test.mjs) nếu phát hiện sai khác. Ghi ảnh hai kích thước, URL, phản hồi lọc và đối chiếu từng cột với số liệu API.

Ghi thêm một dòng vào [nhật ký](#bao-cao) với mã yêu cầu, PR hoặc SHA hai repo, ca đạt và ca còn lỗi. Che dữ liệu cá nhân, khóa và thông tin phiên. Theo B05, nếu có thêm thư viện hoặc tài sản, ghi nguồn và cập nhật hướng dẫn cài đặt trong PR.

---

> **Lịch sử trước lần kiểm tra này** · Các ghi chú dưới đây phản ánh phiên bản tại thời điểm ghi. Dùng [kết quả mới nhất](#hien-tai) để xác định thứ tự xử lý.

<a id="ra-soat-2912"></a>

## Sau khi ghép BE #44 · 29/12/2026

**Bản develop** · FE [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) · BE [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) · [Sáu mã việc](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Nhật ký](#bao-cao)

| Đã xong chức năng chính | Còn một phần hoặc chờ kiểm chứng | Chưa có bản tích hợp hoặc bằng chứng |
|---|---|---|
| `FE-NH-1`, `FE-NH-2`, `FE-NH-3`, `FE-NH-4` | `FE-NH-5`, `FE-NH-6` | — |

**Đã làm và kiểm chứng.** Đã có khung React, điều hướng, danh mục, thương hiệu, tìm kiếm, các nhóm xe trang chủ và tổng quan quản trị. Lần thử Chrome đọc thành công `/home`, `/admin/categories`, `/admin/brands` và `/admin/dashboard`. #33 đã điều chỉnh nhóm hiển thị trên trang chủ.

**Lỗi và phần chưa hoàn thành.** Chưa tái hiện lỗi mới trong luồng đọc đã thử. Chưa đủ bằng chứng cho thao tác đổi bộ lọc liên tục khi mạng chậm và các chỉ số đúng ở ranh giới ngày. Xem đây là ca cần kiểm, không ghi thành lỗi đã xác nhận.

### Việc cần làm tiếp

1. **30/12 · Lọc.** Mở [useCatalog.ts](../../web/src/features/catalog/useCatalog.ts) và [catalogApi.ts](../../web/src/features/catalog/catalogApi.ts). Làm chậm truy vấn đầu, đổi hãng, màu, cỡ, giá liên tiếp rồi bấm Back. Đối chiếu URL, trang hiện tại, giá và SKU. Tạo ca màu đen chỉ ở M, màu trắng chỉ ở L. Lọc đen và L phải rỗng.
2. Nếu danh sách cũ ghi đè, đưa đủ điều kiện và trang vào khóa truy vấn, truyền tín hiệu hủy đến HTTP và bỏ kết quả cũ. Đợi khoảng 250 ms khi gõ, đưa phân trang về đầu lúc đổi điều kiện. Kiểm màn hình rỗng và tải lại sau lỗi.
3. **31/12 · Trang chủ.** Đối chiếu [Home.tsx](../../web/src/features/catalog/Home.tsx) với dữ liệu mới, nổi bật, bán chạy và hãng. Kiểm liên kết đến đúng slug và biến thể đang bán ở màn hình nhỏ.
4. **Đến 02/01 · Dashboard.** Dùng [AdminDashboard.tsx](../../web/src/features/admin/AdminDashboard.tsx), lập bảng 13 dòng A02 theo giờ Việt Nam. Thử kỳ không có đơn, thu trước nửa đêm và hoàn hôm sau. Nếu sai ngày, so tham số lọc và dữ liệu API trước khi sửa cách định dạng.

### Kiểm tra trước khi báo hoàn thành

FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. Chạy từ `CNM/web` sau khi cài thư viện.

```powershell
node --test tests/catalog-api.test.mjs tests/catalog.test.mjs tests/storefront.test.mjs
```

**Điều kiện đạt.** Lưu bộ lọc, thứ tự phản hồi, URL sau Back và mã SKU khớp. Bảng A02 cần giá trị mong đợi, API và UI cùng kỳ, đánh dấu riêng dòng chưa kiểm.

Ghi kết quả thực tế vào [nhật ký](#bao-cao) kèm hai mã commit và bằng chứng đã che dữ liệu. Gửi bản thảo cho Châu ngày 31/12, hoàn tất tự kiểm trước 05/01/2027, duyệt chéo 06/01 và chốt nội bộ 07/01.

> **Lịch sử trước BE #44.** Các nhận xét và việc dự kiến trong những lần rà soát bên dưới phản ánh phiên bản khi đó. Dùng [mục hiện tại](#hien-tai) và [sáu mã việc đã cập nhật](#pham-vi) để giao việc tiếp.

## Lịch sử rà soát ngày 29/12/2026 trước BE #44

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

**Việc dự kiến ở mốc cũ** · Giữ kiểm thử hồi quy bộ lọc, hoàn tất đối soát 13 chỉ số với Quốc. **Mốc phối hợp dự kiến** · 30/12 · lọc, 31/12 · số liệu.

| Phần rà soát | Kết quả |
| --- | --- |
| Đã thực hiện và kiểm tra | Trang chủ có bốn nhóm xe, tách xe mới và nổi bật. Đã sửa lỗi xuống dòng từng ký tự ở bộ lọc. Trên Chrome 390 và 1280 px, chọn Xanh dương, M và 700C trả đúng GCT3-B-M và GES3-B-M. |
| Lỗi hoặc phần chưa đủ bằng chứng | Đã đóng lỗi hiển thị nhóm phụ kiện và nhãn lọc. Hai SKU đúng vẫn có thể dùng cùng ảnh bìa vì thiếu ảnh gắn biến thể. Chưa đủ đơn đã giao và đã hoàn để kết luận cả 13 chỉ số A02. |
| Phiên bản kiểm tra | FE [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) · BE [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac). PR trong đợt này [#26](https://github.com/ThoKhang/CNM/pull/26). |

### Hướng dẫn sửa và kiểm tra lại

[Home.tsx](../../web/src/features/catalog/Home.tsx) · [Storefront.tsx](../../web/src/features/catalog/Storefront.tsx) · [catalog.css](../../web/src/features/catalog/catalog.css) · [useCatalog.ts](../../web/src/features/catalog/useCatalog.ts) · [catalogApi.ts](../../web/src/features/catalog/catalogApi.ts) · [AdminDashboard.tsx](../../web/src/features/admin/AdminDashboard.tsx)

1. Giữ bốn nhóm đường trường, địa hình, đường phố và gravel theo dữ liệu /home. Kiểm tra khi một nhóm rỗng, tiêu đề dài và ảnh thiếu. So mã sản phẩm giữa khối mới và nổi bật.
2. Mở trang xe ở 390 và 1280 px. Chọn cùng lúc ba điều kiện trên, đổi sang 27,5″ và xem Network gửi `27.5`. Bỏ từng điều kiện, quay lại bằng Back và so URL, nhãn đã chọn cùng kết quả.
3. Thử gõ nhanh từ khóa có và không dấu khi làm chậm mạng. Bỏ phản hồi của truy vấn cũ nếu đến sau truy vấn mới, đặt lại trang khi đổi điều kiện. Bổ sung ca hồi quy vào catalog-api.test.mjs và storefront.test.mjs.
4. Với AdminDashboard, nhập hai mốc ngày, hiển thị lỗi 422 tại ô tương ứng. Nhờ Quốc chuẩn bị đơn đã thu, đã giao và hoàn ở hai ngày khác nhau. So từng thẻ với API và sổ đối soát.

**Điều kiện bàn giao** · Lưu ảnh bộ lọc ở hai chiều rộng, URL sau khi tải lại và cặp giá trị UI/API cho từng chỉ số. Xác nhận không tràn ngang khi bật giao diện tối.

**Kiểm tra chung ngày 29/12** · Lint không có cảnh báo, 139/139 test đạt và build thành công. Đường dẫn API nghiệp vụ dùng tiền tố `/api/v1`.

**Phạm vi [nhật ký](#bao-cao)** · Các ca tích hợp tài khoản, đơn, thư và chat ghi theo lượt sau 9 PR (`aa4b193` và `bc2e99c`). Lượt sau hai bản sửa kiểm tra lại trang chủ, bộ lọc, ảnh và bộ test tự động. Các bước còn thiếu ở trên là hướng dẫn cho lần chạy tiếp theo.

<a id="moc-2812"></a>

<details>
<summary>Lịch sử ngày 28/12 · dùng để so sánh với kết quả mới</summary>

## Cập nhật ngày 28/12/2026

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao)

**Đã kiểm chứng.** [Danh sách xe](../../web/src/features/catalog/Storefront.tsx), [phân loại](../../web/src/features/admin/Taxonomy.tsx) và [dashboard](../../web/src/features/admin/AdminDashboard.tsx) đã đọc Laravel qua FE #23. [Tìm kiếm](../../web/src/features/catalog/useCatalog.ts) đợi 250 ms và chuyển tín hiệu hủy cho HTTP. Năm xe 3D đã mở đúng nhờ bộ dữ liệu và bản sửa điều hướng của Khang trên máy chung.

**K04 còn dùng dữ liệu tĩnh.** [Home](../../web/src/features/catalog/Home.tsx) vẫn chọn banner và xe từ mẫu. Khi quản trị đổi cờ nổi bật hoặc ẩn xe, trang chủ chưa phản ánh. `GET /api/v1/home` trả 404. Năm URL chi tiết hiện đều 200. Lỗi build ở `Manage.tsx` đã sửa trên máy chung, cần lấy bản sửa khi ghép.

### Thứ tự xử lý đề xuất

1. **28–29/12 · FE-NH-4.** Chốt phản hồi K04 với BE. Thay danh sách mẫu bằng truy vấn trang chủ, dựng riêng các khối banner, hãng, danh mục, xe mới, nổi bật và bán chạy. Dùng slug API cho chi tiết, chỉ mở 3D khi có mô hình tương ứng. Hiện trạng thái tải, rỗng, lỗi và thử lại. Bật hoặc tắt một xe thử rồi tải lại để kiểm.
2. **29/12 · FE-NH-1, 2.** Sau khi sửa danh mục, hãng, logo hoặc trạng thái, làm mới dữ liệu quản trị, bộ lọc, trang chủ và form của Đức Huy. Tạo hãng chưa có xe, mở thẳng form thêm xe, kiểm tra có tên hãng mà không cần tải trước danh sách sản phẩm.
3. **29–30/12 · FE-NH-3, 6.** T1, T2, T4 kiểm đường dẫn khi quay lại, lọc khung và giá trên cùng SKU, gõ nhanh hai từ và cố ý cho phản hồi đầu về sau. Chỉ giữ kết quả và phân trang của bộ lọc cuối. Gửi URL cùng tập SKU cho Khang.
4. **Trước 02/01 · FE-NH-5.** T3 đối chiếu dashboard theo giờ Việt Nam cho kỳ rỗng, một đơn nhiều dòng, nhiều lần thử thu và hoàn khác ngày. So với Quốc và chụp kết quả từng kỳ.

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
| `FE-NH-1` · Khung React | **Đã làm** | Có khung React, định tuyến trang khách và quản trị, menu, bộ gọi API dùng chung và kiểm thử HTTP. |
| `FE-NH-2` · Quản trị phân loại | **Mẫu** | Có màn quản trị danh mục và hãng. Thêm, sửa, ẩn và xóa chưa ghi qua Laravel. |
| `FE-NH-3` · Tìm kiếm | **Mẫu** | Có tìm kiếm, bộ lọc, sắp xếp và lưu lựa chọn trên URL. Kết quả lấy từ danh sách mẫu. |
| `FE-NH-4` · Trang chủ | **Mẫu** | Đã có bố cục trang chủ, nhóm xe và thẻ sản phẩm. Các liên kết mẫu đang dẫn đến slug không có trong MySQL. |
| `FE-NH-5` · Thống kê | **Mẫu** | Có thẻ thống kê và biểu đồ quản trị. Chưa lấy số liệu theo ngày từ hệ thống. |
| `FE-NH-6` · Bộ lọc và URL | **Một phần** | Có thể giữ bộ lọc trên URL. Chưa kiểm tra phản hồi về sai thứ tự khi người dùng gõ nhanh. |

### Lỗi và phần còn vướng

**Đã tái hiện với dữ liệu 36 sản phẩm.** [Trang chủ](../../web/src/features/catalog/Home.tsx#L6) và [danh sách](../../web/src/features/catalog/Storefront.tsx#L7) lấy thẻ từ [sample.ts](../../web/src/features/catalog/sample.ts#L115). Gọi `GET /api/v1/products/{slug}` với `xe-mau-di-hoc-01`, `ridge-x3`, `aero-r1`, `terra-g2`, `city-s1` và `mu-v1` đều nhận 404. Với `giant-contend-3` nhận 200. Bản xem trước trên trang chi tiết có thể che việc không đọc được giá và tồn thật.

**Phần chờ BE.** Bộ lọc đang chạy trong trình duyệt. Kết quả [kiểm thử bộ lọc](../../web/tests/shopping.test.mjs) hiện có chưa chứng minh danh sách, phân trang hoặc thống kê khớp MySQL trên bản develop này.

### Việc cần làm tiếp và cách kiểm tra

1. `FE-NH-3`, `FE-NH-4` · Thay dữ liệu mẫu bằng `/home` và `/products`, lấy danh mục và hãng từ API. Dùng slug và SKU trả về, xử lý đang tải, lỗi và danh sách trống. Chọn một xe và một phụ kiện từ cả hai màn hình, mở chi tiết và thêm đúng biến thể vào giỏ.
2. `FE-NH-3`, `FE-NH-6` · Lưu lọc, thứ tự và trang trên URL. Đổi điều kiện về trang 1, đợi khoảng 250 ms sau lần gõ cuối, bỏ phản hồi cũ. Chạy T1, T2, T4 với lần trả đầu chậm, quay lại từ chi tiết vẫn thấy đúng dữ liệu.
3. `FE-NH-2` · Ghép thêm, sửa, ẩn, xóa danh mục và thương hiệu, tải logo. Thử xóa hãng đang được tham chiếu và ẩn danh mục cha. Đối chiếu cửa hàng và lựa chọn trong form của Đức Huy sau khi tải lại.
4. `FE-NH-1`, `FE-NH-5` · Dùng bộ gọi HTTP chung kết nối dashboard. Chạy T3 với kỳ trống và một đơn nhiều dòng có ngày thu khác ngày hoàn. So thẻ, biểu đồ và số đơn với số liệu Quốc bàn giao.

Sau khi làm xong, ghi kết quả thực tế vào [báo cáo cá nhân](#bao-cao) theo đúng mã việc và ca đã chạy. Đính kèm ảnh giao diện, yêu cầu API và kích thước màn hình. Ghi rõ phần còn chờ và che thông tin riêng.

</details>

<a id="sau-pr-18"></a>

<details>
<summary>Lịch sử kiểm tra từ 25/12 đến trước đợt ghép 6 PR · Xem để đối chiếu</summary>

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [kết quả mới nhất](#hien-tai) để chọn việc tiếp theo.

## Phân công tại thời điểm 27/12/2026 · FE `0509d6d`

**FE-NH-5 · Dashboard.** Trên [Dashboard](../../web/src/features/admin/AdminDashboard.tsx), dùng cùng khoảng ngày và cùng tài khoản quản trị trước và sau khi Quốc phát lại thông báo. So số đơn, số tiền thu và hoàn với kết quả BE. Tải lại và đổi bộ lọc rồi quay về cùng kỳ. Số lần gửi email không làm thay đổi các chỉ số này.

Nếu dữ liệu vẫn từ mẫu, ghi rõ chưa xác nhận truy vấn thật và tiếp tục việc nối API danh sách, lọc SKU. Gửi Khang bằng chứng chạy lint, test và build từ bản FE sạch.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#nh)

### Phần đã làm và kết quả kiểm thử

Trên khung React dùng chung, Huỳnh đã bổ sung hướng dẫn thêm đường dẫn và ghi kết quả thử API (`0efff04`, `742a6a3`). `/kiem-tra` gọi Laravel thành công. [3 bài tìm kiếm](../../web/tests/catalog.test.mjs) và 3 bài lọc, sắp xếp SKU trong [shopping.test.mjs](../../web/tests/shopping.test.mjs) đạt với dữ liệu mẫu.

### Lỗi và giới hạn hiện tại

Tìm kiếm và lọc trên [danh sách xe](../../web/src/features/catalog/Storefront.tsx) đang xử lý mảng cục bộ. `GET /api/v1/products`, `GET /api/v1/categories` và `GET /api/v1/brands` ở BE trả 404. Chưa kiểm được phân trang và phản hồi đến sai thứ tự với máy chủ. Chưa thấy lỗi trong các bài lọc đã chạy.

### Việc còn lại theo thứ tự ưu tiên

1. Ưu tiên `FE-NH-3, 6` cùng `BE-NH-3, 6`. Đưa bộ lọc và trang lên URL, đặt lại trang 1 khi thay tiêu chí, hủy yêu cầu cũ. Chuyển đúng slug và mã biến thể cho Đức Huy. Giao quy ước lọc cho Khang.
2. Thử T1, T2 và T4. Lọc khung M với giá chỉ có ở L phải rỗng. Gõ hai từ khóa, cho lần đầu trả chậm và xác nhận kết quả cuối khớp URL cả sau khi bấm Quay lại.
3. Hoàn thành quản trị danh mục và hãng, trang chủ và thống kê (`FE-NH-2, 4, 5`). Dùng số liệu đơn, thu và hoàn của Công Huy và Quốc để kiểm T3, kể cả kỳ trống.

</details>

## Kết quả chịu trách nhiệm tại CNM

Đồng bộ bộ lọc với URL, hủy yêu cầu tìm cũ, phân trang ổn định, dashboard tự cập nhật theo kỳ và xử lý dữ liệu trả về sai thứ tự.

**Điều kiện nghiệm thu chung** — Bộ lọc cùng điều kiện trả cùng tập ứng viên ở API và chatbot. Đơn nhiều lần thử chỉ tính một lần thu.

### Nhánh và commit của Nguyễn Huỳnh trên CNM

Dùng `featurefe/nguyenhuynh-<chucnang>`. Giữ phần `featurefe/nguyenhuynh-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `trangchu`, `danhmuc`, `thongke`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau nguyenhuynh timkiem "Giữ bộ lọc xe khi chuyển trang"
```

## Đầu vào và người cần phối hợp

MH cung cấp /me và lỗi phiên. DH giao kiểu sản phẩm, NC/DQ/CH chốt trạng thái đơn và tiền. Giao router, quy tắc giao diện, client cho cả nhóm, vị trí widget cho TK.

<a id="pham-vi"></a>

## Việc phải giao tại FE

Ngày cạnh mã là lịch gốc. Phần in đậm ghi [tiến độ ngày 01/01/2027](#hien-tai). Ô đánh dấu dành cho thành viên tự xác nhận sau khi có minh chứng.

- [x] **FE-NH-1 · 20–21/12** — **Đã có khung React, điều hướng và bản dựng.** Khởi tạo web, lockfile, router công khai và admin, HTTP client, layout, điều hướng, component nhập liệu, thông báo, modal và mẫu loading, lỗi, rỗng. Hướng dẫn cách thêm một route.
- [x] **FE-NH-2 · 22–24/12** — **Đã nối quản trị danh mục và thương hiệu.** Trang admin danh mục cha con và hãng có logo. Tạo, chi tiết, sửa, ẩn hiện, tìm, xác nhận xóa và giải thích khi bị chặn do dữ liệu liên quan.
- [x] **FE-NH-3 · 25–27/12** — **Bộ lọc đã hoạt động. Kiểm lại ảnh đúng SKU sau FE #47.** Đồng bộ từ khóa, danh mục, hãng, khoảng giá, màu, khung, bánh, còn hàng, sắp xếp và trang lên URL. Đổi tiêu chí về trang 1, loại phản hồi cũ, hiển thị giá đúng SKU.
- [ ] **FE-NH-4 · 28/12** — **Trang chủ dùng API và có chat nổi.** Hoàn banner, khối danh mục, hãng, mới, nổi bật, bán chạy và theo danh mục. Gắn thẻ vào trang DH. Chừa chỗ cho chat trên màn hình nhỏ.
- [ ] **FE-NH-5 · 31/12–02/01** — **A02-12 đã báo đúng ô ở 367 ngày và xóa lỗi khi sửa về 366 ngày.** Hiển thị kỳ lọc theo giờ Việt Nam, thu ròng theo ngày, đơn theo trạng thái, số đo tại thời điểm xem, hàng bán chạy, cảnh báo tồn và đơn cần xử lý. Đã kiểm tra trên Chrome với kỳ trống, kỳ hoàn tiền cho thu ròng âm và lỗi API. Còn đối chiếu với dữ liệu bàn giao chung.

- [ ] **FE-NH-6 · 25–27/12** — **Giữ kiểm tra đổi lọc nhanh, quay lại và mạng chậm.** Giữ trạng thái tìm trên URL và khóa truy vấn. Trì hoãn gõ khoảng 250 ms, hủy yêu cầu cũ và chỉ render kết quả của tiêu chí mới nhất. Đồng bộ nút Back, reset phân trang khi đổi lọc. Chia sẻ cách biểu diễn bộ lọc cho TK.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Nguyễn Huỳnh qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K04 · Trang chủ | Toàn bộ 7 dòng | 28/12 |
| K05 · Tra cứu sản phẩm | Toàn bộ 14 dòng | 27/12 |
| A02 · Dashboard | Toàn bộ 13 dòng | 02/01 |
| A04 · Quản lý danh mục | Toàn bộ 8 dòng | 24/12 |
| A05 · Quản lý thương hiệu | Toàn bộ 8 dòng | 24/12 |

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [ ] **FE-NH-T1** — Đổi bộ lọc, mở chi tiết rồi quay lại vẫn đúng trang và URL.
- [ ] **FE-NH-T2** — Lọc khung M với giá chỉ có ở L cho kết quả rỗng. Tắt hãng khiến xe biến mất.
- [ ] **FE-NH-T3** — Kỳ không có đơn vẫn render được biểu đồ và số 0. So tổng hiển thị với mẫu tính tay.

- [ ] **FE-NH-T4** — Gõ hai truy vấn liên tiếp, cố ý cho yêu cầu đầu trả sau. Chụp URL và kết quả cuối đúng truy vấn thứ hai, kể cả khi Back.

**Bằng chứng cần có** — Ảnh trang chủ và lọc trên mobile/desktop, URL có điều kiện, cảnh báo xóa bị chặn, dashboard có kỳ ngày và bảng đối chiếu.

**Phần đưa vào báo cáo chung** — Minh họa người dùng lọc cùng lúc nhiều điều kiện và giải thích cách đối chiếu doanh thu với các lần hoàn. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Kết quả hiện tại** · [Kiểm tra chung ngày 01/01/2027](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và người duyệt xác nhận riêng.

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 01/01/2027 (UTC+7) | Kiểm tra chung · FE-NH · A02-12, K04, K05 | [Rà soát sau merge](#hien-tai) | `e0b9385` | `7abc19e` | FE #44 báo lỗi đúng ô ngày và xóa lỗi sau khi nhập hợp lệ. | Kiểm thu và hoàn khác kỳ với Quốc. |
| 31/12/2026 (UTC+7) | Kiểm tra chung · FE-NH | [Sau khi ghép PR #38](#kiem-tra-3112) | `91af4a5` | `a6e655f` | Dashboard, danh mục và thương hiệu gọi API 200. Biên 366 và 367 ngày đúng. | Gắn lỗi vào ô Đến ngày, thử đổi lọc nhanh và phối hợp tìm SKU. |
| 30/12/2026 (UTC+7) | Kiểm tra chung · FE-NH · A02, K04, K05 | [Đối chiếu sau merge](#kiem-tra-3012) | `77d0f7e` | `4dd5d5a` | Có biên bản 13 tiêu chí. Lỗi khoảng ngày đang hiển thị dưới form. Danh sách tìm được DH01-DEN-. | Kiểm lại số thu ròng, màn hình nhỏ và bộ lọc trên dữ liệu mới. |
| 20/12/2026 19:49 (UTC+7) | FE-NH-1 · Khung React dùng chung | [Hướng dẫn thêm route](../../web/README.md#5-thêm-một-route) và kiểm tra kết nối trên khung React hiện có | `0efff04` | `1ed5db5` (local) | Lint, build và 7/7 test đạt. Chrome mở được `/`, `/admin` và `/kiem-tra`. | Chờ duyệt |
| 25/12/2026 · **Kiểm tra chung** | FE-NH-1, 3, 6 · K05 | Đối chiếu `0efff04`, `742a6a3` với danh sách xe | `7954182` | `7dcdc53` | Health 200, 6 bài tìm và lọc cục bộ đạt | Chờ API danh sách và phân trang |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-NH-1 đến FE-NH-6 · K04, K05, A02, A04, A05 | [Đối chiếu liên kết xe và phụ kiện với API chi tiết](#sau-6-pr) | `c274890` | `d6ff801` | 6 slug mẫu trả 404, giant-contend-3 trả 200. | Nối trang chủ, danh sách, phân loại và dashboard. |
| 26/12/2026 | FE-NH-3, FE-NH-6 · K05 | Nối danh sách, tìm nhanh, bộ lọc và phân trang với Laravel | `242bf89` | `d7acc7a` | Lint, build, 48/48 test. Chrome qua các ca mở SKU 102, Back giữ bộ lọc, đổi trang, đổi lọc về trang 1 và phản hồi tìm kiếm muộn. | Chờ bàn giao tham số cho Khang. |
| 27/12/2026 | FE-NH-2 · A04, A05 | Nối quản trị danh mục và hãng với API | `3d7db6d` | `8b9e4f4` | Chrome tạo, xem và xác nhận xóa danh mục, mở danh sách hãng qua Laravel với token admin thử. | Đối chiếu lựa chọn trong form sản phẩm của Đức Huy. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-NH-5 · A02 | Bổ sung mốc dashboard sau các báo cáo tìm kiếm và phân loại. Kiểm tra cùng tài khoản quản trị. | [#23](https://github.com/ThoKhang/CNM/pull/23) · `7c5cf04` | BE `7fc40ba` + dữ liệu 3D cục bộ | [Dashboard](../../web/src/features/admin/AdminDashboard.tsx) gọi Laravel 200. Còn đối chiếu các kỳ thu và hoàn. | 02/01 gửi bảng so với Quốc. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-NH-4 · K04 | Kiểm lại năm đích từ trang chủ sau khi bổ sung dữ liệu 3D trên máy chung. | `cdebafb` và sửa cục bộ của Khang | BE `7fc40ba` + dữ liệu 3D cục bộ | Chi tiết 5/5 trả 200, dữ liệu trang chủ còn cố định. | 29/12 nối phản hồi K04 khi BE sẵn sàng. |
| 29/12/2026 · **Kiểm tra chung** | FE-NH-1 đến FE-NH-6 · rà soát | [Home.tsx](../../web/src/features/catalog/Home.tsx) · Trang chủ và bộ lọc đã sửa, đã thử trên màn hình nhỏ và lớn. Cần đối soát thống kê theo kỳ. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#kiem-tra-3112) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Giữ kiểm thử hồi quy bộ lọc, hoàn tất đối soát 13 chỉ số với Quốc. 30/12 · lọc, 31/12 · số liệu |
| 29/12/2026 · **Rà soát sau BE #44** | FE-NH-1 đến FE-NH-6 | Trang chủ, bộ lọc và dashboard đã dùng API. Cần kiểm kết quả đến trễ và đối chiếu đủ 13 tiêu chí A02. | [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) | [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) | FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. [Chi tiết và cách kiểm](#hien-tai) | Huỳnh kiểm giao diện lọc với Đức Huy, đối chiếu biến thể với Khang và kỳ thu hoàn với Quốc. |

Kiểm tra tích hợp FE-NH-1 chạy trên Chrome headless ở 764 × 485 và tải lại `/kiem-tra` ở 390 × 844. Vite dùng `http://localhost:5173`, Laravel dùng cổng 8080 và kết nối MySQL cục bộ ở cổng 3308. API trả HTTP 200 với `{"status":"ok"}` và cho phép origin của Vite. Trang hiển thị “Đã kết nối Laravel và MySQL.” Nút “Kiểm tra lại” gửi yêu cầu mới và nhận HTTP 200.

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| A02-12 · 01/01/2027 | Đổi khoảng 367 ngày thành 366 ngày | 422 đúng ô rồi 200 hết lỗi | Đúng cả hai trạng thái trên Chrome | Đạt | [Kiểm tra chung](#hien-tai) |
| A02-12 · 31/12/2026 | Đọc bảng điều khiển và xem vị trí báo lỗi trong mã | Người dùng biết cần điều chỉnh ngày nào | API đúng giới hạn, cảnh báo còn dưới biểu mẫu | Còn sửa giao diện | [Kết quả chung](#kiem-tra-3112) |
| FE-NH-T1 | — | — | — | Chưa chạy | — |
| FE-NH-T2 | — | — | — | Chưa chạy | — |
| FE-NH-T3 | — | — | — | Chưa chạy | — |
| FE-NH-T4 | — | — | — | Chưa chạy | — |
| FE-NH-3, 6 · kiểm tra nền · 25/12/2026 | `node --test tests/catalog.test.mjs tests/shopping.test.mjs` từ `web/` | Lọc theo đúng biến thể | 3 bài tìm kiếm, 3 bài lọc và 1 bài giỏ đạt | Đạt trên dữ liệu mẫu | [Bộ lọc](../../web/tests/shopping.test.mjs) |
| FE-NH-4 · sau 6 PR · 27/12/2026 | So slug từ thẻ mẫu với API chi tiết trên DB 36 sản phẩm | Mỗi thẻ mở được sản phẩm đang bán | 6 mã mẫu 404, mẫu đối chứng 200 | Đã tái hiện | [Dữ liệu thẻ](../../web/src/features/catalog/sample.ts#L115) |
| K04 · điều hướng · 28/12/2026 | Mở Aero, Ridge, Terra, City và Đi Học từ các đường dẫn nổi bật | Mỗi trang có dữ liệu bán và 3D | 5/5 đọc được giá, ảnh và xem 3D. Home vẫn nhập dữ liệu mẫu | Đạt liên kết, còn K04 động | [Trang chủ](../../web/src/features/catalog/Home.tsx) |
| Lọc kết hợp · 29/12 | Chọn Xanh dương, M, 700C ở 390 và 1280 px | Khớp cùng biến thể | GCT3-B-M và GES3-B-M, nhãn đọc được | **Đạt** | [Storefront.tsx](../../web/src/features/catalog/Storefront.tsx) · [Mốc kiểm tra](#hien-tai) |
| Bố cục · 29/12 | Mở 11 trang công khai ở 360, 820 và 1366 px | Không cuộn ngang ngoài ý muốn | Không phát hiện tràn ngang trong lượt thử | **Đạt** | [catalog.css](../../web/src/features/catalog/catalog.css) · [Mốc kiểm tra](#hien-tai) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Nguyễn Huỳnh | — | — | Chưa tự xác nhận |
| Trương Đức Huy | — | — | Chưa duyệt |

### Kết quả tự kiểm FE-NH-4 · K04 trên nhánh trang chủ

- Ba nút banner mở đúng danh mục. Nút xem 3D giữ liên kết mô hình.
- Chrome với Laravel/MySQL trên dữ liệu mẫu 36 sản phẩm hiển thị đủ 7 nhóm. Từ trang chủ và danh sách thêm đúng `GCT3-A-S` và `CPC21-A`, mỗi SKU hai sản phẩm trong giỏ.
- Nhánh trang chủ riêng đạt lint, build và 84/84 bài kiểm thử FE. Còn đối chiếu đơn nghiệp vụ và widget chat khi nhóm tích hợp.
