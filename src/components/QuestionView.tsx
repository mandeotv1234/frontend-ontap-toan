import { Check, TriangleAlert, X } from 'lucide-react'
import { KINDS, LETTERS } from '../lib/format'
import type { Answer, Kind } from '../lib/types'
import { MathText } from './MathText'

interface Props {
  q: { id: string; kind: Kind; stem: string; options: string[] }
  value: Answer
  onChange?: (a: Answer) => void
  /** Có đáp án nghĩa là đang xem lại */
  answer?: Answer
}
export function QuestionView({ q, value, onChange, answer }: Props) {
  const review = answer !== undefined
  const tf = Array.isArray(value) ? value : [null, null, null, null]
  // Đã chọn vài ý mà còn sót thì tô vàng các ý chưa chọn.
  const missing = !review && Array.isArray(value) && value.some((x) => x !== null) ? tf.flatMap((x, i) => (x === null ? ['abcd'[i]] : [])) : []
  const mark = (ok: boolean) => (ok ? 'border-good bg-good-wash' : 'border-pen bg-pen-wash')
  return (
    <div className="@container space-y-5">
      <MathText className="text-base sm:text-[17px] 2xl:text-lg">{q.stem}</MathText>
      {q.kind === 'mcq' && (
        <div className="grid gap-2.5 @3xl:grid-cols-2" role="radiogroup" aria-label="Các phương án">
          {q.options.map((o, i) => {
            const picked = value === i, right = answer === i
            return (
              <button key={i} type="button" role="radio" aria-checked={picked} disabled={!onChange} onClick={() => onChange?.(picked ? null : i)}
                className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition ${review ? (right ? mark(true) : picked ? mark(false) : 'border-line') : picked ? 'border-brand bg-brand-wash' : 'border-line bg-white hover:border-brand/40'}`}>
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold ${review && right ? 'bg-good text-white' : review && picked ? 'bg-pen text-white' : picked ? 'bg-brand text-white' : 'bg-paper text-soft'}`}>{LETTERS[i]}</span>
                <MathText className="min-w-0 flex-1">{o}</MathText>
                {review && picked && <span className={`text-xs font-semibold ${right ? 'text-good' : 'text-pen'}`}>Bạn chọn</span>}
                {review && right && !picked && <span className="text-xs font-semibold text-good">Đáp án</span>}
              </button>
            )
          })}
        </div>
      )}
      {q.kind === 'tf' && (
        <div className="grid gap-2.5">
          {q.options.map((o, i) => {
            const right = Array.isArray(answer) ? answer[i] : undefined
            return (
              <div key={i} role="radiogroup" aria-label={`Ý ${'abcd'[i]}`} className={`flex flex-col gap-2.5 rounded-xl border-2 p-3 sm:flex-row sm:items-center ${review ? mark(tf[i] === right) : tf[i] !== null ? 'border-brand/50 bg-brand-wash/50' : missing.length ? 'border-[#e0a800] bg-marker-wash' : 'border-line bg-white'}`}>
                <div className="flex min-w-0 flex-1 gap-2"><b className="text-soft">{'abcd'[i]})</b><MathText className="min-w-0 flex-1">{o}</MathText></div>
                <div className="flex shrink-0 items-center gap-2">
                  {[true, false].map((v) => (
                    <button key={String(v)} type="button" role="radio" aria-checked={tf[i] === v} disabled={!onChange} onClick={() => onChange?.(tf.map((x, j) => (j === i ? (x === v ? null : v) : x)))}
                      className={`min-h-10 flex-1 rounded-lg px-4 text-sm font-semibold transition sm:w-20 ${tf[i] === v ? (review ? (v === right ? 'bg-good text-white' : 'bg-pen text-white') : 'bg-brand text-white') : review && v === right ? 'bg-white text-good ring-2 ring-good' : 'border border-line bg-white text-soft'}`}>
                      {v ? 'Đúng' : 'Sai'}
                    </button>
                  ))}
                  {review && (tf[i] === right ? <Check className="size-5 text-good" aria-label="Bạn trả lời đúng" /> : <X className="size-5 text-pen" aria-label="Bạn trả lời sai hoặc bỏ trống" />)}
                </div>
              </div>
            )
          })}
          {missing.length > 0 && <p role="status" className="flex items-center gap-2 text-sm font-semibold text-[#7a5700]"><TriangleAlert className="size-4 shrink-0" />Còn ý {missing.join(', ')} chưa chọn</p>}
        </div>
      )}
      {q.kind === 'short' && !review && (
        <label className="block max-w-xs">
          <span className="mb-1.5 block text-sm font-semibold">Đáp án của bạn (một số)</span>
          {/* Bàn phím số của iPhone không có dấu trừ nên để kiểu chữ */}
          <input className="field text-lg font-semibold" maxLength={20} autoComplete="off" placeholder="Ví dụ: -2,5" disabled={!onChange} value={typeof value === 'string' ? value : ''} onChange={(e) => onChange?.(e.target.value || null)} />
        </label>
      )}
      {q.kind === 'short' && review && <p className="text-base">Đáp án: <b className="text-good">{String(answer)}</b> · Bạn trả lời: <b>{typeof value === 'string' && value ? value : 'bỏ trống'}</b></p>}
    </div>
  )
}
/** Bản xem gọn cho giáo viên, đáp án đúng được tô màu. */
export function QuestionPreview({ q, solution = true }: { q: { kind: Kind; stem: string; options: string[]; answer: Answer; solution: string }; solution?: boolean }) {
  return (
    <div className="@container space-y-3">
      <MathText>{q.stem || '*Chưa có nội dung*'}</MathText>
      {q.kind !== 'short' && (
        <ul className={`grid gap-1.5 @lg:grid-cols-2 ${q.kind === 'mcq' ? '@5xl:grid-cols-4' : ''}`}>
          {q.options.map((o, i) => {
            const ok = Array.isArray(q.answer) ? q.answer[i] === true : q.answer === i
            return (
              <li key={i} className={`flex gap-2 rounded-lg px-2.5 py-1.5 ${ok ? 'bg-good-wash' : 'bg-paper'}`}>
                <b className={ok ? 'text-good' : 'text-soft'}>{q.kind === 'mcq' ? `${LETTERS[i]}.` : `${'abcd'[i]})`}</b>
                <MathText className="min-w-0 flex-1">{o}</MathText>
                {q.kind === 'tf' && <span className={`text-xs font-semibold ${ok ? 'text-good' : 'text-pen'}`}>{ok ? 'Đúng' : 'Sai'}</span>}
              </li>
            )
          })}
        </ul>
      )}
      {q.kind === 'short' && <p>Đáp án: <b className="text-good">{String(q.answer ?? '–')}</b></p>}
      {solution && q.solution && (
        <details className="rounded-xl bg-marker-wash/60 px-3 py-2"><summary className="text-sm font-semibold">Lời giải</summary><MathText className="mt-2">{q.solution}</MathText></details>
      )}
      <span className="sr-only">{KINDS[q.kind]}</span>
    </div>
  )
}
