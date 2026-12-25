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

## Kiểm tra

```bash
npm run lint && npm run build
```
