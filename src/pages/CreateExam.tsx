import { useQuery } from '@tanstack/react-query'
import { ClipboardCopy, PencilLine, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { AiProgress } from '../components/AiProgress'
import { useUser } from '../components/Layout'
import { Button, Field, PageTitle, Section, useAction, useUi } from '../components/ui'
import { api } from '../lib/api'
import type { AiStatus } from '../lib/types'
import { useAiJob } from '../lib/useAiJob'

const TOPICS: Record<number, string> = { 10: 'mệnh đề, tập hợp và hệ thức lượng trong tam giác', 11: 'cấp số cộng, cấp số nhân và đạo hàm', 12: 'khảo sát hàm số và tích phân' }
const samples = (g: number): [string, string][] => [
  ...(g === 12 ? [['Đề tốt nghiệp', 'Một đề ôn thi tốt nghiệp THPT đúng cấu trúc: 12 câu trắc nghiệm, 4 câu đúng sai, 6 câu trả lời ngắn, 90 phút. Mức độ phân hóa như đề chính thức, có câu toán thực tế.'] as [string, string]] : []),
  ['Kiểm tra 15 phút', `Đề 15 phút lớp ${g} về ${TOPICS[g]}: 8 câu trắc nghiệm và 2 câu trả lời ngắn, mức nhận biết và thông hiểu.`],
  ['Giữa kì', `Đề giữa kì lớp ${g}, 45 phút, về ${TOPICS[g]}. 60% dễ, 30% vừa, 10% khó.`],
  ['Vận dụng cao', `10 câu vận dụng và vận dụng cao lớp ${g} về ${TOPICS[g]}, có bài toán thực tế, 60 phút, lời giải thật chi tiết.`],
]
export function CreateExam() {
  const u = useUser()
  const nav = useNavigate()
  const { toast } = useUi()
  const typed: unknown = useLocation().state
  const [prompt, setPrompt] = useState(typeof typed === 'string' ? typed : '')
  const [grade, setGrade] = useState(String(u.grade ?? ''))
  const [manual, setManual] = useState(false)
  const [pasted, setPasted] = useState('')
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<AiStatus>('/ai/status') })
  const job = useAiJob((id) => nav(`/de/${id}`))
  const enabled = !!ai.data?.enabled
  const showManual = manual || (ai.data && !enabled)
  const body = { prompt, grade: grade ? Number(grade) : null }
  const copy = useAction(() => api.post<{ prompt: string }>('/ai/manual-prompt', body), { done: async (r) => { try { await navigator.clipboard.writeText(r.prompt); toast('Đã chép. Dán vào Claude rồi mang kết quả về đây.') } catch { toast('Trình duyệt chặn chép, hãy cho phép dùng bộ nhớ tạm rồi thử lại', true) } } })
  const load = useAction(() => api.post<{ id: string; added: number; skipped: string[] }>('/exams/import', { text: pasted }), { refresh: [['exams']], done: (r) => { toast(r.skipped.length ? `Đã nhập ${r.added} câu, bỏ ${r.skipped.length} câu. ${r.skipped[0]}` : `Đã nhập ${r.added} câu`, !!r.skipped.length); nav(`/de/${r.id}`) } })
  const create = useAction((b: object) => api.post<{ id: string }>('/exams', b), { refresh: [['exams']], done: (r) => nav(`/de/${r.id}`) })
  return (
    <>
      <PageTitle title={u.grade ? `Tạo đề mới cho lớp ${u.grade}` : 'Tạo đề mới'} />
      <div className="fill max-xl:min-h-0! grid gap-5 xl:grid-cols-[1fr_360px]">
      {job.running ? <AiProgress step={job.step} seconds={job.seconds} /> : (
        <section className="grid-paper flex rounded-2xl border border-line p-3 sm:p-5">
          <div className="flex min-w-0 flex-1 flex-col rounded-xl bg-white p-4 sm:p-6">
            <label htmlFor="prompt" className="text-xl font-extrabold">Thầy cô cần đề như thế nào?</label>
            <p className="mt-1 text-sm text-soft">Nêu chuyên đề, số câu, mức độ, thời gian. Điều gì không nêu thì AI tự chọn.</p>
            <textarea id="prompt" className="field mt-4 min-h-36 flex-1 resize-none sm:text-base xl:min-h-48" maxLength={4000} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={`Đề ôn tập 45 phút về ${TOPICS[Number(grade) || 12]}: 10 câu trắc nghiệm, 2 câu đúng sai, 3 câu trả lời ngắn, có một bài toán thực tế`} />
            <div className="mt-3 flex flex-wrap gap-2">{samples(Number(grade) || 12).map(([n, p]) => <button key={n} type="button" onClick={() => setPrompt(p)} className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium hover:border-brand hover:text-brand">{n}</button>)}</div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {!u.grade && <select className="field w-40" aria-label="Khối lớp" value={grade} onChange={(e) => setGrade(e.target.value)}><option value="">Theo mô tả</option><option value="10">Lớp 10</option><option value="11">Lớp 11</option><option value="12">Lớp 12</option></select>}
              {enabled && <Button disabled={prompt.trim().length < 5} onClick={() => void job.start(prompt, body.grade)}><Sparkles className="size-4" />Tạo đề bằng AI</Button>}
              {enabled && <Button look="ghost" onClick={() => setManual(!manual)}>Dùng Claude bên ngoài</Button>}
              {enabled && <span className="text-sm text-soft">Hôm nay còn {Math.max(0, ai.data!.generate.limit - ai.data!.generate.used)} lượt</span>}
            </div>
            {showManual && (
              <div className="mt-5 border-t border-line pt-5">
                {!enabled && <p className="mb-4 rounded-xl bg-marker-wash px-3 py-2 text-sm">Trang này không gọi Claude trực tiếp được. Muốn tạo tự động, hãy mở web chạy trên máy của thầy cô; hoặc dùng cách dưới đây.</p>}
                <ol className="space-y-4">
                  <li className="flex flex-wrap items-center gap-3"><b>1.</b><Button look="soft" busy={copy.isPending} disabled={prompt.trim().length < 5} onClick={() => copy.mutate()}><ClipboardCopy className="size-4" />Chép yêu cầu đầy đủ</Button><span className="text-sm text-soft">rồi dán vào Claude</span></li>
                  <li><label className="flex gap-2 text-sm font-semibold" htmlFor="pasted"><b>2.</b>Dán kết quả Claude trả về</label><textarea id="pasted" className="field mt-2 min-h-32 font-mono" value={pasted} onChange={(e) => setPasted(e.target.value)} /></li>
                </ol>
                <Button className="mt-3" busy={load.isPending} disabled={!pasted.trim()} onClick={() => load.mutate()}>Nhập thành đề</Button>
              </div>
            )}
          </div>
        </section>
      )}
      <Section title="Hoặc tự soạn">
        <form className={`grid items-end gap-3 xl:grid-cols-2 xl:gap-4 ${u.grade ? 'sm:max-xl:grid-cols-[1fr_130px_auto]' : 'sm:max-xl:grid-cols-[1fr_130px_130px_auto]'}`} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); create.mutate({ title: f.get('title'), grade: u.grade ?? Number(f.get('grade')), duration_min: Number(f.get('minutes')) || null }) }}>
          <Field label="Tên đề" className="xl:col-span-2"><input className="field" name="title" required maxLength={200} placeholder="Ôn tập chương 1" /></Field>
          {!u.grade && <Field label="Khối"><select className="field" name="grade" defaultValue="12"><option value="10">Lớp 10</option><option value="11">Lớp 11</option><option value="12">Lớp 12</option></select></Field>}
          <Field label="Số phút" className={u.grade ? 'xl:col-span-2' : ''}><input className="field" name="minutes" type="number" min={1} max={300} required defaultValue={45} /></Field>
          <Button look="outline" type="submit" busy={create.isPending} className="xl:col-span-2"><PencilLine className="size-4" />Soạn tay</Button>
        </form>
      </Section>
      </div>
    </>
  )
}
