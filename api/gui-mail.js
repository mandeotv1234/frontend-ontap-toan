import { timingSafeEqual } from 'node:crypto'
import nodemailer from 'nodemailer'
import { password, token } from '../server/mail.js'

/** Gửi một thư qua Gmail. Chỉ backend biết mã mới gọi được, nên người lạ không mượn hộp thư này để gửi thư rác. */
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Chỉ nhận POST' })
  const user = (process.env.SMTP_EMAIL ?? '').trim()
  if (!user || !password()) return res.status(503).json({ error: 'Vercel chưa có SMTP_EMAIL hoặc SMTP_PASSWORD, hoặc đặt rồi mà chưa Redeploy' })
  const got = Buffer.from(req.headers.authorization ?? ''), want = Buffer.from('Bearer ' + token())
  if (got.length !== want.length || !timingSafeEqual(got, want)) return res.status(401).json({ error: 'SMTP_PASSWORD trên Vercel và Render không giống nhau' })
  const { to, subject, html, text } = req.body ?? {}
  if (![to, subject, html, text].every((x) => typeof x === 'string' && x) || !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(to)) return res.status(400).json({ error: 'Thư thiếu nội dung hoặc sai địa chỉ' })
  const port = Number(process.env.SMTP_PORT ?? 465)
  const smtp = nodemailer.createTransport({ host: process.env.SMTP_HOST ?? 'smtp.gmail.com', port, secure: port === 465, auth: { user, pass: password() }, connectionTimeout: 10_000, socketTimeout: 20_000 })
  try {
    await smtp.sendMail({ from: { name: 'Ôn Toán', address: user }, to, subject, html, text })
    res.json({ ok: true })
  } catch (e) {
    console.error('gui-mail:', e.code, e.responseCode)
    res.status(502).json({ error: e.code === 'EAUTH' ? 'Gmail từ chối đăng nhập. SMTP_PASSWORD phải là mật khẩu ứng dụng 16 chữ, không phải mật khẩu Gmail' : `Gmail không nhận thư (${e.responseCode ?? e.code ?? 'lỗi lạ'})` })
  }
}
