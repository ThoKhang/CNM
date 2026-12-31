# Chạy và phát triển giao diện React

Mở PowerShell trong **`CNM/web`**, nơi có `package.json`. Dùng Node.js 24 kèm npm. Máy kiểm thử dùng Node.js 24.15.0. Nếu dùng Node.js 22 thì cần từ 22.22.0 cho phiên bản React Router trong dự án. Trên macOS hoặc Linux, thay `npm.cmd` bằng `npm`.

## 1. Chạy giao diện

**Lần đầu** sau khi lấy mã nguồn hoặc khi `package-lock.json` thay đổi, cài đúng các phiên bản của nhóm rồi chạy Vite.

```powershell
npm.cmd ci
npm.cmd run dev
```

**Các lần tiếp theo** chỉ cần chạy lệnh sau trong `CNM/web`.

```powershell
npm.cmd run dev
```

Mở [http://localhost:5173](http://localhost:5173/). Lưu tệp trong `src` để xem thay đổi. Bấm **Ctrl+C** trong terminal đang chạy để dừng. Nếu cổng 5173 đang được dùng, kiểm tra xem trang đã chạy chưa. Vite giữ cố định cổng này để khớp với CORS của Laravel.

### Xem giao diện VELO7

Mở [thư viện giao diện](http://localhost:5173/giao-dien) và gõ tên hoặc mã trên Figma. Thư viện có 23 màn hình khách hàng, 22 màn hình quản trị, 8 mẫu email và 31 trạng thái bổ sung. Trang chi tiết và sản phẩm liên quan đọc dữ liệu từ Laravel. Xem mục 2 để nạp xe mẫu.

| Muốn thử | Bắt đầu tại |
| --- | --- |
| Chuyển mẫu, xoay xe và thu phóng | [Trải nghiệm 3D](http://localhost:5173/xe-3d) |
| Tìm hiểu VELO7 và các cách chọn xe | [Về VELO7](http://localhost:5173/gioi-thieu) |
| Chọn xe, tìm kiếm, lọc và lưu yêu thích | [Trang chủ](http://localhost:5173/) hoặc [Danh sách xe](http://localhost:5173/xe-dap) |
| Đổi giữa khung M còn hàng và khung L hết hàng | [Đi Học 01](http://localhost:5173/san-pham/di-hoc-01) |
| Sửa giỏ, chọn sản phẩm và kiểm tra giá, tồn kho | [Giỏ hàng](http://localhost:5173/gio-hang) |
| Thử luồng đăng ký và xem mẫu thư xác thực | [Tạo tài khoản](http://localhost:5173/dang-ky) và [Mẫu email](http://localhost:5173/email/xac-thuc) |
| Chọn địa chỉ, xem báo giá và đặt đơn | [Giỏ hàng](http://localhost:5173/gio-hang) và [Đơn hàng của tôi](http://localhost:5173/don-hang) |
| Xem hồ sơ, địa chỉ và đánh giá | [Tài khoản](http://localhost:5173/tai-khoan) |
| Hỏi về xe, xem biến thể được gợi ý và mở lại cuộc trò chuyện | [Tư vấn](http://localhost:5173/tu-van) |
| Xem biểu đồ, quản lý sản phẩm, kho, đơn hàng và thanh toán | [Quản trị](http://localhost:5173/admin) |

Giỏ hàng và đặt hàng mặc định dùng API Laravel với phiên khách hàng Sanctum. Chọn sản phẩm trong giỏ, chọn hoặc thêm địa chỉ ở `/thanh-toan`, xem báo giá rồi xác nhận đặt hàng. Đặt xong, khách tới thẳng `/orders/{mã}/payment` để trả tiền, còn `/don-hang` hiển thị các đơn của khách hàng. Luồng Stripe thật từ chi tiết đơn dùng chế độ `api`, là mặc định khi bỏ trống `VITE_PAYMENT_MODE`.

Trang [Đăng nhập](http://localhost:5173/dang-nhap) gọi Laravel để tạo phiên tài khoản. Để thử API bằng token phát triển, cấp quyền `cart` và `orders` cho tài khoản khách hàng mẫu theo mục chạy Postman trong `CNM-be/docs/cart/CART_API_DOCUMENTATION.md`. Để xem giỏ hàng mô phỏng, đặt `VITE_CART_MODE=mock` trong `.env.local` và khởi động lại Vite.

Sổ địa chỉ gọi `/api/v1/me/addresses` và cho xem trước khi thiếu phiên hoặc mất kết nối. Địa chỉ thêm trong chế độ xem trước chỉ tồn tại trong tab cho đến khi tải lại trang. Mô-đun Stripe có [chế độ thử riêng](http://localhost:5173/thanh-toan/stripe).

### Thử trợ lý mua xe trên web

Chạy [backend và kiểm tra kết nối](#2-thử-kết-nối-backend) trước. Mở [Tư vấn](http://localhost:5173/tu-van) bằng phiên khách hoặc tài khoản khách hàng. Dùng cùng tên máy `localhost` cho React và Laravel để trình duyệt gửi đúng cookie. Máy chủ tạo phiên khi bạn gửi tin đầu tiên.

1. Gửi **Xe địa hình**. Nếu có ít nhất hai gợi ý, hỏi tiếp **Chiếc thứ hai**, rồi **Còn khung và lốp thì sao?** trong cùng cuộc trò chuyện. Đối chiếu tên xe, giá, SKU và nguồn nếu có. Bấm thẻ xe để xem biến thể được chọn.
2. Tải lại trang hoặc chọn phiên trong lịch sử. Với khách vãng lai, dùng lại trình duyệt và phiên đã gửi tin. Tài khoản khách hàng có thêm [Lịch sử tư vấn](http://localhost:5173/tai-khoan/tu-van).
3. Nhập **Chọn xe gravel cho đường hỗn hợp** và để trống ô Gemini. Bạn vẫn thấy **Tài liệu VELO7** khi có bài phù hợp đã duyệt. Nếu đồng ý gửi riêng câu hỏi công khai này cho Gemini khi cần, hãy tích ô trước khi gửi. Không nhập thông tin riêng hay đặt khóa API vào React.
4. Chọn **Xóa bộ nhớ** và xác nhận để bỏ các tiêu chí, xe đang tham chiếu trong phiên. Lịch sử tin nhắn vẫn còn. Chọn **Trò chuyện mới** nếu muốn tách hẳn cuộc trò chuyện.

Nếu mất phản hồi, bấm **Gửi lại** để dùng lại mã yêu cầu. Khi có thông báo phiên đã thay đổi, đọc lại thứ tự xe trong phiên vừa tải rồi chủ động gửi câu hỏi. Màn nhân viên ở quản trị vẫn là bản mô phỏng.

**Kiểm thử tự động** · Chạy `npm.cmd test` trong `CNM/web`. Để kiểm tra trên Chrome, dùng [check-chat.cjs](scripts/check-chat.cjs) với `playwright-core` đã cài và FE trỏ vào **API thử riêng**. Ví dụ chạy `node scripts/check-chat.cjs http://localhost:5174` nếu Vite thử đang ở cổng 5174. Kịch bản ghi một phiên khách với 14 tin, cần đủ hạn mức ghi và dữ liệu mẫu gồm Giant Talon 2, Trek Marlin 5 Gen 3, Giant Escape 3 cùng các nguồn đã duyệt tương ứng. Kết quả phụ thuộc thứ tự xe và bộ dữ liệu thử.

### Chat ngay trên trang chủ

Mở [trang chủ VELO7](http://localhost:5173/) với phiên khách hoặc tài khoản khách hàng. Sau khi Laravel kiểm tra phiên, nút **Hỏi VELO7** hiện ở góc dưới bên phải. Trên điện thoại, nút chỉ hiện biểu tượng bong bóng chat. Nút này chỉ có ở trang chủ.

1. Bấm nút chat, gõ thử một câu rồi bấm **–** hoặc **Esc**. Mở lại để kiểm tra bản nháp. Mở khung chat chưa tạo phiên trên máy chủ.
2. Gửi **Đi học dưới 7 triệu**. Thử thu nhỏ khi đang chờ. Khi có phản hồi, nút chat hiện chấm báo. Mở lại rồi hỏi **Tôi cao 1m75, tôi nên đi xe nào?**. Kiểm tra mức giá và chiều cao ở đầu khung. URL trang chủ vẫn giữ nguyên.
3. Chọn thẻ xe để xem đúng biến thể trong tab mới. **Xem 3D** chỉ hiện trên thẻ có mô hình do API xác nhận và phòng 3D hỗ trợ. Khi có nhãn nguồn, bấm nhãn để đọc đúng đoạn trích. Nếu nguồn không còn được công bố, hãy hỏi lại để lấy thông tin mới.
4. Bấm biểu tượng mở rộng để tiếp tục đúng phiên trên [trang tư vấn](http://localhost:5173/tu-van). Gửi hoặc xóa bản nháp trước khi chuyển. Bấm **+** nếu muốn bắt đầu cuộc trò chuyện khác.

Khung chat giữ nội dung đang soạn khi thu nhỏ trên cùng trang. Khi tải lại hoặc rời trang, bản nháp sẽ mất. Tin đã gửi có thể mở lại trong **Lịch sử** của trang tư vấn bằng đúng phiên khách hoặc tài khoản. Quyền gửi câu hỏi tới Gemini mặc định tắt, áp dụng cho từng tin.

Kịch bản [Chrome 7B](scripts/check-home-chat.cjs) dùng cùng môi trường thử riêng và bộ dữ liệu như 7A.1 bên dưới. Chạy `node scripts/check-home-chat.cjs http://localhost:5173 http://localhost:8186` trong `CNM/web`. Cần hạn mức cho một phiên và ba lượt gửi. Kịch bản thử nguồn thật, sau đó giả lập nguồn hết hiệu lực. Đợi hạn mức ghi phục hồi nếu vừa chạy 7A.1.

### Kiểm định hội thoại và thời gian 8D

Chuẩn bị máy chủ thử tại `localhost:8187` theo `CNM-be/docs/chat/CHAT_8D.md`. Cần Vite, Chrome và `playwright-core` như mục 8C. Các bài 8D không gọi Gemini. Chạy từng kịch bản riêng trong `CNM/web` và chờ ít nhất 61 giây giữa hai lần để tuân thủ hạn mức.

- [Kiểm tra hội thoại](scripts/check-chat-routing.cjs) bằng `node scripts/check-chat-routing.cjs http://localhost:5173 http://localhost:8187 --acceptance`. Gồm chín tin trên hai kích thước màn hình. Kiểm tra câu ngoài chủ đề, giá xe thứ hai, mục đích sử dụng SKU, tóm tắt và điều kiện đặt hàng.
- Dùng `node scripts/check-chat-routing.cjs http://localhost:5173 http://localhost:8187 --accessories` để thử mua xe dưới 10 triệu, hỏi phụ kiện và bình nước rẻ nhất, kiểm tra nhãn lọc trên màn hình 360 px rồi quay lại xe.
- [Đo thời gian](scripts/benchmark-chat.cjs) bằng `node scripts/benchmark-chat.cjs | Set-Content -Encoding ascii "$env:TEMP/velo7-latency.jsonl"`. Dùng năm hồ sơ Chrome, mỗi hồ sơ gửi mười câu. Thêm `--pilot` để thử kết nối hoặc `--full` cho bảy vòng. Kiểm tra đủ số dòng và kết quả từng lượt trước khi so p95.
- [Chấm số liệu](scripts/chat-metrics.mjs) bằng `node scripts/chat-metrics.mjs "$env:TEMP/velo7-latency.jsonl"`. Mã thoát 0 khi đạt đủ cả ba tuyến, 1 khi có lỗi hoặc vượt ngưỡng, 2 nếu chưa đủ mẫu và 3 khi tệp không hợp lệ.

Khi chạy `--full`, kiểm tra đủ 350 dòng và tiến trình đo phải kết thúc thành công. Kịch bản đợi giữa từng đợt mười tin theo cả đồng hồ Node và đồng hồ trong container API. Nếu bị gián đoạn, giữ tệp lỗi gốc. Dùng `--round=7` để kiểm tra riêng vòng 7 hoặc thay 7 bằng số vòng cần điều tra. Ghi kết quả riêng, tránh gộp đè lên lượt đã trượt.

### Kiểm tra Gemini trên web 8C

Trên [trang chủ](http://localhost:5173/), hỏi **Chọn xe gravel cho đường hỗn hợp** khi để trống ô đồng ý. Gửi lại câu đó sau khi tích ô. Nếu API đã bật Gemini và câu trả lời qua bước kiểm tra nguồn, nhãn đổi từ **Tài liệu VELO7** sang **Gemini · Theo tài liệu VELO7**. Mở **[S1]** và đối chiếu nội dung. Ô tự bỏ tích sau mỗi lượt. Trên [trang Tư vấn](http://localhost:5173/tu-van?phien=moi), thử **Nên chọn road hay gravel khi đường nhựa xen đường sỏi?**. Chỉ nhập câu hỏi công khai.

Cấu hình trong `CNM-be/.env` theo `CNM-be/docs/chat/CHAT_8C.md`. Không đặt khóa trong React. [Kịch bản Chrome 8C](scripts/check-chat-gemini.cjs) cần hai repo cạnh nhau, Docker CLI, API phát triển tại `localhost:8080`, dữ liệu mẫu có nguồn và vector, Vite tại `localhost:5173` và Google Chrome. Nếu thiếu `playwright-core`, có thể cài riêng cho PowerShell hiện tại từ `CNM/web`.

```powershell
$tools = Join-Path $env:TEMP 'velo7-chat-check'
npm.cmd install --prefix $tools --no-save --no-package-lock playwright-core@1.66.1
$env:NODE_PATH = Join-Path $tools 'node_modules'
node scripts/check-chat-gemini.cjs
```

Lệnh mặc định gửi 4 tin trong một phiên khách và kiểm tra bộ đếm Gemini không tăng. Để gọi thật, chọn `node scripts/check-chat-gemini.cjs --live` cho trang chủ hoặc thêm `--compare` để thử trang Tư vấn. Mỗi lần chạy với `--live` ghi 6 cặp tin, kiểm tra gửi lại, đổi quyền trên cùng mã và tải lại lịch sử. Kỳ vọng dùng 1 lượt embedding và 1 lượt sinh. Chờ ít nhất một phút giữa các lần chạy và tránh dùng chung bộ đếm với tiến trình khác trong lúc đo.

### Kiểm tra cỡ xe và mã hãng 8B.6

Mở khung chat rồi hỏi **Cao 175 cm chọn Escape 3 size S được không?**. Với bảng hiện tại, xem giải thích về khoảng của S và phương án M. Thử **Domane AL 2 Gen 4 cao 165cm kiểm tra giúp khung 50**. Khi chưa có bảng đã duyệt, bot phải báo rõ giới hạn, không tự chọn cỡ thay thế.

Để kiểm tra tự động trên cùng môi trường thử riêng như 8B.5, chạy `node scripts/check-chat-routing.cjs http://localhost:5173 http://localhost:8186 --evidence`. Kịch bản tạo một phiên thử với bảy lượt. Giữ Gemini tắt trên API thử.

### Thử tự chọn nguồn trả lời 8B.5

Thử **Đi học dưới 7 triệu**, **Xe road là gì?**, rồi **Xem lại danh sách**. Kiểm tra nhãn nguồn và mức giá ở đầu cuộc trò chuyện. Bot chỉ gắn nhãn Gemini khi câu trả lời từ Gemini đã qua kiểm tra và còn nguồn. Nếu có cả thẻ xe lẫn tài liệu, nhãn là **Danh mục và tài liệu VELO7**.

Kịch bản [Chrome 8B.5](scripts/check-chat-routing.cjs) chạy bằng `node scripts/check-chat-routing.cjs http://localhost:5173 http://localhost:8186` trong `CNM/web`. Dùng Chrome và `playwright-core` với Vite gọi localhost cổng 8080. Kịch bản chuyển yêu cầu qua API thử riêng tại cổng 8186, cần dữ liệu mẫu, tài liệu đã duyệt và Gemini tắt ở máy chủ thử. Kịch bản ghi một phiên và mười câu hỏi.

### Thử tư vấn theo ngân sách và chiều cao

Mở [cuộc trò chuyện mới](http://localhost:5173/tu-van?phien=moi). Để trống ô Gemini cho luồng này.

1. Gửi **Đi học dưới 7 triệu**, **Tôi cao 1m75, tôi nên đi xe nào?** rồi **Tôi muốn một chiếc xe đẹp để đi học**. Mở danh sách tham khảo để xem lại từng xe. Khi chưa có bảng cỡ, các dòng này chỉ giúp xem màu sắc, nhãn khung và giá bán.
2. Chọn **Xem xe ngoài ngân sách** để xem một phương án cùng số tiền chênh lệch. Nếu xe có bảng cỡ, hãy kiểm tra tên nguồn bên dưới thẻ. Giá trần cũ vẫn ở đầu cuộc trò chuyện.
3. Chọn **Giữ ngân sách** để quay về mức ban đầu. Chọn **Tối đa …** nếu muốn dùng giá của xe đang xem làm mức mới. Có thể gõ một mức khác. Khi danh sách trống, nút như **Bỏ lọc màu** cho phép thử lại với cùng ngân sách và chiều cao.

Để chạy [kịch bản Chrome 7A.1](scripts/check-chat-budget.cjs), dùng Chrome, `playwright-core`, React gọi mặc định tới `localhost:8080` và một Laravel thử riêng cho phép origin của React. Ví dụ chạy `node scripts/check-chat-budget.cjs http://localhost:5173 http://localhost:8186` trong `CNM/web`. Kịch bản chuyển các yêu cầu tới API thử tại cổng 8186 trong riêng trình duyệt kiểm thử. Cần danh mục và showroom mẫu, bảng cỡ Giant Escape 3 đã duyệt, cùng hạn mức cho một phiên và chín lượt gửi. Không chạy với dữ liệu dùng chung.

### Xem xe 3D

Có thể mở trực tiếp [Aero R1 Carbon](http://localhost:5173/xe-3d/aero-r1), chọn mẫu khác ở dải ảnh dưới khung xe hoặc bấm **3D** trên thẻ xe. Trên trang chi tiết, dùng **Xem 3D** để đổi giữa ảnh và mô hình.

- Kéo để xoay ngang hoặc dọc. Bấm vào khung xe rồi lăn chuột để thu phóng, kéo chuột phải để dịch chuyển. Trên điện thoại, dùng hai ngón tay để thu phóng.
- Dùng các nút **−**, **+**, **Tự xoay** và **Góc nhìn ban đầu**. Nút toàn màn hình xuất hiện khi trình duyệt hỗ trợ. Khi khung xe có tiêu điểm, có thể dùng các phím mũi tên, `+`, `-` và `Home`.
- Năm mô hình minh họa được dựng từ ảnh tham khảo. Luôn xem thông số sản phẩm để chọn kích cỡ. Trình duyệt cần WebGL 2 để xoay xe. Nếu không khởi tạo được 3D, trang hiển thị ảnh và nút **Thử lại**.

Banner, danh mục, thương hiệu và các nhóm sản phẩm trang chủ dùng API Laravel, tương tự danh sách xe và trang chi tiết. Khu xem 3D dùng bộ mẫu tại frontend. Trang chi tiết có bản xem trước khi mất kết nối hoặc chưa nạp sản phẩm mẫu.

## 2. Thử kết nối backend

Để hiển thị dữ liệu trang chủ, bộ lọc và màn quản trị danh mục/hãng, mở Docker Desktop rồi dùng **terminal khác** trong `CNM-be`. Màn quản trị yêu cầu phiên Laravel của tài khoản admin đang hoạt động.

- Nếu chưa cài backend, làm theo mục 1 và 2 của `CNM-be/README.md` để tạo `.env` riêng và dựng container development.
- Nếu đã chạy thành công và vừa dừng bằng `docker compose stop`, dùng `docker compose start`. Nếu đã gỡ container bằng `docker compose down`, dùng `docker compose up -d`.
- Chạy `docker compose ps` và chờ `api` cùng `db` báo `healthy`.

Mở [http://localhost:5173/kiem-tra](http://localhost:5173/kiem-tra). React gọi [GET /api/v1/health](http://localhost:8080/api/v1/health). Khi Laravel trả `{"status":"ok"}`, trang báo đã kết nối Laravel và MySQL. Nếu nhận `503`, kiểm tra `docker compose logs --tail=50 api db` ở backend. Nếu API mở riêng được nhưng React báo lỗi, kiểm tra hai địa chỉ đều dùng `localhost` và cổng frontend là `5173`.

Với cổng mặc định, frontend tự dùng `http://localhost:8080`. Để đổi địa chỉ backend, sao chép [.env.example](.env.example) thành `.env.local`, sửa `VITE_API_ORIGIN` và khởi động lại Vite. Chỉ điền địa chỉ gốc, không thêm `/api/v1`. Các biến `VITE_` hiển thị được trên trình duyệt. Giữ mật khẩu MySQL, khóa Laravel và khóa dịch vụ ở backend.

### Dữ liệu cho trang chi tiết sản phẩm

Kiểm tra [API xe mẫu](http://localhost:8080/api/v1/products/xe-mau-di-hoc-01). Nếu health trả 200 nhưng xe mẫu trả 404, kiểm tra đúng nhánh BE và dữ liệu. Để nạp xe trên MySQL phát triển của nhóm, chạy trong `CNM-be` với Docker development đang hoạt động.

```powershell
docker compose exec api php artisan db:seed --class=CatalogTaxonomySeeder
docker compose exec api php artisan db:seed --class=ProductDemoSeeder
```

Chỉ nạp trên DB phát triển dành cho dữ liệu mẫu. Nếu seeder báo xung đột, kiểm tra bản ghi được báo và giữ nguyên dữ liệu đang có. Mở [Đi Học 01](http://localhost:5173/san-pham/xe-mau-di-hoc-01) để kiểm tra khung M còn hàng và khung L hết hàng.

## 3. Bắt đầu sửa mã

| Cần làm | Mở tệp |
| --- | --- |
| Khởi tạo React, Router, TanStack Query | [src/main.tsx](src/main.tsx) |
| Thêm đường dẫn trang | [src/App.tsx](src/App.tsx) |
| Sửa trang chủ và trang giới thiệu | [Home.tsx](src/features/catalog/Home.tsx), [About.tsx](src/features/catalog/About.tsx) và [home.css](src/features/catalog/home.css) |
| Sửa mô hình, camera và điều khiển | [bicycle.ts](src/features/studio/bicycle.ts), [scene.ts](src/features/studio/scene.ts) và [Viewer.tsx](src/features/studio/Viewer.tsx) |
| Sửa danh sách sản phẩm và bộ lọc | [Storefront.tsx](src/features/catalog/Storefront.tsx) và [catalog.css](src/features/catalog/catalog.css) |
| Sửa trang chi tiết xe và cách chọn SKU | [Product.tsx](src/features/catalog/Product.tsx) và [productSelection.ts](src/features/catalog/productSelection.ts) |
| Sửa đầu trang, tìm kiếm, thẻ sản phẩm và chân trang | [ShopPanels.tsx](src/features/catalog/ShopPanels.tsx) |
| Đối chiếu mã Figma với đường dẫn | [ScreenIndex.tsx](src/ScreenIndex.tsx) |
| Xem dữ liệu xe và trạng thái dùng chung | [sample.ts](src/features/catalog/sample.ts) và [demo.ts](src/demo.ts) |
| Sửa đăng nhập, hồ sơ và địa chỉ | [account](src/features/account/) |
| Sửa giỏ hàng và bước kiểm tra trước thanh toán | [cart](src/features/cart/) |
| Sửa đơn hàng mẫu và đánh giá | [orders](src/features/orders/) |
| Sửa trò chuyện và mẫu email | [support](src/features/support/) |
| Sửa trang quản trị và bảng dữ liệu | [admin](src/features/admin/) |
| Sửa màu, phông chữ và thành phần dùng chung | [index.css](src/index.css) và [UI.tsx](src/components/UI.tsx) |
| Tái sử dụng hộp thoại | [Modal.tsx](src/components/Modal.tsx) |
| Gọi API và xem ví dụ xử lý lỗi | [http.ts](src/lib/http.ts) và [HealthPage.tsx](src/features/health/HealthPage.tsx) |

Thêm chức năng mới trong `src/features/<chuc-nang>`. Khi API sản phẩm sẵn sàng, đối chiếu `CNM-be/docs/08-hop-dong-api.md` trước khi thay dữ liệu mẫu bằng phản hồi từ Laravel. Ảnh sản phẩm và ảnh bìa nằm trong [public/images](public/images/). Ảnh phần tư vấn trên trang chủ nằm ở [alpine.webp](src/assets/alpine.webp).

### Thanh toán Stripe (DQ)

Mã nằm trong [src/features/payment](src/features/payment). Mở [http://localhost:5173/thanh-toan/stripe](http://localhost:5173/thanh-toan/stripe).

| Đường dẫn | Màn hình |
| --- | --- |
| `/thanh-toan/stripe` | Nhập mã đơn hoặc chọn đơn đang chờ thanh toán của tài khoản (`GET /orders`). Khi chạy mô phỏng có thêm nút tạo tình huống (mất phản hồi, Stripe chưa sẵn sàng 503, phiên hết hạn, tiền đến muộn, Stripe không trả lời) |
| `/orders/:ma/payment` | Trạng thái đơn, hạn giữ hàng, nút mở Stripe Checkout, lịch sử từng lần trả và hoàn |
| `/orders/:ma/payment-result` | `success_url` và `cancel_url` của Stripe. Chỉ đọc trạng thái từ BE, polling có giới hạn |
| `/admin/payments`, `/admin/payments/:id` | Nằm trong khung quản trị, mục **Thanh toán**. Tìm mã Stripe, lọc, đối soát, cảnh báo lệch, hoàn toàn phần |
| `/admin/webhooks` | Mục **Webhook Stripe**. Bảng sự kiện, chi tiết đã lọc trường nhạy cảm, xử lý lại sự kiện chưa xong |

Đường dẫn cũ `/admin/thanh-toan` chuyển sang `/admin/payments`, `/admin/thanh-toan/:ma` mở bảng giao dịch lọc theo mã, `/admin/thanh-toan/webhook` chuyển sang `/admin/webhooks`. Sau khi tạo đơn, chuyển người dùng tới `orderPaymentPath(ma)` trong [status.ts](src/features/payment/status.ts).

`VITE_PAYMENT_MODE` trong `.env.local` chọn nguồn dữ liệu. `api` (mặc định) gọi Laravel thật, cần đăng nhập bằng cookie Sanctum, khóa Stripe Sandbox trong `.env` của BE và `FRONTEND_URL` của BE trỏ về `http://localhost:5173`. `mock` mô phỏng Laravel và Stripe trong trình duyệt theo đúng luật của `CNM-be`, lưu ở `localStorage` nên dùng chung giữa các tab. Trang Stripe mô phỏng không có ô nhập thẻ. Mọi trang thanh toán đều có nhãn **API Laravel** hoặc **Mô phỏng** để biết đang xem nguồn nào. Khởi động lại Vite sau khi đổi biến. Các test trong `tests/payment.test.mjs` chạy kịch bản FE-DQ-T1 đến T4 trên bản mô phỏng.

## 4. Kiểm tra trước khi gửi mã

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

Các bài kiểm thử kiểm tra tìm kiếm, lọc theo cấu hình, sắp xếp, tồn kho và tính tiền giỏ hàng mẫu. Bản build nằm trong `dist`. Khi thay đổi thư viện, đưa cả `package.json` và `package-lock.json` vào Git. Xem [phiếu công việc từng người](../docs/README.md) để đặt tên nhánh và cập nhật báo cáo.

## 5. Thêm một route

1. Tạo component trang trong `src/features/<chuc-nang>`, rồi import component vào tệp định tuyến.
2. Với trang cửa hàng, thêm route trong nhóm `ShopLayout` ở `src/App.tsx`, ví dụ `<Route path="/huong-dan" element={<Guide />} />`. Với trang quản trị, thêm route trong nhóm `AdminLayout` ở `src/features/admin/Admin.tsx`, ví dụ `<Route path="bao-cao" element={<Report />} />` để có địa chỉ `/admin/bao-cao`.
3. Dùng `Link` hoặc `NavLink` từ `react-router` để dẫn tới trang. Nếu cần mục trong menu quản trị, cập nhật `src/features/admin/Layout.tsx`.
4. Khi trang tải dữ liệu, hiển thị trạng thái đang tải, lỗi có cách thử lại và trạng thái không có dữ liệu. Trang `/kiem-tra` có ví dụ gọi API và thử lại. Mở đường dẫn mới trực tiếp và tải lại trang để kiểm tra trước khi gửi mã.
