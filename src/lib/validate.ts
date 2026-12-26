// Cùng quy tắc với backend/src/auth.rs; sửa một nơi thì sửa cả hai.
const size = (s: string) => [...s].length

export const PASSWORD_RULES: [string, (p: string) => boolean][] = [
  ['8 đến 64 ký tự', (p) => size(p) >= 8 && size(p) <= 64],
  ['Chữ hoa (A-Z)', (p) => /[A-Z]/.test(p)],
  ['Chữ thường (a-z)', (p) => /[a-z]/.test(p)],
  ['Chữ số (0-9)', (p) => /[0-9]/.test(p)],
  ['Ký tự đặc biệt (@, #, !…)', (p) => /[!-/:-@[-`{-~]/.test(p)],
  ['Không dấu, không khoảng trắng', (p) => /^[!-~]+$/.test(p)],
]
export type Check = (value: string) => string
export const checkName: Check = (v) => {
  const n = size(v.trim())
  return !n ? 'Hãy nhập họ và tên' : n < 2 ? 'Họ tên cần ít nhất 2 ký tự' : n > 50 ? `Họ tên dài tối đa 50 ký tự, hiện có ${n}` : ''
}
export const checkEmail: Check = (v) => {
  const e = v.trim()
  return !e ? 'Hãy nhập email' : size(e) > 100 ? 'Email dài tối đa 100 ký tự' : /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(e) ? '' : 'Email không đúng dạng, ví dụ: ten@gmail.com'
}
export const checkPassword: Check = (v) => (!v ? 'Hãy nhập mật khẩu' : PASSWORD_RULES.every(([, ok]) => ok(v)) ? '' : 'Mật khẩu chưa đủ yêu cầu bên dưới')
