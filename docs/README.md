# Shop xe đạp trực tuyến · Nhóm 7ae · Frontend

**Ngày lập 19/12/2026** · ReactJS trên `CNM` · Laravel và MySQL trên `CNM-be`

Khách tìm xe theo nhu cầu, chọn đúng màu, cỡ khung và bánh, đặt hàng, thanh toán qua Stripe rồi theo dõi giao hàng. Quản trị viên quản lý hàng, kho, giao dịch và hỗ trợ khách. Chatbot giải thích dựa trên tài liệu được duyệt và kiểm tra lại sản phẩm đang bán.

> **Đề tài đã chốt là website bán xe đạp và phụ kiện.** Nhóm hoàn thiện bản nộp ngày 07/01/2027, sẵn sàng trước mốc 08/01 trong ảnh giao bài. Bản thiết kế ghi 11/01 nên TK cần xác nhận giờ và kênh nộp chính thức. Kế hoạch theo dõi đến hết 10/01.

## Bắt đầu trong 10 phút

**[Chạy giao diện React](../web/README.md)** trong `CNM/web`. Dự án Vite đã được tạo sẵn. Trang mẫu chạy độc lập. Để thử kết nối Laravel và MySQL, làm theo `CNM-be/README.md`. Docker nạp SQL khi tạo volume mới. Không chạy tệp SQL ở gốc `CNM` vì tệp có lệnh xóa bảng.

1. **29/12/2026** · Đã đặt được đơn từ giỏ và build thành công. Xem [việc từng thành viên](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md#ra-soat-2912), [thứ tự sửa và cách chạy lại](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md#kiem-tra-lai).
2. Mở lịch và hai phiếu mang tên mình. Chốt với người phối hợp trường dữ liệu, lỗi và ngày bàn giao. Tạo nhánh theo mẫu trong phiếu.
3. Khi hoàn thành một đầu việc, cập nhật phiếu ở **đúng repo**, gắn PR và bằng chứng kiểm thử. Người duyệt đối chiếu bảng kiểm chung trước khi đánh dấu đạt.

## Tài liệu chung

1. [Mô tả dự án](https://github.com/ThoKhang/CNM-be/blob/main/docs/01-mo-ta-du-an.md) — Dự án bán xe gì, ai sử dụng, cách đặt hàng và cách nghiệm thu.
2. [Đánh giá hiện trạng](https://github.com/ThoKhang/CNM-be/blob/main/docs/02-danh-gia-hien-trang.md) — Hiện trạng hai repo, mâu thuẫn tài liệu và cách triển khai MySQL.
3. [Kế hoạch 19/12/2026 – 10/01/2027](https://github.com/ThoKhang/CNM-be/blob/main/docs/03-ke-hoach-23-ngay.md) — Lịch từng ngày, ước lượng, điểm kiểm tra và phương án khi chậm.
4. [Phân công bảy thành viên](https://github.com/ThoKhang/CNM-be/blob/develop/docs/04-phan-cong.md) — Phụ trách từng phần, phối hợp, quy tắc Git và báo cáo.
5. [Hướng dẫn công nghệ](https://github.com/ThoKhang/CNM-be/blob/main/docs/05-cong-nghe.md) — Công nghệ, tài liệu chính thức, cách dựng môi trường và bài tập thử.
6. [Chatbot RAG](https://github.com/ThoKhang/CNM-be/blob/main/docs/06-chatbot-rag.md) — Cách xây chatbot RAG có nguồn, có kiểm thử và phân quyền.
7. [Bảng kiểm nghiệm thu](https://github.com/ThoKhang/CNM-be/blob/main/docs/07-bang-kiem-yeu-cau.md) — 259 yêu cầu gốc, người nhận, hạn, tiêu chí đạt và ô minh chứng.
8. [Hợp đồng API đề xuất](https://github.com/ThoKhang/CNM-be/blob/main/docs/08-hop-dong-api.md) — Giao tiếp React – Laravel, dữ liệu mẫu và cách xử lý lỗi.
9. [Quy ước Git và mẫu lệnh](https://github.com/ThoKhang/CNM-be/blob/main/docs/09-quy-uoc-git.md) — Đặt tên nhánh theo người và chức năng, dùng tên nhánh làm tiền tố commit.

## Phiếu giao việc và báo cáo

**[Xem tiến độ và việc cần làm của 7 thành viên](https://github.com/ThoKhang/CNM-be/blob/develop/docs/11-cong-viec-tung-thanh-vien.md)**. Bản cập nhật ngày 25/12/2026 ghi kết quả theo từng repo. Chọn phiếu của mình dưới đây, đọc mục kiểm tra chung trước, sau đó đối chiếu sáu việc và bốn tình huống tự kiểm.

| Thành viên | Phần việc | ReactJS | Laravel và MySQL |
| --- | --- | --- | --- |
| Phạm Minh Huy (MH) | Xác thực đa kênh, quản lý phiên, phân quyền và phục hồi tác vụ mail | [FE-MH](bao-cao/pham-minh-huy.md) | [BE-MH](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/pham-minh-huy.md) |
| Nguyễn Huỳnh (NH) | Tìm kiếm theo SKU, đồng bộ bộ lọc, tối ưu truy vấn và dashboard | [FE-NH](bao-cao/nguyen-huynh.md) | [BE-NH](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/nguyen-huynh.md) |
| Trương Đức Huy (DH) | Sản phẩm, biến thể, ảnh, nhập hàng và sổ kho | [FE-DH](bao-cao/truong-duc-huy.md) | [BE-DH](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/truong-duc-huy.md) |
| Trần Công Huy (CH) | Giỏ, đặt đơn, khóa tồn đồng thời và phục hồi khi mất kết nối | [FE-CH](bao-cao/tran-cong-huy.md) | [BE-CH](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-cong-huy.md) |
| Trương Ngọc Châu (NC) | Hồ sơ, địa chỉ, đánh giá, nội dung thư, nhật ký và PDF | [FE-NC](bao-cao/truong-ngoc-chau.md) | [BE-NC](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/truong-ngoc-chau.md) |
| Lê Duy Quốc (DQ) | Thanh toán, xử lý sự kiện sai thứ tự, đối soát và hoàn tiền | [FE-DQ](bao-cao/le-duy-quoc.md) | [BE-DQ](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/le-duy-quoc.md) |
| Trần Văn Thọ Khang (TK) | RAG nhiều lượt, đánh giá độ chính xác, tốc độ và tích hợp bản nộp | [FE-TK](bao-cao/tran-van-tho-khang.md) | [BE-TK](https://github.com/ThoKhang/CNM-be/blob/develop/docs/bao-cao/tran-van-tho-khang.md) |

Bản chung được quản lý một nơi tại `CNM-be/docs`. Liên kết đến phiếu ở repo còn lại dùng nhánh `develop` trên GitHub. Thay đổi cục bộ chỉ hiện ở đó sau khi đẩy lên nhánh tương ứng. Khi làm việc ngoại tuyến với cả hai repo, mở `DoAnCMN/BAT-DAU.md` hoặc đi đến `CNM-be/docs` ở repo bên cạnh.

Các ô trống còn chờ thực hiện hoặc xác minh. Kết quả kiểm tra chung không thay cho xác nhận của người duyệt. Không đưa khóa bí mật, mật khẩu, thông tin thanh toán hoặc dữ liệu khách thật vào báo cáo.
