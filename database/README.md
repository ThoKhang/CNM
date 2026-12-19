# Cài đặt và kiểm thử stored function

Tệp [install_functions.sql](install_functions.sql) chứa 21 hàm dùng schema gốc [Shop_Xe_Dap_MySQL.sql](../Shop_Xe_Dap_MySQL.sql). Chi tiết hợp đồng, quy tắc và kết quả chạy nằm trong [DATABASE_FUNCTIONS.md](../DATABASE_FUNCTIONS.md).

## Cài trên schema đã có

1. Kết nối MySQL Server 8.0.16 trở lên trong nhánh 8.0 hoặc MySQL 8.4. Dùng tài khoản triển khai có quyền `CREATE ROUTINE` và các quyền máy chủ yêu cầu khi bật binary logging. Nếu gặp lỗi 1419, dùng tài khoản triển khai được DBA cấp quyền cài routine theo cấu hình hiện tại. [Binary logging và stored routine](https://dev.mysql.com/doc/refman/8.4/en/stored-programs-logging.html)
2. Chọn `shop_xe_dap`, xác nhận đúng server, database và danh sách routine đang tồn tại. Tệp cài đặt dùng `CREATE FUNCTION`. Với tên đã tồn tại, đối chiếu định nghĩa bằng `SHOW CREATE FUNCTION` trước khi tiếp tục một đợt triển khai còn dở.

   ```sql
   USE shop_xe_dap;
   SELECT VERSION(), DATABASE(), @@SESSION.sql_mode, @@GLOBAL.log_bin;
   SHOW FUNCTION STATUS WHERE Db = DATABASE();
   ```

3. **MySQL Workbench**. Bật dừng thực thi khi có lỗi. Chọn `shop_xe_dap` làm default schema trong SQL Editor, rồi mở và chạy toàn bộ tệp `install_functions.sql`, gồm cả các dòng `DELIMITER`. Schema gốc có các lệnh `DROP TABLE`, chỉ dùng phần `CREATE TABLE` của tệp đó khi chuẩn bị schema thử nghiệm mới. [MySQL Workbench SQL Query Menu](https://dev.mysql.com/doc/workbench/en/wb-sql-editor-main-menu.html)
4. **mysql CLI**. Từ thư mục gốc repository, mở phiên CLI và nạp tệp cài đặt bằng `SOURCE`. [Lệnh `SOURCE` của mysql](https://dev.mysql.com/doc/refman/8.0/en/mysql-commands.html)

   ```text
   mysql --default-character-set=utf8mb4 -u deploy -p shop_xe_dap
   mysql> SOURCE database/install_functions.sql
   ```

5. Xác nhận đủ 21 hàm bằng `SHOW FUNCTION STATUS WHERE Db = DATABASE();`. Ví dụ kiểm tra phép tính thuần sau khi cài

   ```sql
   SELECT fn_tinh_thanh_tien(2, 450000) AS thanh_tien_vnd;
   -- 900000
   ```

## Chuẩn bị và chạy test

Dùng một **instance thử nghiệm riêng** và tạo schema mới `shop_xe_dap_test`. Tạo các bảng bằng cách đọc trực tiếp phần bắt đầu từ `CREATE TABLE nguoi_dung (` đến cuối schema gốc. Cách này nạp đúng DDL hiện hành và bỏ qua phần chọn schema của dự án cùng các lệnh xóa bảng ở đầu tệp.

Ví dụ trên PowerShell từ thư mục gốc repository. Các lệnh dùng `mysql` trong `PATH` và một tài khoản trên instance test. Thay `127.0.0.1:3307` trong ví dụ bằng cổng của instance test, qua hai tham số `--host` và `--port`.

```powershell
$ddl = Get-Content -Raw -Encoding UTF8 -LiteralPath 'Shop_Xe_Dap_MySQL.sql'
$start = $ddl.IndexOf('CREATE TABLE nguoi_dung (', [StringComparison]::Ordinal)
if ($start -lt 0) { throw 'Không tìm thấy phần CREATE TABLE trong schema gốc' }

mysql --host=127.0.0.1 --port=3307 --default-character-set=utf8mb4 -u deploy -p `
    --execute='CREATE DATABASE shop_xe_dap_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'
if ($LASTEXITCODE -ne 0) { throw 'Không tạo được schema thử nghiệm mới' }

$testDdl = New-TemporaryFile
try {
    [IO.File]::WriteAllText($testDdl.FullName, $ddl.Substring($start), [Text.UTF8Encoding]::new($false))
    $testDdlPath = $testDdl.FullName.Replace('\', '/')
    mysql --host=127.0.0.1 --port=3307 --default-character-set=utf8mb4 -u deploy -p `
        --database=shop_xe_dap_test --execute="SOURCE $testDdlPath"
    if ($LASTEXITCODE -ne 0) { throw 'Không nạp được DDL cho schema thử nghiệm' }
} finally {
    Remove-Item -LiteralPath $testDdl.FullName
}
```

Trong một phiên mysql mới, chạy tiếp

```text
mysql --host=127.0.0.1 --port=3307 --default-character-set=utf8mb4 -u deploy -p shop_xe_dap_test
mysql> SOURCE database/install_functions.sql
mysql> SOURCE database/tests/test_functions.sql
```

Trong Workbench, có thể tạo schema thử nghiệm và chạy vùng `CREATE TABLE` của DDL gốc sau khi chọn `shop_xe_dap_test`. Sau đó chạy toàn bộ tệp `install_functions.sql` ở schema này và chạy trọn tệp test trong một phiên mới. Kết quả mong đợi là một hàng `passed_assertions = 143`. Bộ test dùng ID cố định, các fixture được hoàn tác và có thể chạy lại. Lỗi assertion trả SQLSTATE `45000` kèm tên ca kiểm thử. Các procedure hỗ trợ được dọn sau khi bộ test hoàn tất.
