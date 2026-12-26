import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import { day, KINDS, num, pct } from '../lib/format'
import type { KindRate, Week } from '../lib/types'

/** Tỉ lệ đúng theo chuyên đề hoặc mức độ; số ghi ngay cạnh thanh nên không cần bảng riêng. */
export function RateBars({ items, none = 'Chưa có dữ liệu', unit = 'lượt' }: { items: { label: string; rate: number; total: number }[]; none?: string; unit?: string }) {
  if (!items.length) return <p className="py-6 text-center text-sm text-soft">{none}</p>
  return (
    <div className="@container"><ul className="grid grid-cols-1 gap-x-10 gap-y-3.5 @3xl:grid-cols-2">
      {items.map((i) => (
        <li key={i.label} title={`${i.label}: ${pct(i.rate)} trên ${i.total} ${unit}`}>
          <div className="mb-1 flex items-end justify-between gap-3 text-sm">
            <span>{i.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{pct(i.rate)} <span className="font-normal text-soft">/ {i.total} {unit}</span></span>
          </div>
          <div className="h-2.5 overflow-hidden rounded bg-brand-wash"><div className="grow h-full rounded-r bg-chart" style={{ width: pct(i.rate) }} /></div>
        </li>
      ))}
    </ul></div>
  )
}

export function Histogram({ scores, unit = 'học sinh' }: { scores: number[]; unit?: string }) {
  const bins = Array.from({ length: 10 }, (_, i) => scores.filter((s) => Math.min(9, Math.floor(s)) === i).length)
  if (!scores.length) return <p className="py-6 text-center text-sm text-soft">Chưa có bài nộp</p>
  return <Columns axis="Điểm" items={bins.map((n, i) => ({ key: String(i), value: n, text: n ? String(n) : '', label: `${i}–${i + 1}`, title: `Từ ${i} đến ${i === 9 ? '10' : `dưới ${i + 1}`} điểm: ${n} ${unit}` }))} />
}

export interface Column { key: string; value: number; text: string; label: string; title: string; to?: string; on?: boolean; bad?: boolean }
/** Biểu đồ cột dùng chung. Cột có `to` thì bấm được; `bad` là cột cần chú ý, luôn kèm chú thích bằng chữ ở nơi gọi. `latest`: màn hình hẹp thì cuộn sẵn tới cột cuối. */
export function Columns({ items, max, axis, small, latest }: { items: Column[]; max?: number; axis?: string; small?: boolean; latest?: boolean }) {
  const box = useCallback((el: HTMLDivElement | null) => { if (el && latest) el.scrollLeft = el.scrollWidth }, [latest])
  const top = Math.max(max ?? 1, ...items.map((i) => i.value))
  const cell = 'group flex h-full min-w-7 flex-1 flex-col justify-end'
  return (
    <div ref={box} className="overflow-x-auto">
      <div className="min-w-fit">
        <div className={`flex items-end gap-1 border-b border-line ${small ? 'h-28' : 'h-52'}`}>
          {items.map((i) => {
            const bar = <><span className={`mb-1 text-center text-xs tabular-nums ${i.on === false ? 'text-soft' : 'font-semibold'}`}>{i.text}</span><div className={`rise mx-auto w-full max-w-10 rounded-t ${i.bad ? 'bg-pen' : 'bg-chart'} ${i.on === false ? 'opacity-40 group-hover:opacity-70' : 'group-hover:brightness-90'}`} style={{ height: `${(i.value / top) * 82}%` }} /></>
            return i.to ? <Link key={i.key} to={i.to} replace title={i.title} aria-label={i.title} aria-current={i.on} className={cell}>{bar}</Link> : <div key={i.key} role="img" aria-label={i.title} title={i.title} className={cell}>{bar}</div>
          })}
        </div>
        <div className="mt-1.5 flex gap-1 text-center text-xs text-soft" aria-hidden>{items.map((i) => <span key={i.key} className={`min-w-7 flex-1 ${i.on ? 'font-bold text-ink' : ''}`}>{i.label}</span>)}</div>
        {axis && <p className="mt-1 text-center text-xs text-soft">{axis}</p>}
      </div>
    </div>
  )
}
export const Weeks = ({ weeks }: { weeks: Week[] }) => <Columns axis="Tuần bắt đầu từ" items={weeks.map((w) => ({ key: w.monday, value: w.attempts, text: w.attempts ? String(w.attempts) : '', label: day(w.monday), title: `Tuần từ ${day(w.monday)}: ${w.attempts} bài` }))} />

const parts = [['Đúng', 'bg-good'], ['Đúng một phần', 'bg-[#e0a800]'], ['Sai', 'bg-pen'], ['Bỏ trống', 'bg-[#c3ccdc]']] as const
const Legend = ({ n }: { n?: number[] }) => <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">{parts.map(([t, c], i) => <li key={t} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm ${c}`} />{t}{n && <b className="tabular-nums">{n[i]}</b>}</li>)}</ul>
const Bar = ({ n, name }: { n: number[]; name: string }) => (
  <div role="img" aria-label={`${name}: ${parts.map(([t], i) => `${t.toLowerCase()} ${n[i]}`).join(', ')}`} className="grow flex h-6 gap-0.5 overflow-hidden rounded-md">
    {n.map((v, i) => v > 0 && <div key={i} title={`${parts[i][0]}: ${v} câu`} className={parts[i][1]} style={{ flexGrow: v }} />)}
  </div>
)
/** Số câu đúng, đúng một phần, sai, bỏ trống. */
export const Outcome = ({ n }: { n: number[] }) => <div className="space-y-3"><Bar n={n} name="Kết quả các câu" /><Legend n={n} /></div>
export function KindBars({ kinds }: { kinds: KindRate[] }) {
  if (!kinds.length) return <p className="py-6 text-center text-sm text-soft">Chưa có dữ liệu</p>
  return (
    <div className="space-y-4">
      {kinds.map((k) => <div key={k.kind}><p className="mb-1.5 flex justify-between text-sm"><span>{KINDS[k.kind]}</span><span className="tabular-nums"><b>{pct(k.rate)}</b> <span className="text-soft">số điểm / {k.total} câu</span></span></p><Bar name={KINDS[k.kind]} n={[k.correct, k.partial, k.total - k.correct - k.partial - k.blank, k.blank]} /></div>)}
      <Legend />
    </div>
  )
}

export function ScoreLine({ points, link }: { points: { id: string; title: string; submitted_at: string; score: number }[]; link: (id: string) => string }) {
  const [on, setOn] = useState<number>()
  if (!points.length) return <p className="py-6 text-center text-sm text-soft">Làm bài đầu tiên để thấy tiến bộ ở đây</p>
  const W = 640, H = 200, L = 32, R = 14, T = 12, B = 24
  const x = (i: number) => (points.length === 1 ? (W + L - R) / 2 : L + (i * (W - L - R)) / (points.length - 1))
  const y = (s: number) => T + (1 - s / 10) * (H - T - B)
  const p = on === undefined ? undefined : points[on]
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`Điểm các bài gần đây: ${points.map((q) => num(q.score)).join(', ')}`} onMouseLeave={() => setOn(undefined)}
        onMouseMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect(), mx = ((e.clientX - b.left) / b.width) * W
          setOn(points.reduce((best, _, i) => (Math.abs(x(i) - mx) < Math.abs(x(best) - mx) ? i : best), 0))
        }}>
        {[0, 5, 10].map((s) => (
          <g key={s}>
            <line x1={L} x2={W - R} y1={y(s)} y2={y(s)} stroke="var(--color-line)" />
            <text x={L - 8} y={y(s) + 4} textAnchor="end" className="text-[12px] max-sm:text-[22px]" fill="var(--color-soft)">{s}</text>
          </g>
        ))}
        {on !== undefined && <line x1={x(on)} x2={x(on)} y1={T} y2={H - B} stroke="var(--color-soft)" strokeOpacity=".4" />}
        <polyline points={points.map((q, i) => `${x(i)},${y(q.score)}`).join(' ')} fill="none" stroke="var(--color-chart)" strokeWidth="2" strokeLinejoin="round" />
        {points.map((q, i) => <circle key={q.id} cx={x(i)} cy={y(q.score)} r={i === on ? 6 : 4.5} fill="var(--color-chart)" stroke="#fff" strokeWidth="2" />)}
        <text x={x(0)} y={H - 4} className="text-[12px] max-sm:text-[22px]" fill="var(--color-soft)" textAnchor={points.length === 1 ? 'middle' : 'start'}>{day(points[0].submitted_at)}</text>
        {points.length > 1 && <text x={W - R} y={H - 4} className="text-[12px] max-sm:text-[22px]" fill="var(--color-soft)" textAnchor="end">{day(points.at(-1)!.submitted_at)}</text>}
      </svg>
      {p && (
        <div className="pointer-events-none absolute top-0 z-10 max-w-52 -translate-x-1/2 rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-md" style={{ left: `clamp(6rem, ${(x(on!) / W) * 100}%, calc(100% - 6rem))` }}>
          <b className="text-base">{num(p.score)}</b> <span className="text-soft">{day(p.submitted_at)}</span>
          <div className="truncate">{p.title}</div>
        </div>
      )}
      <details className="mt-2 text-sm">
        <summary className="text-soft">Xem dạng bảng</summary>
        <ul className="mt-2 divide-y divide-line">
          {points.toReversed().map((q) => (
            <li key={q.id}><Link to={link(q.id)} className="flex justify-between gap-3 py-2 hover:text-brand"><span className="truncate">{q.title}</span><span className="shrink-0 tabular-nums"><span className="text-soft">{day(q.submitted_at)}</span> · <b>{num(q.score)}</b></span></Link></li>
          ))}
        </ul>
      </details>
    </div>
  )
}
