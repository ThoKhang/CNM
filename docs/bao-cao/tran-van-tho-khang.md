# FE-TK · Trần Văn Thọ Khang

**Trợ lý mua xe, lịch sử và màn hình nhân viên**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trần Văn Thọ Khang](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-van-tho-khang.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md) · [RAG](https://github.com/ThoKhang/CNM-be/blob/develop/docs/06-chatbot-rag.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | **[Rà soát 01/01/2027](#hien-tai)** · Đưa phần giao diện chat còn trên máy vào PR, kiểm lại thẻ phụ kiện và đo thời gian đầu phiên. |
| Người duyệt đề xuất | Nguyễn Huỳnh (NH) |
| Tên dùng trên nhánh | `thokhang` |
| Nhánh FE | `featurefe/thokhang-chatapi` |
| Commit và tiêu đề PR mẫu | `featurefe/thokhang-chatapi: Nối giao diện tư vấn với API Laravel` |
| Giờ dự kiến | 17 giờ FE ở mức cơ sở, tổng hai repo 47–62 giờ |
| Phối hợp trong buổi tới | Đức Huy kiểm SKU và bảng cỡ. Đức Huy và Châu mỗi người giữ 10 tình huống B04 riêng. Cùng Châu rà PDF và bản dựng B06. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="hien-tai"></a>

## Việc cần làm sau khi ghép develop · 01/01/2027

[FE e0b9385](https://github.com/ThoKhang/CNM/commit/e0b93853d9c9f4d801f4c1e334b291a5affc5b61) · [BE 7abc19e](https://github.com/ThoKhang/CNM-be/commit/7abc19e7396639df264a9ea04dc8730cc0477de1) · [Sáu mã việc FE](#pham-vi) · [Nhật ký và minh chứng](#bao-cao)

**Tiến độ chatbot tự động trên cả hai repo · 9/10 điểm (90%).** K12-01 đến K12-10 có 8 mục đạt luồng chính, K12-04 và K12-05 còn một phần. Tính đủ 16 mục gốc được 56,3% vì K12-11 và A13-01 đến A13-05 đang hoãn. Chưa giao triển khai tiếp nhận chat cho nhân viên. Mỗi mục hoàn thành một phần được tính 0,5 điểm. Mức này phản ánh tiến độ kỹ thuật. Nhóm vẫn cần nghiệm thu trên bản demo.

### Đã hoàn thành và kiểm tra

Đã có trang tư vấn và khung chat nổi, gợi ý sản phẩm, lịch sử, bộ nhớ và nguồn tham khảo. Trên FE e0b9385 ghép BE #59, đi từ “Đi làm dưới 10 triệu” sang “Tôi muốn mua phụ kiện” đã bỏ ngân sách xe. Hỏi phụ kiện hoặc bình nước rẻ nhất đều trả CamelBak Podium 24oz, CP24-A, 239.000 ₫. Bản làm việc đạt 228/228 test và hai ca Chrome `--accessories`, `--acceptance` với Laravel tạm.

Bản FE đã ghép đạt 214/214 kiểm thử Node, lint và build. Kết quả trình duyệt được ghi riêng.

### Lỗi hiện tại và việc chưa hoàn thành

**Khác biệt giữa GitHub và máy làm việc.** Tại thời điểm kiểm tra trước khi sửa phiếu, CNM có 9 tệp sửa và 6 tệp chưa theo dõi. Bản đã merge còn hiện `khong_ap_dung` trên phụ kiện và thiếu nhãn “Giá thấp nhất”. [Chat.tsx](../../web/src/features/support/Chat.tsx) và [conversation.ts](../../web/src/features/support/conversation.ts) trong bản máy đã có cách xử lý. Đo 8D trước đây còn p95 tra SKU 2.533 ms so với mục tiêu 1.000 ms.

### Thứ tự xử lý đề xuất

1. **FE-TK-1, 2 và 3 · 01–02/01.** Kiểm `git status --short`, `git diff` và tệp mới trong `web/scripts`, `web/tests`. Rà hàm hiển thị khung, tiêu chí giá và nhãn nguồn ở cả tin mới lẫn lịch sử. Tách riêng thay đổi chatbot khỏi phiếu của các thành viên khác khi chuẩn bị PR. Chạy lại từ bản checkout sạch có đủ script.
2. **FE-TK-3 và 6.** Theo [hướng dẫn 8D](https://github.com/ThoKhang/CNM-be/blob/develop/docs/chat/CHAT_8D.md), dựng API thử 8187 với dữ liệu mẫu, nguồn đã duyệt và Gemini tắt. Thử khung chat trang chủ và trang tư vấn ở 360 px, màn hình lớn, tải lại và đổi tài khoản. Xác nhận chuyển sang bình nước không giữ màu hay ngân sách xe, quay lại xe không giữ lọc bình nước. Giá trên thẻ phải khớp SKU đang bán.
3. **FE-TK-5 và 6 · trước 04/01.** Đo riêng CSRF, mở phiên, gửi tin và đồng bộ lịch sử. Sau hai ca bên dưới, chờ đủ giới hạn, chạy `node scripts/benchmark-chat.cjs --pilot` rồi đo `--full` trên môi trường thử. Giữ đủ 350 lượt của bảy vòng, ghi cả 429 và hết giờ chờ. Tách lần đo lại khỏi kết quả ban đầu. FE-TK-4 chuyển nhân viên đang hoãn.

### Cách kiểm lại và điều kiện bàn giao

Từ `CNM/web`, dùng Chrome và `playwright-core` sau khi dựng máy chủ thử 8187 theo hướng dẫn 8D. Các script chat mới hiện ở bản làm việc.

```powershell
npm run lint
npm test
npm run build
node scripts/check-chat-routing.cjs http://localhost:5173 http://localhost:8187 --accessories
Start-Sleep -Seconds 61
node scripts/check-chat-routing.cjs http://localhost:5173 http://localhost:8187 --acceptance
```

Giữ Vite chạy ở cổng 5173. Lưu ảnh thẻ CP24-A, tiêu chí giá, màn hình 360 px và bảng p95 theo luồng. Ghi SHA FE thực đã chứa script, phân biệt bản máy với bản merge. Cùng Châu kiểm bản dựng sạch và hình PDF trước mốc B06.

Trước 05/01, bổ sung vào [nhật ký](#bao-cao) mã việc, SHA hai repo, kết quả thực tế, bằng chứng đã che dữ liệu và việc còn vướng. Khi duyệt ngày 06/01, chạy lại ca trọng tâm trên bản dự kiến chốt 07/01. Đề xuất dành 08–10/01 cho diễn tập và kiểm tra lại lỗi phát sinh.

---

> **Lịch sử đến 31/12/2026.** Các phần bên dưới ghi nhận từng phiên bản cũ. Dùng [việc sau merge ngày 01/01](#hien-tai) để chọn việc tiếp theo hoặc mở [bảng phân công đã cập nhật](#pham-vi).

<a id="kiem-tra-3112"></a>

## 8D · Đo trên trình duyệt

- [x] [Chín lượt kiểm tra hội thoại](../../web/scripts/check-chat-routing.cjs) đạt trên Chrome. Xác nhận đúng vị trí xe khi quay lại, nhãn giá và công dụng khác nhau, đúng hướng dẫn đặt hàng và hiển thị ở 360 px.
- [x] [Kịch bản năm phiên](../../web/scripts/benchmark-chat.cjs) dùng hồ sơ Chrome, đơn hàng và dữ liệu thử riêng. Đo từ Enter đến khi hiển thị nội dung. [Công cụ chấm](../../web/scripts/chat-metrics.mjs) chia riêng ba tuyến, kiểm lỗi, số mẫu và p95.
- [x] Bỏ lần tải danh sách thừa khi tạo phiên. Sau khi gửi, đọc đồng thời phiên và tin nhắn. Kiểm đủ hai kết quả trước khi hiển thị. [Bốn bài kiểm đồng bộ](../../web/tests/chat-sync.test.mjs) và toàn bộ 200 bài FE đạt, lint và build thành công.
- [x] Đợt dài dừng sau 300 lượt đúng và 5 lỗi. Sau khi kiểm tra thêm đồng hồ API, chạy riêng vòng cuối đạt 50/50. Tính cả lỗi, p95 tra SKU 2.533 ms, tra đơn 813 ms, tư vấn tại máy 959 ms.
- [ ] Đo riêng thời gian CSRF, mở phiên, gửi tin và đồng bộ lịch sử. Chạy lại `--full` trọn bảy vòng, đối chiếu `CNM-be/docs/chat/CHAT_8D.md`. Chưa kiểm định độ trễ Gemini thật ở tải này.

[Hướng dẫn chạy](../../web/README.md) · [Bài thử tính p95](../../web/tests/chat-metrics.test.mjs)

## 8C · Kiểm tra Gemini trên trình duyệt

- [x] Thử hai câu công khai bằng Chrome với API phát triển. Trang chủ hiện phản hồi sau 3.524 ms, trang Tư vấn sau 3.249 ms. Nội dung và thứ tự khớp nguồn S1.
- [x] Kiểm tra quyền từng lượt và nhãn nguồn. Tải lại lịch sử ở 360 px, mở đúng đoạn đã dẫn. Lặp yêu cầu không tạo thêm tin, đổi quyền trên mã đã dùng bị từ chối.
- [x] Bổ sung [kịch bản Chrome](../../web/scripts/check-chat-gemini.cjs) và [hướng dẫn chạy](../../web/README.md). Mặc định không cấp quyền gửi câu hỏi. Chỉ dùng `--live` để thử thật.
- [ ] Đánh giá trên tập câu hỏi độc lập. Hai lượt đo trên máy phát triển chưa đại diện cho độ trễ chung.

## 8B.6 · Kiểm tra câu trả lời khi thiếu thông tin

- [x] Chạy 7 lượt trên Chrome, gồm mã hãng đúng và sai, hướng dẫn kỹ thuật, cỡ thay thế, vùng giao và thiếu bảng của Domane. Kiểm tra nhãn nguồn, quyền Gemini từng lượt và khung chat ở 360 px.
- [x] Bổ sung chế độ `--evidence` cho [kịch bản trình duyệt](../../web/scripts/check-chat-routing.cjs). Xem [cách chạy](../../web/README.md).
- [ ] Kiểm tra lại R075 khi có chứng từ và bảng cỡ được duyệt.

## 8B.5 · Nguồn trả lời và quyền gửi câu hỏi

- [x] Thể hiện rõ khi bot dùng danh mục, tài liệu, cả hai hoặc câu trả lời Gemini đã kiểm tra. Ẩn nhãn khi thiếu bằng chứng.
- [x] Đổi nội dung ô đồng ý. Cho phép khách để trống mà vẫn tra được tài liệu nội bộ. Xác nhận lựa chọn trở về tắt sau mỗi tin.
- [x] Thử Chrome trên trang chủ và màn hình nhỏ với Laravel và MySQL thử riêng. Đã kiểm tra giá, bảng cỡ, tra tài liệu giữa các lượt mua xe và hỏi lại khi thiếu thông tin.
- [x] Kiểm tra cách diễn đạt khi thiếu bảng cỡ tại 8B.6.

[Hướng dẫn thử trên web](../../web/README.md) · [Kịch bản Chrome 8B.5](../../web/scripts/check-chat-routing.cjs)

## Chuyển từ tư vấn tự động sang nhân viên hỗ trợ · 31/12/2026

**Kiểm tra chung trên develop** · [FE 91af4a5](https://github.com/ThoKhang/CNM/commit/91af4a59e3d78cc9103d9beb3c3479f73478a52c) · [BE a6e655f](https://github.com/ThoKhang/CNM-be/commit/a6e655f085c46e37d5db46f7a15f3978d36444bd) · [Sáu mã việc FE](#pham-vi) · [Nhật ký](#bao-cao)

**Ước tính chung FE và BE · 53,1%**. Trong 16 yêu cầu có 7 mục đã có luồng chính, 3 mục một phần và 6 mục chưa tích hợp. Mỗi mục một phần tính 0,5 điểm. Đây là kết quả rà soát kỹ thuật, chưa thay thế nghiệm thu.

**Còn một phần** · K12-04, K12-05, K12-07. **Chưa tích hợp** · K12-11 và A13-01 đến A13-05.

### Đã hoàn thành và kiểm chứng

- [x] [FE #37](https://github.com/ThoKhang/CNM/pull/37) hỗ trợ mở [chat ngay trang chủ](../../web/src/features/support/HomeChat.tsx), giữ nháp, thu nhỏ khi chờ, xem xe 3D và mở lại đúng phiên. Đã kiểm cả trang tư vấn, chọn theo thứ tự, chiều cao và đổi ngân sách.
- [x] 7A, 7A.1 và 7B đều đạt sau khi tái lập 137 mã nguồn công khai trên DB thử. Đã thử gửi lại sau mất phản hồi, hai tab, xóa bộ nhớ và cách ly khách. Kết quả này chưa đo Gemini sinh câu trả lời trực tiếp.

### Lỗi và việc chưa hoàn thành

Khi chỉ có nguồn nháp, 7B thiếu liên kết và 7A.1 thiếu căn cứ về cỡ. Tiền tố `DH01-DEN-` chưa ra gợi ý như trang danh sách. `/admin/tro-chuyen` vẫn dùng [StaffChatDemo](../../web/src/features/support/StaffChatDemo.tsx). Chưa có luồng khách yêu cầu hỗ trợ và nhân viên trả lời thật.

### Các bước xử lý

1. **FE-TK-3.** Thử cùng câu hỏi ở trang chủ và `/tu-van`. Khi thiếu bảng cỡ, giữ ngân sách và chiều cao, nói rõ giới hạn, không khẳng định xe vừa người. Khi người dùng nhập một phần SKU, hiển thị danh sách chọn hoặc hỏi lại theo kết quả BE. Không tự gán màu hoặc cỡ.

2. **FE-TK-4.** Thêm nút yêu cầu nhân viên và hiển thị trạng thái chờ, đã có nhân viên, đã đóng. Trong [useChat](../../web/src/features/support/useChat.ts) và [conversation](../../web/src/features/support/conversation.ts), tách việc nhận xác nhận gửi tin khỏi việc phải có tin bot. Tôn trọng `chi_doc`, vô hiệu hóa gửi khi phiên đã đóng.

3. Thay màn mẫu bằng danh sách phiên, tìm theo người dùng, lịch sử, nhận phiên và trả lời. Hiển thị rõ khi admin khác đã nhận. Gộp theo mã tin, dừng tải định kỳ khi rời trang và hủy phản hồi cũ khi đổi tài khoản.

4. **FE-TK-5 và 6.** Thử hai admin nhận cùng lúc, khách ở hai tab, gửi lại khi mất mạng, chuyển phiên khi bot đang trả lời và đóng trước khi nhận phản hồi. Không lẫn lịch sử, không có tin trùng hoặc bot chen ngang.

### Kiểm tra lại và báo cáo

Bổ sung ca nhân viên vào [chat.test.mjs](../../web/tests/chat.test.mjs). Hai lệnh Chrome bên dưới cần web 5173 và một Laravel thử riêng có danh mục cùng nguồn đã duyệt. Cổng 8186 là ví dụ, máy chủ thử của đợt này đã dừng. Không nhắm script ghi tin vào DB dùng chung.

Tại `CNM/web`, chạy các lệnh sau. Kịch bản trình duyệt cần Chrome và `playwright-core`.

```powershell
node --test tests/chat.test.mjs
node scripts/check-chat-budget.cjs http://localhost:5173 http://localhost:8186
node scripts/check-home-chat.cjs http://localhost:5173 http://localhost:8186
```

Ghi thêm vào [nhật ký](#bao-cao) mã việc, PR hoặc SHA hai repo, dữ liệu thử, kết quả mong đợi và thực tế, minh chứng đã che thông tin riêng và phần còn vướng. Chỉ tự xác nhận các ca đã chạy.

---

<a id="kiem-tra-3012"></a>

## Lịch sử rà soát develop · 30/12/2026

> Các số liệu và ô việc dưới đây thuộc lần kiểm tra trước. Dùng [kết quả sau khi ghép PR #38](#hien-tai) để xác định việc cần làm tiếp.

**Bản đã kiểm tra** · [FE 77d0f7e](https://github.com/ThoKhang/CNM/commit/77d0f7e91b0fcb96ca27398dfc5bda34e287bf02) · [BE 4dd5d5a](https://github.com/ThoKhang/CNM-be/commit/4dd5d5ab4edd21fd49f76081e5abbb1ff9d9d828) · [Phạm vi](#pham-vi) · [Ghi kết quả](#bao-cao)

**Kết quả đã ghi nhận** · [FE #37](https://github.com/ThoKhang/CNM/pull/37) đã ghép chat ngay trang chủ. Hai kịch bản Chrome 7A.1 và 7B đạt với Laravel thử, gồm giữ phiên, hỏi tiếp và thu nhỏ khi đang chờ. Chưa gọi Gemini thật trong đợt này.

**Tiến độ chung của Trần Văn Thọ Khang ở hai repo** · 7/16 mục có luồng chính, 3 mục làm một phần, 6 mục thiếu tích hợp. Ước tính **53,1%** khi mỗi mục một phần tính 0,5 điểm. Đây là số liệu rà soát kỹ thuật, chưa có xác nhận nghiệm thu.

- Đang làm hoặc còn phải kiểm chứng · K12-04 → K12-05, K12-07.
- Chưa có luồng thực tế đầy đủ · K12-11, A13-01 → A13-05.

### 1. Kiểm lại tư vấn ở hai nơi · K12-04, K12-05, K12-07

- [ ] Mở [HomeChat](../../web/src/features/support/HomeChat.tsx), hỏi “Đi học dưới 7 triệu”, tiếp “Tôi cao 1m75”, rồi sang [trang tư vấn](../../web/src/features/support/Chat.tsx). Kiểm còn đúng phiên, ngân sách và 175 cm. Nếu thiếu bảng cỡ, tách xe cần thử khỏi xe có căn cứ. Không khẳng định vừa khung chỉ từ tên cỡ. Chỉ đưa xe vượt ngân sách khi khách yêu cầu và hiện số tiền chênh.
- [ ] Cùng Huỳnh thử `DH01-DEN-`, `DH01-DEN-M-275` và `DH01-DEN-L-275` trên cùng dữ liệu. Tiền tố hiện ra Đi Học 01 ở danh sách nhưng chatbot báo không tìm thấy. Với nhiều mã, đề nghị chọn mã đầy đủ. Kiểm đúng đường dẫn biến thể, phân biệt tra xe hết hàng với tư vấn xe còn bán.
- [ ] Đổi từ đen sang xanh đậm ở câu đi học 7–8,5 triệu trên danh mục mới. Kiểm thẻ, nguồn và giá của `GES3-A-M`. Thử tắt, bật tra kho từng câu, thu nhỏ khi đang gửi, lỗi mạng, tải lại và đổi tài khoản. Ghi rõ quan sát giao diện và tình trạng cờ RAG của BE.

### 2. Thay màn mẫu bằng hỗ trợ thật · K12-11, A13-01 → A13-05

- [ ] Thống nhất hợp đồng nhận phiên với BE trước khi nối [StaffChatDemo](../../web/src/features/support/StaffChatDemo.tsx). Màn admin cần danh sách theo trạng thái, tìm theo người dùng, phân trang tin nhắn, nhận phiên, trả lời và đóng. Chỉ hiện nhận thành công sau phản hồi máy chủ.
- [ ] Rà [conversation.ts](../../web/src/features/support/conversation.ts#L83), [useChat](../../web/src/features/support/useChat.ts#L150) và [api.ts](../../web/src/features/support/api.ts#L53). Hiện luồng gửi đang đòi tin bot và khóa khi rời `bot`. Tách gửi cho nhân viên khỏi gửi cho bot. Hiển thị rõ `cho_admin`, `admin` và `da_dong`. Tôn trọng `chi_doc`, dừng tạo câu trả lời bot khi nhân viên nhận.
- [ ] Kiểm hai quản trị viên cùng nhận, một khách mở hai tab, mất kết nối rồi gửi lại và đóng khi còn tin đang gửi. Hợp nhất bằng mã tin nhắn, giữ thứ tự, không hiển thị trùng hoặc lẫn lịch sử khi đổi tài khoản.

### Kiểm tra và bàn giao FE-TK

Chạy trong [CNM/web](../../web/README.md) sau khi cài phụ thuộc.

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
node scripts/check-chat-budget.cjs http://localhost:5173 http://localhost:8186
node scripts/check-home-chat.cjs http://localhost:5173 http://localhost:8186
```

Hai lệnh Chrome cần web ở cổng 5173, `playwright-core`, máy chủ thử riêng đã nạp dữ liệu tại 8186 và đủ lượt chat theo [README](../../web/README.md). Cổng 8186 của đợt rà soát đã dừng. Bổ sung kiểm thử chuyển nhân viên trong [chat.test.mjs](../../web/tests/chat.test.mjs) và ghi lại ba góc nhìn khách, admin nhận và admin còn lại.

Ghi thêm một dòng vào [nhật ký](#bao-cao) với mã yêu cầu, PR hoặc SHA hai repo, ca đạt và ca còn lỗi. Che dữ liệu cá nhân, khóa và thông tin phiên. Theo B05, nếu có thêm thư viện hoặc tài sản, ghi nguồn và cập nhật hướng dẫn cài đặt trong PR.

---

> **Lịch sử trước lần kiểm tra này** · Các ghi chú dưới đây phản ánh phiên bản tại thời điểm ghi. Dùng [kết quả mới nhất](#hien-tai) để xác định thứ tự xử lý.


## 7B · Chat ngay trên trang chủ · 30/12/2026

- FE `bc951fc` và BE `9ec15bc` kèm thay đổi cục bộ của 7A.1. [Nút Hỏi VELO7](../../web/src/features/support/HomeChat.tsx) và [trang tư vấn](../../web/src/features/support/Chat.tsx) dùng chung logic hội thoại. Khách và người mua có thể gửi tin ngay tại trang chủ. Thu nhỏ giữ bản nháp và yêu cầu đang gửi. Nút mở rộng dùng đúng mã phiên đã tạo. Bản nháp chỉ tồn tại trong bộ nhớ của trang.
- Thẻ xe dẫn tới đúng biến thể. Chỉ hiện **Xem 3D** khi API xác nhận có mô hình và phòng 3D nhận diện được xe. Nút nguồn đọc đúng mã, phiên bản và đoạn trích còn công bố. Không mở URL tùy ý từ câu trả lời.
- Đã sửa lỗi tải trang chủ khi `/me` trả 401 cho khách mới. Yêu cầu công khai `GET /api/v1/home` được giữ khi đổi phiên. Yêu cầu chat vẫn bị hủy khi đổi phiên.
- [Cách thử](../../web/README.md#chat-ngay-trên-trang-chủ) · [Kịch bản Chrome](../../web/scripts/check-home-chat.cjs). Kiểm tra với Laravel và MySQL thử riêng, không gọi Gemini. Giao diện sáng và tối đã được xem trên Chrome với nhiều kích thước cửa sổ, chưa kiểm tra trên điện thoại vật lý. Quản lý lịch sử nâng cao và chuyển nhân viên vẫn còn trong kế hoạch.

## 7A.1 · Chọn xe theo cỡ và ngân sách · 30/12/2026

- FE `bc951fc` và BE `9ec15bc` kèm thay đổi cục bộ. [Trang tư vấn](../../web/src/features/support/Chat.tsx) giữ thứ tự mẫu cần thử, thu gọn danh sách cũ và ghi rõ số tiền chênh khi khách yêu cầu xem xe ngoài mức giá. Nút đổi ngân sách chỉ hiện cho phản hồi cuối đúng phiên bản.
- FE đạt 170/170 bài, lint và build thành công. [Kịch bản Chrome](../../web/scripts/check-chat-budget.cjs) đạt chín lượt, gồm tải lại, chọn xe thứ hai, xem nguồn và đổi mức tối đa. Thử thêm trên màn 360 px, bỏ màu đỏ vẫn giữ chiều cao và trần giá, xóa bộ nhớ ẩn nút đổi mức.
- [Cách thử trên máy thành viên](../../web/README.md#thử-tư-vấn-theo-ngân-sách-và-chiều-cao). Kết quả phụ thuộc giá, tồn và bảng cỡ đã duyệt. Chưa chạy Gemini trực tiếp hoặc chuyển cho nhân viên thật.

## 7A · Kết nối trang tư vấn với Laravel · 30/12/2026

Bản kiểm tra cục bộ dựa trên FE `8d00f3c` và BE `82ae483`, kèm các thay đổi đang làm ở hai nhánh. [Cách thử trên web](../../web/README.md#thử-trợ-lý-mua-xe-trên-web) · [Phạm vi](#pham-vi) · [Nhật ký](#bao-cao)

- [Trang tư vấn và lịch sử](../../web/src/features/support/Chat.tsx) gọi [sáu API](../../web/src/features/support/api.ts) để liệt kê, tạo, mở phiên, đọc tin, gửi tin và xóa bộ nhớ. Khách và người đăng nhập dùng phiên Laravel. Chỉ tạo cuộc trò chuyện khi gửi tin đầu.
- [Đồng bộ hội thoại](../../web/src/features/support/useChat.ts) giữ mã yêu cầu khi gửi lại sau mất phản hồi. Nếu gặp 409, tải lại phiên, giữ bản nháp và chờ người dùng gửi. Khi gặp 429, FE đếm ngược theo `Retry-After` mà BE cho phép trình duyệt đọc qua CORS.
- Mỗi lượt có cả phiên bản ngữ cảnh và bộ lọc. Khi đổi phiên, bỏ kết quả đến muộn. Người dùng có thể cho phép tra kho tri thức từng câu. Xóa bộ nhớ vẫn giữ lịch sử.
- Đã thử trên Chrome với API và MySQL riêng. Tải lại 14 tin sau khi gửi từ hai tab, kiểm tra thêm phiên 54 tin qua hai trang, mở đúng SKU `GES3-A-M`, đổi tài khoản rồi bấm Back và kiểm tra khách khác không thể đọc phiên. Đã thử ở chiều rộng 360, 390 và 1.300 px.
- FE đạt 168/168 bài, lint và build thành công. Nhóm kiểm thử BE liên quan đạt 120/120 bài, 3.980 kiểm tra. Đã kiểm tra trang `/tu-van` gọi danh sách phiên trả 200 trên cổng 5173 và 8080. Chưa đánh giá câu trả lời Gemini trực tiếp trong đợt này.

**Còn lại** · Hoàn thiện giao diện, bổ sung xem nguồn và 3D trên thẻ, quản lý lịch sử nâng cao, chuyển cho nhân viên và đo thời gian phản hồi. Màn quản trị vẫn [dùng dữ liệu mẫu](../../web/src/features/support/StaffChatDemo.tsx). Chưa có PR hoặc xác nhận duyệt chéo cho 7A.

> Các nhận xét bên dưới về giao diện mẫu thuộc bản kiểm tra ngày 29/12 và các mốc trước. Đối chiếu [phạm vi hiện tại](#pham-vi) khi giao việc.


<a id="ra-soat-2912"></a>

## Lịch sử sau khi ghép BE #44 · 29/12/2026

**Bản develop** · FE [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) · BE [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) · [Sáu mã việc](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Nhật ký](#bao-cao)

| Đã xong chức năng chính | Còn một phần hoặc chờ kiểm chứng | Chưa có bản tích hợp hoặc bằng chứng |
|---|---|---|
| — | `FE-TK-1` | `FE-TK-2`, `FE-TK-3`, `FE-TK-4`, `FE-TK-5`, `FE-TK-6` |

**Đã làm và kiểm chứng.** Đã có bố cục chat, lịch sử, thẻ sản phẩm minh họa và màn hình quản trị hội thoại. Khi gọi riêng API, tạo phiên 201, nhận trả lời 200, gửi lại cùng UUID trả đúng mã tin. Tài khoản khác đọc lịch sử bị chặn 404.

**Lỗi và phần chưa hoàn thành.** Nhập nội dung tại `/tu-van` hiện chỉ cập nhật `useDemo`. [Chat.tsx](../../web/src/features/support/Chat.tsx) nhập danh sách xe mẫu, trình duyệt không gọi API chat. Chưa có luồng nhân viên thật. Dữ liệu mẫu có thể khiến người xem hiểu nhầm giá, tồn và nguồn.

### Việc cần làm tiếp

1. **30/12 · Phiên và lịch sử.** Tách lớp gọi HTTP trong thư mục support, dùng cấu hình CSRF hiện có. Với tiền tố `/api/v1`, dùng GET và POST `/chat/sessions`, GET `/chat/sessions/{id}`. Đọc GET `/chat/sessions/{id}/messages`, truyền `after_id` theo `meta.after_id` khi `has_more`. Gộp theo `ma_tin_nhan` và giữ thứ tự.
2. **30–31/12 · Gửi thật.** POST vào đường dẫn messages với `ma_yeu_cau` dạng UUID, `noi_dung` và `phien_ban_bo_loc` vừa đọc, kể cả số 0 đầu phiên khi hỏi bot. Thiếu trường phiên bản có thể chỉ lưu tin khách. Nếu mất phản hồi, thử lại cùng UUID và nội dung. Với 409 phiên bản cũ, tải lại tiêu chí và hỏi khách trước khi gửi yêu cầu mới.
3. Hiển thị tiêu chí, giá, mã biến thể, nhãn minh họa và nguồn do API trả. Không dùng xe mẫu bù vào kết quả rỗng. Thiếu bảng cỡ thì hỏi thêm hoặc báo chưa có căn cứ. Hủy yêu cầu đang chạy khi đổi phiên hoặc đổi tài khoản.
4. **02–04/01 · Nhân viên.** Sau khi BE có handoff, nối nút yêu cầu hỗ trợ, hàng chờ quản trị, nhận phiên, trả lời và đóng. Chặn gửi trùng khi chuyển chế độ. Nếu chưa có API thì vẫn ghi rõ là mô phỏng.

### Kiểm tra trước khi báo hoàn thành

FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. Chạy từ `CNM/web` sau khi cài thư viện. Đối chiếu [dữ liệu API của tin nhắn](https://github.com/ThoKhang/CNM-be/blob/96a3c46/api/app/Http/Controllers/ChatMessageController.php). Các bài FE hiện tại chưa chứng minh luồng tư vấn thật.

```powershell
npm.cmd test
npm.cmd run build
```

**Điều kiện đạt.** Thử khách vãng lai và hai tài khoản, trên điện thoại và desktop. Tạo hơn 12 tin, F5, chuyển phiên, mở hai tab, gửi lại cùng UUID và thử xem phiên của người khác. Lưu ảnh Network đã che dữ liệu và mã tin trước, sau.

Ghi kết quả thực tế vào [nhật ký](#bao-cao) kèm hai mã commit và bằng chứng đã che dữ liệu. Gửi bản thảo cho Châu ngày 31/12, hoàn tất tự kiểm trước 05/01/2027, duyệt chéo 06/01 và chốt nội bộ 07/01.

> **Lịch sử trước BE #44.** Các nhận xét và việc dự kiến trong những lần rà soát bên dưới phản ánh phiên bản khi đó. Dùng [mục hiện tại](#hien-tai) và [sáu mã việc đã cập nhật](#pham-vi) để giao việc tiếp.

## Lịch sử rà soát ngày 29/12/2026 trước BE #44

[Việc được giao](#pham-vi) · [Ca tự kiểm](#tu-kiem) · [Báo cáo và kiểm thử](#bao-cao) · [Cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai)

<a id="sau-merge-2912"></a>

**Làm FE-TK-2 trước.** Bắt đầu từ việc gửi, lưu, đọc lại và cách ly phiên. Có thể hoàn thành phần này khi chưa có khóa Gemini. [FE #29](https://github.com/ThoKhang/CNM/pull/29) ở `9e91b50` chỉ thay đổi hồ sơ của Châu. [BE #39](https://github.com/ThoKhang/CNM-be/pull/39) ở `668fa96` là phần kho tri thức của Khang.

| Mã việc | Đã có | Cần làm |
| --- | --- | --- |
| FE-TK-1 · K12 | Đã có [trang tư vấn, lịch sử](../../web/src/App.tsx#L91) và [giao diện nhân viên](../../web/src/features/admin/Admin.tsx#L55). Trang tư vấn đã mở được trong đợt trước. | Kiểm tra trạng thái trống, lỗi, bàn phím, màn hình 390 px và desktop. |
| FE-TK-2 · Phiên và tin | BE có năm API và cơ chế chống lặp. FE hiện lấy `threads` từ `useDemo`. | Dùng phiên thật, gửi có UUID, phân trang, tải lại và xóa bộ nhớ đệm khi đổi chủ. |
| FE-TK-3, 6 · Tư vấn | Có bong bóng tin, thẻ mẫu và phần lịch sử. Kho có 67 mã nháp, 0 nguồn công khai. | Chờ BE trả SKU, nguồn hợp lệ và tiêu chí. Bổ sung hỏi lại khi thiếu năm, thị trường hoặc cỡ. Đo tốc độ toàn lượt. |
| FE-TK-4 · A13 | Đã có giao diện `staff` và trạng thái chờ mô phỏng. | BE chưa mở thao tác chuyển người, nhận và đóng phiên. Cần kiểm quyền và ngừng bot khi nhân viên nhận. |
| FE-TK-5 · Bàn giao | Lint, 139/139 bài FE và build đạt ở `9e91b50`. | Chưa kiểm chứng hội thoại thật xuyên suốt hoặc bàn giao B04. |

### 1. Lỗi hiện tại ở giao diện tư vấn

Tại [Chat.tsx](../../web/src/features/support/Chat.tsx#L96), `send()` tự tạo ID bằng `Date.now()` và gọi `example(s)`, còn [History](../../web/src/features/support/Chat.tsx#L19) đọc cùng dữ liệu React. Khi không tìm thấy ID, mã chọn `threads[0]`. Vì vậy trả lời có vẻ hợp lý trên màn hình vẫn có thể là câu mẫu và đường dẫn sai có thể hiện nhầm cuộc trò chuyện.

1. Mở `/tu-van`, gửi một câu có nội dung dễ nhận biết, xem Network, tải lại rồi mở `/tai-khoan/tu-van` khi đăng nhập. Kiểm tra có bản ghi đúng ID từ API. Thử thêm phiên không tồn tại và danh sách trống. Nếu sai ID, báo phiên không khả dụng và cho chọn lại. Không tự thay bằng phiên đầu tiên.
2. Tách dữ liệu minh họa sang chế độ demo rõ ràng. Khi dùng API thật, bỏ `example()`, thông tin khách cố định và đường dẫn tự xác nhận đã có nhân viên. Nếu API lỗi, giữ bản nháp để thử lại. Không tự dựng câu trả lời, sản phẩm hoặc trạng thái thành công.
3. Bắt đầu với [client HTTP của dự án](../../web/src/lib/http/client.ts) và [hợp đồng phiên chat](https://github.com/ThoKhang/CNM-be/blob/develop/docs/chat/CHAT_API_DOCUMENTATION.md). Giữ cookie phiên và CSRF, không tự gửi ID chủ hoặc vai trò. Dùng chuỗi cho các ID do Laravel trả.

### 2. Nối năm API theo thứ tự

Các đường dẫn trong bảng dùng tiền tố `/api/v1`. Tạo một module gọi API riêng dùng cho cả Chat và History. Khi thay phiên hoặc tài khoản, hủy yêu cầu cũ và bỏ qua phản hồi đến muộn.

| Bước | Gọi API | Cách xử lý và kiểm tra |
| --- | --- | --- |
| Danh sách | `GET /chat/sessions?page=1&per_page=12` | Đọc `data` và `meta.last_page`. Danh sách rỗng hiện nút tạo mới. Không tạo thêm phiên khi chỉ tải lại trang. |
| Phiên mới | `POST /chat/sessions` với `{}` | Chờ 201, lấy `data.ma_phien_chat`, gắn vào `?phien=`. Chặn bấm đôi khi đang tạo. |
| Mở lại | `GET /chat/sessions/{id}` | Kiểm đúng phiên và `chi_doc`. Nếu 404, xóa tin đang hiện và tải lại danh sách. Với phiên đã đóng, cho mở phiên mới. |
| Lịch sử | `GET /chat/sessions/{id}/messages?after_id=0&per_page=12` | Đọc theo thứ tự API. Dùng `meta.after_id` cho lượt kế, tải tiếp nếu `meta.has_more`. Gộp theo `ma_tin_nhan`. Thử 13 tin để đi qua hai trang. |
| Gửi | `POST /chat/sessions/{id}/messages` | Một lần chủ động gửi dùng một `crypto.randomUUID()` làm `ma_yeu_cau` cùng `noi_dung` dài 1–1.000 ký tự. Thử lại sau mất mạng giữ nguyên cả mã và nội dung. Gộp tin tạm với kết quả 201 hoặc 200 theo UUID. |

Khi `trang_thai = da_luu`, dừng hiệu ứng gửi và hiển thị “Đã lưu”. Bản BE này chỉ lưu câu hỏi. Nếu người dùng sửa nội dung thành tin mới thì cấp UUID mới. Khi 409, đọc mã lỗi để phân biệt đổi nội dung và phiên chỉ đọc. Với 403 dừng gửi, 422 hiện lỗi, 429 chờ `Retry-After`. Thử mất phản hồi sau khi máy chủ đã lưu, F5 vẫn phải có đúng một tin.

### 3. Nối tư vấn và nhân viên khi BE sẵn sàng

- **Nguồn và cỡ xe** · Giữ riêng SKU, năm và thị trường theo phản hồi máy chủ. Thử đang xem Revolt 2 nhưng hỏi Advanced 2, hoặc hỏi Escape 3 đời 2025 khi chỉ có tài liệu US 2024. Khi BE báo mâu thuẫn, hiển thị yêu cầu xác nhận và giữ câu hỏi. Theo [phiếu BE](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-van-tho-khang.md#hien-tai), lỗi chọn nguồn nằm tại BE. FE không tự đoán bản xe.
- **Trích dẫn** · Chỉ mở `GET /api/v1/chat/knowledge/{code}/{version}` từ mã và phiên bản BE trả. Nếu 404, báo tài liệu không còn khả dụng. Không dùng nháp hay tự đổi sang phiên bản khác. Với cỡ giao nhau hiển thị cả hai, khi không có khung phù hợp thì hướng dẫn hỏi nhân viên. Giá và tồn lấy theo cùng SKU hiện hành.
- **Nhiều lượt và đơn riêng** · Đổi ngân sách trong cùng phiên phải giữ mẫu và chiều cao nếu người dùng chưa đổi. Khi tra đơn cần đăng nhập và chỉ mở đơn của chính chủ. Xóa tin, bộ lọc và yêu cầu còn chờ khi đổi tài khoản.
- **Tiếp quản** · Sau khi có API, nối yêu cầu, chờ, nhận, trả lời và đóng. Dùng kênh quản trị riêng. Khi hai nhân viên cùng nhận chỉ một người thành công, bot dừng trả lời. Dừng tải định kỳ khi đóng phiên hoặc rời trang.
- **Trình xem 3D** · Đợt trước 5 đường dẫn GLB trả 200. [scene.ts](../../web/src/features/studio/scene.ts#L200) vẫn dùng `makeBicycle`. Khi nối GLB, kiểm đúng mẫu sau chuyển xe nhanh và phương án dự phòng khi tệp lỗi. Ghi minh chứng riêng với chat.

### 4. Tự kiểm và ghi bằng chứng

Từ `CNM/web`, chạy `npm run lint`, `npm test`, `npm run build`. Dùng `npm run dev` nếu Vite chưa chạy. Với API thật, thử khách vãng lai, hai tài khoản, hai tab, F5, mất mạng và trả lời muộn. Chụp Network đã che cookie, ghi mã phiên rút gọn và số tin trước/sau thử lại. Kiểm điều hướng bằng bàn phím và chiều rộng 390 px.

Khi chạy `scripts/check-auth.cjs` với Chrome và `playwright-core`, đợt này [bước Back sau đăng xuất](../../web/scripts/check-auth.cjs#L206) quá 6 giây một lượt rồi đạt khi chạy lại. Theo dõi cùng Minh Huy, ghi chuỗi URL khi tái hiện. Chưa có bằng chứng quy cho chat hay hồ sơ mới.

Mốc phối hợp 31/12 là demo lưu tin và bàn giao bản thảo cho Châu. Trước B04 ngày 04/01, tách thời gian từ bấm gửi đến phản hồi hữu ích khỏi thời gian lưu tin và truy hồi BE. Ghi số mẫu, p50, p95 và các ca chưa chạy. Bổ sung bằng chứng thật trước 05/01.

---

> **Lịch sử trước đợt ghép này.** Các mục từ 28/12 trở về trước phản ánh phiên bản cũ. Xem [việc hiện tại](#hien-tai) và [nhật ký sau merge](#bao-cao) khi bắt đầu làm.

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

Các hướng dẫn trong phần này gắn với phiên bản cũ. Dùng [kết quả mới nhất](#hien-tai) để chọn việc tiếp theo.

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

Ngày cạnh mã là lịch gốc. Phần in đậm ghi [tiến độ ngày 01/01/2027](#hien-tai). Ô đánh dấu dành cho thành viên tự xác nhận sau khi có minh chứng.

- [ ] **FE-TK-1 · 20–22/12** — **Đã có trang tư vấn và khung chat nổi dùng chung.** Kiểm lại điều hướng bàn phím, gửi lại, trạng thái chờ và thu nhỏ khi có tin mới ở cả trang chủ và trang tư vấn.
- [ ] **FE-TK-2 · 25–28/12** — **Đã có lịch sử, đồng bộ tin và khôi phục khi gửi lại.** Đã thử phân trang, giữ UUID, gộp tin theo ID, xóa bộ nhớ và đổi tài khoản. Cần thử quản lý danh sách dài và bộ lọc trên toàn bộ lịch sử.
- [ ] **FE-TK-3 · 29–30/12** — **Đã có thẻ và nguồn. Bản sửa hiển thị phụ kiện còn ở máy.** Kiểm lại chức năng xem nguồn chi tiết, liên kết mô hình 3D nếu có, kiểm tra cỡ còn thiếu và luồng tra đơn riêng.
- [ ] **FE-TK-4 · 31/12–02/01** — **Tạm hoãn K12-11 và A13-01 đến A13-05 theo phạm vi hiện tại.** Khi mở lại phạm vi này, bổ sung yêu cầu gặp nhân viên, nhãn chờ và các thao tác tìm, nhận, trả lời, đóng phiên. Chặn bot chen lời, polling có dừng, xử lý timeout, 429 và retry.
- [ ] **FE-TK-5 · 03–06/01** — **Ưu tiên kiểm riêng tư, bản dựng sạch và B06. Hoãn kiểm tiếp nhận chat.** Cần kiểm tra trên máy mới, ghi SHA sau khi commit và gửi minh chứng đã che dữ liệu cho Châu.
- [ ] **FE-TK-6 · 27/12–04/01** — **Đã thử đổi từ xe sang phụ kiện. Còn chốt FE, đo lại độ trễ và chấm B04.** Cần cho sửa riêng từng tiêu chí, đo thời gian đến kết quả có ích đầu tiên và đến khi hoàn tất.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Trần Văn Thọ Khang qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K12 · Chatbot tư vấn | Toàn bộ 11 dòng | 02/01 |
| A13 · Quản lý chatbot | Toàn bộ 5 dòng | 02/01 |

<a id="tu-kiem"></a>

## Tình huống phải tự kiểm

- [ ] **FE-TK-2 · Lưu tin thật** — Tạo phiên, gửi 13 tin, thử lại một UUID, tải hết hai trang, F5, mở phiên sai và đổi tài khoản. Không lặp tin, không hiện phiên đầu thay cho phiên sai, không có lời bot tự sinh từ mẫu.

- [ ] **FE-TK-T1** — Chọn thẻ xe đúng SKU, nhãn mở đúng nguồn. Không có bảng cỡ thì không khẳng định kích thước.
- [ ] **FE-TK-T2** — Đổi tài khoản, quay lại tab, mở ID phiên khác đều không lộ lịch sử.
- [ ] **FE-TK-T3** — Hai lần gửi cùng mã không nhân đôi. Hoãn kiểm tra phần admin tiếp nhận, trả lời và đóng phiên đến khi mở lại phạm vi hỗ trợ trực tiếp.

- [ ] **FE-TK-T4** — Đổi tiêu chí rồi chuyển phiên khi đang chờ, chat cũ không hiện nhầm. Gửi bảng p50/p95 theo luồng và clip chọn nguồn cho NC.

**Bằng chứng cần có** — Clip hội thoại có nguồn, từ chối chéo tài khoản, chuyển người thật, trạng thái mạng lỗi và phiên bản FE dùng khi demo.

**Phần đưa vào báo cáo chung** — Mô tả kho nguồn, chọn đoạn, cơ chế ngăn lộ đơn, kết quả đánh giá và giới hạn. Tổng hợp cặp commit, cách dựng lại và biên bản bàn giao với NC. Gửi bản đầu cho NC trước 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

<a id="bao-cao"></a>

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

**Kết quả hiện tại** · [Kiểm tra chung ngày 01/01/2027](#hien-tai). Các dòng kiểm tra chung do người rà soát ghi. Thành viên bổ sung kết quả tự kiểm và người duyệt xác nhận riêng.

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 01/01/2027 (UTC+7) | Kiểm tra chung · FE-TK · K12-05, K12-07, B04 | [Rà soát sau merge](#hien-tai) | `e0b9385` | `7abc19e` | Trên develop trả đúng bình 239.000 ₫. Bản máy đã sửa nhãn và qua hai ca Chrome. | Đưa thay đổi lên PR và đo đủ bảy vòng. |
| 31/12/2026 (UTC+7) | Kiểm tra chung · FE-TK | [Sau khi ghép PR #38](#kiem-tra-3112) | `91af4a5` | `a6e655f` | 7A, 7A.1 và 7B đạt với 137 nguồn công khai thử. | Nối K12-11 và A13, bổ sung ca thiếu cỡ và tiền tố SKU. |
| 30/12/2026 (UTC+7) | Kiểm tra chung · FE-TK · K12, A13 | [Đối chiếu sau merge](#kiem-tra-3012) | `77d0f7e` | `4dd5d5a` | Kịch bản Chrome 7A.1 và 7B đạt trên máy thử. Tiền tố DH01-DEN- cho kết quả khác danh sách xe. | Kiểm lại ca truy vấn và xây dựng chuyển nhân viên. Chưa đo Gemini thật. |
| 25/12/2026 · **Kiểm tra chung** | FE-TK-1, 5 · K12, A13 | Đã tích hợp FE, cập nhật hướng dẫn ở `a68cc9b` | `7954182` | `7dcdc53` | 40/40 bài FE đạt. Đã xem 82 đường dẫn ở hai cỡ. Chat dùng kịch bản | Nối phiên và nguồn, đo T4 |
| 27/12/2026 · **Kiểm tra chung sau 6 PR** | FE-TK-1 đến FE-TK-6 · K12, A13, B04, B06 | [Rà màn tư vấn, lịch sử và hỗ trợ trực tiếp](#sau-6-pr) | `c274890` | `d6ff801` | Câu trả lời và phiên còn lấy từ dữ liệu mẫu. | Ghép API phiên trước, sau đó thẻ SKU, nguồn, chuyển nhân viên và đo. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | FE-TK-1, 2, 4 · K12, A13 | Có khung tư vấn, lịch sử, thẻ xe và màn nhân viên. Đối chiếu tích hợp sau khi BE đã có phiên. | [#13](https://github.com/ThoKhang/CNM/pull/13) · `5aae155` và `cdebafb` | BE `7fc40ba` + dữ liệu 3D cục bộ | [Chat](../../web/src/features/support/Chat.tsx) còn đọc dữ liệu mẫu, chưa gọi API lịch sử. | 29/12 nối tạo phiên, gửi và đọc tin. |
| 28/12/2026 · [Tổng hợp từ mã và kiểm thử](#moc-2812) | Tích hợp FE · K04, K06 | Sửa TS6133 ở Manage, sửa điều hướng Đi Học 01 và kiểm liên kết phòng 3D cùng bộ dữ liệu BE. | `cdebafb` + sửa cục bộ | BE `7fc40ba` + dữ liệu 3D cục bộ | [Chi tiết](../../web/src/features/catalog/Product.tsx) đọc đủ 5 xe, cỡ L hết hàng không thêm được, giữ tham số khi chuyển sang mã cũ. | Ghi SHA sau khi chia sẻ bản sửa. Kiểm lại trên máy khác. |
| 29/12/2026 · **Kiểm tra chung** | FE-TK-1 đến FE-TK-6 · rà soát | [Chat.tsx](../../web/src/features/support/Chat.tsx) · Đã có giao diện tư vấn mẫu. Chưa nối phiên, tin nhắn, trả lời có nguồn và tiếp quản thật. | [e2af8a5](https://github.com/ThoKhang/CNM/commit/e2af8a54a985834b8c74ed9f3afad81cc92cdab7) | [fe99596](https://github.com/ThoKhang/CNM-be/commit/fe9959600ddc2d364440930539d4f5fe98069aac) | [Kết quả kiểm tra](#kiem-tra-3112) · Lint không có cảnh báo, 139/139 test đạt và build thành công. | Nối phiên và tin nhắn trước, sau đó thử thẻ xe có nguồn và bàn giao cho nhân viên. 31/12 · tích hợp, 04/01 · B04 |
| 29/12/2026 · **Sau merge** | FE-TK-1, 2, 3, 5 · K12 | Đối chiếu [Chat và History](../../web/src/features/support/Chat.tsx) với API phiên và nguồn đã merge. | FE `9e91b50`, không có PR chat FE mới | [#39](https://github.com/ThoKhang/CNM-be/pull/39) · `668fa96` | Lint, build và 139/139 bài đạt. Chat vẫn dùng dữ liệu mẫu. | [Nối phiên và tin](#sau-merge-2912), báo riêng các phần chờ BE. |
| 29/12/2026 · **Rà soát sau BE #44** | FE-TK-1 đến FE-TK-6 | Trang tư vấn và lịch sử đang chạy mẫu. Nhiệm vụ đầu tiên là gửi một lượt tư vấn thật và đọc lại sau khi tải trang. | [2c1e769](https://github.com/ThoKhang/CNM/commit/2c1e769) | [96a3c46](https://github.com/ThoKhang/CNM-be/commit/96a3c46) | FE đạt 162/162 bài Node, lint và build. Script Chrome chạy riêng. [Chi tiết và cách kiểm](#ra-soat-2912) | Khang nối API chat và luồng chuyển nhân viên. Minh Huy hỗ trợ kiểm phiên, Huỳnh và Đức Huy cùng kiểm thẻ xe và SKU. |
| 30/12/2026 · **7A** | FE-TK-1, 2, 3, 5, 6 · K12 | [Nối chat và lịch sử với API](../../web/src/features/support/useChat.ts), thẻ SKU và nguồn | `8d00f3c` + thay đổi cục bộ | `82ae483` + 6F và CORS cục bộ | [Kiểm tra Chrome](../../web/scripts/check-chat.cjs), 168/168 bài FE, lint và build đạt | Tiếp tục giao diện, lịch sử nâng cao và bàn giao nhân viên. |
| 30/12/2026 · **7B** | FE-TK-1, 2, 3 · K12 | [Tư vấn tại trang chủ](../../web/src/features/support/HomeChat.tsx), mở 3D và đọc nguồn trên thẻ | `bc951fc` + sửa cục bộ | `9ec15bc` + 7A.1 cục bộ | 172/172 bài FE, lint và build đạt. [Kịch bản 7B](../../web/scripts/check-home-chat.cjs) mở đúng phiên sáu tin. | Thử bàn phím điện thoại thật và kiểm tra lại sau khi ghép. |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| K12-05 · 01/01/2027 | Đổi từ xe dưới 10 triệu sang bình nước rẻ nhất | Không giữ ngân sách, đúng SKU, không hiện cỡ khung vô nghĩa | Đúng CP24-A và giá, bản merge còn `khong_ap_dung` | Còn lỗi trình bày trên develop | [Kiểm tra chung](#hien-tai) |
| 7A đến 7B · 31/12/2026 | Chạy chat khi chỉ có nháp rồi tái lập 137 mã công khai | Có nguồn hợp lệ và tư vấn đúng điều kiện | Thiếu nguồn khi toàn nháp, cả ba kịch bản đạt sau khi tái lập | Đạt với dữ liệu đã duyệt | [Kết quả chung](#kiem-tra-3112) |
| FE-TK-T1 · 30/12/2026 | Chrome 1366, 360 và 320 px. Hỏi xe đi học dưới 7 triệu, cao 175 cm, xem xe ngoài mức giá. | Giữ tiêu chí, mở đúng mẫu 3D và đoạn nguồn, không kết luận vừa cỡ khi thiếu bảng. | Đi Học 01 mở đúng phòng 3D, nguồn Giant Escape 3 hiện khung M. Mô phỏng nguồn 404 không hiện đoạn cũ. | Đạt trên dữ liệu thử | [7B](../../web/scripts/check-home-chat.cjs) · [7A.1](../../web/scripts/check-chat-budget.cjs) |
| FE-TK-T2 | — | — | — | Chưa chạy | — |
| FE-TK-T3 | — | — | — | Chưa chạy | — |
| FE-TK-T4 | — | — | — | Chưa chạy | — |
| FE-TK-1, 5 · kiểm tra nền · 25/12/2026 | Chrome 390 và 1440 px, mở `/tu-van` và thư viện giao diện | Hiển thị trang và nhận diện nguồn dữ liệu | Có giao diện tư vấn, câu trả lời cục bộ | Đạt hiển thị, chưa kiểm RAG | [Mã chat](../../web/src/features/support/Chat.tsx) |
| FE-TK-2 · sau 6 PR · 27/12/2026 | Rà hàm send và dữ liệu lịch sử trong Chat.tsx | Tin và lịch sử lấy từ API theo đúng chủ | useDemo và example(s) tạo nội dung cục bộ | Chưa tích hợp | [Hội thoại](../../web/src/features/support/Chat.tsx#L128) |
| K06 · tích hợp phòng xe · 28/12/2026 | Mở từng trang, xem ảnh, xoay và phóng to rồi quay lại ảnh | Đúng giá, SKU và mô hình | 5/5 API chi tiết trả 200. Kiểm thêm Đi Học 01 cỡ L và chuyển hướng cũ | Đạt trên máy chung | [Viewer](../../web/src/features/studio/Viewer.tsx) |
| FE-TK-2 · tích hợp · 28/12/2026 | Mở trang tư vấn và lịch sử bằng phiên khách | Đọc phiên và tin từ Laravel | Còn dữ liệu React, chưa có gọi API chat | Chưa ghép | [Chat](../../web/src/features/support/Chat.tsx) |
| Tư vấn · 29/12 | Đọc luồng gửi tại Chat.tsx | Lưu và nhận qua API | Vẫn dùng useDemo và example() | **Chưa nối** | [Chat.tsx](../../web/src/features/support/Chat.tsx) · [Mốc kiểm tra](#hien-tai) |
| Mô hình xe · 29/12 | Kiểm tra tệp và đường dựng trong scene.ts | Tải đúng mẫu được chọn | 5 GLB trả 200, trình xem đang dùng makeBicycle | **Mới đạt phần tệp** | [scene.ts](../../web/src/features/studio/scene.ts) · [Mốc kiểm tra](#hien-tai) |
| FE-TK-2 · Sau merge 29/12 | Đọc luồng gửi, lịch sử và đường dẫn phiên | Tin hiển thị theo phiên ở MySQL | `threads` của React và câu `example()` vẫn còn. Chưa chạy E2E chat thật. | **Chưa tích hợp** | [Hàm gửi](../../web/src/features/support/Chat.tsx#L119) |
| FE-TK-5 · Sau merge 29/12 | Lint, test, build và hai lượt Chrome với API giả lập của check-auth | Không lỗi, Back về đúng đích đăng nhập | 139/139 bài tự động. Một lượt Back timeout, lượt sau đạt trọn bộ. | Theo dõi điều hướng riêng | [Bước 206](../../web/scripts/check-auth.cjs#L206) |
| FE-TK-2, 5, 6 · 30/12 | Chrome, MySQL thử, hai tab, mất phản hồi, 409, F5 và xóa bộ nhớ | Không trùng tin, không tự gửi khi xung đột, giữ tin cũ, chặn khách khác | 14 tin sau tải lại và sau xóa bộ nhớ, khách khác không thấy tin | Đạt trên máy thử | [Kịch bản](../../web/scripts/check-chat.cjs) · [Kiểm thử FE](../../web/tests/chat.test.mjs) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trần Văn Thọ Khang | — | — | Chưa tự xác nhận |
| Nguyễn Huỳnh | — | — | Chưa duyệt |
