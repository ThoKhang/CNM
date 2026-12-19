-- Chỉ chạy trong phiên mới, trên instance thử nghiệm và schema shop_xe_dap_test.
USE shop_xe_dap_test;

DROP PROCEDURE IF EXISTS shop_xe_dap_test.test_biker_assert;
DROP PROCEDURE IF EXISTS shop_xe_dap_test.test_biker_functions;

DELIMITER $$

CREATE PROCEDURE shop_xe_dap_test.test_biker_assert(
    IN p_case VARCHAR(100),
    IN p_actual DECIMAL(65,10),
    IN p_expected DECIMAL(65,10)
)
SQL SECURITY INVOKER
BEGIN
    IF NOT (p_actual <=> p_expected) THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = p_case;
    END IF;
    SET @biker_test_passed = @biker_test_passed + 1;
END$$

CREATE PROCEDURE shop_xe_dap_test.test_biker_functions()
SQL SECURITY INVOKER
BEGIN
    DECLARE v_now DATETIME DEFAULT CURRENT_TIMESTAMP;
    DECLARE v_missing BIGINT UNSIGNED DEFAULT 9007199254740993;
    DECLARE v_token CHAR(64) DEFAULT SHA2('biker-test-valid', 256);
    DECLARE v_expired_token CHAR(64) DEFAULT SHA2('biker-test-expired', 256);
    DECLARE v_used_token CHAR(64) DEFAULT SHA2('biker-test-used', 256);
    DECLARE v_boundary_token CHAR(64) DEFAULT SHA2('biker-test-boundary', 256);
    DECLARE v_rejected BOOLEAN DEFAULT FALSE;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    SET @biker_test_passed = 0;
    START TRANSACTION;

    INSERT INTO nguoi_dung (ma_nguoi_dung, ho_ten, email) VALUES
        (101, 'Test A', 'biker-a@example.test'),
        (102, 'Test B', 'biker-b@example.test');
    INSERT INTO dia_chi_nguoi_dung
        (ma_dia_chi, ma_nguoi_dung, ten_nguoi_nhan, so_dien_thoai_nhan,
         tinh_thanh, phuong_xa, dia_chi_chi_tiet, la_dia_chi_mac_dinh)
    VALUES
        (111, 101, 'Test A', '0000000000', 'Test', 'Test', 'Test', TRUE),
        (112, 101, 'Test A', '0000000000', 'Test', 'Test', 'Test', FALSE),
        (113, 102, 'Test B', '0000000000', 'Test', 'Test', 'Test', FALSE);
    INSERT INTO danh_muc (ma_danh_muc, ten_danh_muc, duong_dan_tinh)
    VALUES (121, 'Test', 'biker-test-category');
    INSERT INTO thuong_hieu (ma_thuong_hieu, ten_thuong_hieu, duong_dan_tinh)
    VALUES (131, 'Test', 'biker-test-brand');
    INSERT INTO san_pham
        (ma_san_pham, ma_danh_muc, ma_thuong_hieu, ten_san_pham, duong_dan_tinh, gia_co_ban, trang_thai_ban)
    VALUES
        (201, 121, 131, 'Test A', 'biker-test-a', 100000, TRUE),
        (202, 121, 131, 'Test B', 'biker-test-b', 100000, FALSE),
        (203, 121, 131, 'Test C', 'biker-test-c', 100000, TRUE),
        (204, 121, 131, 'Test D', 'biker-test-d', 100000, TRUE);
    INSERT INTO bien_the_san_pham
        (ma_bien_the, ma_san_pham, ma_sku, mau_sac, gia_ban, so_luong_ton, trang_thai_ban)
    VALUES
        (301, 201, 'TEST-301', 'Red', 150000, 5, TRUE),
        (302, 201, 'TEST-302', 'Blue', 200000, 0, TRUE),
        (303, 201, 'TEST-303', 'Green', 180000, 4, FALSE),
        (304, 202, 'TEST-304', 'Red', 120000, 9, TRUE),
        (305, 204, 'TEST-305', 'Red', 99999999999999, 2147483647, TRUE);
    INSERT INTO gio_hang (ma_gio_hang, ma_nguoi_dung) VALUES (401, 101), (402, 102);
    INSERT INTO chi_tiet_gio_hang (ma_gio_hang, ma_bien_the, so_luong) VALUES (401, 301, 2);

    INSERT INTO don_hang
        (ma_don_hang, ma_hien_thi_don_hang, ma_nguoi_dung, khoa_yeu_cau_dat_hang,
         ten_nguoi_nhan, so_dien_thoai_nhan, dia_chi_giao_hang, tam_tinh, phi_van_chuyen, tong_tien,
         trang_thai_don_hang, ngay_dat, han_thanh_toan, ngay_giao_hang, ngay_huy, ly_do_huy)
    VALUES
        (501, 'TEST-501', 101, 'req-501', 'Test', '000', 'Test', 400000, 30000, 430000,
         'da_giao', '2025-12-31', '2026-01-02', '2026-01-10', NULL, NULL),
        (502, 'TEST-502', 102, 'req-502', 'Test', '000', 'Test', 100000, 10001, 110001,
         'da_giao', '2026-01-03', '2026-01-06', '2026-01-11', NULL, NULL),
        (503, 'TEST-503', 101, 'req-503', 'Test', '000', 'Test', 100000, 0, 100000,
         'cho_thanh_toan', v_now - INTERVAL 2 DAY, v_now - INTERVAL 1 DAY, NULL, NULL, NULL),
        (504, 'TEST-504', 101, 'req-504', 'Test', '000', 'Test', 100000, 0, 100000,
         'da_huy', v_now - INTERVAL 2 DAY, v_now - INTERVAL 1 DAY, NULL, v_now, 'Test'),
        (505, 'TEST-505', 101, 'req-505', 'Test', '000', 'Test', 100000, 0, 100000,
         'cho_thanh_toan', v_now, v_now + INTERVAL 1 DAY, NULL, NULL, NULL),
        (506, 'TEST-506', 101, 'req-506', 'Test', '000', 'Test', 100000, 0, 100000,
         'cho_xac_nhan', '2026-02-01', '2026-02-03', NULL, NULL, NULL),
        (507, 'TEST-507', 101, 'req-507', 'Test', '000', 'Test', 100000, 0, 100000,
         'cho_thanh_toan', v_now - INTERVAL 1 DAY, v_now, NULL, NULL, NULL),
        (508, 'TEST-508', 101, 'req-508', 'Test', '000', 'Test', 120000, 0, 120000,
         'da_giao', '2026-01-31', '2026-02-02', '2026-02-01', NULL, NULL),
        (509, 'TEST-509', 101, 'req-509', 'Test', '000', 'Test', 100000, 0, 100000,
         'cho_xac_nhan', '2026-01-04', '2026-01-06', NULL, NULL, NULL);
    INSERT INTO chi_tiet_don_hang
        (ma_chi_tiet_don_hang, ma_don_hang, ma_bien_the, ma_sku_luc_mua, ten_san_pham_luc_mua,
         thong_tin_bien_the_luc_mua, so_luong, don_gia_luc_mua, thanh_tien)
    VALUES
        (601, 501, 301, 'TEST-301', 'Test A', 'Red', 2, 100000, 200000),
        (602, 501, 302, 'TEST-302', 'Test A', 'Blue', 1, 200000, 200000),
        (603, 502, 301, 'TEST-301', 'Test A', 'Red', 1, 100000, 100000),
        (604, 503, 301, 'TEST-301', 'Test A', 'Red', 1, 100000, 100000),
        (605, 504, 301, 'TEST-301', 'Test A', 'Red', 1, 100000, 100000),
        (606, 506, 301, 'TEST-301', 'Test A', 'Red', 1, 100000, 100000),
        (607, 508, 304, 'TEST-304', 'Test B', 'Red', 1, 120000, 120000),
        (608, 509, 301, 'TEST-301', 'Test A', 'Red', 1, 100000, 100000);
    INSERT INTO danh_gia (ma_chi_tiet_don_hang, so_sao) VALUES (602, 5), (603, 2), (607, 1);
    INSERT INTO thanh_toan
        (ma_don_hang, khoa_yeu_cau, so_tien, trang_thai_thanh_toan, la_giao_dich_chot, thoi_gian_thanh_toan)
    VALUES
        (501, 'pay-1', 430000, 'da_thanh_toan', TRUE, '2026-01-01 00:00:00'),
        (501, 'pay-2', 430000, 'that_bai', FALSE, NULL),
        (501, 'pay-3', 430000, 'da_thanh_toan', FALSE, '2026-01-01 00:00:00'),
        (502, 'pay-4', 110001, 'hoan_tien', TRUE, '2026-01-05 00:00:00'),
        (503, 'pay-5', 100000, 'that_bai', FALSE, NULL),
        (506, 'pay-6', 100001, 'da_thanh_toan', TRUE, '2026-02-02 00:00:00'),
        (508, 'pay-7', 120000, 'da_thanh_toan', TRUE, '2026-02-01 00:00:00'),
        (509, 'pay-8', 100000, 'da_thanh_toan', FALSE, '2026-01-05 00:00:00');
    INSERT INTO su_kien_webhook_stripe
        (ma_su_kien_stripe, loai_su_kien, trang_thai_xu_ly, ngay_xu_ly)
    VALUES
        ('evt_Test_Done', 'payment_intent.succeeded', 'da_xu_ly', v_now),
        ('evt_Test_Pending', 'payment_intent.succeeded', 'cho_xu_ly', NULL),
        ('evt_Test_Failed', 'payment_intent.succeeded', 'that_bai', NULL);
    INSERT INTO ma_xac_thuc
        (ma_nguoi_dung, ma_token_bam, loai_xac_thuc, ngay_tao, thoi_gian_het_han, thoi_gian_su_dung)
    VALUES
        (101, v_token, 'xac_thuc_email', v_now - INTERVAL 2 DAY, v_now + INTERVAL 1 DAY, NULL),
        (101, v_expired_token, 'xac_thuc_email', v_now - INTERVAL 2 DAY, v_now - INTERVAL 1 DAY, NULL),
        (101, v_used_token, 'dat_lai_mat_khau', v_now - INTERVAL 2 DAY, v_now + INTERVAL 1 DAY, v_now),
        (101, v_boundary_token, 'dat_lai_mat_khau', v_now - INTERVAL 2 DAY, v_now, NULL);

    -- Sản phẩm và đánh giá theo biến thể.
    CALL test_biker_assert('ton: gom bien the ngung ban', fn_tinh_tong_ton_kho_san_pham(201), 9);
    CALL test_biker_assert('ton: khong co bien the', fn_tinh_tong_ton_kho_san_pham(203), 0);
    CALL test_biker_assert('ton: khong ton tai', fn_tinh_tong_ton_kho_san_pham(v_missing), NULL);
    CALL test_biker_assert('ton: NULL', fn_tinh_tong_ton_kho_san_pham(NULL), NULL);
    CALL test_biker_assert('diem: nhieu bien the', fn_tinh_diem_danh_gia_trung_binh(201), 3.50);
    CALL test_biker_assert('diem: chua co danh gia', fn_tinh_diem_danh_gia_trung_binh(203), NULL);
    CALL test_biker_assert('diem: NULL', fn_tinh_diem_danh_gia_trung_binh(NULL), NULL);
    CALL test_biker_assert('luot: nhieu bien the', fn_dem_luot_danh_gia(201), 2);
    CALL test_biker_assert('luot: san pham khac', fn_dem_luot_danh_gia(202), 1);
    CALL test_biker_assert('luot: chua co danh gia', fn_dem_luot_danh_gia(203), 0);
    CALL test_biker_assert('luot: NULL', fn_dem_luot_danh_gia(NULL), 0);

    -- Giỏ và các lớp số lượng. Giá giỏ là giá hiện tại của biến thể.
    CALL test_biker_assert('tien gio: gia hien tai', fn_tinh_tong_tien_gio_hang(401), 300000);
    CALL test_biker_assert('tien gio: gio trong', fn_tinh_tong_tien_gio_hang(402), 0);
    CALL test_biker_assert('tien gio: khong ton tai', fn_tinh_tong_tien_gio_hang(v_missing), NULL);
    CALL test_biker_assert('tien gio: NULL', fn_tinh_tong_tien_gio_hang(NULL), NULL);
    CALL test_biker_assert('mua: so luong 1', fn_kiem_tra_so_luong_mua_hop_le(301, 1), 1);
    CALL test_biker_assert('mua: bang ton', fn_kiem_tra_so_luong_mua_hop_le(301, 5), 1);
    CALL test_biker_assert('mua: vuot ton', fn_kiem_tra_so_luong_mua_hop_le(301, 6), 0);
    CALL test_biker_assert('mua: bang 0', fn_kiem_tra_so_luong_mua_hop_le(301, 0), 0);
    CALL test_biker_assert('mua: am', fn_kiem_tra_so_luong_mua_hop_le(301, -1), 0);
    CALL test_biker_assert('mua: so luong le', fn_kiem_tra_so_luong_mua_hop_le(301, 1.25), 0);
    CALL test_biker_assert('mua: NULL so luong', fn_kiem_tra_so_luong_mua_hop_le(301, NULL), 0);
    CALL test_biker_assert('mua: NULL bien the', fn_kiem_tra_so_luong_mua_hop_le(NULL, 1), 0);
    CALL test_biker_assert('mua: bien the khong ton tai', fn_kiem_tra_so_luong_mua_hop_le(v_missing, 1), 0);
    CALL test_biker_assert('mua: het hang', fn_kiem_tra_so_luong_mua_hop_le(302, 1), 0);
    CALL test_biker_assert('mua: bien the ngung ban', fn_kiem_tra_so_luong_mua_hop_le(303, 1), 0);
    CALL test_biker_assert('mua: san pham ngung ban', fn_kiem_tra_so_luong_mua_hop_le(304, 1), 0);
    CALL test_biker_assert('mua: INT max', fn_kiem_tra_so_luong_mua_hop_le(305, 2147483647), 1);
    CALL test_biker_assert('mua: lon hon INT max', fn_kiem_tra_so_luong_mua_hop_le(305, 2147483648), 0);
    CALL test_biker_assert('gio: hop le', fn_kiem_tra_gio_hang_hop_le(401), 1);
    CALL test_biker_assert('gio: trong', fn_kiem_tra_gio_hang_hop_le(402), 0);
    CALL test_biker_assert('gio: khong ton tai', fn_kiem_tra_gio_hang_hop_le(v_missing), 0);
    CALL test_biker_assert('gio: NULL', fn_kiem_tra_gio_hang_hop_le(NULL), 0);
    INSERT INTO chi_tiet_gio_hang (ma_gio_hang, ma_bien_the, so_luong) VALUES (401, 302, 1);
    CALL test_biker_assert('gio: mot dong het hang', fn_kiem_tra_gio_hang_hop_le(401), 0);
    CALL test_biker_assert('tien gio: gom dong het hang', fn_tinh_tong_tien_gio_hang(401), 500000);
    INSERT INTO chi_tiet_gio_hang (ma_gio_hang, ma_bien_the, so_luong) VALUES (402, 305, 2147483647);
    CALL test_biker_assert('tien gio: vuot gioi han luu cua don', fn_tinh_tong_tien_gio_hang(402),
                          214748364699997852516353);

    -- Snapshot đơn, biên DECIMAL và chủ sở hữu.
    CALL test_biker_assert('thanh tien: phep nhan', fn_tinh_thanh_tien(2, 100000), 200000);
    CALL test_biker_assert('thanh tien: gia 0', fn_tinh_thanh_tien(1, 0), 0);
    CALL test_biker_assert('thanh tien: dung tran', fn_tinh_thanh_tien(1, 99999999999999), 99999999999999);
    CALL test_biker_assert('thanh tien: tich vuot tran', fn_tinh_thanh_tien(2, 99999999999999), NULL);
    CALL test_biker_assert('thanh tien: gia vuot tran', fn_tinh_thanh_tien(1, 100000000000000), NULL);
    CALL test_biker_assert('thanh tien: gia le', fn_tinh_thanh_tien(2, 100000.25), NULL);
    CALL test_biker_assert('thanh tien: gia am', fn_tinh_thanh_tien(2, -1), NULL);
    CALL test_biker_assert('thanh tien: so luong 0', fn_tinh_thanh_tien(0, 100000), NULL);
    CALL test_biker_assert('thanh tien: so luong am', fn_tinh_thanh_tien(-1, 100000), NULL);
    CALL test_biker_assert('thanh tien: so luong le', fn_tinh_thanh_tien(1.25, 100000), NULL);
    CALL test_biker_assert('thanh tien: so luong vuot INT', fn_tinh_thanh_tien(2147483648, 0), NULL);
    CALL test_biker_assert('thanh tien: dau vao rat lon',
                          fn_tinh_thanh_tien(9223372036854775807, 99999999999999999999999999999999999), NULL);
    CALL test_biker_assert('thanh tien: NULL so luong', fn_tinh_thanh_tien(NULL, 100000), NULL);
    CALL test_biker_assert('thanh tien: NULL gia', fn_tinh_thanh_tien(2, NULL), NULL);
    CALL test_biker_assert('tam tinh: snapshot mua', fn_tinh_tam_tinh_don_hang(501), 400000);
    CALL test_biker_assert('tam tinh: thieu dong mua', fn_tinh_tam_tinh_don_hang(505), NULL);
    CALL test_biker_assert('tam tinh: khong ton tai', fn_tinh_tam_tinh_don_hang(v_missing), NULL);
    CALL test_biker_assert('tam tinh: NULL', fn_tinh_tam_tinh_don_hang(NULL), NULL);
    CALL test_biker_assert('tong don: cong van chuyen', fn_tinh_tong_tien_don_hang(501), 430000);
    CALL test_biker_assert('tong don: thieu dong mua', fn_tinh_tong_tien_don_hang(505), NULL);
    CALL test_biker_assert('tong don: khong ton tai', fn_tinh_tong_tien_don_hang(v_missing), NULL);
    CALL test_biker_assert('tong don: NULL', fn_tinh_tong_tien_don_hang(NULL), NULL);
    CALL test_biker_assert('chu don: dung chu', fn_kiem_tra_quyen_so_huu_don_hang(101, 501), 1);
    CALL test_biker_assert('chu don: nguoi khac', fn_kiem_tra_quyen_so_huu_don_hang(102, 501), 0);
    CALL test_biker_assert('chu don: don khong ton tai', fn_kiem_tra_quyen_so_huu_don_hang(101, v_missing), 0);
    CALL test_biker_assert('chu don: NULL', fn_kiem_tra_quyen_so_huu_don_hang(NULL, 501), 0);
    CALL test_biker_assert('han don: qua han', fn_kiem_tra_don_hang_het_han(503), 1);
    CALL test_biker_assert('han don: dung han', fn_kiem_tra_don_hang_het_han(507), 1);
    CALL test_biker_assert('han don: chua den han', fn_kiem_tra_don_hang_het_han(505), 0);
    CALL test_biker_assert('han don: da huy', fn_kiem_tra_don_hang_het_han(504), 0);
    CALL test_biker_assert('han don: khong ton tai', fn_kiem_tra_don_hang_het_han(v_missing), 0);
    CALL test_biker_assert('han don: NULL', fn_kiem_tra_don_hang_het_han(NULL), 0);

    CALL test_biker_assert('da ban: chi don da giao', fn_tinh_tong_so_luong_da_ban(301), 3);
    CALL test_biker_assert('da ban: chua giao lan nao', fn_tinh_tong_so_luong_da_ban(303), 0);
    CALL test_biker_assert('da ban: bien the khong ton tai', fn_tinh_tong_so_luong_da_ban(v_missing), 0);
    CALL test_biker_assert('da ban: NULL', fn_tinh_tong_so_luong_da_ban(NULL), 0);

    -- Thanh toán chỉ chốt một lần; đối soát VND với các dòng của đơn.
    CALL test_biker_assert('so tien: VND schema', fn_kiem_tra_so_tien_thanh_toan(501, 430000, 'VND'), 1);
    CALL test_biker_assert('so tien: vnd Stripe', fn_kiem_tra_so_tien_thanh_toan(501, 430000, 'vnd'), 1);
    CALL test_biker_assert('so tien: sai tien te', fn_kiem_tra_so_tien_thanh_toan(501, 430000, 'USD'), 0);
    CALL test_biker_assert('so tien: VND co dau cach', fn_kiem_tra_so_tien_thanh_toan(501, 430000, 'VND '), 0);
    CALL test_biker_assert('so tien: sai 1 VND', fn_kiem_tra_so_tien_thanh_toan(501, 430001, 'vnd'), 0);
    CALL test_biker_assert('so tien: co phan le', fn_kiem_tra_so_tien_thanh_toan(501, 430000.01, 'vnd'), 0);
    CALL test_biker_assert('so tien: 0', fn_kiem_tra_so_tien_thanh_toan(501, 0, 'vnd'), 0);
    CALL test_biker_assert('so tien: thieu dong mua', fn_kiem_tra_so_tien_thanh_toan(505, 100000, 'vnd'), 0);
    CALL test_biker_assert('so tien: don khong ton tai', fn_kiem_tra_so_tien_thanh_toan(v_missing, 430000, 'vnd'), 0);
    CALL test_biker_assert('so tien: NULL', fn_kiem_tra_so_tien_thanh_toan(501, NULL, 'vnd'), 0);
    UPDATE don_hang SET tam_tinh = 400001, tong_tien = 430001 WHERE ma_don_hang = 501;
    CALL test_biker_assert('so tien: tong header lech snapshot', fn_kiem_tra_so_tien_thanh_toan(501, 430001, 'vnd'), 0);
    UPDATE don_hang SET tam_tinh = 400000, tong_tien = 430000 WHERE ma_don_hang = 501;
    CALL test_biker_assert('da tra: chot thanh cong', fn_kiem_tra_don_hang_da_thanh_toan(501), 1);
    CALL test_biker_assert('da tra: hoan tien', fn_kiem_tra_don_hang_da_thanh_toan(502), 0);
    CALL test_biker_assert('da tra: that bai', fn_kiem_tra_don_hang_da_thanh_toan(503), 0);
    CALL test_biker_assert('da tra: sai so tien', fn_kiem_tra_don_hang_da_thanh_toan(506), 0);
    CALL test_biker_assert('da tra: thanh cong chua chot', fn_kiem_tra_don_hang_da_thanh_toan(509), 0);
    CALL test_biker_assert('da tra: NULL', fn_kiem_tra_don_hang_da_thanh_toan(NULL), 0);
    CALL test_biker_assert('tien da tra: chot dung mot lan', fn_lay_tong_tien_da_thanh_toan(501), 430000);
    CALL test_biker_assert('tien da tra: hoan tien', fn_lay_tong_tien_da_thanh_toan(502), 0);
    CALL test_biker_assert('tien da tra: that bai', fn_lay_tong_tien_da_thanh_toan(503), 0);
    CALL test_biker_assert('tien da tra: chua co giao dich', fn_lay_tong_tien_da_thanh_toan(504), 0);
    CALL test_biker_assert('tien da tra: so tien ghi nhan', fn_lay_tong_tien_da_thanh_toan(506), 100001);
    CALL test_biker_assert('tien da tra: don khong ton tai', fn_lay_tong_tien_da_thanh_toan(v_missing), NULL);
    CALL test_biker_assert('tien da tra: NULL', fn_lay_tong_tien_da_thanh_toan(NULL), NULL);
    CALL test_biker_assert('webhook: da xu ly', fn_kiem_tra_webhook_da_xu_ly('evt_Test_Done'), 1);
    CALL test_biker_assert('webhook: cho xu ly', fn_kiem_tra_webhook_da_xu_ly('evt_Test_Pending'), 0);
    CALL test_biker_assert('webhook: that bai', fn_kiem_tra_webhook_da_xu_ly('evt_Test_Failed'), 0);
    CALL test_biker_assert('webhook: phan biet hoa thuong', fn_kiem_tra_webhook_da_xu_ly('evt_test_done'), 0);
    CALL test_biker_assert('webhook: phan biet dau cach cuoi', fn_kiem_tra_webhook_da_xu_ly('evt_Test_Done '), 0);
    CALL test_biker_assert('webhook: ma moi', fn_kiem_tra_webhook_da_xu_ly('evt_Test_New'), 0);
    CALL test_biker_assert('webhook: ID dai qua 255', fn_kiem_tra_webhook_da_xu_ly(REPEAT('x', 256)), 0);
    CALL test_biker_assert('webhook: NULL', fn_kiem_tra_webhook_da_xu_ly(NULL), 0);

    CALL test_biker_assert('dia chi: dung dia chi mac dinh', fn_lay_dia_chi_mac_dinh(101), 111);
    CALL test_biker_assert('dia chi: co dia chi nhung thieu mac dinh', fn_lay_dia_chi_mac_dinh(102), NULL);
    CALL test_biker_assert('dia chi: nguoi khong ton tai', fn_lay_dia_chi_mac_dinh(v_missing), NULL);
    CALL test_biker_assert('dia chi: NULL', fn_lay_dia_chi_mac_dinh(NULL), NULL);
    CALL test_biker_assert('token: hop le', fn_kiem_tra_token_hop_le(101, v_token, 'xac_thuc_email'), 1);
    CALL test_biker_assert('token: sai chu', fn_kiem_tra_token_hop_le(102, v_token, 'xac_thuc_email'), 0);
    CALL test_biker_assert('token: sai loai', fn_kiem_tra_token_hop_le(101, v_token, 'dat_lai_mat_khau'), 0);
    CALL test_biker_assert('token: het han', fn_kiem_tra_token_hop_le(101, v_expired_token, 'xac_thuc_email'), 0);
    CALL test_biker_assert('token: dung han', fn_kiem_tra_token_hop_le(101, v_boundary_token, 'dat_lai_mat_khau'), 0);
    CALL test_biker_assert('token: da su dung', fn_kiem_tra_token_hop_le(101, v_used_token, 'dat_lai_mat_khau'), 0);
    CALL test_biker_assert('token: hash sai do dai', fn_kiem_tra_token_hop_le(101, CONCAT(v_token, '0'), 'xac_thuc_email'), 0);
    CALL test_biker_assert('token: hash sai ky tu', fn_kiem_tra_token_hop_le(101, REPEAT('z', 64), 'xac_thuc_email'), 0);
    CALL test_biker_assert('token: NULL', fn_kiem_tra_token_hop_le(101, NULL, 'xac_thuc_email'), 0);
    CALL test_biker_assert('danh gia: dong da giao cua minh', fn_kiem_tra_quyen_danh_gia(101, 601, 201), 1);
    CALL test_biker_assert('danh gia: don cua nguoi khac', fn_kiem_tra_quyen_danh_gia(102, 601, 201), 0);
    CALL test_biker_assert('danh gia: san pham chua mua', fn_kiem_tra_quyen_danh_gia(101, 601, 203), 0);
    CALL test_biker_assert('danh gia: don cho thanh toan', fn_kiem_tra_quyen_danh_gia(101, 604, 201), 0);
    CALL test_biker_assert('danh gia: don da huy', fn_kiem_tra_quyen_danh_gia(101, 605, 201), 0);
    CALL test_biker_assert('danh gia: dong da danh gia', fn_kiem_tra_quyen_danh_gia(101, 602, 201), 0);
    CALL test_biker_assert('danh gia: dong khong ton tai', fn_kiem_tra_quyen_danh_gia(101, v_missing, 201), 0);
    CALL test_biker_assert('danh gia: NULL', fn_kiem_tra_quyen_danh_gia(101, 601, NULL), 0);

    -- Khoảng [từ, đến), không nhân doanh thu với số dòng mua hay số lần thử.
    CALL test_biker_assert('doanh thu: bien trai va loai hoan tien',
                          fn_tinh_doanh_thu_theo_khoang_ngay('2026-01-01', '2026-02-01'), 430000);
    CALL test_biker_assert('doanh thu: bien phai thanh bien trai',
                          fn_tinh_doanh_thu_theo_khoang_ngay('2026-02-01', '2026-02-02'), 120000);
    CALL test_biker_assert('doanh thu: khoang trong',
                          fn_tinh_doanh_thu_theo_khoang_ngay('2025-01-01', '2025-02-01'), 0);
    CALL test_biker_assert('doanh thu: hai moc bang nhau',
                          fn_tinh_doanh_thu_theo_khoang_ngay('2026-01-01', '2026-01-01'), NULL);
    CALL test_biker_assert('doanh thu: hai moc dao nguoc',
                          fn_tinh_doanh_thu_theo_khoang_ngay('2026-02-01', '2026-01-01'), NULL);
    CALL test_biker_assert('doanh thu: NULL', fn_tinh_doanh_thu_theo_khoang_ngay(NULL, '2026-02-01'), NULL);
    CALL test_biker_assert('gia tri TB: hai don da giao',
                          fn_tinh_gia_tri_don_hang_trung_binh('2026-01-01', '2026-02-01'), 270000.50);
    CALL test_biker_assert('gia tri TB: bien phai thanh bien trai',
                          fn_tinh_gia_tri_don_hang_trung_binh('2026-02-01', '2026-02-02'), 120000);
    CALL test_biker_assert('gia tri TB: khoang trong',
                          fn_tinh_gia_tri_don_hang_trung_binh('2025-01-01', '2025-02-01'), NULL);
    CALL test_biker_assert('gia tri TB: khoang sai', fn_tinh_gia_tri_don_hang_trung_binh('2026-02-01', '2026-01-01'), NULL);
    CALL test_biker_assert('gia tri TB: NULL', fn_tinh_gia_tri_don_hang_trung_binh('2026-01-01', NULL), NULL);

    -- Tính toàn vẹn do UNIQUE, CHECK và FK thực thi.
    SET v_rejected = FALSE;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1062 SET v_rejected = TRUE;
        INSERT INTO su_kien_webhook_stripe (ma_su_kien_stripe, loai_su_kien)
        VALUES ('evt_Test_Done', 'payment_intent.succeeded');
    END;
    CALL test_biker_assert('UNIQUE: webhook gui trung', v_rejected, TRUE);
    CALL test_biker_assert('webhook: giu trang thai sau khi trung', fn_kiem_tra_webhook_da_xu_ly('evt_Test_Done'), 1);

    SET v_rejected = FALSE;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1062 SET v_rejected = TRUE;
        INSERT INTO thanh_toan (ma_don_hang, khoa_yeu_cau, so_tien, trang_thai_thanh_toan, la_giao_dich_chot)
        VALUES (501, 'pay-duplicate-final', 430000, 'da_thanh_toan', TRUE);
    END;
    CALL test_biker_assert('UNIQUE: giao dich chot trung', v_rejected, TRUE);

    SET v_rejected = FALSE;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1062 SET v_rejected = TRUE;
        INSERT INTO danh_gia (ma_chi_tiet_don_hang, so_sao) VALUES (602, 3);
    END;
    CALL test_biker_assert('UNIQUE: danh gia trung dong mua', v_rejected, TRUE);

    SET v_rejected = FALSE;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 3819 SET v_rejected = TRUE;
        UPDATE chi_tiet_don_hang SET thanh_tien = 200001 WHERE ma_chi_tiet_don_hang = 601;
    END;
    CALL test_biker_assert('CHECK: thanh tien sai snapshot', v_rejected, TRUE);

    SET v_rejected = FALSE;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 3819 SET v_rejected = TRUE;
        UPDATE chi_tiet_gio_hang SET so_luong = 0 WHERE ma_gio_hang = 401 AND ma_bien_the = 301;
    END;
    CALL test_biker_assert('CHECK: gio hang so luong 0', v_rejected, TRUE);

    SET v_rejected = FALSE;
    BEGIN
        DECLARE CONTINUE HANDLER FOR 1452 SET v_rejected = TRUE;
        INSERT INTO danh_gia (ma_chi_tiet_don_hang, so_sao) VALUES (v_missing, 5);
    END;
    CALL test_biker_assert('FK: danh gia dong mua khong ton tai', v_rejected, TRUE);

    ROLLBACK;
    SELECT @biker_test_passed AS passed_assertions;
END$$

DELIMITER ;

CALL shop_xe_dap_test.test_biker_functions();
DROP PROCEDURE shop_xe_dap_test.test_biker_functions;
DROP PROCEDURE shop_xe_dap_test.test_biker_assert;
