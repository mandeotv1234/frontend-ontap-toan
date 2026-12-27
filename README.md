# Ôn Toán: giao diện

React, Tailwind, Vite. API ở repo `backend-ontap-toan`.

## Chạy trên máy

Cần Node 22 và backend đang chạy ở cổng 8080 (cổng khác: `API_URL=http://localhost:PORT npm run dev`).

```bash
npm install
npm run dev
```

Vào http://localhost:5173.

## Đưa lên Vercel

1. Sửa `vercel.json`: thay `DOI-TEN-BACKEND` bằng tên dịch vụ trên Render.
2. New Project > chọn repo này. Vercel tự nhận Vite.

## Gửi email

Thư mục `api/` là hàm chạy trên Vercel: `gui-mail` gửi thư qua Gmail (chỉ backend gọi được), `nhac-chuoi` được Vercel gọi mỗi chiều để nhắc học sinh mất chuỗi. Đặt `SMTP_EMAIL` và `SMTP_PASSWORD` (mật khẩu ứng dụng Gmail) trong Settings > Environment Variables rồi Redeploy. Chi tiết ở README của backend.

## Kiểm tra

```bash
npm run lint && npm run build
```
