import { useState } from 'react'
import { Link } from 'react-router'
import { day, num, pct } from '../lib/format'

/** Tỉ lệ đúng theo chuyên đề hoặc mức độ; số ghi ngay cạnh thanh nên không cần bảng riêng. */
export function RateBars({ items, none = 'Chưa có dữ liệu' }: { items: { label: string; rate: number; total: number }[]; none?: string }) {
  if (!items.length) return <p className="py-6 text-center text-sm text-soft">{none}</p>
  return (
    <div className="@container"><ul className="grid grid-cols-1 gap-x-10 gap-y-3.5 @3xl:grid-cols-2">
      {items.map((i) => (
        <li key={i.label} title={`${i.label}: ${pct(i.rate)} trên ${i.total} lượt trả lời`}>
          <div className="mb-1 flex items-end justify-between gap-3 text-sm">
            <span>{i.label}</span>
            <span className="shrink-0 font-semibold tabular-nums">{pct(i.rate)} <span className="font-normal text-soft">/ {i.total} lượt</span></span>
          </div>
          <div className="h-2.5 overflow-hidden rounded bg-brand-wash"><div className="grow h-full rounded-r bg-chart" style={{ width: pct(i.rate) }} /></div>
        </li>
      ))}
    </ul></div>
  )
}

export function Histogram({ scores }: { scores: number[] }) {
  const bins = Array.from({ length: 10 }, (_, i) => scores.filter((s) => Math.min(9, Math.floor(s)) === i).length)
  const max = Math.max(1, ...bins)
  if (!scores.length) return <p className="py-6 text-center text-sm text-soft">Chưa có bài nộp</p>
  return (
    <div role="img" aria-label={`Phổ điểm: ${bins.map((n, i) => `${i} đến ${i + 1} điểm có ${n} học sinh`).join(', ')}`}>
      <div className="flex h-52 items-end gap-0.5 border-b border-line">
        {bins.map((n, i) => (
          <div key={i} className="group flex h-full flex-1 flex-col justify-end" title={`Từ ${i} đến ${i === 9 ? '10' : `dưới ${i + 1}`} điểm: ${n} học sinh`}>
            {n > 0 && <span className="mb-1 text-center text-xs font-semibold tabular-nums">{n}</span>}
            <div className="rise mx-auto w-full max-w-10 rounded-t bg-chart group-hover:bg-brand" style={{ height: `${(n / max) * 82}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-0.5 text-center text-xs text-soft">{bins.map((_, i) => <span key={i} className="flex-1">{i}–{i + 1}</span>)}</div>
      <p className="mt-1 text-center text-xs text-soft">Điểm</p>
    </div>
  )
}

export function ScoreLine({ points, link }: { points: { id: string; title: string; submitted_at: string; score: number }[]; link: (id: string) => string }) {
  const [on, setOn] = useState<number>()
  if (!points.length) return <p className="py-6 text-center text-sm text-soft">Làm bài đầu tiên để thấy tiến bộ ở đây</p>
  const W = 640, H = 200, L = 28, R = 14, T = 12, B = 24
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
            <text x={L - 8} y={y(s) + 4} textAnchor="end" fontSize="12" fill="var(--color-soft)">{s}</text>
          </g>
        ))}
        {on !== undefined && <line x1={x(on)} x2={x(on)} y1={T} y2={H - B} stroke="var(--color-soft)" strokeOpacity=".4" />}
        <polyline points={points.map((q, i) => `${x(i)},${y(q.score)}`).join(' ')} fill="none" stroke="var(--color-chart)" strokeWidth="2" strokeLinejoin="round" />
        {points.map((q, i) => <circle key={q.id} cx={x(i)} cy={y(q.score)} r={i === on ? 6 : 4.5} fill="var(--color-chart)" stroke="#fff" strokeWidth="2" />)}
        <text x={x(0)} y={H - 4} fontSize="12" fill="var(--color-soft)" textAnchor={points.length === 1 ? 'middle' : 'start'}>{day(points[0].submitted_at)}</text>
        {points.length > 1 && <text x={W - R} y={H - 4} fontSize="12" fill="var(--color-soft)" textAnchor="end">{day(points.at(-1)!.submitted_at)}</text>}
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
