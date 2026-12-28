# FE-TK · Trần Văn Thọ Khang

**Trợ lý mua xe, lịch sử và màn hình nhân viên**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trần Văn Thọ Khang](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-van-tho-khang.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md) · [RAG](https://github.com/ThoKhang/CNM-be/blob/develop/docs/06-chatbot-rag.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | **29/12** · Đã có giao diện tư vấn mẫu. Chưa nối phiên, tin nhắn, trả lời có nguồn và tiếp quản thật. |
| Người duyệt đề xuất | Nguyễn Huỳnh (NH) |
| Tên dùng trên nhánh | `thokhang` |
| Nhánh FE mẫu | `featurefe/thokhang-chatbot` |
| Commit và tiêu đề PR mẫu | `featurefe/thokhang-chatbot: Hiển thị thẻ xe và nguồn tư vấn` |
| Giờ dự kiến | 17 giờ FE ở mức cơ sở, tổng hai repo 47–62 giờ |
| Phối hợp trong buổi tới | Chốt bộ lọc với Huỳnh, dữ liệu xe với Đức Huy, nguồn được duyệt với Châu và cách chạy hàng đợi với Minh Huy. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="hien-tai"></a>

## Cập nhật ngày 29/12/2026

<a id="ra-soat-2912"></a>

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

**Việc tiếp theo** · Nối phiên và tin nhắn trước, sau đó thử thẻ xe có nguồn và bàn giao cho nhân viên. **Mốc phối hợp dự kiến** · 31/12 · tích hợp, 04/01 · B04.

| Phần rà soát | Kết quả |
| --- | --- |
| Đã thực hiện và kiểm tra | Trang /tu-van mở được. Máy chủ đã có năm API phiên và tin nhắn. Năm đường dẫn mô hình GLB trả 200 trong lần kiểm tra tài nguyên. |
| Lỗi hoặc phần chưa đủ bằng chứng | Chat.tsx còn dùng useDemo và example(), nên câu trả lời trên màn hình chưa chứng minh chatbot đọc dữ liệu xe. Studio đang dựng xe bằng makeBicycle. Tệp GLB truy cập được vẫn cần nối vào trình xem nếu dùng mô hình theo xe. |
| Phiên bản kiểm tra | FE [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) · BE [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac). Kiểm tra trên mã đã ghép từ trước, không có PR mới của thành viên ở repo này trong đợt 9 PR. |

### Hướng dẫn sửa và kiểm tra lại

[Chat.tsx](../../web/src/features/support/Chat.tsx) · [scene.ts](../../web/src/features/studio/scene.ts) · [productSelection.ts](../../web/src/features/catalog/productSelection.ts)

1. Tách dữ liệu mẫu khỏi chế độ dùng API. Tạo hoặc chọn phiên bằng `POST /chat/sessions` và `GET /chat/sessions`, lấy chi tiết phiên rồi tải lịch sử bằng `GET /chat/sessions/{id}/messages` với after_id và per_page.
2. Khi gửi, tạo một UUID cho `ma_yeu_cau`, giữ nguyên mã nếu thử lại. Gửi `noi_dung` tối đa 1.000 ký tự. Gộp bản trả về theo ID để tránh lặp. Khi BE mới lưu tin khách, hiển thị đang chờ hoặc chưa có phản hồi.
3. Hiển thị thẻ xe từ SKU, giá, tồn, liên kết và trích dẫn do BE trả. Đổi tiêu chí giá hoặc cỡ trong cùng phiên, chỉ cập nhật phần vừa đổi. Nếu thiếu nguồn thì báo rõ hoặc cho yêu cầu hỗ trợ.
4. Khi BE có handoff, hiển thị chờ, đã nhận và kết thúc. Kiểm tra nhân viên nhận một lần, bot ngừng trả lời, khách khác không đọc được lịch sử. Thử bàn phím, 390 px và desktop.
5. Với trình xem 3D, lấy URL theo đúng mẫu xe, tải GLB khi có, giữ phương án dự phòng khi tệp lỗi. Ghi riêng bằng chứng dựng đúng xe và bằng chứng trò chuyện.

**Điều kiện bàn giao** · Tải lại và mở hai tab không mất hoặc lặp tin. Đổi tài khoản không thấy phiên trước. Ảnh chụp cần có mã phiên đã che, thẻ SKU, nguồn, thời gian phản hồi và trạng thái nhân viên.

**Kiểm tra chung ngày 29/12** · Lint không có cảnh báo, 139/139 test đạt và build thành công. Đường dẫn API nghiệp vụ dùng tiền tố `/api/v1`.

**Phạm vi [nhật ký](#bao-cao)** · Các ca tích hợp tài khoản, đơn, thư và chat ghi theo lượt sau 9 PR (`aa4b193` và `bc2e99c`). Lượt sau hai bản sửa kiểm tra lại trang chủ, bộ lọc, ảnh và bộ test tự động. Các bước còn thiếu ở trên là hướng dẫn cho lần chạy tiếp theo.

<a id="moc-2812"></a>

<details>
<summary>Lịch sử ngày 28/12 · dùng để so sánh với kết quả mới</summary>

## Cập nhật ngày 28/12/2026

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao)

**Đã kiểm chứng.** Đã có [giao diện khách và nhân viên](../../web/src/features/support/Chat.tsx), lịch sử, thẻ xe và [phòng xe](../../web/src/features/studio/Showroom.tsx). Trên bản làm việc, bỏ `Plus`, `formatPrice` và `visibility` thừa trong [Manage](../../web/src/features/admin/Manage.tsx) đã hết ba lỗi TS6133. [Product](../../web/src/features/catalog/Product.tsx) ưu tiên `di-hoc-01`, chỉ chuyển sang mã cũ khi gặp 404. Chrome mở ảnh và xoay, phóng to cả năm xe.

**Chat chưa dùng phiên Laravel.** Mở `/tu-van` và `/tai-khoan/tu-van`, chưa thấy yêu cầu danh sách phiên hoặc tin. Các hội thoại mẫu không chứng minh lưu lịch sử, trích dẫn hay tiếp quản thật. Trình xem xe vẫn dựng bằng Three.js và chưa tải GLB theo trạng thái bảng mô hình. Hai sửa đổi FE cục bộ chưa có SHA riêng.

### Thứ tự xử lý đề xuất

1. **28–29/12 · FE-TK-1, 2.** Tách lớp API khỏi Chat, dùng HTTP client đang có. Dưới `/api/v1/chat/sessions`, POST tạo, GET danh sách và chi tiết, POST và GET `/{id}/messages`. Gửi `noi_dung` với UUID `ma_yeu_cau` cố định khi thử lại. Dùng `after_id`, khử trùng theo `ma_tin_nhan`. Giữ tiêu điểm bàn phím, báo khi chờ, xóa lịch sử cũ khi đổi tài khoản.
2. **29–30/12 · FE-TK-3, 6.** Hiện điều kiện đang lọc, cho sửa từng tiêu chí. Thẻ xe cần SKU, giá từ BE, liên kết đúng cấu hình và nguồn có phiên bản. Thiếu bảng cỡ thì hỏi thêm. T1–T2 thử đổi tài khoản, quay lại và chuyển phiên trong khi chờ. Không chèn kết quả cũ vào phiên mới.
3. **31/12–02/01 · FE-TK-4.** Ghép yêu cầu gặp nhân viên và màn `/admin/tro-chuyen` khi API được bàn giao. T3 gửi lặp, nhận chat, trả lời và đóng. Khi người thật đã nhận, bot dừng và khách thấy trạng thái mới.
4. **03–06/01 · FE-TK-5, 6.** T4 đo từ lúc nhấn gửi đến thông tin hữu ích đầu tiên và kết quả đầy đủ. Tách tra cứu trực tiếp và tư vấn. Thử khách vãng lai, hai người dùng và nhân viên ở màn nhỏ và desktop. Giao Châu ảnh, video, phiên bản FE và BE đã kiểm.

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
| `FE-TK-1` · Cửa sổ tư vấn | **Một phần** | Có cửa sổ tư vấn, nhập tin và lựa chọn nhờ nhân viên. Cần kiểm tra thao tác bàn phím và phản hồi khi mất kết nối. |
| `FE-TK-2` · Lịch sử | **Mẫu** | Có tạo cuộc trò chuyện và xem lịch sử trong React. Chưa tải theo trang từ máy chủ. |
| `FE-TK-3` · Gợi ý xe | **Mẫu** | Có thẻ gợi ý xe. Chưa gắn đúng SKU, giá và nguồn từ dữ liệu đang bán. |
| `FE-TK-4` · Chuyển nhân viên | **Mẫu** | Có màn hỗ trợ của nhân viên. Chưa nhận và đóng cuộc trò chuyện qua API. |
| `FE-TK-5` · Kiểm tra toàn luồng | **Cần thử** | Có giao diện để chạy thử. Thiếu video kiểm tra với khách vãng lai và hai tài khoản trên máy mới. |
| `FE-TK-6` · Tiêu chí và tốc độ | **Còn thiếu** | Cần hiển thị tiêu chí tư vấn đang dùng, cho phép chỉnh sửa và bỏ phản hồi cũ khi đổi phiên. |

### Lỗi và phần còn vướng

**Chưa tích hợp chatbot thật.** [Chat.tsx](../../web/src/features/support/Chat.tsx#L128) sử dụng `useDemo`, thêm câu trả lời bằng `example(s)` và lưu thay đổi qua `setThreads`. Lịch sử và [màn nhân viên](../../web/src/features/admin/Admin.tsx) chưa lấy phiên từ Laravel. Vì vậy câu trả lời hiện có chưa chứng minh chatbot truy xuất đúng nguồn, giá hoặc đơn hàng.

**Cần kiểm chứng sau khi có API.** Chưa có số đo tốc độ hay kết quả thử đổi tài khoản, chuyển phiên khi đang chờ, gửi lặp và nhân viên tiếp quản. Ghi rõ dữ liệu mẫu trong ảnh demo cho tới khi kiểm tra được các tình huống này.

### Việc cần làm tiếp và cách kiểm tra

1. `FE-TK-1`, `FE-TK-2` · Tích hợp tạo phiên, đọc lịch sử từng trang và gửi tin có mã chống lặp qua `/chat/sessions`. Có trạng thái chờ, thử lại, ngoại tuyến, mở và đóng bằng bàn phím. Chạy T2 với hai tài khoản, khi đổi người phải xóa dữ liệu cũ và ngăn mở phiên của người khác.
2. `FE-TK-3`, `FE-TK-6` · Chỉ hiện thẻ đúng SKU, giá VND, trang chi tiết và nguồn được BE trả về. Cho sửa ngân sách hoặc chiều cao trong hội thoại. Thử T1 với thiếu bảng cỡ, hết hàng và tra đơn khi chưa đăng nhập. Khi đổi phiên, bỏ phản hồi đến muộn.
3. `FE-TK-4` · Ghép yêu cầu nhân viên, danh sách, nhận, trả lời và đóng qua `/admin/chat/sessions`. T3 gửi lại cùng mã chỉ hiện một tin. Khi nhân viên nhận, dừng câu trả lời của bot và ngừng tải định kỳ sau khi đóng phiên.
4. `FE-TK-5`, `FE-TK-6` · Chạy T4 với khách vãng lai và hai tài khoản trên máy mới. Đo từ lúc bấm gửi tới nội dung hữu ích đầu tiên và kết quả đầy đủ. Tách tra cứu, tư vấn và chế độ rút gọn, lưu p50, p95, cặp SHA cùng video đã che dữ liệu. Gửi Châu minh chứng để ghép PDF.

Sau khi làm xong, ghi kết quả thực tế vào [báo cáo cá nhân](#bao-cao) theo đúng mã việc và ca đã chạy. Đính kèm ảnh giao diện, yêu cầu API và kích thước màn hình. Ghi rõ phần còn chờ và che thông tin riêng.

</details>

<a id="sau-pr-18"></a>

<details>
<summary>Lịch sử kiểm tra từ 25/12 đến trước đợt ghép 6 PR · Xem để đối chiếu</summary>

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [cập nhật ngày 29/12/2026](#hien-tai) để chọn việc tiếp theo.

## Phân công tại thời điểm 27/12/2026 · FE `0509d6d`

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

</details>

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

<a id="pham-vi"></a>

## Việc phải giao tại FE

Ngày cạnh từng mã là mốc kế hoạch gốc. Đọc [cập nhật 29/12](#hien-tai) để biết thứ tự xử lý. Dấu tự kiểm do thành viên xác nhận sau khi có đủ minh chứng.

- [ ] **FE-TK-1 · 20–22/12** — **Giao diện mẫu mở được, còn thử bàn phím.** Vẽ luồng tư vấn và chuyển người thật. Chốt payload với BE. Dựng widget bàn phím dùng được, nội dung an toàn, nút đóng và trạng thái chờ.
- [ ] **FE-TK-2 · 25–28/12** — **Chưa nối năm API phiên và tin.** Tích hợp phiên mới, lịch sử phân trang, tải tiếp, gửi với mã chống lặp, giữ đúng thứ tự. Dọn cache khi đổi người. Gắn widget vào giao diện chung NH.
- [ ] **FE-TK-3 · 29–30/12** — **Thẻ mẫu chưa có nguồn và giá thật.** Hiện trích dẫn theo nhãn, thẻ SKU, giá VND và link sản phẩm do server trả. Thêm phản hồi thiếu cỡ, hết hàng, yêu cầu đăng nhập khi tra đơn và liên kết đơn riêng.
- [ ] **FE-TK-4 · 31/12–02/01** — **Chưa nối tiếp quản hai phía.** Yêu cầu nhân viên, nhãn chờ, admin tìm và nhận phiên, trả lời trực tiếp, đóng phiên. Chặn bot chen lời, polling có dừng, xử lý timeout, 429 và retry.
- [ ] **FE-TK-5 · 03–06/01** — **Build qua, chờ thử xuyên suốt trên máy mới.** Chạy ca E2E với hai tài khoản và khách. Kiểm bản build trên máy mới, ghi mã FE tương thích BE và kết quả demo. Gửi ảnh và giới hạn thực cho NC.
- [ ] **FE-TK-6 · 27/12–04/01** — **Chưa có chứng cứ giữ lọc và độ trễ nhiều lượt.** Lưu ý định hiển thị theo phiên, hiển thị tiêu chí đang hiểu và cho sửa từng tiêu chí. Gắn ID yêu cầu cho từng lượt, bỏ phản hồi cũ sau đổi phiên. Đo từ bấm gửi đến thẻ/câu có ích và kết quả hoàn chỉnh, tách trường hợp rút gọn.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Trần Văn Thọ Khang qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K12 · Chatbot tư vấn | Toàn bộ 11 dòng | 02/01 |
| A13 · Quản lý chatbot | Toàn bộ 5 dòng | 02/01 |

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [ ] **FE-TK-T1** — Chọn thẻ xe đúng SKU, nhãn mở đúng nguồn. Không có bảng cỡ thì không khẳng định kích thước.
- [ ] **FE-TK-T2** — Đổi tài khoản, quay lại tab, mở ID phiên khác đều không lộ lịch sử.
- [ ] **FE-TK-T3** — Hai lần gửi cùng mã không nhân đôi. Khi admin nhận phiên chỉ hiện lời nhân viên, đóng rồi tạo phiên mới được.

- [ ] **FE-TK-T4** — Đổi tiêu chí rồi chuyển phiên khi đang chờ, chat cũ không hiện nhầm. Gửi bảng p50/p95 theo luồng và clip chọn nguồn cho NC.

**Bằng chứng cần có** — Clip hội thoại có nguồn, từ chối chéo tài khoản, chuyển người thật, trạng thái mạng lỗi và phiên bản FE dùng khi demo.

**Phần đưa vào báo cáo chung** — Mô tả kho nguồn, chọn đoạn, cơ chế ngăn lộ đơn, kết quả đánh giá và giới hạn. Tổng hợp cặp commit, cách dựng lại và biên bản bàn giao với NC. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Đọc báo cáo ngày 29/12.** Xem [kết quả và hướng dẫn hiện tại](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và PR sau khi hoàn thành.

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 25/12/2026 · **Kiểm tra chung** | FE-TK-1, 5 · K12, A13 | Đã tích hợp FE, cập nhật hướng dẫn ở `a68cc9b` | `7954182` | `7dcdc53` | 40/40 bài FE đạt. Đã xem 82 đường dẫn ở hai cỡ. Chat dùng kịch bản | Nối phiên và nguồn, đo T4 |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-TK-1 đến FE-TK-6 · K12, A13, B04, B06 | [Rà màn tư vấn, lịch sử và hỗ trợ trực tiếp](#sau-6-pr) | `c274890` | `d6ff801` | Câu trả lời và phiên còn lấy từ dữ liệu mẫu. | Ghép API phiên trước, sau đó thẻ SKU, nguồn, chuyển nhân viên và đo. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-TK-1, 2, 4 · K12, A13 | Có khung tư vấn, lịch sử, thẻ xe và màn nhân viên. Đối chiếu tích hợp sau khi BE đã có phiên. | [#13](https://github.com/ThoKhang/CNM/pull/13) · `5aae155` và `cdebafb` | BE `7fc40ba` + dữ liệu 3D cục bộ | [Chat](../../web/src/features/support/Chat.tsx) còn đọc dữ liệu mẫu, chưa gọi API lịch sử. | 29/12 nối tạo phiên, gửi và đọc tin. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | Tích hợp FE · K04, K06 | Sửa TS6133 ở Manage, sửa điều hướng Đi Học 01 và kiểm liên kết phòng 3D cùng bộ dữ liệu BE. | `cdebafb` + sửa cục bộ | BE `7fc40ba` + dữ liệu 3D cục bộ | [Chi tiết](../../web/src/features/catalog/Product.tsx) đọc đủ 5 xe, cỡ L hết hàng không thêm được, giữ tham số khi chuyển sang mã cũ. | Ghi SHA sau khi chia sẻ bản sửa. Kiểm lại trên máy khác. |
| 29/12/2026 · **Kiểm tra chung** | FE-TK-1 đến FE-TK-6 · rà soát | [Chat.tsx](../../web/src/features/support/Chat.tsx) · Đã có giao diện tư vấn mẫu. Chưa nối phiên, tin nhắn, trả lời có nguồn và tiếp quản thật. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#hien-tai) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Nối phiên và tin nhắn trước, sau đó thử thẻ xe có nguồn và bàn giao cho nhân viên. 31/12 · tích hợp, 04/01 · B04 |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-TK-T1 | — | — | — | Chưa chạy | — |
| FE-TK-T2 | — | — | — | Chưa chạy | — |
| FE-TK-T3 | — | — | — | Chưa chạy | — |
| FE-TK-T4 | — | — | — | Chưa chạy | — |
| FE-TK-1, 5 · kiểm tra nền · 25/12/2026 | Chrome 390 và 1440 px, mở `/tu-van` và thư viện giao diện | Hiển thị trang và nhận diện nguồn dữ liệu | Có giao diện tư vấn, câu trả lời cục bộ | Đạt hiển thị, chưa kiểm RAG | [Mã chat](../../web/src/features/support/Chat.tsx) |
| FE-TK-2 · sau 6 PR · 27/12/2026 | Rà hàm send và dữ liệu lịch sử trong Chat.tsx | Tin và lịch sử lấy từ API theo đúng chủ | useDemo và example(s) tạo nội dung cục bộ | Chưa tích hợp | [Hội thoại](../../web/src/features/support/Chat.tsx#L128) |
| K06 · tích hợp phòng xe · 28/12/2026 | Mở từng trang, xem ảnh, xoay và phóng to rồi quay lại ảnh | Đúng giá, SKU và mô hình | 5/5 API chi tiết trả 200. Kiểm thêm Đi Học 01 cỡ L và chuyển hướng cũ | Đạt trên máy chung | [Viewer](../../web/src/features/studio/Viewer.tsx) |
| FE-TK-2 · tích hợp · 28/12/2026 | Mở trang tư vấn và lịch sử bằng phiên khách | Đọc phiên và tin từ Laravel | Còn dữ liệu React, chưa có gọi API chat | Chưa ghép | [Chat](../../web/src/features/support/Chat.tsx) |
| Tư vấn · 29/12 | Đọc luồng gửi tại Chat.tsx | Lưu và nhận qua API | Vẫn dùng useDemo và example() | **Chưa nối** | [Chat.tsx](../../web/src/features/support/Chat.tsx) · [Mốc kiểm tra](#hien-tai) |
| Mô hình xe · 29/12 | Kiểm tra tệp và đường dựng trong scene.ts | Tải đúng mẫu được chọn | 5 GLB trả 200, trình xem đang dùng makeBicycle | **Mới đạt phần tệp** | [scene.ts](../../web/src/features/studio/scene.ts) · [Mốc kiểm tra](#hien-tai) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trần Văn Thọ Khang | — | — | Chưa tự xác nhận |
| Nguyễn Huỳnh | — | — | Chưa duyệt |
