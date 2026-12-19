# Stored function của `shop_xe_dap`

## Phạm vi và kế hoạch

Repository có [schema MySQL](Shop_Xe_Dap_MySQL.sql) và README nhóm. Schema dẫn chiếu tài liệu thiết kế 2.0. Tài liệu đó và mã Backend chưa có trong repository. Rà soát tệp SQL cho thấy đã có 21 bảng InnoDB và 27 khóa ngoại, với danh sách trạng thái được ràng buộc bằng `CHECK`. Chưa có stored function, procedure hoặc trigger trong source đã rà soát.

1. Đối chiếu khóa, chỉ mục, ràng buộc và trạng thái với các hàm được đề xuất.
2. Gom các phép đọc và phép tính cần dùng chung thành tám nhóm SQL. Dùng truy vấn theo tập hợp cho màn hình danh sách. Giao các luồng ghi nhiều bảng cho transaction ở Backend hoặc stored procedure.
3. Cài vào schema test từ phần `CREATE TABLE` của nguồn schema, chạy bộ kiểm thử và xác nhận quyền của người gọi.

## Rà soát schema

Mỗi bảng dùng PK `BIGINT UNSIGNED AUTO_INCREMENT`. Cột chỉ mục bên dưới liệt kê `UNIQUE` và các `KEY` khai báo trong DDL. InnoDB bổ sung chỉ mục cho FK con khi các khóa hiện có thiếu tiền tố cần thiết. Mọi FK dùng `ON UPDATE RESTRICT` hoặc hành vi mặc định tương đương. Xóa bản ghi cha mặc định bị chặn, ngoại trừ các quan hệ có ghi `CASCADE` hoặc `SET NULL`.

| Bảng | PK | FK từ bảng này | UNIQUE và chỉ mục phụ khai báo | CHECK chính |
| --- | --- | --- | --- | --- |
| `nguoi_dung` | `ma_nguoi_dung` | | UQ `email` | `vai_tro` là `admin` hoặc `user`, hoạt động 0/1 |
| `tai_khoan_mang_xa_hoi` | `ma_tai_khoan_mxh` | `ma_nguoi_dung` → người dùng, `CASCADE` | UQ `(nha_cung_cap, ma_nguoi_dung_nha_cung_cap)`, `(ma_nguoi_dung, nha_cung_cap)` | `google`, `facebook` |
| `dia_chi_nguoi_dung` | `ma_dia_chi` | `ma_nguoi_dung` → người dùng | UQ cột sinh `ma_nguoi_dung_mac_dinh` | Mặc định 0/1 |
| `thuong_hieu` | `ma_thuong_hieu` | | UQ `ten_thuong_hieu`, `duong_dan_tinh` | Hiển thị 0/1 |
| `danh_muc` | `ma_danh_muc` | `ma_danh_muc_cha` → danh mục | UQ `duong_dan_tinh` | Hiển thị 0/1 |
| `san_pham` | `ma_san_pham` | `ma_danh_muc` → danh mục, `ma_thuong_hieu` → thương hiệu | UQ `duong_dan_tinh`. KEY `(ma_danh_muc, trang_thai_ban)`, `(ma_thuong_hieu, trang_thai_ban)` | Giá cơ bản ≥ 0, trạng thái bán 0/1 |
| `bien_the_san_pham` | `ma_bien_the` | `ma_san_pham` → sản phẩm | UQ `ma_sku`, `(ma_san_pham, mau_sac, kich_thuoc_khung, kich_thuoc_banh)`, `(ma_san_pham, ma_bien_the)`. KEY `(ma_san_pham, gia_ban)`, `(gia_ban, trang_thai_ban)` | Giá và tồn ≥ 0, trạng thái bán 0/1 |
| `hinh_anh_san_pham` | `ma_hinh_anh` | `ma_san_pham` → sản phẩm, `(ma_san_pham, ma_bien_the)` → biến thể | UQ cột sinh `khoa_anh_chinh`. KEY `(ma_san_pham, ma_bien_the, thu_tu_hien_thi)` | Ảnh chính 0/1, thứ tự ≥ 0 |
| `gio_hang` | `ma_gio_hang` | `ma_nguoi_dung` → người dùng, `CASCADE` | UQ `ma_nguoi_dung` | |
| `chi_tiet_gio_hang` | `ma_chi_tiet_gio_hang` | `ma_gio_hang` → giỏ, `CASCADE`. `ma_bien_the` → biến thể | UQ `(ma_gio_hang, ma_bien_the)` | Số lượng > 0 |
| `don_hang` | `ma_don_hang` | `ma_nguoi_dung` → người dùng | UQ `ma_hien_thi_don_hang`, `(ma_nguoi_dung, khoa_yeu_cau_dat_hang)`. KEY `(ma_nguoi_dung, ngay_dat)`, `(trang_thai_don_hang, ngay_dat)`, `(trang_thai_don_hang, han_thanh_toan)` | Tổng = tạm tính + phí, tổng > 0, VND, hạn > ngày đặt, đơn hủy có ngày và lý do, trạng thái hợp lệ |
| `chi_tiet_don_hang` | `ma_chi_tiet_don_hang` | `ma_don_hang` → đơn, `ma_bien_the` → biến thể | UQ `(ma_don_hang, ma_bien_the)`. KEY `(ma_bien_the, ma_don_hang)` | Số lượng > 0, đơn giá lúc mua ≥ 0, thành tiền = số lượng × đơn giá lúc mua |
| `danh_gia` | `ma_danh_gia` | `ma_chi_tiet_don_hang` → dòng mua | UQ `ma_chi_tiet_don_hang` | Sao từ 1 đến 5 |
| `thanh_toan` | `ma_thanh_toan` | `ma_don_hang` → đơn | UQ `ma_phien_stripe`, `ma_payment_intent_stripe`, `ma_charge_stripe`, `khoa_yeu_cau` và hai cột sinh `ma_don_hang_dang_mo`, `ma_don_hang_chot`. KEY `(ma_don_hang, ngay_tao)` | Stripe, VND, số tiền > 0, trạng thái hợp lệ, cờ chốt 0/1 chỉ bật khi thành công hoặc hoàn tiền |
| `ma_xac_thuc` | `ma_ban_ghi` | `ma_nguoi_dung` → người dùng, `CASCADE` | UQ `ma_token_bam`. KEY `(ma_nguoi_dung, loai_xac_thuc, thoi_gian_het_han)` | Loại hợp lệ, hết hạn sau lúc tạo, giờ sử dụng trong khoảng tạo đến hết hạn |
| `lich_su_gui_mail` | `ma_lich_su_mail` | `ma_nguoi_dung` → người dùng, `SET NULL`. `ma_don_hang` → đơn | KEY `(ma_don_hang, thoi_gian_gui)` | `thanh_cong`, `that_bai` |
| `phien_chat` | `ma_phien_chat` | `ma_nguoi_dung` → người dùng | | Có đúng một chủ là người dùng hoặc khách vãng lai |
| `tin_nhan_chat` | `ma_tin_nhan` | `ma_phien_chat` → phiên chat, `CASCADE` | KEY `(ma_phien_chat, thoi_gian_gui, ma_tin_nhan)` | `nguoi_dung`, `bot`, `quan_tri_vien`. Dữ liệu gợi ý nếu có phải là mảng JSON |
| `su_kien_webhook_stripe` | `ma_su_kien` | `ma_thanh_toan` → thanh toán, có thể `NULL` | UQ `ma_su_kien_stripe`. KEY `(trang_thai_xu_ly, ngay_nhan)` | Trạng thái hợp lệ, số lần ≥ 0, đã xử lý có ngày xử lý |
| `lich_su_trang_thai_don_hang` | `ma_lich_su` | `ma_don_hang` → đơn. `ma_nguoi_thuc_hien` → người dùng, `SET NULL` | KEY `(ma_don_hang, ngay_tao, ma_lich_su)` | Giá trị trạng thái như đơn, trạng thái cũ có thể `NULL`, cũ và mới phải khác khi có giá trị |
| `lich_su_ton_kho` | `ma_lich_su_ton_kho` | `ma_bien_the` → biến thể. `ma_don_hang` → đơn. `ma_nguoi_thuc_hien` → người dùng, `SET NULL` | UQ `(ma_don_hang, ma_bien_the, loai_bien_dong)`. KEY `(ma_bien_the, ngay_tao, ma_lich_su_ton_kho)` | Tồn đầu/cuối ≥ 0, lượng thay đổi khác 0, tồn cuối = tồn đầu + thay đổi, dấu và mã đơn phụ thuộc loại |

Các quan hệ ảnh hưởng trực tiếp tới nghiệp vụ gồm một giỏ mỗi người dùng, một dòng mỗi biến thể trong cùng giỏ hoặc đơn, một đánh giá mỗi dòng mua, một địa chỉ mặc định mỗi người dùng và tối đa một giao dịch Stripe đang mở cùng một giao dịch chốt mỗi đơn. Ảnh có thể thuộc sản phẩm hoặc đúng biến thể của sản phẩm qua FK kép. Danh mục tự tham chiếu, việc ngăn chu trình thuộc Backend.

| Phạm vi | Giá trị hợp lệ và hệ quả |
| --- | --- |
| Đơn hàng | `cho_thanh_toan`, `cho_xac_nhan`, `da_xac_nhan`, `dang_giao`, `da_giao`, `da_huy`. Schema xác nhận tập giá trị. Ma trận chuyển trạng thái, quyền hủy và cách xử lý thanh toán đến sau khi hủy cần đặc tả Backend. |
| Thanh toán | `chua_thanh_toan`, `dang_xu_ly`, `da_thanh_toan`, `that_bai`, `het_han`, `hoan_tien`. Hai trạng thái đầu chiếm chỗ giao dịch đang mở. Hai trạng thái có thể chốt là `da_thanh_toan` và `hoan_tien`. |
| Webhook | `cho_xu_ly`, `da_xu_ly`, `that_bai`. Trạng thái `da_xu_ly` yêu cầu `ngay_xu_ly`. |
| Tồn kho | `nhap_hang` dương và `dieu_chinh` khác 0, cả hai độc lập với đơn. `giu_hang` âm và `tra_hang` dương, cả hai gắn với đơn. |
| Token | `xac_thuc_email`, `dat_lai_mat_khau`. Token tại đúng thời điểm hết hạn được xem là hết hiệu lực. |

### Trách nhiệm theo tầng

| Tầng | Phạm vi |
| --- | --- |
| Stored function | Đọc trước khi thao tác, tính và đối chiếu snapshot, kiểm tra điều kiện trên dữ liệu hiện tại, tổng hợp số liệu dùng chung. |
| Backend hoặc stored procedure trong transaction | Đặt đơn và chụp snapshot, giữ và trả hàng, chuyển trạng thái và ghi lịch sử, chốt thanh toán, cập nhật webhook, ghi đánh giá, đánh dấu token đã dùng. Backend xác thực người gọi, xác minh chữ ký webhook và gọi Stripe. Một stored procedure có thể sở hữu transaction khi nhiều luồng ghi cần chung một điểm vào. |
| Ràng buộc SQL, trigger | PK, FK, `UNIQUE`, `CHECK` và cột sinh bảo vệ điều kiện nội bảng đã có. Chưa có quy tắc trong đặc tả yêu cầu trigger. Các thao tác có trạng thái và nhiều bảng được thực hiện tại điểm vào transaction để kiểm soát thứ tự khóa và ghi lịch sử. |
| Truy vấn SQL theo tập hợp | Lấy giá, trạng thái sản phẩm, tồn một biến thể, ngưỡng sắp hết hàng do caller chọn, số biến thể, số dòng hoặc tổng số lượng giỏ, tra cứu email/trạng thái/vai trò, kiểm tra có đánh giá, đếm đơn/khách mới và tổng hợp theo các chiều báo cáo. Tính khả dụng theo số lượng `1` dùng `fn_kiem_tra_so_luong_mua_hop_le`. |

## Danh mục, quy tắc và ví dụ

Mọi mã định danh đầu vào có kiểu `BIGINT UNSIGNED`. Hàm kiểm tra trả `BOOLEAN` dưới dạng `1` hoặc `0`, với `0` cho điều kiện sai, bản ghi không khớp hoặc đầu vào `NULL`. Bảng bên dưới ghi riêng quy ước của hàm trả giá trị. Backend kiểm tra kiểu, miền dữ liệu và cấp quyền trước khi gọi. SQL dùng `DECIMAL` cho tiền và giữ phần lẻ của tham số tiền hoặc số lượng để phát hiện giá trị phân số trong miền kiểu tham số. Tên cột tham chiếu khớp schema hiện có. Các lời gọi mẫu dùng dữ liệu trong [test_functions.sql](database/tests/test_functions.sql). Mỗi dòng thể hiện biểu thức sử dụng sau `SELECT` và kết quả mong đợi lúc fixture đang có trong transaction test.

### Sản phẩm và giỏ

| Hàm và input | Kiểu kết quả và quy tắc | Bảng | Ví dụ → kết quả |
| --- | --- | --- | --- |
| `fn_tinh_tong_ton_kho_san_pham(ma_san_pham)` | `DECIMAL(38,0)`. Tổng tồn của mọi biến thể, tính cả biến thể ngừng bán. Sản phẩm chưa có biến thể trả `0`, ID thiếu hoặc `NULL` trả `NULL`. | `san_pham`, `bien_the_san_pham` | `fn_tinh_tong_ton_kho_san_pham(201)` → `9` |
| `fn_tinh_diem_danh_gia_trung_binh(ma_san_pham)` | `DECIMAL(3,2)`. Trung bình sao của các đánh giá đã ghi, làm tròn hai số lẻ. `NULL` khi chưa có đánh giá, ID thiếu hoặc `NULL`. | `bien_the_san_pham`, `chi_tiet_don_hang`, `danh_gia` | `fn_tinh_diem_danh_gia_trung_binh(201)` → `3.50` |
| `fn_dem_luot_danh_gia(ma_san_pham)` | `BIGINT UNSIGNED`. Đếm lượt theo dòng mua. `0` khi chưa có đánh giá, ID thiếu hoặc `NULL`. | `bien_the_san_pham`, `chi_tiet_don_hang`, `danh_gia` | `fn_dem_luot_danh_gia(201)` → `2` |
| `fn_tinh_tong_tien_gio_hang(ma_gio_hang)` | `DECIMAL(45,0)`. Tổng số lượng × giá bán biến thể hiện tại của mọi dòng. Giỏ trống `0`, ID thiếu hoặc `NULL` trả `NULL`. | `gio_hang`, `chi_tiet_gio_hang`, `bien_the_san_pham` | `fn_tinh_tong_tien_gio_hang(401)` → `300000` trước khi thêm dòng hết hàng |
| `fn_kiem_tra_so_luong_mua_hop_le(ma_bien_the, so_luong DECIMAL(50,30))` | `BOOLEAN`. Số nguyên từ `1` tới tồn của biến thể, với cả sản phẩm và biến thể đang bán. Số lượng là tổng mong muốn trong giỏ cho biến thể đó. | `bien_the_san_pham`, `san_pham` | `fn_kiem_tra_so_luong_mua_hop_le(301, 5)` → `1` |
| `fn_kiem_tra_gio_hang_hop_le(ma_gio_hang)` | `BOOLEAN`. Ít nhất một dòng và mọi dòng đủ tồn, sản phẩm và biến thể đang bán. | `chi_tiet_gio_hang`, `bien_the_san_pham`, `san_pham` | `fn_kiem_tra_gio_hang_hop_le(402)` → `0` khi giỏ trống |

### Đơn hàng và tồn kho

| Hàm và input | Kiểu kết quả và quy tắc | Bảng | Ví dụ → kết quả |
| --- | --- | --- | --- |
| `fn_tinh_thanh_tien(so_luong DECIMAL(50,30), don_gia_luc_mua DECIMAL(65,30))` | `DECIMAL(14,0)`. Số lượng nguyên trong `1..2147483647`, giá nguyên VND ≥ 0. `NULL` khi giá, số lượng hoặc tích vượt miền lưu, hay đầu vào `NULL`. | Phép tính thuần, cùng miền dữ liệu với `chi_tiet_don_hang` | `fn_tinh_thanh_tien(2, 100000)` → `200000` |
| `fn_tinh_tam_tinh_don_hang(ma_don_hang)` | `DECIMAL(38,0)`. Cộng `thanh_tien` đã được CHECK theo đơn giá lúc mua. Đơn thiếu chi tiết, ID thiếu hoặc `NULL` trả `NULL`. | `chi_tiet_don_hang` | `fn_tinh_tam_tinh_don_hang(501)` → `400000` |
| `fn_tinh_tong_tien_don_hang(ma_don_hang)` | `DECIMAL(38,0)`. Tạm tính theo dòng cộng phí vận chuyển đã lưu. `NULL` khi thiếu đơn hoặc chi tiết hoặc ID `NULL`. | `don_hang`, `chi_tiet_don_hang` | `fn_tinh_tong_tien_don_hang(501)` → `430000` |
| `fn_kiem_tra_quyen_so_huu_don_hang(ma_nguoi_dung, ma_don_hang)` | `BOOLEAN`. So sánh chính xác chủ đơn. | `don_hang` | `fn_kiem_tra_quyen_so_huu_don_hang(102, 501)` → `0` |
| `fn_kiem_tra_don_hang_het_han(ma_don_hang)` | `BOOLEAN`. Đơn còn ở `cho_thanh_toan` và `han_thanh_toan <= CURRENT_TIMESTAMP`. | `don_hang` | `fn_kiem_tra_don_hang_het_han(503)` → `1` |
| `fn_tinh_tong_so_luong_da_ban(ma_bien_the)` | `DECIMAL(38,0)`. Tổng số lượng trên đơn hiện có trạng thái `da_giao`. Bao gồm lượng đã giao nếu sau đó giao dịch được hoàn tiền. `0` cho biến thể chưa bán, ID thiếu hoặc `NULL`. | `chi_tiet_don_hang`, `don_hang` | `fn_tinh_tong_so_luong_da_ban(301)` → `3` |

### Stripe, người dùng và đánh giá

| Hàm và input | Kiểu kết quả và quy tắc | Bảng | Ví dụ → kết quả |
| --- | --- | --- | --- |
| `fn_kiem_tra_so_tien_thanh_toan(ma_don_hang, so_tien DECIMAL(65,30), don_vi_tien_te VARBINARY(16))` | `BOOLEAN`. Nhận đúng `VND` hoặc `vnd`. Số tiền phải bằng tổng đã lưu và chi tiết phải khớp tạm tính đã lưu. | `don_hang`, `chi_tiet_don_hang` | `fn_kiem_tra_so_tien_thanh_toan(501, 430000, 'vnd')` → `1` |
| `fn_kiem_tra_don_hang_da_thanh_toan(ma_don_hang)` | `BOOLEAN`. Giao dịch chốt ở `da_thanh_toan` và vượt qua đối chiếu số tiền. | `thanh_toan`, `don_hang`, `chi_tiet_don_hang` | `fn_kiem_tra_don_hang_da_thanh_toan(502)` → `0` khi đã hoàn tiền |
| `fn_lay_tong_tien_da_thanh_toan(ma_don_hang)` | `DECIMAL(14,0)`. Số VND thực tế ghi nhận từ giao dịch chốt còn ở `da_thanh_toan`. `0` khi đơn tồn tại nhưng giao dịch chưa chốt thành công hoặc đã hoàn tiền. ID thiếu hoặc `NULL` trả `NULL`. | `don_hang`, `thanh_toan` | `fn_lay_tong_tien_da_thanh_toan(501)` → `430000` |
| `fn_kiem_tra_webhook_da_xu_ly(ma_su_kien_stripe TEXT)` | `BOOLEAN`. ID dài 1 đến 255 ký tự, khớp cả chữ hoa/thường và độ dài byte, trạng thái `da_xu_ly`. | `su_kien_webhook_stripe` | `fn_kiem_tra_webhook_da_xu_ly('evt_Test_Done')` → `1` |
| `fn_lay_dia_chi_mac_dinh(ma_nguoi_dung)` | `BIGINT UNSIGNED`. Trả mã địa chỉ. `NULL` khi thiếu địa chỉ mặc định, người dùng thiếu hoặc ID `NULL`. | `dia_chi_nguoi_dung` | `fn_lay_dia_chi_mac_dinh(101)` → `111` |
| `fn_kiem_tra_token_hop_le(ma_nguoi_dung, ma_token_bam TEXT, loai_xac_thuc TEXT)` | `BOOLEAN`. Hash 64 ký tự hex khớp chính xác với dữ liệu lưu, đúng chủ và mục đích, chưa sử dụng và thời điểm hết hạn còn ở tương lai. | `ma_xac_thuc` | `fn_kiem_tra_token_hop_le(101, SHA2('biker-test-valid', 256), 'xac_thuc_email')` → `1` |
| `fn_kiem_tra_quyen_danh_gia(ma_nguoi_dung, ma_chi_tiet_don_hang, ma_san_pham)` | `BOOLEAN`. Chủ đơn đã giao, sản phẩm khớp biến thể ở dòng mua, dòng chưa được đánh giá. | `don_hang`, `chi_tiet_don_hang`, `bien_the_san_pham`, `danh_gia` | `fn_kiem_tra_quyen_danh_gia(101, 601, 201)` → `1` |

### Báo cáo

| Hàm và input | Kiểu kết quả và quy tắc | Bảng | Ví dụ → kết quả |
| --- | --- | --- | --- |
| `fn_tinh_doanh_thu_theo_khoang_ngay(tu_ngay DATE, den_ngay DATE)` | `DECIMAL(38,0)`. Tổng VND của giao dịch chốt hiện còn thành công theo `thoi_gian_thanh_toan`. `0` cho khoảng hợp lệ không có giao dịch, `NULL` khi mốc thiếu hoặc `tu_ngay >= den_ngay`. | `thanh_toan` | `fn_tinh_doanh_thu_theo_khoang_ngay('2026-01-01', '2026-02-01')` → `430000` |
| `fn_tinh_gia_tri_don_hang_trung_binh(tu_ngay DATE, den_ngay DATE)` | `DECIMAL(16,2)`. Trung bình `tong_tien` đã lưu của đơn `da_giao` theo `ngay_giao_hang`. `NULL` cho khoảng rỗng, sai thứ tự hoặc mốc `NULL`. | `don_hang` | `fn_tinh_gia_tri_don_hang_trung_binh('2026-01-01', '2026-02-01')` → `270000.50` |

Khoảng ngày dùng `[tu_ngay, den_ngay)`, từ 00:00 ngày bắt đầu đến trước 00:00 ngày kết thúc theo múi giờ phiên MySQL. Chốt múi giờ khi mở kết nối báo cáo, ví dụ `SET time_zone = '+07:00'` cho ngày tại Việt Nam. Các bản ghi thiếu timestamp thống kê nằm ngoài khoảng. `da_giao` là đơn thành công đối với số lượng giao và giá trị đơn trung bình. Số liệu trung bình gồm phí vận chuyển và phản ánh giá trị đơn đã giao, kể cả đơn sau đó được hoàn tiền.

Doanh thu phản ánh số tiền gốc còn ghi nhận ở các giao dịch chốt thành công hiện tại, gồm phí vận chuyển đã thu. Đơn đã hủy vẫn đóng góp nếu giao dịch chốt còn ở `da_thanh_toan`. Khi chuyển chốt sang `hoan_tien`, toàn bộ số tiền bị loại khỏi kỳ thanh toán gốc. Vì vậy kết quả kỳ cũ có thể đổi sau một lần hoàn tiền. Hàm cộng mỗi hàng thanh toán đúng một lần theo khóa chốt UNIQUE. Báo cáo này có phạm vi số liệu của ứng dụng. Stripe có thể hoàn một phần, còn schema chưa biểu diễn số tiền hoàn, thời điểm hoàn hoặc nhiều lần hoàn. [Stripe về hoàn tiền](https://docs.stripe.com/refunds)

## Cài đặt và tích hợp Backend

Xem [hướng dẫn Workbench, CLI và tạo schema test](database/README.md). Các hàm chạy với `SQL SECURITY INVOKER`. Cấp `EXECUTE` trên từng hàm được gọi, bao gồm hàm gọi lồng, và `SELECT` trên các cột mà các hàm đó đọc. Tài khoản chạy ứng dụng dùng quyền theo nghiệp vụ, quyền tạo routine dành cho tài khoản triển khai. [Quyền stored routine trong MySQL](https://dev.mysql.com/doc/refman/8.4/en/stored-routines-privileges.html)

Sử dụng tham số bind. Mã người dùng lấy từ phiên đã xác thực. Mã giỏ, đơn, địa chỉ và dòng mua cần kiểm tra theo tài nguyên caller được cấp quyền trước khi trả dữ liệu. Ví dụ với driver dùng placeholder `?`

```sql
SELECT fn_kiem_tra_quyen_so_huu_don_hang(?, ?) AS la_chu_don;
SELECT fn_tinh_tong_tien_don_hang(?) AS tong_tien_vnd;
```

Đọc `BIGINT UNSIGNED` và `DECIMAL` bằng kiểu số nguyên/decimal chính xác hoặc chuỗi theo driver. Kiểm tra giá trị nguyên VND ở biên API, miền `DECIMAL(14,0)` khi lưu đơn, và map `NULL`/`0` theo bảng hàm. VND là tiền tệ không có chữ số thập phân trong Stripe. Truyền cùng số nguyên đồng khi đối soát, ví dụ `430000 VND` tương ứng `amount = 430000` và `currency = 'vnd'`. [Tiền tệ Stripe](https://docs.stripe.com/currencies)

| Luồng | Tích hợp |
| --- | --- |
| Giỏ, checkout và kho | Hiển thị tổng cho giỏ đã xác minh chủ. Khi đặt đơn, mở transaction, khóa giỏ và các bản ghi sản phẩm/biến thể theo thứ tự cố định, kiểm tra lại trạng thái bán, giá và lượng. Trừ tồn có điều kiện `so_luong_ton >= số_lượng` và kiểm tra số dòng cập nhật, ghi nhật ký giữ hàng cùng transaction với đơn và snapshot. Trả hàng, nhập hàng, điều chỉnh và thay đổi trạng thái thực hiện theo cùng kỷ luật khóa và ràng buộc. |
| Đơn hàng | Dùng mã chủ từ phiên. Lưu snapshot đơn giá, phí và tổng khi đặt. Khi đổi trạng thái hoặc xử lý timeout, đọc khóa bản ghi đơn và đối chiếu payment chốt, kiểm tra trạng thái mong đợi, ghi lịch sử và hoàn tất mọi cập nhật trong cùng transaction. Quy tắc hủy theo trạng thái, vai trò hoặc tiền đã thu cần được đặc tả trước khi triển khai luồng ghi. |
| Webhook và thanh toán | Backend xác minh chữ ký trên payload gốc. Dùng `UNIQUE(ma_su_kien_stripe)` để chấp nhận hoặc nhận biết bản ghi sự kiện đã tồn tại, rồi khóa bản ghi sự kiện, đơn và giao dịch liên quan khi xử lý. Đối chiếu amount, currency và định danh Stripe với payment của đơn. Ghi trạng thái nghiệp vụ, `thoi_gian_thanh_toan` và `da_xu_ly` cùng transaction. Xử lý retry dựa vào trạng thái đã lưu. Với các Event ID khác nhau cùng tác động, dùng PaymentIntent/Charge và điều kiện chuyển trạng thái idempotent để tránh chốt hoặc cập nhật lặp. [Xác minh và xử lý webhook Stripe](https://docs.stripe.com/webhooks) |
| Người dùng và token | Backend giữ trách nhiệm xác thực, kiểm tra vai trò, trạng thái tài khoản và chính sách địa chỉ. Băm token trước khi bind, dùng cùng biểu diễn hex khi ghi và đọc, tránh ghi hash/token vào log. Khi tiêu thụ, cập nhật có điều kiện theo hash, chủ, loại, thời hạn và `thoi_gian_su_dung IS NULL`. Chỉ thực hiện tác vụ xác thực tương ứng nếu cập nhật đúng một hàng trong transaction. |
| Đánh giá | Lấy ID chủ từ phiên và dùng đúng mã dòng mua. Kiểm tra lại quyền trong transaction ghi review và xử lý lỗi trùng từ `UNIQUE(ma_chi_tiet_don_hang)`. |
| Báo cáo và danh sách | Gọi hàm một lần cho từng báo cáo. Dùng một truy vấn `GROUP BY` khi cần nhiều sản phẩm, nhiều nhóm hoặc vừa đếm vừa tính trung bình để tránh gọi routine theo từng dòng. |

## Kiểm thử và giới hạn

[Bộ test SQL](database/tests/test_functions.sql) tạo fixture trong transaction trên `shop_xe_dap_test` và rollback cả khi assertion báo lỗi. Các ca test đối chiếu `NULL` bằng `<=>` và dùng `SIGNAL` khi lệch kết quả. Coverage gồm các nhóm sau.

| Nhóm | Ca tiêu biểu |
| --- | --- |
| Sản phẩm và giỏ | Giỏ trống, ID thiếu, `NULL`, giá hiện tại, sản phẩm/biến thể ngừng bán, biến thể hết hàng, biên tồn và `INT`, số lượng âm, 0, phân số và vượt tồn. |
| Đơn và kho | Đơn cũ dùng snapshot, lệch tạm tính tổng đầu đơn, đơn chưa có dòng, thiếu bản ghi, hết hạn và đúng hạn, đã hủy, chủ đơn khác, tiền vượt `DECIMAL(14,0)`, lượng giao theo trạng thái. |
| Thanh toán | Thất bại, hoàn tiền, thành công chưa chốt, chốt sai tiền, VND phân số và sai currency, webhook thiếu/chờ/lỗi/trùng và phân biệt chữ hoa/thường. |
| Người dùng và đánh giá | Đúng địa chỉ mặc định, thiếu địa chỉ mặc định, sai chủ và sai mục đích token, token hết hạn/đã dùng, sản phẩm chưa mua, đơn chưa giao và đã có đánh giá. |
| Báo cáo và tính toàn vẹn | Hai biên ngày, khoảng rỗng/đảo/`NULL`, tránh cộng trùng khi một đơn có nhiều dòng và lần thử thanh toán, xác nhận `UNIQUE`, `CHECK`, FK và quyền của invoker. |

| MySQL Community Server | Lượt 1 | Lượt 2 |
| --- | --- | --- |
| 8.0.16 | 143/143 | 143/143 |
| 8.4.13 | 143/143 | 143/143 |

Mỗi phiên bản chạy trên instance Windows riêng, với dữ liệu tổng hợp, binary logging bật, `log_bin_trust_function_creators = 0` và SQL mode mặc định có `STRICT_TRANS_TABLES`. Sau hai lượt trên mỗi phiên bản, số bản ghi còn lại ở các bảng người dùng, đơn hàng và webhook đều là 0. Metadata xác nhận 21 bảng, 27 FK và 21 hàm, gồm 20 hàm `READS SQL DATA` và một hàm `DETERMINISTIC NO SQL`, tất cả ở chế độ `INVOKER`. Kiểm thử riêng bằng tài khoản hạn quyền xác nhận hàm sở hữu đơn bị từ chối khi thiếu `EXECUTE`, tiếp tục bị từ chối khi thiếu `SELECT`, và chạy được khi có cả hai quyền. Kết quả thực thi ghi nhận từ mysql CLI. Hướng dẫn Workbench dựa trên tài liệu MySQL. [Tài liệu Workbench](https://dev.mysql.com/doc/workbench/en/wb-sql-editor-main-menu.html)

Những kiểm tra dạng đọc có thể hết hiệu lực ngay khi phiên khác ghi dữ liệu. Backend thực thi ràng buộc cuối tại thao tác ghi. Các truy vấn theo ID dùng PK, khóa UNIQUE cột sinh hoặc tiền tố index FK/khóa kép. `thanh_toan` chưa có chỉ mục theo `thoi_gian_thanh_toan`, `don_hang` có tiền tố trạng thái nhưng chưa có chỉ mục ghép với `ngay_giao_hang`. Khi dữ liệu báo cáo tăng, đo bằng `EXPLAIN` trên truy vấn bên trong hàm. Hàm kiểm tra sở hữu cần nhận danh tính đáng tin từ Backend, còn kiểm tra `EXECUTE` và `SELECT` dùng quyền MySQL của kết nối.
