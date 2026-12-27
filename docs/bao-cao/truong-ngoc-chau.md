# FE-NC · Trương Ngọc Châu

**Hồ sơ, địa chỉ, đánh giá, lịch sử thư và tổng hợp hình cho PDF**  
Frontend · ReactJS · CNM · Nhóm 7ae · Giao việc dự kiến ngày 19/12/2026

[Mục lục repo](../README.md) · [Phiếu BE của Trương Ngọc Châu](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/truong-ngoc-chau.md) · [Phân công](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) · [Bảng kiểm](https://github.com/ThoKhang/CNM-be/blob/develop/docs/07-bang-kiem-yeu-cau.md) · [API](https://github.com/ThoKhang/CNM-be/blob/develop/docs/08-hop-dong-api.md)

| Trường theo dõi | Ghi nhận |
| --- | --- |
| Trạng thái | Có sổ địa chỉ và màn email mẫu. Cần ghép nhật ký quản trị với dữ liệu Laravel và đối chiếu hộp Mailtrap. |
| Người duyệt đề xuất | Phạm Minh Huy (MH) |
| Tên dùng trên nhánh | `ngocchau` |
| Nhánh FE mẫu | `featurefe/ngocchau-lichsumail` |
| Commit và tiêu đề PR mẫu | `featurefe/ngocchau-lichsumail: Đối chiếu lịch sử email theo từng lượt gửi` |
| Giờ dự kiến | 18 giờ FE ở mức cơ sở, tổng hai repo 35–46 giờ |
| Phối hợp trong buổi tới | Chốt trường lịch sử với Minh Huy. Nhận mã đơn từ Công Huy và mã thông báo thu, hoàn từ Quốc. |
| Mốc cuối | Tự kiểm và cập nhật phiếu trước 05/01/2027, duyệt 06/01, chốt bản nộp 07/01 |

<a id="sau-pr-18"></a>

## Việc tiếp theo ngày 27/12/2026 · FE `0509d6d`

**FE-NC-4, 5, 6 · A14-01 đến A14-05.** [Mẫu email](../../web/src/features/support/Mail.tsx) giúp kiểm bố cục. Bằng chứng gửi là thư trong hộp thử và lịch sử phía BE.

1. Tại `/admin/email`, thay dữ liệu mẫu ở [MailLog](../../web/src/features/admin/Operations.tsx) sau khi API quản trị sẵn sàng. Chốt với BE mã sự kiện, số lượt, loại thư, giờ, kết quả từng lượt và trạng thái chung. Chi tiết cần che địa chỉ và nguyên nhân lỗi nhạy cảm.
2. Lọc theo loại và kết quả. Với một thư lỗi tạm rồi thành công, phải thấy hai lượt và một kết quả cuối thành công. Hiển thị riêng trường hợp cần đối soát. Không tự phát lại thư khi tải trang, đổi bộ lọc hoặc mở chi tiết.
3. Kiểm admin, khách và phiên hết hạn. Ghi trạng thái trống, đang tải và lỗi API. Đính kèm ảnh quản trị và ảnh Mailtrap đã che dữ liệu với cùng mã thử. Nếu chỉ có mẫu, ghi rõ chờ API và chưa đánh dấu A14 đạt.

[Phân công sau PR #18](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai) · [Lệnh kiểm tra và cách ghi bằng chứng](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#chay-lai). Ghi kết quả mới vào nhật ký FE cuối phiếu. Các mốc cũ dùng để đối chiếu.

## Kết quả kiểm tra chung ngày 25/12/2026

[FE `7954182`](https://github.com/ThoKhang/CNM/commit/7954182a56bd5edeb4b97c36b7d2a4c8838088a1) · [BE `7dcdc53`](https://github.com/ThoKhang/CNM-be/commit/7dcdc53fb4e7caf81be3614a5fa9990a85d3c072) · [Việc của tôi ở cả hai repo](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#nc)

### Phần đã làm và kết quả kiểm thử

`cf51ae5` đã vào `develop` qua `9426a05`. [Sổ địa chỉ](../../web/src/features/account/AddressBook.tsx) hỗ trợ thêm, sửa, xóa, đặt mặc định và hiển thị lỗi từng trường. [4/4 bài địa chỉ](../../web/tests/addresses.test.mjs) đạt, gồm chọn lại địa chỉ thứ hai ở checkout. Mã hiện tại nằm trong `CNM/web`. Ghi chú `CNM-be/web` ở nhật ký 20/12 mô tả thời điểm trước khi ghép.

### Lỗi và giới hạn hiện tại

Đăng nhập mẫu rồi mở `/tai-khoan/dia-chi`, API trả 401 vì chưa có phiên Sanctum. [Lớp gọi API](../../web/src/features/account/addressApi.ts) cho xem trước khi gặp 401, 419 hoặc mất mạng. Các thay đổi trong chế độ đó mất khi tải lại. Chưa xác minh được việc lưu địa chỉ từ trình duyệt vào MySQL.

### Việc còn lại theo thứ tự ưu tiên

1. Cùng Minh Huy tách rõ xem mẫu và sử dụng API. Hết phiên thì yêu cầu đăng nhập lại, lỗi mạng cho phép thử lại. Chỉ báo lưu thành công sau khi máy chủ xác nhận.
2. Với Công Huy, tạo hai địa chỉ, chọn địa chỉ thứ hai, tải lại trang rồi mở `/thanh-toan`. T1 phải trả đúng ID đã lưu. Kiểm tra lỗi 422 và trường hợp không có địa chỉ. Kiểm tra tài khoản khóa không thấy dữ liệu cũ.
3. Làm hồ sơ, ảnh đại diện, đánh giá theo dòng đơn, quản trị đánh giá và nhật ký email (`FE-NC-2–6`). Thử T2–T4. Gom ảnh cho PDF, ghi rõ ảnh nào dùng dữ liệu mẫu, ảnh nào dùng API.

## Kết quả chịu trách nhiệm tại CNM

Hồ sơ, địa chỉ, đánh giá theo dòng mua và bộ lọc nhật ký mail, hiển thị kết quả từng lần gửi do MH điều phối.

**Điều kiện nghiệm thu chung** — Địa chỉ mặc định duy nhất, chỉ chủ dòng đã giao được đánh giá. Đối chiếu đủ tám mẫu trong Mailtrap.

### Nhánh và commit của Trương Ngọc Châu trên CNM

Dùng `featurefe/ngocchau-<chucnang>`. Giữ phần `featurefe/ngocchau-` khi đổi việc. Viết liền tên chức năng bằng chữ thường không dấu, ví dụ `hoso`, `danhgia`, `email`.

Mỗi commit bắt đầu bằng đúng tên nhánh, theo sau là `: ` và nội dung đã làm. Ghi mã yêu cầu ở phần báo cáo và mô tả PR. [Xem quy ước Git](https://github.com/ThoKhang/CNM-be/blob/develop/docs/09-quy-uoc-git.md).

Xem trước mẫu tại gốc repo bằng lệnh sau.

```powershell
node tools/nhom-git.mjs mau ngocchau lichsumail "Đối chiếu lịch sử email theo từng lượt gửi"
```

## Đầu vào và người cần phối hợp

MH cung cấp /me cùng component liên kết, đổi mật khẩu. CH nhúng địa chỉ mới và nút đánh giá trong đơn đã giao. DH nhúng nhận xét tại chi tiết. Thu ảnh có chú thích của cả nhóm.

## Việc phải giao tại FE

Các mốc dưới đây là kế hoạch gốc. Trạng thái in đậm ghi nhận đến 25/12/2026. Chỉ đánh dấu khi đủ minh chứng cho toàn bộ đầu việc.

- [ ] **FE-NC-1 · 21–23/12** — **Đã ghép, chờ thử phiên.** Trang địa chỉ thêm, sửa, xóa, đặt mặc định, chọn địa chỉ mới ngay khi checkout. Hiển thị lỗi trường và trạng thái chưa có địa chỉ. Quận/huyện theo hợp đồng chung.
- [ ] **FE-NC-2 · 24–26/12** — **Giao diện mẫu.** Trang hồ sơ khách và admin, đổi ảnh có xem trước và xử lý lỗi. Nhúng liên kết mạng xã hội, đổi mật khẩu của MH. Lưu xong cập nhật avatar trong menu và checkout.
- [ ] **FE-NC-3 · 27–28/12** — **Đã chọn địa chỉ, thiếu đánh giá thật.** Khối nhận xét chi tiết cho DH, trung bình, số sao và lọc. Đồng bộ lựa chọn địa chỉ với form CH. Góp FAQ cho TK.
- [ ] **FE-NC-4 · 29–30/12** — **Giao diện mẫu.** Màn hình admin lịch sử mail và chi tiết lỗi đã che dữ liệu. Làm đánh giá từ dòng đã giao, chặn gửi trùng, lịch sử cá nhân và admin lọc theo ngày, sao, sản phẩm.
- [ ] **FE-NC-5 · 31/12–02/01** — **Có mẫu thư, chưa đối chiếu.** Đối chiếu tám loại email với trạng thái hiển thị. Gom ảnh và viết chú thích theo từng kịch bản. Ghi rõ hình nào là mô phỏng, hình nào là dữ liệu thật trong môi trường thử.

- [ ] **FE-NC-6 · 25–29/12** — **Chưa nối nhật ký.** Hiển thị từng lần gửi trong nhật ký theo cùng mã sự kiện. Phân biệt đang đợi thử lại, lỗi đã dừng và trường hợp phải xác minh. Nhận thông tin từ cơ chế của MH.

## Trách nhiệm đối chiếu với Word

Các mã dưới đây là trách nhiệm tổng thể của Trương Ngọc Châu qua cả hai repo. Ghi cách thấy kết quả trên giao diện. Với tác vụ chỉ có BE, ghi tác động hoặc lý do không có thay đổi FE và dẫn PR BE.

| Nhóm | Dòng nhận chính | Hạn kiểm chung |
| --- | --- | --- |
| K02 · Quản lý tài khoản cá nhân | K02-01, K02-02, K02-03 | 26/12 |
| K03 · Quản lý địa chỉ giao hàng | Toàn bộ 5 dòng | 23/12 |
| K06 · Chi tiết sản phẩm | K06-12 | 28/12 |
| K08 · Đặt hàng (Checkout) | K08-03 | 26/12 |
| K11 · Đánh giá sản phẩm | Toàn bộ 6 dòng | 30/12 |
| A01 · Xác thực quản trị viên | A01-04 | 24/12 |
| A12 · Quản lý đánh giá | Toàn bộ 6 dòng | 30/12 |
| A14 · Quản lý email | Toàn bộ 5 dòng | 29/12 |
| H01 · Gửi email qua Mailtrap | H01-01, H01-02, H01-03, H01-04, H01-05, H01-06, H01-07, H01-08, H01-09 | 02/01 |

## Tình huống phải tự kiểm

- [ ] **FE-NC-T1** — Đặt mặc định địa chỉ thứ hai và mở lại checkout được đúng lựa chọn.
- [ ] **FE-NC-T2** — Đơn chưa giao chưa hiện nút đánh giá, đơn đã giao có hai dòng đánh giá độc lập.
- [ ] **FE-NC-T3** — Lọc mail thất bại và đánh giá theo sao cho đúng kết quả. Không lộ token trong chi tiết hoặc ảnh.

- [ ] **FE-NC-T4** — Lọc lịch sử cùng mã sự kiện sau một lần thất bại rồi thành công, chỉ thấy thông báo đã ẩn dữ liệu nhạy cảm.

**Bằng chứng cần có** — Ảnh hồ sơ và địa chỉ đã che dữ liệu, clip đánh giá từng dòng, trang lọc thư và chỉ mục các hình dùng cho PDF.

**Phần đưa vào báo cáo chung** — Viết phần hồ sơ, đánh giá và email. Biên tập mục lục, thống nhất hình minh họa, kiểm ERD, phiên bản, liên kết và xuất PDF đã kiểm tra cùng TK. Tổng hợp bản đầu từ cả nhóm ngày 31/12, bổ sung kết quả thực trước 05/01. Phần viết chung giữa hai phiếu chỉ cần gửi một lần.

## Báo cáo cá nhân bắt buộc sau mỗi lần hoàn thành

Dòng **Kiểm tra chung** ghi nhận kết quả sau tích hợp. Các dòng cũ giữ nguyên bối cảnh khi thành viên tự kiểm. Phần xác nhận ở cuối phiếu dành cho người thực hiện và người duyệt.

Cập nhật ngay trong PR của repo này. Ghi mã việc ở trên và mã dòng Word tương ứng. Mỗi lần giao thêm một dòng mới, giữ lại lịch sử cũ. Nếu bị chặn, ghi việc đang chờ, người hỗ trợ và thời điểm kiểm tra lại. Không đưa khóa dịch vụ, dữ liệu riêng hay thông tin thẻ vào minh chứng.

| Ngày và giờ | Mã việc và yêu cầu | Đã làm gì, tệp thay đổi | PR hoặc SHA FE | Phiên bản BE đã ghép | Kết quả, bằng chứng | Còn vướng và hạn |
| --- | --- | --- | --- | --- | --- | --- |
| 20/12/2026 | `FE-NC-1` · `K03-01..05`, `K08-03` | Triển khai tại `CNM-be/web/src` (`demo.ts`, `addressModel.ts`, `addressApi.ts`, `AddressBook.tsx`, `Account.tsx`, `Shopping.tsx`, `account.css`, `tests/addresses.test.mjs`): trang địa chỉ thêm/sửa/xóa/đặt mặc định, bỏ ô nhập quận/huyện trên UI theo bộ máy 2 cấp (gửi `quan_huyen: null`), hiển thị lỗi từng trường (validation + `422`), trạng thái chưa có địa chỉ ở cả trang địa chỉ và checkout, chọn địa chỉ mới ngay khi checkout, đồng bộ mặc định khi mở lại checkout (`FE-NC-T1`). | Chưa commit trên `CNM` (đang ở `CNM-be/web` nhánh `featurebe/ngocchau-diachi`) | `BE-NC-1` cục bộ (`http://localhost:8080`, fallback xem trước khi `401`) | `oxlint`: **0 cảnh báo, 0 lỗi**; `node --test`: **11/11 đạt**; `tsc -b && vite build`: **thành công**. | Chờ đồng bộ mã FE sang `CNM` nhánh `featurefe/ngocchau-diachi` và test E2E với đăng nhập MH thật. |
| 25/12/2026 · **Kiểm tra chung** | FE-NC-1 · K03, K08-03 | Đồng bộ mã vào CNM qua `cf51ae5`, `9426a05` | `7954182` | `7dcdc53` | 4/4 bài đạt. Giao diện chuyển sang xem trước khi API trả 401 | Kiểm tra phiên và lưu địa chỉ sau tải lại |

### Nhật ký kiểm thử trên FE

Ghi rõ màn hình, trình duyệt và kích thước. Chạy lại với dữ liệu thật trong môi trường thử nghiệm sau khi ghép hai repo. Ghi “mô phỏng” nếu còn dùng mock.

| Mã test và ngày | Điều kiện và thao tác hoặc lệnh | Mong đợi | Thực tế | Đạt, lỗi hoặc chưa chạy | Link bằng chứng |
| --- | --- | --- | --- | --- | --- |
| FE-NC-T1 · 20/12/2026 | Chạy `tests/addresses.test.mjs` (`FE-NC-T1`) + bật Vite `http://localhost:5173` (mô phỏng khi chưa có đăng nhập MH) | Đặt mặc định địa chỉ thứ 2 → mở lại `/thanh-toan` chọn đúng địa chỉ thứ 2 | `node --test` đạt 11/11 (`applyDefaultAddress` + `resolveDefaultAddress` chọn đúng id `'2'`); đang mở Vite để test tay trên trình duyệt | Đạt unit test (mô phỏng; chờ E2E sau khi có login MH) | `CNM-be/web/tests/addresses.test.mjs` |
| FE-NC-T2 | — | — | — | Chưa chạy | — |
| FE-NC-T3 | — | — | — | Chưa chạy | — |
| FE-NC-T4 | — | — | — | Chưa chạy | — |
| FE-NC-T1 · một phần · 25/12/2026 | `node --test tests/addresses.test.mjs` từ `web/`, mở sổ khi chưa có phiên | Đúng địa chỉ mặc định và biết trạng thái lưu | Hàm chọn đúng ID, Chrome nhận 401 rồi xem trước | Đạt kiểm thử hàm, chờ phiên thật | [Bài kiểm tra](../../web/tests/addresses.test.mjs) |

### Chốt bàn giao

- [ ] Đã đính kèm kết quả lint, build, test giao diện và ảnh trên màn hình nhỏ lẫn desktop.
- [ ] Đã nêu cách chạy lại, lỗi còn tồn tại và phần ngoài phạm vi.
- [ ] Đã liên kết PR của cả hai repo và cập nhật dòng phụ trách trong bảng kiểm chung sau khi được duyệt.
- [ ] Đã gửi phần PDF, chuẩn bị demo và xác nhận không còn dữ liệu nhạy cảm trong bằng chứng.

| Người xác nhận | Ngày | Phiên bản đã kiểm | Nhận xét, yêu cầu sửa hoặc kết luận |
| --- | --- | --- | --- |
| Trương Ngọc Châu | — | — | Chưa tự xác nhận |
| Phạm Minh Huy | — | — | Chưa duyệt |
