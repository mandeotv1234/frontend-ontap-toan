import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Angry, Check, Frown, Laugh, Meh, Smile } from 'lucide-react'
import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { DIFFICULTY, MOODS, WANTS } from '../lib/survey'
import { Button, Modal, useAction } from './ui'

const faces = [Angry, Frown, Meh, Smile, Laugh]
export const Face = ({ rating, className = 'size-5' }: { rating: number; className?: string }) => {
  const Icon = faces[rating - 1]
  return <Icon aria-hidden className={`shrink-0 ${className} ${rating <= 2 ? 'text-pen' : rating === 3 ? 'text-[#7a5700]' : 'text-good'}`} />
}
function Faces({ title, note, value, onChange, big }: { title: string; note?: string; value?: number; onChange: (v: number) => void; big?: boolean }) {
  return (
    <fieldset>
      <legend className={big ? 'text-base font-bold' : 'text-sm font-semibold'}>{title}{note && <span className="font-normal text-soft"> {note}</span>}</legend>
      <div className={`mt-2 grid grid-cols-5 ${big ? 'gap-2' : 'gap-1.5'}`}>
        {MOODS.map((label, i) => (
          <label key={label} title={label} className={`flex cursor-pointer flex-col items-center justify-start gap-1 rounded-xl border px-1 text-center transition has-focus-visible:ring-3 has-focus-visible:ring-brand/45 ${big ? 'py-3' : 'py-2'} ${value === i + 1 ? 'border-brand bg-brand-wash' : 'border-line hover:border-brand'}`}>
            <input type="radio" className="sr-only" name={title} aria-label={label} checked={value === i + 1} onChange={() => onChange(i + 1)} />
            <Face rating={i + 1} className={big ? 'size-8' : 'size-5'} />
            {big && <span className="text-xs leading-tight font-medium">{label}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
const chip = (on: boolean) => `min-h-10 rounded-xl border px-3 py-1.5 text-sm font-medium transition disabled:opacity-45 ${on ? 'border-brand bg-brand-wash text-brand' : 'border-line enabled:hover:border-brand'}`

interface Form { rating?: number; ease?: number; helpful?: number; ai?: number; difficulty?: string; wants: string[]; comment: string }
/** Có `attempt` là hỏi sau khi nộp bài, không có là học sinh tự mở để góp ý. */
export function Survey({ attempt, onClose }: { attempt?: string; onClose: () => void }) {
  const [f, setF] = useState<Form>({ wants: [], comment: '' })
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }))
  const qc = useQueryClient()
  const send = useAction(() => api.post('/student/survey', { ...f, attempt_id: attempt }), { ok: 'Cảm ơn bạn đã góp ý', done: () => { qc.setQueryData(['survey'], { due: false }); onClose() } })
  const pick = (k: string) => set({ wants: f.wants.includes(k) ? f.wants.filter((x) => x !== k) : [...f.wants, k] })
  return (
    <Modal title={attempt ? 'Bạn thấy ôn tập ở đây thế nào?' : 'Góp ý cho Ôn Toán'} onClose={onClose}>
      <form className="space-y-5" onSubmit={(e) => (e.preventDefault(), send.mutate())}>
        <Faces big title="Đánh giá chung" value={f.rating} onChange={(rating) => set({ rating })} />
        {f.rating && (
          <div className="appear space-y-5">
            {attempt && (
              <fieldset>
                <legend className="text-sm font-semibold">Đề vừa làm so với sức bạn</legend>
                <div className="mt-2 flex flex-wrap gap-2">{Object.entries(DIFFICULTY).map(([k, label]) => <button key={k} type="button" aria-pressed={f.difficulty === k} onClick={() => set({ difficulty: f.difficulty === k ? undefined : k })} className={chip(f.difficulty === k)}>{label}</button>)}</div>
              </fieldset>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <Faces title="Trang web dễ dùng" value={f.ease} onChange={(ease) => set({ ease })} />
              <Faces title="Giúp bạn học tốt hơn" value={f.helpful} onChange={(helpful) => set({ helpful })} />
            </div>
            <Faces title="AI giải thích dễ hiểu" note="(chưa dùng thì bỏ qua)" value={f.ai} onChange={(ai) => set({ ai })} />
            <fieldset>
              <legend className="text-sm font-semibold">Bạn muốn có thêm gì? <span className="font-normal text-soft">Chọn tối đa 3</span></legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(WANTS).map(([k, label]) => { const on = f.wants.includes(k); return <button key={k} type="button" aria-pressed={on} disabled={!on && f.wants.length === 3} onClick={() => pick(k)} className={chip(on)}>{on && <Check className="mr-1 inline size-4" />}{label}</button> })}
              </div>
            </fieldset>
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold">{f.rating <= 3 ? 'Điều gì làm bạn chưa hài lòng?' : 'Bạn muốn góp ý thêm gì?'}</span>
              <textarea className="field min-h-20" maxLength={1000} value={f.comment} onChange={(e) => set({ comment: e.target.value })} placeholder="Ví dụ: chỗ nào khó hiểu, bị lỗi, hay tính năng bạn cần" />
            </label>
          </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-xs text-soft">Quản trị viên đọc góp ý kèm tên bạn. Không ảnh hưởng điểm số.</p>
          <div className="flex shrink-0 gap-2"><Button look="ghost" onClick={onClose}>Để sau</Button><Button type="submit" disabled={!f.rating} busy={send.isPending}>Gửi</Button></div>
        </div>
      </form>
    </Modal>
  )
}

/** Hỏi một lần sau khi nộp bài; máy chủ quyết định đã tới lúc hỏi lại chưa. Chờ một chút để học sinh xem điểm trước. */
export function SurveyAfterExam({ attempt }: { attempt: string }) {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['survey'], queryFn: () => api.get<{ due: boolean }>('/student/survey'), staleTime: 0 })
  const [open, setOpen] = useState<boolean>()
  const due = q.data?.due && !q.isFetching
  useEffect(() => {
    if (!due || open !== undefined) return
    const t = setTimeout(() => setOpen(true), 2500)
    return () => clearTimeout(t)
  }, [due, open])
  const close = () => {
    setOpen(false)
    // Đã gửi rồi thì thôi; chưa gửi thì xin máy chủ vài ngày nữa mới hỏi lại.
    if (qc.getQueryData<{ due: boolean }>(['survey'])?.due) void api.post('/student/survey/later', {}).then(() => qc.setQueryData(['survey'], { due: false })).catch(() => {})
  }
  return open ? <Survey attempt={attempt} onClose={close} /> : null
}
