<!-- Tiêu đề gợi ý: featurefe/thokhang-tichhop: Tích hợp trang chi tiết xe, sổ địa chỉ và giao diện sáng tối -->
<!-- Dành cho develop → main ngày 25/12/2026. Cập nhật phạm vi, phiên bản và kết quả nếu dùng cho PR khác. -->

## VELO7 · Frontend · `develop` → `main`

Trang chi tiết xe đã lấy giá và tồn kho từ Laravel. Khách có thể quản lý địa chỉ và chọn nơi nhận hàng khi đặt xe. **Giỏ hàng và đơn hàng vẫn dùng dữ liệu mẫu.**

Đã kiểm tra ngày 25/12/2026 trên `a68cc9b` so với `main` tại `b6f7373`, cùng [CNM-be tại d3b8154](https://github.com/ThoKhang/CNM-be/tree/d3b8154790f1d55392a048b48fb193230b180758).

### Thay đổi so với main

| Phần việc | Thay đổi | Người thực hiện |
| --- | --- | --- |
| Chi tiết xe · K06 | Xem ảnh và xe liên quan. Chọn biến thể để cập nhật giá, tồn kho và nút mua. | Trương Đức Huy |
| Địa chỉ · K03, K08 | Thêm, sửa, xóa, đặt mặc định và chọn địa chỉ nhận hàng khi thanh toán. | Trương Ngọc Châu |
| Giao diện cửa hàng | Lưu chế độ sáng hoặc tối, đồng bộ giữa các tab và thêm hiệu ứng chuyển động. | Phạm Minh Huy |
| Tích hợp và tài liệu | Giữ các đường dẫn Stripe khi ghép giao diện. Cập nhật hướng dẫn thêm trang, chạy API và nạp xe mẫu. | Nguyễn Huỳnh, Trần Văn Thọ Khang |

Phần Stripe của Lê Duy Quốc đã có trên `main` qua [PR #9](https://github.com/ThoKhang/CNM/pull/9). Bản này giữ nguyên mô-đun thanh toán. Đường dẫn `/thanh-toan/stripe` mặc định chạy mô phỏng.

### Kết quả kiểm tra

| Kiểm tra | Kết quả |
| --- | --- |
| Trong `web/` chạy `npm.cmd run lint`, `npm.cmd test` và `npm.cmd run build` | Lint và build đạt. **40/40 bài kiểm thử đạt**. |
| Mở 82 đường dẫn từ `/giao-dien` trên Chrome ở 390 và 1440 px | Không phát hiện lỗi JavaScript hoặc tràn ngang toàn trang. |
| Mở `/san-pham/xe-mau-di-hoc-01` sau khi nạp dữ liệu mẫu | Khung M giá 6.400.000 ₫, còn 1 xe. Khung L giá 7.200.000 ₫, hết hàng và khóa nút mua. |
| Mở `/tai-khoan/dia-chi` khi chưa có phiên Sanctum | API trả 401. Giao diện cho xem trước, thay đổi mất khi tải lại trang. |

### Người duyệt cần kiểm tra thêm

- [ ] Thử lưu địa chỉ bằng phiên đăng nhập thật, tải lại trang rồi kiểm tra địa chỉ mặc định ở `/thanh-toan`.
- [ ] Kiểm tra trọn luồng giỏ hàng, tạo đơn và thanh toán Stripe thử nghiệm khi API đăng nhập và tạo đơn sẵn sàng.

Khi triển khai, cần có API sản phẩm và địa chỉ tương ứng bên CNM-be. Nếu cần khôi phục, triển khai lại bản FE `b6f7373`. PR này không thay đổi MySQL.

[Hướng dẫn chạy](https://github.com/ThoKhang/CNM/blob/a68cc9b6f2af8539231dd456454a6521898aefe7/web/README.md) · [Ảnh trang chi tiết xe](https://github.com/ThoKhang/CNM/tree/a68cc9b6f2af8539231dd456454a6521898aefe7/docs/bao-cao/dh) · [Phiếu công việc FE](https://github.com/ThoKhang/CNM/tree/a68cc9b6f2af8539231dd456454a6521898aefe7/docs/bao-cao)
