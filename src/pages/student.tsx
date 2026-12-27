import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, ChevronRight, Dumbbell, FileCheck, Flame, Gauge, RotateCcw, Sparkles, Timer, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AiProgress } from '../components/AiProgress'
import { Histogram, KindBars, RateBars, ScoreLine, Weeks } from '../components/charts'
import { useUser } from '../components/Layout'
import { MathText } from '../components/MathText'
import { Badge, Button, Empty, Field, Hero, LinkButton, Load, Modal, Paged, PageTitle, Section, Stat, useAction, useFilters, useUi } from '../components/ui'
import { api } from '../lib/api'
import { CATEGORIES, duration, KINDS, LEVELS, num, pct, when, type Category } from '../lib/format'
import type { AiStatus, Kind, Level, Stats } from '../lib/types'
import { useAiJob } from '../lib/useAiJob'

interface Task { id: string; title: string; category: Category | null; duration_min: number | null; class_id: string; class_name: string; opens_at: string; closes_at: string | null; max_attempts: number; questions: number; used: number; best: number | null; open_id: string | null; last_id: string | null; done: number; practiced: number; practice_id: string | null }
interface Room { id: string; name: string; grade: number; teacher: string | null; exams: number }
const useTasks = () => useQuery({ queryKey: ['tasks'], queryFn: () => api.get<Task[]>('/student/assignments') })
const useRooms = () => useQuery({ queryKey: ['rooms'], queryFn: () => api.get<Room[]>('/student/classes') })
const useStats = () => useQuery({ queryKey: ['stats'], queryFn: () => api.get<Stats>('/student/stats') })
const useStart = () => {
  const nav = useNavigate()
  return useAction((path: string) => api.post<{ id: string }>(path), { refresh: [['tasks']], done: (r) => nav(`/lam-bai/${r.id}`) })
}

const isClosed = (t: Task) => !!t.closes_at && Date.parse(t.closes_at) <= Date.now()
const isSoon = (t: Task) => Date.parse(t.opens_at) > Date.now()

/** Hai cách làm một bài: luyện không giờ hoặc thi có giờ. Chọn xong còn một bước xác nhận mới vào làm. */
function ChooseMode({ t, onClose }: { t: Task; onClose: () => void }) {
  const start = useStart()
  const [pick, setPick] = useState<'practice' | 'start'>()
  const left = t.max_attempts - t.used
  const why = !t.duration_min ? 'Đề này chưa đặt thời gian' : isClosed(t) ? 'Bài thi đã đóng' : left <= 0 ? 'Bạn đã dùng hết lượt thi' : ''
  const box = 'flex w-full items-start gap-4 rounded-2xl border-2 p-4 text-left transition'
  const icon = 'grid size-12 shrink-0 place-items-center rounded-xl'
  if (pick) {
    const timed = pick === 'start'
    const facts = [['Số câu', `${t.questions} câu`], ['Thời gian', timed ? `${t.duration_min} phút` : 'Không giới hạn'], ['Lượt thi', timed ? `Lần ${t.used + 1} trong ${t.max_attempts}` : 'Không mất lượt'], ['Tính vào điểm lớp', timed ? 'Có' : 'Không']]
    return (
      <Modal title={timed ? 'Vào thi ngay?' : t.practice_id ? 'Luyện tiếp bài đang dở?' : 'Bắt đầu luyện thi?'} onClose={onClose}>
        <div className="flex items-center gap-3"><span className={`${icon} ${timed ? 'bg-brand-wash text-brand' : 'bg-good-wash text-good'}`}>{timed ? <Timer className="size-6" /> : <Dumbbell className="size-6" />}</span><p className="font-bold">{t.title}</p></div>
        <dl className="mt-4 grid grid-cols-2 gap-2">{facts.map(([k, v]) => <div key={k} className="rounded-xl bg-paper px-3 py-2.5"><dt className="text-xs text-soft">{k}</dt><dd className="font-bold">{v}</dd></div>)}</dl>
        {timed && <p className="mt-4 rounded-xl bg-marker-wash px-3 py-2.5 text-sm">Đồng hồ chạy ngay khi vào thi và không dừng lại, kể cả khi đóng trang. Hết giờ bài tự nộp.</p>}
        <div className="mt-5 flex justify-end gap-2">
          <Button look="outline" disabled={start.isPending} onClick={() => setPick(undefined)}>Quay lại</Button>
          <Button autoFocus busy={start.isPending} onClick={() => start.mutate(`/student/assignments/${t.id}/${pick}`)}>{timed ? 'Vào thi' : t.practice_id ? 'Luyện tiếp' : 'Bắt đầu luyện'}</Button>
        </div>
      </Modal>
    )
  }
  return (
    <Modal title={t.title} onClose={onClose}>
      <p className="mb-4 text-sm text-soft">{t.questions} câu. Bạn muốn làm bài theo cách nào?</p>
      <div className="grid gap-3">
        <button type="button" onClick={() => setPick('practice')} className={`${box} border-line hover:border-good hover:bg-good-wash`}>
          <span className={`${icon} bg-good-wash text-good`}><Dumbbell className="size-6" /></span>
          <span><b className="text-lg">{t.practice_id ? 'Luyện thi tiếp' : 'Luyện thi'}</b><span className="mt-0.5 block text-sm text-soft">Không tính thời gian, làm bao nhiêu lần cũng được, không tính vào điểm lớp.</span></span>
        </button>
        <button type="button" disabled={!!why} onClick={() => setPick('start')} className={`${box} ${why ? 'border-line bg-paper opacity-70' : 'border-brand/40 hover:border-brand hover:bg-brand-wash'}`}>
          <span className={`${icon} bg-brand-wash text-brand`}><Timer className="size-6" /></span>
          <span><b className="text-lg">Thi có tính giờ{t.duration_min && `: ${t.duration_min} phút`}</b><span className="mt-0.5 block text-sm text-soft">{why || `Hết giờ tự nộp bài, tính vào điểm lớp. Còn ${left} lượt.`}</span></span>
        </button>
      </div>
    </Modal>
  )
}
function TaskCard({ t, showClass }: { t: Task; showClass?: boolean }) {
  const [open, setOpen] = useState(false)
  const closed = isClosed(t), soon = isSoon(t)
  return (
    <li className="card flex flex-col gap-4 p-4 sm:p-5">
      <div className="flex flex-1 items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap gap-1.5">
            {showClass && <Badge tone="blue">{t.class_name}</Badge>}
            {t.category && <Badge>{CATEGORIES[t.category]}</Badge>}
            {t.open_id ? <Badge tone="red">Đang thi</Badge> : soon ? <Badge tone="yellow">Mở lúc {when(t.opens_at)}</Badge> : t.used ? <Badge tone="green">Đã thi</Badge> : closed ? <Badge>Đã đóng</Badge> : <Badge tone="blue">Chưa thi</Badge>}
            {t.practice_id ? <Badge tone="yellow">Đang luyện dở</Badge> : t.practiced > 0 && <Badge>Đã luyện {t.practiced} lần</Badge>}
            {t.closes_at && !closed && <Badge>Hạn {when(t.closes_at)}</Badge>}
          </div>
          <h3 className="font-bold">{t.title}</h3>
          <p className="mt-0.5 text-sm text-soft">{t.questions} câu{t.duration_min ? ` · ${t.duration_min} phút` : ''}</p>
        </div>
        {t.best !== null && <div className="text-center"><div className="text-2xl leading-none font-extrabold">{num(t.best)}</div><div className="text-xs text-soft">điểm thi</div></div>}
      </div>
      <div className="flex flex-wrap gap-2">
        {t.open_id ? <LinkButton to={`/lam-bai/${t.open_id}`} look="marker" className="flex-1">Thi tiếp</LinkButton> : <Button className="flex-1" disabled={soon} onClick={() => setOpen(true)}>{soon ? 'Chưa mở' : 'Làm bài'}</Button>}
        {t.last_id && <LinkButton to={`/bai-lam/${t.last_id}`} look="outline">{t.done > 1 ? `Xem ${t.done} lần làm` : 'Xem bài làm'}</LinkButton>}
      </div>
      {open && <ChooseMode t={t} onClose={() => setOpen(false)} />}
    </li>
  )
}
const roomLook: Record<number, string> = { 10: 'bg-good-wash text-good', 11: 'bg-marker-wash text-[#7a5700]', 12: 'bg-brand-wash text-brand' }
export function StudentHome() {
  const u = useUser()
  const tasks = useTasks()
  const rooms = useRooms()
  const stats = useStats()
  const s = stats.data
  const doing = tasks.data?.filter((t) => t.open_id || t.practice_id) ?? []
  return (
    <>
      <Hero title={`Chào ${u.name.split(' ').at(-1)}!`}>
        <p className="mt-2 text-white/85 sm:text-lg">{s?.topics[0] && s.topics[0].rate < 0.7 ? <>Phần <b className="text-white">{s.topics[0].topic}</b> đang yếu nhất. Ôn lại một lượt nhé.</> : 'Vào lớp bên dưới để làm bài.'}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <LinkButton to="/luyen-tap" look="marker">Tự luyện theo chuyên đề</LinkButton>
          <Link to="/cau-sai" className="inline-flex min-h-10 items-center rounded-xl bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">Ôn câu sai</Link>
          {!!s?.streak && <span className="flex items-center gap-1.5 px-1 text-sm font-semibold"><Flame className="size-5 fill-marker text-marker" />{s.streak} ngày liên tiếp</span>}
        </div>
      </Hero>
      {doing.length > 0 && <section className="mb-6"><h2 className="mb-3 text-lg font-bold">Đang làm dở</h2><ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{doing.map((t) => <TaskCard key={t.id} t={t} showClass />)}</ul></section>}
      <h2 className="mb-3 text-lg font-bold">Lớp của bạn</h2>
      <Load q={rooms} shape="cards">{(list) => !list.length ? <Empty title={u.grade ? `Chưa có lớp ${u.grade} nào` : 'Bạn chưa chọn khối lớp'}><LinkButton to="/tai-khoan">{u.grade ? 'Xem lại khối lớp' : 'Chọn khối lớp'}</LinkButton></Empty> : (
        <ul className={`grid gap-4 ${list.length > 1 ? 'md:grid-cols-2 xl:grid-cols-3' : ''}`}>
          {list.map((c) => {
            const todo = tasks.data?.filter((t) => t.class_id === c.id && !t.used && !isClosed(t) && !isSoon(t)).length
            return (
              <li key={c.id}><Link to={`/lop/${c.id}`} className="card-link flex h-full items-center gap-4 p-5">
                <span className={`grid size-16 shrink-0 place-items-center rounded-2xl text-xl font-extrabold ${roomLook[c.grade]}`}>{c.name}</span>
                <span className="min-w-0 flex-1">
                  <b className="block text-lg">Lớp {c.name}</b>
                  <span className="block text-sm text-soft">{c.teacher ? `Thầy cô: ${c.teacher}` : 'Chưa có giáo viên'}</span>
                  <span className="mt-1 block text-sm font-semibold">{c.exams ? `${c.exams} bài thi${todo ? ` · ${todo} bài chưa thi` : ''}` : 'Chưa có bài thi'}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-soft" />
              </Link></li>
            )
          })}
        </ul>
      )}</Load>
      {s && s.attempts > 0 && <div className="mt-6"><StatRow s={s} /></div>}
      {!!s?.topics.length && <Section title="Nên ôn thêm" className="mt-5"><RateBars items={s.topics.slice(0, 5).map((t) => ({ ...t, label: t.topic }))} /></Section>}
    </>
  )
}
export function StudentClass() {
  const { id } = useParams()
  const rooms = useRooms()
  const tasks = useTasks()
  const c = rooms.data?.find((x) => x.id === id)
  const f = useFilters()
  const cat = f.get('nhom'), find = f.get('tim')
  if (rooms.data && !c) return <Empty title="Không có lớp này"><LinkButton to="/">Về trang chủ</LinkButton></Empty>
  return (
    <>
      <Link to="/" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-soft hover:text-brand"><ArrowLeft className="size-4" />Trang chủ</Link>
      <PageTitle title={c ? `Lớp ${c.name}` : 'Lớp'} note={c?.teacher && `Thầy cô phụ trách: ${c.teacher}`} />
      <Load q={tasks} shape="cards">{(all) => {
        const rank = (t: Task) => (t.open_id ? 0 : isSoon(t) ? 2 : isClosed(t) ? 4 : t.used ? 3 : 1)
        const here = all.filter((t) => t.class_id === id)
        const groups = [['', 'Tất cả'], ...Object.entries(CATEGORIES), ['khac', 'Khác']].map(([k, label]) => ({ k, label, n: here.filter((t) => !k || (t.category ?? 'khac') === k).length })).filter((g) => g.n)
        const word = find.trim().toLowerCase()
        const list = here.filter((t) => (!cat || (t.category ?? 'khac') === cat) && t.title.toLowerCase().includes(word)).toSorted((a, b) => rank(a) - rank(b))
        return here.length ? (
          <>
            {here.length > 6 && (
              <div className="mb-5 flex flex-wrap items-center gap-3">
                {groups.length > 2 && <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="group" aria-label="Nhóm đề">{groups.map((g) => <button key={g.k} type="button" aria-pressed={cat === g.k} onClick={() => f.set('nhom', g.k)} className={`min-h-10 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition ${cat === g.k ? 'bg-brand text-white' : 'border border-line bg-white text-soft hover:border-brand hover:text-brand'}`}>{g.label} <span className="tabular-nums opacity-75">{g.n}</span></button>)}</div>}
                <input className="field sm:ml-auto sm:max-w-xs" type="search" aria-label="Tìm đề" placeholder="Tìm theo tên trường, sở, năm" value={find} onChange={(e) => f.set('tim', e.target.value)} />
              </div>
            )}
            {list.length ? <Paged items={list} size={12} unit="đề">{(part) => <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">{part.map((t) => <TaskCard key={t.id} t={t} />)}</ul>}</Paged> : <p className="text-sm text-soft">Không có đề nào khớp.</p>}
          </>
        )
          : <Empty title="Lớp chưa có bài thi nào"><span>Thầy cô giao bài là thấy ngay ở đây. Trong lúc chờ, bạn tự luyện theo chuyên đề nhé.</span><LinkButton to="/luyen-tap">Luyện tập</LinkButton></Empty>
      }}</Load>
    </>
  )
}

export function Practice() {
  const u = useUser()
  const nav = useNavigate()
  const [grade, setGrade] = useState(u.grade ?? 12)
  const [prompt, setPrompt] = useState('')
  const topics = useQuery({ queryKey: ['topics'], queryFn: () => api.get<Record<string, string[]>>('/topics'), staleTime: Infinity })
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<AiStatus>('/ai/status') })
  const start = useAction((b: object) => api.post<{ id: string }>('/student/practice', b), { done: (r) => nav(`/lam-bai/${r.id}`) })
  const { confirm } = useUi()
  const begin = useStart()
  const job = useAiJob((exam) => begin.mutate(`/student/practice/${exam}/start`))
  const stats = useStats()
  const left = ai.data ? Math.max(0, ai.data.generate.limit - ai.data.generate.used) : 0
  return (
    <>
      <PageTitle title="Luyện tập" note="Nộp xong là xem được lời giải và hỏi AI từng câu." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Chọn từ kho câu hỏi">
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget), m = f.get('minutes'); if (await confirm({ title: 'Bắt đầu luyện tập?', body: `${f.get('topic') || 'Tất cả chuyên đề'}, ${f.get('count')} câu. ${m ? `Đồng hồ ${m} phút chạy ngay khi vào làm.` : 'Không tính thời gian.'}`, action: 'Bắt đầu' })) start.mutate({ grade, topic: f.get('topic'), level: f.get('level'), count: Number(f.get('count')), duration_min: Number(f.get('minutes')) || null }) }}>
            <Field label="Khối lớp"><div className="grid grid-cols-3 gap-2">{[10, 11, 12].map((g) => <button key={g} type="button" aria-pressed={g === grade} onClick={() => setGrade(g)} className={`min-h-11 rounded-xl text-sm font-bold ${g === grade ? 'bg-brand text-white' : 'border border-line text-soft'}`}>Lớp {g}</button>)}</div></Field>
            <Field label="Chuyên đề"><select key={grade} className="field" name="topic"><option value="">Tất cả chuyên đề</option>{topics.data?.[grade]?.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Mức độ"><select className="field" name="level"><option value="">Tất cả</option>{Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Số câu"><select className="field" name="count" defaultValue="10">{[5, 10, 20, 30].map((n) => <option key={n}>{n}</option>)}</select></Field>
              <Field label="Thời gian"><select className="field" name="minutes"><option value="">Tự do</option>{[15, 45, 90].map((n) => <option key={n} value={n}>{n} phút</option>)}</select></Field>
            </div>
            <Button type="submit" busy={start.isPending} className="w-full">Bắt đầu luyện</Button>
          </form>
        </Section>
        {!ai.data?.enabled ? <Section title="Nên ôn thêm"><RateBars items={(stats.data?.topics ?? []).slice(0, 6).map((t) => ({ ...t, label: t.topic }))} none="Làm vài đề để biết chuyên đề nào cần ôn" /></Section> : (
          <Section title="Nhờ AI ra đề riêng cho bạn" action={<Badge tone="blue">Còn {left} đề hôm nay</Badge>}>
            {job.running || begin.isPending ? <AiProgress step={job.step} seconds={job.seconds} /> : (
              <form className="space-y-3" onSubmit={(e) => (e.preventDefault(), void job.start(prompt, grade))}>
                <Field label={`Bạn muốn luyện gì? (lớp ${grade}, tối đa 10 câu)`}><textarea className="field min-h-32" required minLength={5} maxLength={4000} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="8 câu về cực trị hàm bậc ba, từ dễ đến khó, có 2 câu thực tế" /></Field>
                <Button type="submit" disabled={!left} className="w-full"><Sparkles className="size-4" />Tạo đề</Button>
              </form>
            )}
          </Section>
        )}
      </div>
      <Section title={`Luyện nhanh 10 câu theo chuyên đề lớp ${grade}`} className="mt-5">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {topics.data?.[grade]?.map((t) => {
            const r = stats.data?.topics.find((x) => x.topic === t)
            return (
              <li key={t}><button type="button" disabled={start.isPending} className="card-link flex h-full w-full items-center gap-3 p-4 text-left" onClick={async () => { if (await confirm({ title: 'Bắt đầu luyện tập?', body: `${t}, 10 câu. Không tính thời gian.`, action: 'Bắt đầu' })) start.mutate({ grade, topic: t, level: '', count: 10, duration_min: null }) }}>
                <span className="min-w-0 flex-1"><b className="block text-sm">{t}</b>{r ? <span className="mt-2 flex items-center gap-2 text-xs text-soft"><span className="h-2 flex-1 overflow-hidden rounded bg-brand-wash"><span className="grow block h-full rounded-r bg-chart" style={{ width: `${r.rate * 100}%` }} /></span>đúng {pct(r.rate)}</span> : <span className="mt-1 block text-xs text-soft">Chưa luyện phần này</span>}</span>
                <ChevronRight className="size-5 shrink-0 text-soft" />
              </button></li>
            )
          })}
        </ul>
      </Section>
    </>
  )
}

interface Wrong { question_id: string; attempt_id: string; kind: Kind; grade: number; topic: string; level: Level; stem: string }
export function Mistakes() {
  const nav = useNavigate()
  const q = useQuery({ queryKey: ['mistakes'], queryFn: () => api.get<Wrong[]>('/student/mistakes') })
  const [topic, setTopic] = useState('')
  const retry = useAction((ids: string[]) => api.post<{ id: string }>('/student/mistakes', { question_ids: ids }), { done: (r) => nav(`/lam-bai/${r.id}`) })
  const topics = useMemo(() => [...new Set(q.data?.map((w) => w.topic))], [q.data])
  return (
    <Load q={q} shape="exam">{(all) => {
      const list = all.filter((w) => !topic || w.topic === topic)
      return (
        <>
          <PageTitle title="Câu sai" note="Làm lại đúng thì câu đó tự rời khỏi danh sách.">{!!list.length && <Button busy={retry.isPending} onClick={() => retry.mutate(list.slice(0, 20).map((w) => w.question_id))}><RotateCcw className="size-4" />Làm lại {Math.min(20, list.length)} câu</Button>}</PageTitle>
          {all.length ? (
            <>
              <select className="field mb-4 max-w-sm" aria-label="Lọc theo chuyên đề" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">Tất cả chuyên đề ({all.length})</option>{topics.map((t) => <option key={t}>{t}</option>)}</select>
              <ul className="grid gap-3 xl:grid-cols-2">
                {list.map((w) => (
                  <li key={w.question_id} className="card flex flex-col p-4 sm:p-5">
                    <div className="mb-2 flex flex-wrap gap-1.5"><Badge tone="blue">{w.topic}</Badge><Badge>{LEVELS[w.level]}</Badge><Badge>{KINDS[w.kind]}</Badge></div>
                    <MathText>{w.stem}</MathText>
                    <div className="mt-auto flex gap-2 pt-4"><LinkButton look="soft" to={`/bai-lam/${w.attempt_id}?cau=${w.question_id}`}>Xem lời giải</LinkButton><Button look="ghost" onClick={() => retry.mutate([w.question_id])}>Làm lại câu này</Button></div>
                  </li>
                ))}
              </ul>
            </>
          ) : <Empty title="Chưa có câu sai nào"><span>Các câu làm sai sẽ được gom về đây để ôn lại.</span><LinkButton to="/luyen-tap">Luyện tập</LinkButton></Empty>}
        </>
      )
    }}</Load>
  )
}

interface Past { id: string; exam_id: string; title: string; kind: string; class_practice: boolean; started_at: string; submitted_at: string | null; score: number | null }
export function Progress() {
  const stats = useStats()
  const past = useQuery({ queryKey: ['history'], queryFn: () => api.get<Past[]>('/student/history') })
  const begin = useStart()
  return (
    <>
      <PageTitle title="Tiến bộ" />
      <Load q={stats} shape="stats">{(s) => <StatsPanel s={s} />}</Load>
      <Section title="Lịch sử làm bài" className="mt-5">
        <Load q={past} shape="rows">{(list) => (
          <ul className="divide-y divide-line">
            {list.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-48"><p className="truncate font-semibold">{a.title}</p><p className="text-sm text-soft">{a.kind === 'practice' ? 'Tự luyện' : a.class_practice ? 'Luyện bài của lớp' : 'Thi có tính giờ'} · {when(a.submitted_at ?? a.started_at)}</p></div>
                {a.submitted_at ? <><b className="text-lg tabular-nums">{num(a.score)}</b>{a.kind === 'practice' && <Button look="ghost" onClick={() => begin.mutate(`/student/practice/${a.exam_id}/start`)}>Làm lại</Button>}<LinkButton look="outline" to={`/bai-lam/${a.id}`}>Xem lại</LinkButton></> : <LinkButton look="marker" to={`/lam-bai/${a.id}`}>Làm tiếp</LinkButton>}
              </li>
            ))}
            {!list.length && <li className="py-3 text-sm text-soft">Bạn chưa làm bài nào.</li>}
          </ul>
        )}</Load>
      </Section>
    </>
  )
}
const StatRow = ({ s }: { s: Stats }) => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5"><Stat icon={FileCheck} label="Bài đã nộp" value={s.attempts} /><Stat icon={Gauge} label="Điểm trung bình" value={num(s.average)} /><Stat icon={Trophy} label="Điểm cao nhất" value={num(s.best)} /><Stat icon={Timer} label="Thời gian làm bài" value={<span className="text-xl sm:text-2xl">{duration(s.seconds)}</span>} /></div>
)
export function StatsPanel({ s }: { s: Stats }) {
  return (
    <>
      <StatRow s={s} />
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Section title="Điểm các bài gần đây"><ScoreLine points={s.series} link={(id) => `/bai-lam/${id}`} /></Section>
        <Section title="Số bài làm mỗi tuần"><Weeks weeks={s.weeks} /></Section>
        <Section title="Phổ điểm của các bài đã làm"><Histogram scores={s.series.map((p) => p.score)} unit="bài" /></Section>
        <Section title="Kết quả theo dạng câu"><KindBars kinds={s.kinds} /></Section>
        <Section title="Tỉ lệ đúng theo mức độ"><RateBars items={s.levels.map((l) => ({ ...l, label: LEVELS[l.level] }))} /></Section>
        <Section title="Tỉ lệ đúng theo chuyên đề, yếu nhất trước"><RateBars items={s.topics.map((t) => ({ ...t, label: t.topic }))} /></Section>
      </div>
    </>
  )
}
