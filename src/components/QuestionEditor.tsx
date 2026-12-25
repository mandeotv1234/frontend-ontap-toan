import { useQuery } from '@tanstack/react-query'
import { ImagePlus, Sparkles } from 'lucide-react'
import { useRef, useState } from 'react'
import { api, uploadImage } from '../lib/api'
import { KINDS, LETTERS, LEVELS, POINTS } from '../lib/format'
import type { AiStatus, Draft, Kind, Level } from '../lib/types'
import { QuestionPreview } from './QuestionView'
import { Button, Field, Modal, useAction } from './ui'

const SNIPPETS: [string, string][] = [
  ['Phân số', '\\dfrac{a}{b}'], ['Căn', '\\sqrt{x}'], ['Mũ', 'x^{2}'], ['Chỉ số', 'u_{n}'], ['Vectơ', '\\overrightarrow{AB}'], ['Góc', '\\widehat{ABC}'], ['Độ', '60^\\circ'],
  ['Tích phân', '\\int_{0}^{1} f(x)\\,dx'], ['Giới hạn', '\\lim\\limits_{x\\to 0}'], ['Lôgarit', '\\log_{2} x'], ['π', '\\pi'], ['∞', '\\infty'], ['≤', '\\le'], ['≥', '\\ge'], ['≠', '\\ne'], ['⊥', '\\perp'], ['Hệ', '\\begin{cases} x+y=1 \\\\ x-y=3 \\end{cases}'],
]
export const blank = (kind: Kind = 'mcq', topic = ''): Draft => ({ kind, topic, level: 'TH', stem: '', options: kind === 'short' ? [] : ['', '', '', ''], answer: kind === 'mcq' ? 0 : kind === 'tf' ? [true, false, false, false] : '', solution: '', points: POINTS[kind] })

interface Props { title: string; grade: number; initial: Draft; lockKind?: boolean; withPoints?: boolean; note?: string; busy: boolean; onSave: (d: Draft) => void; onClose: () => void }
export function QuestionEditor({ title, grade, initial, lockKind, withPoints, note, busy, onSave, onClose }: Props) {
  const [d, setD] = useState<Draft>(initial)
  const [wish, setWish] = useState('')
  const focused = useRef<HTMLTextAreaElement | HTMLInputElement>(null)
  const topics = useQuery({ queryKey: ['topics'], queryFn: () => api.get<Record<string, string[]>>('/topics'), staleTime: Infinity })
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<AiStatus>('/ai/status') })
  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))
  const ask = useAction((instruction: string) => api.post<Draft>('/ai/question', { instruction, grade, base: d.stem.trim() ? { ...d, answer: d.answer ?? '' } : null }), {
    ok: 'AI đã soạn xong, hãy kiểm tra trước khi lưu',
    done: (r) => setD((x) => ({ ...r, kind: r.kind, points: r.kind === x.kind ? x.points : POINTS[r.kind] })),
  })
  const list = topics.data?.[grade] ?? []
  /** Chèn công thức vào ô đang gõ; tự thêm $ nếu con trỏ chưa nằm trong công thức. */
  const insert = (tex: string) => {
    const el = focused.current ?? stem.current
    if (!el?.isConnected) return
    const inside = (el.value.slice(0, el.selectionStart ?? 0).match(/\$/g)?.length ?? 0) % 2 === 1
    put(el, inside ? tex : `$${tex}$`)
  }
  const put = (el: HTMLTextAreaElement | HTMLInputElement, text: string) => {
    el.setRangeText(text, el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length, 'end')
    el.dispatchEvent(new Event('input', { bubbles: true }))
    el.focus()
  }
  const image = useAction(async ({ file, el }: { file: Blob; el: HTMLTextAreaElement | HTMLInputElement }) => {
    const md = await uploadImage(file)
    put(el, el instanceof HTMLTextAreaElement ? `\n\n${md}\n` : md)
  }, { ok: 'Đã thêm hình' })
  const picker = useRef<HTMLInputElement>(null)
  const stem = useRef<HTMLTextAreaElement>(null)
  const track = {
    onPaste: (e: React.ClipboardEvent<HTMLTextAreaElement | HTMLInputElement>) => {
      const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
      if (file) { e.preventDefault(); image.mutate({ file, el: e.currentTarget }) }
    },
    onFocus: (e: React.FocusEvent<HTMLTextAreaElement | HTMLInputElement>) => void (focused.current = e.currentTarget),
  }
  return (
    <Modal title={title} onClose={onClose} wide>
      <div className="grid gap-6 lg:grid-cols-2">
        <form id="question" className="min-w-0 space-y-4" onSubmit={(e) => (e.preventDefault(), onSave({ ...d, options: d.kind === 'short' ? [] : d.options }))}>
          {ai.data?.enabled && (
            <div className="rounded-xl bg-brand-wash p-3">
              <label className="text-sm font-semibold" htmlFor="wish">{d.stem ? 'Nhờ AI sửa hoặc đổi câu này' : 'Nhờ AI soạn câu này'}</label>
              <div className="mt-1.5 flex gap-2">
                <input id="wish" className="field" value={wish} onChange={(e) => setWish(e.target.value)} placeholder={d.stem ? 'Đổi số liệu, tăng độ khó lên vận dụng' : 'Một câu thực tế về cực trị, mức vận dụng'}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (wish.trim() && !ask.isPending) ask.mutate(wish) } }} />
                <Button busy={ask.isPending} disabled={!wish.trim()} onClick={() => ask.mutate(wish)}>{!ask.isPending && <Sparkles className="size-4" />}Soạn</Button>
              </div>
            </div>
          )}
          {note && <p className="rounded-xl bg-marker-wash px-3 py-2 text-sm">{note}</p>}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Loại câu">
              <select className="field" value={d.kind} disabled={lockKind} onChange={(e) => { const b = blank(e.target.value as Kind); set({ kind: b.kind, options: b.kind === 'short' ? [] : d.options.length ? d.options : b.options, answer: b.answer, points: b.points }) }}>
                {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Mức độ">
              <select className="field" value={d.level} onChange={(e) => set({ level: e.target.value as Level })}>{Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </Field>
            <Field label="Chuyên đề" className={withPoints ? '' : 'col-span-2'}>
              <select className="field" required value={d.topic} onChange={(e) => set({ topic: e.target.value })}>
                <option value="">Chọn chuyên đề</option>
                {d.topic && !list.includes(d.topic) && <option>{d.topic}</option>}
                {list.map((t) => <option key={t}>{t}</option>)}
              </select>
            </Field>
            {withPoints && <Field label="Điểm"><input className="field" type="number" min={0.01} max={10} step="any" required value={d.points ?? ''} onChange={(e) => set({ points: e.target.valueAsNumber || undefined })} /></Field>}
          </div>
          <div className="flex flex-wrap gap-1.5" aria-label="Chèn hình và công thức">
            <button type="button" disabled={image.isPending} onClick={() => picker.current?.click()} className="flex items-center gap-1.5 rounded-lg bg-brand-wash px-2.5 py-1.5 text-xs font-semibold text-brand hover:bg-brand/15 disabled:opacity-50"><ImagePlus className="size-4" />{image.isPending ? 'Đang tải hình' : 'Thêm hình'}</button>
            <input ref={picker} type="file" accept="image/*" hidden onChange={(e) => { const file = e.target.files?.[0], el = focused.current ?? stem.current; e.target.value = ''; if (file && el) image.mutate({ file, el }) }} />
            {SNIPPETS.map(([n, t]) => <button key={n} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => insert(t)} className="rounded-lg border border-line px-2.5 py-1.5 text-xs font-semibold hover:border-brand hover:text-brand">{n}</button>)}
          </div>
          <Field label="Nội dung câu hỏi" hint="Công thức đặt giữa hai dấu $. Bấm vào ô rồi chọn nút phía trên để chèn nhanh. Có thể dán ảnh chụp màn hình bằng Ctrl+V.">
            <textarea className="field min-h-28 font-mono" required ref={stem} {...track} value={d.stem} onChange={(e) => set({ stem: e.target.value })} />
          </Field>
          {d.kind !== 'short' && (
            <fieldset className="space-y-2">
              <legend className="mb-1.5 text-sm font-semibold">{d.kind === 'mcq' ? 'Phương án (bấm chữ cái để chọn đáp án đúng)' : 'Bốn ý (bấm để đổi Đúng hoặc Sai)'}</legend>
              {d.options.map((o, i) => {
                const on = Array.isArray(d.answer) ? d.answer[i] === true : d.answer === i
                return (
                  <div key={i} className="flex gap-2">
                    <button type="button" aria-pressed={on} aria-label={d.kind === 'mcq' ? `Đặt ${LETTERS[i]} là đáp án đúng` : `Ý ${'abcd'[i]}: ${on ? 'Đúng' : 'Sai'}`}
                      onClick={() => set({ answer: Array.isArray(d.answer) ? d.answer.map((x, j) => (j === i ? !x : x)) : i })}
                      className={`w-14 shrink-0 rounded-xl text-sm font-bold ${on ? 'bg-good text-white' : 'border border-line text-soft'}`}>{d.kind === 'mcq' ? LETTERS[i] : on ? 'Đúng' : 'Sai'}</button>
                    <input className="field font-mono" required {...track} value={o} onChange={(e) => set({ options: d.options.map((x, j) => (j === i ? e.target.value : x)) })} />
                  </div>
                )
              })}
            </fieldset>
          )}
          {d.kind === 'short' && <Field label="Đáp án (một số)"><input className="field" required placeholder="12,5" value={String(d.answer ?? '')} onChange={(e) => set({ answer: e.target.value })} /></Field>}
          <Field label="Lời giải"><textarea className="field min-h-28 font-mono" {...track} value={d.solution} onChange={(e) => set({ solution: e.target.value })} /></Field>
        </form>
        <div className="min-w-0">
          <p className="mb-2 text-sm font-semibold">Xem trước</p>
          <div className="rounded-2xl border border-line p-4"><QuestionPreview q={d} /></div>
        </div>
      </div>
      <div className="sticky -bottom-5 -mx-5 mt-5 -mb-5 flex justify-end gap-2 border-t border-line bg-white px-5 py-3">
        <Button look="outline" onClick={onClose}>Hủy</Button>
        <Button type="submit" form="question" busy={busy}>Lưu câu hỏi</Button>
      </div>
    </Modal>
  )
}
