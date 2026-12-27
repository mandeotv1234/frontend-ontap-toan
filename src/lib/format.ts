import type { Answer, Kind, Level } from './types'

export const LEVELS: Record<Level, string> = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng', VDC: 'Vận dụng cao' }
export const GRADES = [[10, 'Lớp 10'], [11, 'Lớp 11'], [12, 'Lớp 12']] as const
export const KINDS: Record<Kind, string> = { mcq: 'Trắc nghiệm', tf: 'Đúng / Sai', short: 'Trả lời ngắn' }
export const POINTS: Record<Kind, number> = { mcq: 0.25, tf: 1, short: 0.5 }
export const LETTERS = ['A', 'B', 'C', 'D']

const nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 })
export const num = (n: number | null | undefined) => (n == null ? '–' : nf.format(n))
export const pct = (r: number) => `${Math.round(r * 100)}%`
const two = (n: number) => String(n).padStart(2, '0')
export const day = (s: string) => { const d = new Date(s); return `${two(d.getDate())}/${two(d.getMonth() + 1)}` }
export const when = (s: string | null | undefined) => { if (!s) return '–'; const d = new Date(s); return `${two(d.getHours())}:${two(d.getMinutes())} ngày ${day(s)}` }
export function duration(sec: number | null | undefined) {
  if (sec == null) return '–'
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60)
  return h ? `${h} giờ ${m} phút` : m ? `${m} phút` : `${sec} giây`
}
export function clock(sec: number) {
  const s = Math.max(0, Math.floor(sec)), p = (n: number) => String(n).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`
}
/** ISO sang giá trị của ô datetime-local theo giờ máy */
export function toLocal(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export const fromLocal = (v: string) => (v ? new Date(v).toISOString() : null)
/** Câu đúng/sai mới chọn vài ý là làm dở, chưa tính là xong. */
export function progress(a: Answer | undefined): 'none' | 'part' | 'full' {
  if (Array.isArray(a)) return a.every((x) => x !== null) ? 'full' : a.some((x) => x !== null) ? 'part' : 'none'
  return a !== null && a !== undefined && a !== '' ? 'full' : 'none'
}
export const CATEGORIES = { hk1: 'Học kì I', hk2: 'Học kì II', tn: 'Ôn thi tốt nghiệp' }
export type Category = keyof typeof CATEGORIES
/** Câu mới bắt đầu bằng = + - @ sẽ bị Excel hiểu là công thức, nên thêm dấu nháy. */
export function downloadCsv(name: string, rows: (string | number | null)[][]) {
  const cell = (v: string | number | null) => {
    const s = typeof v === 'number' ? num(v) : (v ?? '')
    return `"${(/^[=+\-@\t\r]/.test(s) && typeof v !== 'number' ? "'" + s : s).replaceAll('"', '""')}"`
  }
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
