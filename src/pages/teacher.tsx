import { useQuery } from '@tanstack/react-query'
import { CirclePlay, Download, FileText, Gauge, Plus, Sparkles, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { AssignForm } from '../components/AssignForm'
import { Columns, Histogram, RateBars, Weeks } from '../components/charts'
import { useUser } from '../components/Layout'
import { MathText } from '../components/MathText'
import { Select } from '../components/Select'
import { Avatar, Badge, Button, Empty, Hero, LinkButton, Load, Modal, Paged, PageTitle, Section, Stat, useAction, useFilters, useUi } from '../components/ui'
import { api } from '../lib/api'
import { CATEGORIES, day, downloadCsv, duration, KINDS, LETTERS, LEVELS, num, pct, when, GRADES } from '../lib/format'
import type { Answer, Assignment, ClassRow, ExamRow, Kind, Level, Rate, Stats, Week } from '../lib/types'
import { StatsPanel } from './student'

const rates = (t: Rate[]) => t.map((x) => ({ ...x, label: x.topic }))

interface Home {
  classes: number; students: number; exams: number; active: number; average: number | null; topics: Rate[]; scores: { score: number }[]; weeks: Week[]
  recent: { id: string; student: string; title: string; score: number; submitted_at: string }[]
  assignments: { id: string; title: string; class_name: string; closes_at: string | null; students: number; submitted: number; average: number | null }[]
}
export function TeacherHome() {
  const u = useUser()
  const nav = useNavigate()
  const q = useQuery({ queryKey: ['home'], queryFn: () => api.get<Home>('/teacher/home') })
  return (
    <>
      <Hero title={`Chào ${u.name}!`}>
        <form className="mt-4 rounded-2xl bg-white p-2 text-ink shadow-lg sm:flex sm:items-center" onSubmit={(e) => { e.preventDefault(); nav('/de/moi', { state: String(new FormData(e.currentTarget).get('prompt') ?? '') }) }}>
          <input name="prompt" aria-label="Mô tả đề cần tạo" maxLength={4000} className="w-full rounded-xl px-3 py-2.5 text-base outline-none placeholder:text-soft/80" placeholder="Hôm nay cần đề gì? Ví dụ: 15 phút, 10 câu, có câu thực tế" />
          <Button type="submit" className="max-sm:mt-1 max-sm:w-full"><Sparkles className="size-4" />Tạo đề</Button>
        </form>
      </Hero>
      <Load q={q} shape="stats">{(h) => (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat icon={Users} label="Học sinh" value={h.students} note={u.grade ? `lớp ${u.grade}` : undefined} /><Stat icon={FileText} label="Đề thi" value={h.exams} /><Stat icon={CirclePlay} label="Bài đang mở" value={h.active} /><Stat icon={Gauge} label="Điểm trung bình" value={num(h.average)} note="30 ngày qua" /></div>
          {!h.classes && u.role === 'teacher' ? <div className="mt-5"><Empty title="Tài khoản chưa được phân lớp">Hãy báo quản trị viên chọn lớp cho thầy cô.</Empty></div> : !h.exams ? (
            <div className="mt-5"><Empty title="Bắt đầu với hai bước"><ol className="list-decimal space-y-1 pl-5 text-left"><li>Tạo đề bằng AI hoặc soạn tay, kiểm tra rồi duyệt.</li><li>Giao đề cho lớp, học sinh thấy ngay và thầy cô theo dõi kết quả.</li></ol><div className="flex gap-2"><LinkButton to="/de/moi">Tạo đề</LinkButton></div></Empty></div>
          ) : (
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <Section title="Bài học sinh nộp mỗi tuần"><Weeks weeks={h.weeks} /></Section>
              <Section title="Phổ điểm 30 ngày qua"><Histogram scores={h.scores.map((s) => s.score)} unit="bài" /></Section>
            </div>
          )}
          {h.exams > 0 && (
            <div className="mt-5 grid gap-5 lg:grid-cols-2 2xl:grid-cols-3">
              <Section title="Bài đã giao gần đây">
                <ul className="divide-y divide-line">
                  {h.assignments.map((a) => <li key={a.id}><Link to={`/ket-qua/${a.id}`} className="flex items-center gap-3 py-3 hover:text-brand"><div className="min-w-0 flex-1"><p className="truncate font-semibold">{a.title}</p><p className="text-sm text-soft">{a.class_name} · {a.closes_at ? `hạn ${when(a.closes_at)}` : 'không hạn'}</p></div><div className="text-right text-sm"><b>{a.submitted}/{a.students}</b> nộp<div className="text-soft">TB {num(a.average)}</div></div></Link></li>)}
                  {!h.assignments.length && <li className="text-sm text-soft">Chưa giao bài nào.</li>}
                </ul>
              </Section>
              <Section title="Chuyên đề học sinh yếu nhất"><RateBars items={rates(h.topics)} none="Có bài nộp sẽ thấy ở đây" /></Section>
              <Section title="Vừa nộp bài" className="lg:max-2xl:col-span-2">
                <ul className="divide-y divide-line">
                  {h.recent.map((r) => <li key={r.id}><Link to={`/bai-lam/${r.id}`} className="flex items-center gap-3 py-2.5 hover:text-brand"><Avatar name={r.student} /><div className="min-w-0 flex-1"><p className="truncate"><b>{r.student}</b> <span className="text-soft">· {r.title}</span></p><p className="text-sm text-soft">{when(r.submitted_at)}</p></div><b className="text-lg tabular-nums">{num(r.score)}</b></Link></li>)}
                  {!h.recent.length && <li className="text-sm text-soft">Chưa có bài nộp.</li>}
                </ul>
              </Section>
            </div>
          )}
        </>
      )}</Load>
    </>
  )
}

export function Exams() {
  const mine = useUser().grade
  const q = useQuery({ queryKey: ['exams'], queryFn: () => api.get<ExamRow[]>('/exams') })
  const f = useFilters()
  const find = f.get('tim'), grade = f.get('khoi'), cat = f.get('nhom')
  return (
    <>
      <PageTitle title="Đề thi"><LinkButton to="/de/moi"><Plus className="size-4" />Tạo đề</LinkButton></PageTitle>
      <Load q={q} shape="cards">{(all) => {
        const list = all.filter((e) => e.title.toLowerCase().includes(find.toLowerCase()) && (!grade || e.grade === +grade) && (!cat || (e.category ?? 'khac') === cat))
        return all.length ? (
          <>
            <div className="mb-4 flex flex-wrap gap-2"><input className="field sm:max-w-sm" type="search" aria-label="Tìm đề" placeholder="Tìm theo tên đề" value={find} onChange={(e) => f.set('tim', e.target.value)} />{!mine && <Select className="w-36" aria-label="Khối" value={grade} onChange={(v) => f.set('khoi', v)} options={[['', 'Mọi khối'], ...GRADES]} />}<Select className="w-52" aria-label="Nhóm đề" value={cat} onChange={(v) => f.set('nhom', v)} options={[['', 'Mọi nhóm đề'], ...Object.entries(CATEGORIES), ['khac', 'Khác']]} /></div>
            <Paged items={list} size={12} unit="đề" fill>{(part) => <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {part.map((e) => (
                <li key={e.id}><Link to={`/de/${e.id}`} className="card-link h-full p-4">
                  <div className="mb-2 flex flex-wrap gap-1.5"><Badge tone="blue">Lớp {e.grade}</Badge>{e.category && <Badge>{CATEGORIES[e.category]}</Badge>}{e.status === 'published' ? <Badge tone="green">Đã duyệt</Badge> : <Badge>Bản nháp</Badge>}{e.flags > 0 && <Badge tone="yellow">{e.flags} câu cần kiểm tra</Badge>}</div>
                  <h2 className="font-bold">{e.title}</h2>
                  <p className="mt-1 text-sm text-soft">{e.questions} câu{e.duration_min ? ` · ${e.duration_min} phút` : ''} · {e.attempts} bài nộp · sửa {when(e.updated_at)}</p>
                </Link></li>
              ))}
            </ul>}</Paged>
            {!list.length && <p className="text-sm text-soft">Không có đề nào khớp.</p>}
          </>
        ) : <Empty title="Chưa có đề nào"><span>Gõ một câu mô tả, AI soạn cả đề cho thầy cô kiểm tra.</span><LinkButton to="/de/moi">Tạo đề đầu tiên</LinkButton></Empty>
      }}</Load>
    </>
  )
}

export function Classes() {
  const q = useQuery({ queryKey: ['classes'], queryFn: () => api.get<ClassRow[]>('/classes') })
  return (
    <>
      <PageTitle title="Lớp học" />
      <Load q={q} shape="cards">{(list) => list.length === 1 ? <Navigate to={`/lop/${list[0].id}`} replace /> : list.length ? (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {list.map((c) => <li key={c.id}><Link to={`/lop/${c.id}`} className="card-link p-5"><div className="flex items-center justify-between"><h2 className="text-xl font-extrabold">{c.name}</h2><Badge tone="blue">Khối {c.grade}</Badge></div><p className="mt-2 text-sm text-soft">{c.students} học sinh · {c.assignments} bài đã giao</p></Link></li>)}
        </ul>
      ) : <Empty title="Chưa được phân lớp">Quản trị viên chọn giáo viên cho từng lớp ở trang Quản trị.</Empty>}</Load>
    </>
  )
}
interface ClassInfo extends Omit<ClassRow, 'students' | 'assignments'> {
  teachers: string[]
  members: { id: string; name: string; email: string; average: number | null; done: number }[]
  assignments: { id: string; title: string; author: string; opens_at: string; closes_at: string | null; submitted: number; average: number | null }[]
  topics: Rate[]
}
export function ClassPage() {
  const { id } = useParams()
  const { confirm } = useUi()
  const q = useQuery({ queryKey: ['class', id], queryFn: () => api.get<ClassInfo>(`/classes/${id}`) })
  const kick = useAction((s: string) => api.del(`/classes/${id}/members/${s}`), { refresh: [['class', id], ['classes']], ok: 'Đã đưa ra khỏi lớp' })
  return (
    <Load q={q}>{(c) => {
      const done = c.assignments.filter((a) => a.average !== null).slice(0, 12).reverse()
      return (
      <>
        <PageTitle title={`Lớp ${c.name}`} note={`${c.members.length} học sinh đã làm bài${c.teachers.length > 1 ? ` · Thầy cô: ${c.teachers.join(', ')}` : ''}`} />
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Điểm trung bình từng bài">{done.length ? <Columns max={10} axis="Bấm vào cột để xem kết quả bài đó" items={done.map((a) => ({ key: a.id, value: a.average!, text: num(a.average), label: day(a.opens_at), title: `${a.title}: trung bình ${num(a.average)}, ${a.submitted} em nộp`, to: `/ket-qua/${a.id}` }))} /> : <p className="py-6 text-center text-sm text-soft">Có bài nộp sẽ thấy ở đây</p>}</Section>
          <Section title="Phân bố điểm trung bình của học sinh"><Histogram scores={c.members.flatMap((m) => (m.average === null ? [] : [m.average]))} /></Section>
          <Section title={`Bài đã giao (${c.assignments.length})`}>
            <Paged items={c.assignments} size={8} unit="bài">{(part) => <ul className="divide-y divide-line">
              {part.map((a) => <li key={a.id}><Link to={`/ket-qua/${a.id}`} className="flex items-center gap-3 py-3 hover:text-brand"><div className="min-w-0 flex-1"><p className="truncate font-semibold">{a.title}</p><p className="text-sm text-soft">{a.closes_at ? `Hạn ${when(a.closes_at)}` : `Giao ${when(a.opens_at)}`}{c.teachers.length > 1 && ` · ${a.author}`}</p></div><div className="text-right text-sm"><b>{a.submitted}/{c.members.length}</b> nộp<div className="text-soft">TB {num(a.average)}</div></div></Link></li>)}
              {!c.assignments.length && <li className="text-sm text-soft">Chưa giao bài nào. Mở một đề đã duyệt để giao cho lớp.</li>}
            </ul>}</Paged>
          </Section>
          <Section title="Tỉ lệ đúng theo chuyên đề, yếu nhất trước"><RateBars items={rates(c.topics)} none="Có bài nộp sẽ thấy ở đây" /></Section>
          <Section title="Học sinh" className="lg:col-span-2" action={!!c.members.length && <Button look="ghost" onClick={() => downloadCsv(`${c.name}.csv`, [['Họ tên', 'Email', 'Số bài đã làm', 'Điểm trung bình'], ...c.members.map((m) => [m.name, m.email, m.done, m.average])])}><Download className="size-4" />Tải CSV</Button>}>
            <ul className="grid grid-cols-1 gap-x-10 xl:grid-cols-2 [&>li]:border-b [&>li]:border-line">
              {c.members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={m.name} />
                  <Link to={`/hoc-sinh/${m.id}`} className="min-w-0 flex-1 hover:text-brand"><p className="truncate font-semibold">{m.name}</p><p className="truncate text-sm text-soft">{m.email}</p></Link>
                  <div className="text-right text-sm"><b className="text-base">{num(m.average)}</b><div className="text-soft">{m.done} bài</div></div>
                  <Button look="ghost" onClick={async () => { if (await confirm({ title: `Đưa ${m.name} ra khỏi lớp?`, body: 'Bài đã nộp vẫn được giữ. Em sẽ có tên lại khi làm bài tiếp theo của lớp.', action: 'Đưa ra khỏi lớp', danger: true })) kick.mutate(m.id) }}>Xóa</Button>
                </li>
              ))}
              {!c.members.length && <li className="text-sm text-soft">Học sinh làm bài đầu tiên của lớp là có tên ở đây.</li>}
            </ul>
          </Section>
        </div>
      </>
      )
    }}</Load>
  )
}
export function StudentPage() {
  const { id } = useParams()
  const q = useQuery({ queryKey: ['student', id], queryFn: () => api.get<{ name: string; email: string; grade: number | null; stats: Stats }>(`/teacher/students/${id}`) })
  return <Load q={q}>{(s) => <><PageTitle title={s.name} note={`${s.email}${s.grade ? ` · Lớp ${s.grade}` : ''}. Chỉ tính bài trong các lớp của thầy cô.`} /><StatsPanel s={s.stats} /></>}</Load>
}

interface ResultInfo extends Omit<Assignment, 'students' | 'submitted'> {
  exam_id: string; title: string; author: string; mine: boolean
  students: { id: string; name: string; email: string; attempts: number; score: number | null; tab_leaves: number | null; submitted_at: string | null; seconds: number | null; working: boolean | null; attempt_id: string | null }[]
  questions: { id: string; position: number; kind: Kind; topic: string; level: Level; stem: string; options: string[]; answer: Answer; rate: number; blank: number; picks: number[] | null }[]
  topics: Rate[]
}
export function Results() {
  const { id } = useParams()
  const nav = useNavigate()
  const { confirm } = useUi()
  const [edit, setEdit] = useState(false)
  const q = useQuery({ queryKey: ['result', id], queryFn: () => api.get<ResultInfo>(`/assignments/${id}`), refetchInterval: 30_000 })
  const remove = useAction(() => api.del(`/assignments/${id}`), { refresh: [['class'], ['exam'], ['home']], ok: 'Đã hủy giao bài', done: () => nav(-1) })
  return (
    <Load q={q}>{(r) => {
      const scores = r.students.flatMap((s) => (s.score === null ? [] : [s.score])).sort((a, b) => a - b)
      const median = scores.length ? (scores[(scores.length - 1) >> 1] + scores[scores.length >> 1]) / 2 : null
      const total = r.questions[0]?.picks?.reduce((a, b) => a + b, 0) ?? 0
      return (
        <>
          <PageTitle title={r.title} note={<><Link className="font-semibold text-brand" to={`/lop/${r.class_id}`}>{r.class_name}</Link> · mở {when(r.opens_at)} · {r.closes_at ? `đóng ${when(r.closes_at)}` : 'không hạn'}{!r.mine && ` · đề của ${r.author}`}</>}>
            <Button look="outline" onClick={() => setEdit(true)}>Sửa lịch</Button>
            {r.mine && <LinkButton look="outline" to={`/de/${r.exam_id}`}>Xem đề</LinkButton>}
            <Button look="soft" onClick={() => downloadCsv(`${r.class_name} - ${r.title}.csv`, [['Họ tên', 'Email', 'Điểm', 'Số lượt', 'Nộp lúc', 'Thời gian (phút)', 'Rời trang'], ...r.students.map((s) => [s.name, s.email, s.score, s.attempts, s.submitted_at && when(s.submitted_at), s.seconds === null ? null : Math.round(s.seconds / 6) / 10, s.tab_leaves])])}><Download className="size-4" />Tải CSV</Button>
          </PageTitle>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Đã nộp" value={`${scores.length}/${r.students.length}`} /><Stat label="Điểm trung bình" value={num(scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null)} /><Stat label="Trung vị" value={num(median)} /><Stat label="Từ 5 điểm" value={scores.length ? pct(scores.filter((s) => s >= 5).length / scores.length) : '–'} /></div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Section title="Phổ điểm"><Histogram scores={scores} /></Section>
            <Section title="Theo chuyên đề, yếu nhất trước"><RateBars items={rates(r.topics)} /></Section>
            {r.questions.length > 0 && <Section title="Tỉ lệ đúng từng câu" className="lg:col-span-2"><Columns max={1} axis="Câu. Cột đỏ: dưới 40% số điểm, nên chữa lại trên lớp" items={r.questions.map((x, i) => ({ key: x.id, value: x.rate, text: pct(x.rate), label: String(i + 1), title: `Câu ${i + 1}, ${x.topic}: đúng ${pct(x.rate)}`, bad: x.rate < 0.4 }))} /></Section>}
          </div>
          <Section title="Học sinh" className="mt-5">
            <ul className="grid grid-cols-1 gap-x-10 xl:grid-cols-2 [&>li]:border-b [&>li]:border-line">
              {r.students.map((s) => {
                const body = (
                  <>
                    <Avatar name={s.name} />
                    <div className="min-w-0 flex-1"><p className="truncate font-semibold">{s.name}</p><p className="text-sm text-soft">{s.submitted_at ? `${when(s.submitted_at)} · ${duration(s.seconds)}${r.max_attempts > 1 ? ` · ${s.attempts} lượt` : ''}` : s.working ? 'Đang làm bài' : 'Chưa làm'}</p></div>
                    {!!s.tab_leaves && <Badge tone="yellow">Rời trang {s.tab_leaves} lần</Badge>}
                    <b className="w-12 text-right text-lg tabular-nums">{num(s.score)}</b>
                  </>
                )
                return <li key={s.id}>{s.attempt_id ? <Link to={`/bai-lam/${s.attempt_id}`} className="flex items-center gap-3 py-2.5 hover:text-brand">{body}</Link> : <div className="flex items-center gap-3 py-2.5">{body}</div>}</li>
              })}
              {!r.students.length && <li className="text-sm text-soft">Lớp chưa có học sinh.</li>}
            </ul>
          </Section>
          <Section title="Từng câu hỏi" className="mt-5">
            {!r.questions.length && <p className="text-sm text-soft">Có bài nộp sẽ thấy tỉ lệ đúng từng câu.</p>}
            <ul className="divide-y divide-line">
              {r.questions.map((x, i) => (
                <li key={x.id} className="py-4">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5"><b>Câu {i + 1}</b><Badge tone={x.rate < 0.4 ? 'red' : x.rate < 0.7 ? 'yellow' : 'green'}>Đúng {pct(x.rate)}</Badge><Badge>{KINDS[x.kind]}</Badge><Badge>{LEVELS[x.level]}</Badge>{x.blank > 0 && <Badge>{x.blank} bài bỏ trống</Badge>}</div>
                  <MathText>{x.stem}</MathText>
                  {x.picks && (
                    <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2">
                      {x.options.map((o, j) => <li key={j} className="flex items-center gap-2"><b className={x.answer === j ? 'text-good' : 'text-soft'}>{LETTERS[j]}{x.answer === j && ' ✓'}</b><MathText className="min-w-0 flex-1">{o}</MathText><span className="font-semibold tabular-nums">{x.picks![j]} <span className="font-normal text-soft">chọn</span></span></li>)}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            {total > 0 && <p className="text-xs text-soft">Chữ cái theo đề gốc; mỗi học sinh có thể thấy thứ tự khác khi bật trộn đề.</p>}
          </Section>
          {edit && (
            <Modal title="Sửa lịch giao bài" onClose={() => setEdit(false)}>
              <AssignForm current={{ ...r, id: id! }} onDone={() => setEdit(false)} />
              {!r.students.some((s) => s.attempts || s.working) && <Button look="danger" className="mt-3 w-full" busy={remove.isPending} onClick={async () => { if (await confirm({ title: 'Hủy giao bài này?', action: 'Hủy giao bài', danger: true })) remove.mutate() }}>Hủy giao bài</Button>}
            </Modal>
          )}
        </>
      )
    }}</Load>
  )
}
