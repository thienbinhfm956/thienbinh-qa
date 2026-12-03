# Thienbinh QA · Casework trên Render

## Triển khai lần đầu

1. Tạo repository Private trên GitHub của bạn, ví dụ `thienbinh-qa`. Giải nén bộ source, mở **uploading an existing file** (repo trống) hoặc **Add file → Upload files**, kéo toàn bộ nội dung đã giải nén vào repo và bấm **Commit changes**. Ở trang chính của repo phải thấy `package.json`, `server.mjs` và các thư mục `public`, `lib`, `frontend`, `tests`.
2. Vào Render → New Web Service → Git Provider → GitHub. Đăng nhập đúng tài khoản và cấp cho Render quyền truy cập repository này. Chọn repo trong danh sách rồi bấm Connect.
3. Chọn thông số dưới đây.

| Mục | Giá trị |
| --- | --- |
| Name | `thienbinh-qa` nếu còn khả dụng |
| Language | Node |
| Branch | Nhánh đã upload, thường là `main` |
| Root Directory | Để trống |
| Build Command | `npm run check` |
| Start Command | `npm start` |
| Instance Type | Free nếu có và phù hợp cho đợt thử |
| Health Check Path (Advanced) | `/healthz` |
| Environment Variables | Thêm `QC_PASSWORD` và tự đặt một mật khẩu dài riêng cho team. |

4. Bấm **Deploy Web Service**. Khi trạng thái là **Live**, mở URL HTTPS Render hiển thị. Nhập username **qc** và mật khẩu đã đặt ở **QC_PASSWORD**. Máy chủ cần biến này để khởi động. URL thực tế phụ thuộc tên Render cấp.
5. Chọn **Dùng ví dụ → Tạo testcase → Excel**. Với yêu cầu mẫu, có 9 case và 17 cột A–Q. Header ở dòng 6, dữ liệu bắt đầu dòng 7.

## Dùng trong team

Mật khẩu QC kiểm soát truy cập vào tool. Lark cần App ID, App Secret, link bảng tính và quyền chỉnh sửa của ứng dụng trên file. Gemini dùng API key riêng nếu chọn chế độ AI. Bản nháp lưu trong trình duyệt theo địa chỉ website. Dùng file Excel hoặc tab Lark để chia sẻ với QC khác.

## Chạy và cập nhật mã

Bản phát hành kèm giao diện đã build trong `public/`. Build trên Render dùng Node 24 và các thư viện chuẩn của Node để kiểm tra bản đóng gói. Máy chủ đọc cổng từ `PORT`.

Chạy local trên Windows PowerShell với Node 24:

```powershell
$env:QC_PASSWORD = Read-Host 'Mat khau dung cho phien local'
npm run check
npm start
```

Mở http://localhost:10000. Khi sửa giao diện hoặc logic sinh testcase dùng chung, từ thư mục gốc chạy `npm --prefix frontend install` và `npm --prefix frontend run build`, sau đó commit cả source và các file mới trong `public/`. File backend ở `server.mjs` và `lib/providers.mjs`.

Tài liệu Render: https://render.com/docs/web-services
