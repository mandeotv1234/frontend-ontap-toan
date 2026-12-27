import { createHash } from 'node:crypto'

/** Google hiển thị mật khẩu ứng dụng thành bốn nhóm cách nhau, dán kiểu nào cũng được. */
export const password = () => (process.env.SMTP_PASSWORD ?? '').replace(/\s/g, '')
/** Mã để backend và hàm này nhận ra nhau, tính y như `token` trong backend/src/mail.rs. */
export const token = () => createHash('sha256').update('ontoan-mail:' + password()).digest('hex')
