import { useUser } from '../components/Layout'
import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Library, Plus, Printer, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AssignForm } from '../components/AssignForm'
import { EagerImages, MathText } from '../components/MathText'
import { blank, QuestionEditor } from '../components/QuestionEditor'
import { QuestionPreview } from '../components/QuestionView'
import { Badge, Button, Empty, Field, LinkButton, Load, Modal, PageTitle, Section, useAction, useUi } from '../components/ui'
import { api } from '../lib/api'
import { CATEGORIES, KINDS, LETTERS, LEVELS, num, when } from '../lib/format'
import type { Draft, Exam, Question } from '../lib/types'
import { BankList } from './Bank'

const useExam = (id?: string) => useQuery({ queryKey: ['exam', id], queryFn: () => api.get<Exam>(`/exams/${id}`) })

export function EditExam() {
  const { id } = useParams()
  return <Load q={useExam(id)} shape="exam">{(e) => <Editor e={e} />}</Load>
}
function Editor({ e }: { e: Exam }) {
  const u = useUser()
  const nav = useNavigate()
  const { confirm } = useUi()
  const [open, setOpen] = useState<Question | 'new' | 'info' | 'bank' | 'assign'>()
  const [picked, setPicked] = useState<string[]>([])
  const refresh = [['exam', e.id], ['exams'], ['home']]
  const url = `/exams/${e.id}`
  const close = () => setOpen(undefined)
  const save = useAction((d: Draft) => (open === 'new' ? api.post<{ regraded?: number }>(`${url}/questions`, d) : api.put<{ regraded?: number }>(`${url}/questions/${(open as Question).id}`, d)), { refresh: [...refresh, ['result']], ok: e.attempts ? 'Đã lưu và chấm lại các bài đã nộp' : 'Đã lưu câu hỏi', done: close })
  const info = useAction((b: object) => api.put(url, b), { refresh, ok: 'Đã lưu', done: close })
  const act = useAction((f: () => Promise<unknown>) => f(), { refresh })
  const publish = useAction((published: boolean) => api.post(`${url}/publish`, { published }), { refresh, done: (_, p) => p && setOpen('assign') })
  const copy = useAction(() => api.post<{ id: string }>(`${url}/duplicate`), { refresh: [['exams']], ok: 'Đã tạo bản sao', done: (r) => nav(`/de/${r.id}`) })
  const remove = useAction(() => api.del(url), { refresh: [['exams'], ['home']], ok: 'Đã xóa đề', done: () => nav('/de') })
  const bank = useAction(() => api.post<{ added: number }>(`${url}/to-bank`, { ids: e.questions.map((q) => q.id) }), { refresh: [['bank']], ok: 'Đã lưu các câu mới vào ngân hàng' })
  const add = useAction(() => api.post(`${url}/from-bank`, { ids: picked }), { refresh, ok: 'Đã thêm câu', done: () => (setPicked([]), close()) })
  const flags = e.questions.filter((q) => q.review_flag).length
  const total = e.questions.reduce((s, q) => s + q.points, 0)
  const locked = e.attempts > 0
  const move = (i: number, d: number) => {
    const ids = e.questions.map((q) => q.id)
    ;[ids[i], ids[i + d]] = [ids[i + d], ids[i]]
    act.mutate(() => api.put(`${url}/order`, { ids }))
  }
  return (
    <>
      <PageTitle title={e.title} note={<><span className="mr-2">{e.status === 'published' ? <Badge tone="green">Đã duyệt</Badge> : <Badge>Bản nháp</Badge>}</span>Lớp {e.grade}{e.category && ` · ${CATEGORIES[e.category]}`} · {e.questions.length} câu · {e.duration_min ? `${e.duration_min} phút` : 'chưa đặt thời gian'} · tổng {num(total)} điểm{Math.abs(total - 10) > 0.001 && total > 0 && ' (quy về thang 10 khi chấm)'}</>}>
        <Button look="outline" onClick={() => setOpen('info')}>Sửa thông tin</Button>
        <LinkButton look="outline" to={`/de/${e.id}/in`}><Printer className="size-4" />In đề</LinkButton>
        {e.status === 'draft' ? <Button busy={publish.isPending} disabled={!e.questions.length || flags > 0} onClick={() => publish.mutate(true)}>Duyệt và giao</Button> : <Button onClick={() => setOpen('assign')}>Giao cho lớp</Button>}
      </PageTitle>
      {e.description && <p className="mb-4 text-sm text-soft">{e.description}</p>}
      {flags > 0 && <p className="mb-4 flex gap-2 rounded-xl bg-marker-wash px-4 py-3 text-sm"><TriangleAlert className="size-5 shrink-0" /><span><b>{flags} câu cần thầy cô xem lại.</b> AI giải lại không khớp hoặc chưa kiểm tra được. Sửa câu hoặc xác nhận đúng thì mới duyệt được đề.</span></p>}
      {locked && <p className="mb-4 rounded-xl bg-brand-wash px-4 py-3 text-sm">Đã có {e.attempts} lượt làm bài. Thầy cô vẫn sửa được nội dung và đáp án, bài đã nộp sẽ được chấm lại. Muốn thêm hoặc bớt câu, hãy tạo bản sao.</p>}
      {e.assignments.length > 0 && (
        <Section title="Đã giao" className="mb-5"><ul className="divide-y divide-line">{e.assignments.map((a) => <li key={a.id}><Link to={`/ket-qua/${a.id}`} className="flex justify-between gap-3 py-2.5 text-sm hover:text-brand"><span><b>{a.class_name}</b> <span className="text-soft">· {a.closes_at ? `hạn ${when(a.closes_at)}` : 'không hạn'}</span></span><span><b>{a.submitted}/{a.students}</b> đã nộp</span></Link></li>)}</ul></Section>
      )}
      {!locked && <div className="mb-4 flex flex-wrap gap-2"><Button look="soft" onClick={() => setOpen('new')}><Plus className="size-4" />Thêm câu</Button><Button look="soft" onClick={() => setOpen('bank')}><Library className="size-4" />Lấy từ ngân hàng</Button></div>}
      {!e.questions.length && <Empty title="Đề chưa có câu nào">Thêm câu mới hoặc lấy từ ngân hàng câu hỏi.</Empty>}
      <ol className="grid gap-3">
        {e.questions.map((q, i) => (
          <li key={q.id} className={`card p-4 sm:p-5 ${q.review_flag ? 'border-marker!' : ''}`}>
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <b className="mr-1">Câu {i + 1}</b><Badge tone="blue">{q.topic}</Badge><Badge>{LEVELS[q.level]}</Badge><Badge>{KINDS[q.kind]}</Badge><Badge>{num(q.points)} điểm</Badge>
              {!locked && <span className="ml-auto flex"><button type="button" aria-label="Đưa lên" disabled={!i || act.isPending} onClick={() => move(i, -1)} className="grid size-9 place-items-center rounded-lg text-soft hover:bg-paper disabled:opacity-30"><ArrowUp className="size-4" /></button><button type="button" aria-label="Đưa xuống" disabled={i === e.questions.length - 1 || act.isPending} onClick={() => move(i, 1)} className="grid size-9 place-items-center rounded-lg text-soft hover:bg-paper disabled:opacity-30"><ArrowDown className="size-4" /></button></span>}
            </div>
            {q.review_flag && <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-marker-wash px-3 py-2 text-sm"><MathText className="min-w-0 flex-1">{q.review_flag}</MathText><Button look="marker" onClick={() => act.mutate(() => api.post(`${url}/questions/${q.id}/confirm`))}>Đáp án trong đề đúng</Button></div>}
            <QuestionPreview q={q} />
            <div className="mt-3 flex gap-2"><Button look="outline" onClick={() => setOpen(q)}>Sửa</Button>{!locked && <Button look="ghost" onClick={async () => { if (await confirm({ title: `Xóa câu ${i + 1}?`, action: 'Xóa câu', danger: true })) act.mutate(() => api.del(`${url}/questions/${q.id}`)) }}>Xóa</Button>}</div>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-2 border-t border-line pt-5">
        {!!e.questions.length && <Button look="outline" busy={bank.isPending} onClick={() => bank.mutate()}>Lưu các câu vào ngân hàng</Button>}
        <Button look="outline" busy={copy.isPending} onClick={() => copy.mutate()}>Tạo bản sao</Button>
        {e.status === 'published' && !e.assignments.length && <Button look="outline" onClick={() => publish.mutate(false)}>Chuyển về bản nháp</Button>}
        {!locked && <Button look="danger" onClick={async () => { if (await confirm({ title: 'Xóa đề này?', body: 'Đề và các lần giao sẽ mất, không khôi phục được.', action: 'Xóa đề', danger: true })) remove.mutate() }}>Xóa đề</Button>}
      </div>

      {open === 'info' && (
        <Modal title="Thông tin đề" onClose={close}>
          <form className="space-y-4" onSubmit={(ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); info.mutate({ title: f.get('title'), description: f.get('description'), grade: u.grade ?? Number(f.get('grade')), duration_min: Number(f.get('minutes')) || null, category: f.get('category') || null }) }}>
            <Field label="Tên đề"><input className="field" name="title" required maxLength={200} defaultValue={e.title} /></Field>
            <div className={`grid gap-3 ${u.grade ? '' : 'grid-cols-2'}`}>{!u.grade && <Field label="Khối"><select className="field" name="grade" defaultValue={e.grade}><option value="10">Lớp 10</option><option value="11">Lớp 11</option><option value="12">Lớp 12</option></select></Field>}<Field label="Số phút" hint="Cần có để giao cho lớp thi tính giờ"><input className="field" name="minutes" type="number" min={1} max={300} defaultValue={e.duration_min ?? ''} /></Field></div>
            <Field label="Nhóm đề" hint="Học sinh lọc bài theo nhóm này"><select className="field" name="category" defaultValue={e.category ?? ''}><option value="">Không xếp nhóm</option>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Ghi chú riêng" hint="Học sinh không thấy"><textarea className="field" name="description" defaultValue={e.description} /></Field>
            <Button type="submit" busy={info.isPending} className="w-full">Lưu</Button>
          </form>
        </Modal>
      )}
      {open === 'assign' && <Modal title="Giao cho lớp" onClose={close}><AssignForm exam={e.id} onDone={close} /></Modal>}
      {open === 'bank' && (
        <Modal title="Ngân hàng câu hỏi" onClose={close} wide>
          <BankList grade={e.grade} picked={picked} onPick={(q) => setPicked((p) => (p.includes(q) ? p.filter((x) => x !== q) : [...p, q]))} />
          <div className="sticky -bottom-5 -mx-5 -mb-5 mt-4 flex justify-end border-t border-line bg-white px-5 py-3"><Button disabled={!picked.length} busy={add.isPending} onClick={() => add.mutate()}>Thêm {picked.length} câu</Button></div>
        </Modal>
      )}
      {(open === 'new' || typeof open === 'object') && <QuestionEditor title={open === 'new' ? 'Thêm câu hỏi' : 'Sửa câu hỏi'} grade={e.grade} withPoints lockKind={locked} initial={open === 'new' ? blank('mcq', e.questions.at(-1)?.topic) : open} busy={save.isPending} onSave={(d) => save.mutate(d)} onClose={close} />}
    </>
  )
}

export function PrintExam() {
  const { id } = useParams()
  const [key, setKey] = useState(false)
  return (
    <EagerImages value={true}><Load q={useExam(id)} shape="exam">{(e) => (
      <div className="mx-auto max-w-3xl bg-white p-6 text-[15px] sm:p-10">
        <div className="no-print mb-8 flex flex-wrap items-center gap-3 rounded-xl bg-brand-wash p-3"><Button onClick={() => print()}><Printer className="size-4" />In hoặc lưu PDF</Button><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" className="size-5 accent-brand" checked={key} onChange={(x) => setKey(x.target.checked)} />Kèm đáp án và lời giải</label><LinkButton to={`/de/${id}`} look="ghost">Quay lại đề</LinkButton></div>
        <h1 className="text-center text-xl font-bold uppercase">{e.title}</h1>
        <p className="mt-1 text-center">Môn Toán, lớp {e.grade}{e.duration_min ? `. Thời gian làm bài: ${e.duration_min} phút` : ''}</p>
        <p className="mt-5 mb-6">Họ và tên: ........................................................ Lớp: ....................</p>
        <ol className="space-y-5">
          {e.questions.map((q, i) => (
            <li key={q.id} className="break-inside-avoid">
              <div className="flex gap-1.5"><b className="shrink-0">Câu {i + 1}.</b><MathText className="min-w-0 flex-1">{q.stem}</MathText></div>
              {q.kind !== 'short' && <ul className={`mt-2 grid gap-1.5 pl-4 ${q.kind === 'mcq' ? 'grid-cols-2' : ''}`}>{q.options.map((o, j) => <li key={j} className="flex gap-1.5"><b>{q.kind === 'mcq' ? `${LETTERS[j]}.` : `${'abcd'[j]})`}</b><MathText className="min-w-0 flex-1">{o}</MathText></li>)}</ul>}
              {q.kind === 'short' && <p className="mt-2">Trả lời: ......................</p>}
              {key && <div className="mt-2 border-l-2 border-ink pl-3 text-sm"><b>Đáp án: {q.kind === 'mcq' ? LETTERS[q.answer as number] : Array.isArray(q.answer) ? q.answer.map((x) => (x ? 'Đúng' : 'Sai')).join(', ') : String(q.answer)}</b><MathText>{q.solution}</MathText></div>}
            </li>
          ))}
        </ol>
      </div>
    )}</Load></EagerImages>
  )
}
