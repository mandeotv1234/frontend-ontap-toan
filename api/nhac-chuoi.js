import { password, token } from '../server/mail.js'

/** Vercel gọi mỗi chiều. Backend tự chọn ai cần nhắc và mỗi chuỗi chỉ nhắc một lần, nên gọi thừa cũng không gửi thêm thư. */
export default async function handler(_req, res) {
  if (!password()) return res.status(503).json({ error: 'Chưa có SMTP_PASSWORD' })
  // Ai cũng mở được địa chỉ này, nên chặn việc gửi thư lúc nửa đêm.
  const hour = (new Date().getUTCHours() + 7) % 24
  if (hour < 8 || hour >= 22) return res.json({ skipped: true })
  const url = (process.env.API_URL ?? 'https://backend-ontap-toan.onrender.com') + '/api/cron/streaks'
  // Render gói miễn phí có thể đang ngủ, lần gọi đầu chờ khoảng một phút.
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + token() }, signal: AbortSignal.timeout(55_000) })
      if (r.ok) return res.json({ ok: true })
      console.error('nhac-chuoi:', r.status)
    } catch (e) {
      console.error('nhac-chuoi:', e.name)
    }
  }
  res.status(502).json({ error: 'Không gọi được máy chủ' })
}
