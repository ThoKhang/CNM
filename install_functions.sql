-- Stored functions cho cơ sở dữ liệu shop_xe_dap.
-- Chọn schema đã có bảng trước khi chạy tệp này.

DELIMITER $$

-- Sản phẩm
CREATE FUNCTION fn_tinh_tong_ton_kho_san_pham(p_ma_san_pham BIGINT UNSIGNED)
RETURNS DECIMAL(38,0)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Tong ton kho cac bien the cua san pham'
BEGIN
    -- Tính tồn của mọi biến thể, kể cả biến thể đã ngừng bán.
    RETURN (
        SELECT COALESCE(SUM(bt.so_luong_ton), 0)
        FROM san_pham AS sp
        LEFT JOIN bien_the_san_pham AS bt ON bt.ma_san_pham = sp.ma_san_pham
        WHERE sp.ma_san_pham = p_ma_san_pham
        GROUP BY sp.ma_san_pham
    );
END$$

CREATE FUNCTION fn_tinh_diem_danh_gia_trung_binh(p_ma_san_pham BIGINT UNSIGNED)
RETURNS DECIMAL(3,2)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Diem trung binh danh gia cua san pham'
BEGIN
    -- Mỗi đánh giá ứng với một dòng mua; FK nối dòng mua về biến thể.
    RETURN (
        SELECT ROUND(AVG(dg.so_sao), 2)
        FROM bien_the_san_pham AS bt
        JOIN chi_tiet_don_hang AS ct ON ct.ma_bien_the = bt.ma_bien_the
        JOIN danh_gia AS dg ON dg.ma_chi_tiet_don_hang = ct.ma_chi_tiet_don_hang
        WHERE bt.ma_san_pham = p_ma_san_pham
    );
END$$

CREATE FUNCTION fn_dem_luot_danh_gia(p_ma_san_pham BIGINT UNSIGNED)
RETURNS BIGINT UNSIGNED
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'So luot danh gia cua san pham'
BEGIN
    -- UNIQUE trên mã dòng mua giới hạn mỗi dòng ở một đánh giá.
    RETURN (
        SELECT COUNT(*)
        FROM bien_the_san_pham AS bt
        JOIN chi_tiet_don_hang AS ct ON ct.ma_bien_the = bt.ma_bien_the
        JOIN danh_gia AS dg ON dg.ma_chi_tiet_don_hang = ct.ma_chi_tiet_don_hang
        WHERE bt.ma_san_pham = p_ma_san_pham
    );
END$$

-- Giỏ hàng
CREATE FUNCTION fn_tinh_tong_tien_gio_hang(p_ma_gio_hang BIGINT UNSIGNED)
RETURNS DECIMAL(45,0)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Tong gia hien tai cua cac dong gio hang'
BEGIN
    -- Hiển thị giá hiện tại của mọi dòng. Kiểm tra khả năng mua bằng hàm riêng.
    RETURN (
        SELECT COALESCE(SUM(ct.so_luong * bt.gia_ban), 0)
        FROM gio_hang AS gh
        LEFT JOIN chi_tiet_gio_hang AS ct ON ct.ma_gio_hang = gh.ma_gio_hang
        LEFT JOIN bien_the_san_pham AS bt ON bt.ma_bien_the = ct.ma_bien_the
        WHERE gh.ma_gio_hang = p_ma_gio_hang
        GROUP BY gh.ma_gio_hang
    );
END$$

CREATE FUNCTION fn_kiem_tra_so_luong_mua_hop_le(
    p_ma_bien_the BIGINT UNSIGNED,
    p_so_luong DECIMAL(50,30)
)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Kiem tra tong so luong muon mua cua bien the'
BEGIN
    -- Số lượng đầu vào là tổng số khách muốn mua của biến thể.
    RETURN EXISTS (
        SELECT 1
        FROM bien_the_san_pham AS bt
        JOIN san_pham AS sp ON sp.ma_san_pham = bt.ma_san_pham
        WHERE bt.ma_bien_the = p_ma_bien_the
          AND bt.trang_thai_ban = TRUE
          AND sp.trang_thai_ban = TRUE
          AND p_so_luong BETWEEN 1 AND bt.so_luong_ton
          AND p_so_luong = TRUNCATE(p_so_luong, 0)
    );
END$$

CREATE FUNCTION fn_kiem_tra_gio_hang_hop_le(p_ma_gio_hang BIGINT UNSIGNED)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Gio co it nhat mot dong va moi dong deu mua duoc'
BEGIN
    -- FK bảo đảm dòng luôn thuộc một giỏ và biến thể tồn tại.
    -- Dùng phép nối theo tập hợp để tránh gọi hàm riêng cho mỗi dòng giỏ.
    RETURN EXISTS (
        SELECT 1
        FROM chi_tiet_gio_hang AS ct
        WHERE ct.ma_gio_hang = p_ma_gio_hang
    ) AND NOT EXISTS (
        SELECT 1
        FROM chi_tiet_gio_hang AS ct
        JOIN bien_the_san_pham AS bt ON bt.ma_bien_the = ct.ma_bien_the
        JOIN san_pham AS sp ON sp.ma_san_pham = bt.ma_san_pham
        WHERE ct.ma_gio_hang = p_ma_gio_hang
          AND (bt.trang_thai_ban = FALSE OR sp.trang_thai_ban = FALSE
               OR ct.so_luong > bt.so_luong_ton)
    );
END$$

-- Đơn hàng
CREATE FUNCTION fn_tinh_thanh_tien(
    p_so_luong DECIMAL(50,30),
    p_don_gia_luc_mua DECIMAL(65,30)
)
RETURNS DECIMAL(14,0)
DETERMINISTIC
NO SQL
SQL SECURITY INVOKER
COMMENT 'Nhan so luong voi don gia VND luc mua va kiem tra gioi han luu'
BEGIN
    -- Kiểm tra phần lẻ và miền dữ liệu của hai toán hạng trước phép nhân.
    RETURN CASE
        WHEN p_so_luong BETWEEN 1 AND 2147483647
         AND p_so_luong = TRUNCATE(p_so_luong, 0)
         AND p_don_gia_luc_mua BETWEEN 0 AND 99999999999999
         AND p_don_gia_luc_mua = TRUNCATE(p_don_gia_luc_mua, 0)
        THEN CASE
            WHEN p_so_luong * p_don_gia_luc_mua <= 99999999999999
            THEN p_so_luong * p_don_gia_luc_mua
        END
    END;
END$$

CREATE FUNCTION fn_tinh_tam_tinh_don_hang(p_ma_don_hang BIGINT UNSIGNED)
RETURNS DECIMAL(38,0)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Tong thanh tien da luu theo don gia luc mua'
BEGIN
    -- CHECK ở dòng đơn hàng bảo đảm thanh_tien = so_luong * don_gia_luc_mua.
    -- SUM trả NULL nếu đơn thiếu toàn bộ dòng chi tiết.
    RETURN (
        SELECT SUM(ct.thanh_tien)
        FROM chi_tiet_don_hang AS ct
        WHERE ct.ma_don_hang = p_ma_don_hang
    );
END$$

CREATE FUNCTION fn_tinh_tong_tien_don_hang(p_ma_don_hang BIGINT UNSIGNED)
RETURNS DECIMAL(38,0)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Tong tam tinh theo dong mua cong phi van chuyen da luu'
BEGIN
    RETURN (
        SELECT fn_tinh_tam_tinh_don_hang(dh.ma_don_hang) + dh.phi_van_chuyen
        FROM don_hang AS dh
        WHERE dh.ma_don_hang = p_ma_don_hang
    );
END$$

CREATE FUNCTION fn_kiem_tra_quyen_so_huu_don_hang(
    p_ma_nguoi_dung BIGINT UNSIGNED,
    p_ma_don_hang BIGINT UNSIGNED
)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Kiem tra ma nguoi dung la chu don'
BEGIN
    RETURN EXISTS (
        SELECT 1
        FROM don_hang AS dh
        WHERE dh.ma_don_hang = p_ma_don_hang
          AND dh.ma_nguoi_dung = p_ma_nguoi_dung
    );
END$$

CREATE FUNCTION fn_kiem_tra_don_hang_het_han(p_ma_don_hang BIGINT UNSIGNED)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Kiem tra don cho thanh toan da den han'
BEGIN
    -- Đơn hết hạn tại đúng thời điểm han_thanh_toan.
    RETURN EXISTS (
        SELECT 1
        FROM don_hang AS dh
        WHERE dh.ma_don_hang = p_ma_don_hang
          AND dh.trang_thai_don_hang = 'cho_thanh_toan'
          AND dh.han_thanh_toan <= CURRENT_TIMESTAMP
    );
END$$

-- Tồn kho
CREATE FUNCTION fn_tinh_tong_so_luong_da_ban(p_ma_bien_the BIGINT UNSIGNED)
RETURNS DECIMAL(38,0)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Tong so luong bien the tren don da giao'
BEGIN
    -- Đếm theo số lượng dòng mua đã giao. Nhật ký tồn ghi biến động kho.
    RETURN (
        SELECT COALESCE(SUM(ct.so_luong), 0)
        FROM chi_tiet_don_hang AS ct
        JOIN don_hang AS dh ON dh.ma_don_hang = ct.ma_don_hang
        WHERE ct.ma_bien_the = p_ma_bien_the
          AND dh.trang_thai_don_hang = 'da_giao'
    );
END$$

-- Thanh toán
CREATE FUNCTION fn_kiem_tra_so_tien_thanh_toan(
    p_ma_don_hang BIGINT UNSIGNED,
    p_so_tien DECIMAL(65,30),
    p_don_vi_tien_te VARBINARY(16)
)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Doi chieu so tien Stripe nguyen VND voi snapshot don'
BEGIN
    -- Stripe dùng vnd, schema dùng VND. Cả hai biểu diễn số nguyên đồng.
    RETURN EXISTS (
        SELECT 1
        FROM don_hang AS dh
        WHERE dh.ma_don_hang = p_ma_don_hang
          AND p_don_vi_tien_te IN ('vnd', 'VND')
          AND dh.don_vi_tien_te = 'VND'
          AND dh.tong_tien = p_so_tien
          AND dh.tam_tinh = fn_tinh_tam_tinh_don_hang(dh.ma_don_hang)
    );
END$$

CREATE FUNCTION fn_kiem_tra_don_hang_da_thanh_toan(p_ma_don_hang BIGINT UNSIGNED)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Kiem tra giao dich chot thanh cong va khop so tien don'
BEGIN
    -- Cột sinh UNIQUE chọn tối đa một giao dịch chốt cho mỗi đơn.
    RETURN EXISTS (
        SELECT 1
        FROM thanh_toan AS tt
        WHERE tt.ma_don_hang_chot = p_ma_don_hang
          AND tt.trang_thai_thanh_toan = 'da_thanh_toan'
          AND fn_kiem_tra_so_tien_thanh_toan(tt.ma_don_hang, tt.so_tien, tt.don_vi_tien_te)
    );
END$$

CREATE FUNCTION fn_lay_tong_tien_da_thanh_toan(p_ma_don_hang BIGINT UNSIGNED)
RETURNS DECIMAL(14,0)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'So tien ghi nhan tren giao dich chot con thanh cong'
BEGIN
    -- Một đơn tồn tại chưa có giao dịch chốt thành công có số tiền bằng 0.
    RETURN (
        SELECT COALESCE(tt.so_tien, 0)
        FROM don_hang AS dh
        LEFT JOIN thanh_toan AS tt ON tt.ma_don_hang_chot = dh.ma_don_hang
            AND tt.trang_thai_thanh_toan = 'da_thanh_toan'
            AND tt.don_vi_tien_te = 'VND'
        WHERE dh.ma_don_hang = p_ma_don_hang
    );
END$$

CREATE FUNCTION fn_kiem_tra_webhook_da_xu_ly(
    p_ma_su_kien_stripe TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin
)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Kiem tra trang thai xu ly cua mot Stripe event ID'
BEGIN
    -- So sánh theo UNIQUE, rồi kiểm tra byte để phân biệt cả dấu cách cuối.
    RETURN EXISTS (
        SELECT 1
        FROM su_kien_webhook_stripe AS sk
        WHERE CHAR_LENGTH(p_ma_su_kien_stripe) BETWEEN 1 AND 255
          AND sk.ma_su_kien_stripe = p_ma_su_kien_stripe
          AND OCTET_LENGTH(sk.ma_su_kien_stripe) = OCTET_LENGTH(p_ma_su_kien_stripe)
          AND sk.trang_thai_xu_ly = 'da_xu_ly'
    );
END$$

-- Người dùng
CREATE FUNCTION fn_lay_dia_chi_mac_dinh(p_ma_nguoi_dung BIGINT UNSIGNED)
RETURNS BIGINT UNSIGNED
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Tra ma dia chi mac dinh cua nguoi dung'
BEGIN
    -- Cột sinh UNIQUE bảo đảm truy vấn trả tối đa một mã địa chỉ.
    RETURN (
        SELECT dc.ma_dia_chi
        FROM dia_chi_nguoi_dung AS dc
        WHERE dc.ma_nguoi_dung_mac_dinh = p_ma_nguoi_dung
    );
END$$

CREATE FUNCTION fn_kiem_tra_token_hop_le(
    p_ma_nguoi_dung BIGINT UNSIGNED,
    p_ma_token_bam TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin,
    p_loai_xac_thuc TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_cs
)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Kiem tra hash cua token chua dung dung chu va muc dich'
BEGIN
    -- Backend băm token trước khi gọi. Tại đúng hạn, token đã hết hiệu lực.
    RETURN EXISTS (
        SELECT 1
        FROM ma_xac_thuc AS xt
        WHERE CHAR_LENGTH(p_ma_token_bam) = 64
          AND REGEXP_LIKE(p_ma_token_bam, '^[0-9A-Fa-f]{64}$', 'c')
          AND xt.ma_token_bam = p_ma_token_bam
          AND xt.ma_nguoi_dung = p_ma_nguoi_dung
          AND xt.loai_xac_thuc = p_loai_xac_thuc
          AND xt.thoi_gian_su_dung IS NULL
          AND xt.thoi_gian_het_han > CURRENT_TIMESTAMP
    );
END$$

-- Đánh giá
CREATE FUNCTION fn_kiem_tra_quyen_danh_gia(
    p_ma_nguoi_dung BIGINT UNSIGNED,
    p_ma_chi_tiet_don_hang BIGINT UNSIGNED,
    p_ma_san_pham BIGINT UNSIGNED
)
RETURNS BOOLEAN
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Kiem tra chu don da giao duoc danh gia dong mua nay'
BEGIN
    -- Quyền đánh giá theo dòng mua, mỗi dòng có tối đa một đánh giá.
    RETURN EXISTS (
        SELECT 1
        FROM chi_tiet_don_hang AS ct
        JOIN don_hang AS dh ON dh.ma_don_hang = ct.ma_don_hang
        JOIN bien_the_san_pham AS bt ON bt.ma_bien_the = ct.ma_bien_the
        WHERE ct.ma_chi_tiet_don_hang = p_ma_chi_tiet_don_hang
          AND dh.ma_nguoi_dung = p_ma_nguoi_dung
          AND dh.trang_thai_don_hang = 'da_giao'
          AND bt.ma_san_pham = p_ma_san_pham
          AND NOT EXISTS (
              SELECT 1
              FROM danh_gia AS dg
              WHERE dg.ma_chi_tiet_don_hang = ct.ma_chi_tiet_don_hang
          )
    );
END$$

-- Báo cáo
CREATE FUNCTION fn_tinh_doanh_thu_theo_khoang_ngay(p_tu_ngay DATE, p_den_ngay DATE)
RETURNS DECIMAL(38,0)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Tien chot con thanh cong theo ngay thanh toan [tu, den)'
BEGIN
    IF p_tu_ngay IS NULL OR p_den_ngay IS NULL OR p_tu_ngay >= p_den_ngay THEN
        RETURN NULL;
    END IF;

    -- Mỗi đơn tối đa một giao dịch chốt. Trạng thái hoàn tiền loại cả giao dịch.
    RETURN (
        SELECT COALESCE(SUM(tt.so_tien), 0)
        FROM thanh_toan AS tt
        WHERE tt.ma_don_hang_chot IS NOT NULL
          AND tt.trang_thai_thanh_toan = 'da_thanh_toan'
          AND tt.don_vi_tien_te = 'VND'
          AND tt.thoi_gian_thanh_toan >= p_tu_ngay
          AND tt.thoi_gian_thanh_toan < p_den_ngay
    );
END$$

CREATE FUNCTION fn_tinh_gia_tri_don_hang_trung_binh(p_tu_ngay DATE, p_den_ngay DATE)
RETURNS DECIMAL(16,2)
NOT DETERMINISTIC
READS SQL DATA
SQL SECURITY INVOKER
COMMENT 'Gia tri trung binh don da giao theo ngay giao [tu, den)'
BEGIN
    IF p_tu_ngay IS NULL OR p_den_ngay IS NULL OR p_tu_ngay >= p_den_ngay THEN
        RETURN NULL;
    END IF;

    -- Dùng tổng đã lưu trên mỗi đơn, gồm phí vận chuyển.
    RETURN (
        SELECT ROUND(AVG(dh.tong_tien), 2)
        FROM don_hang AS dh
        WHERE dh.trang_thai_don_hang = 'da_giao'
          AND dh.ngay_giao_hang >= p_tu_ngay
          AND dh.ngay_giao_hang < p_den_ngay
    );
END$$

DELIMITER ;
