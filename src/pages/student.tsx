import { useQuery } from '@tanstack/react-query'
import { FileCheck, Flame, Gauge, RotateCcw, Sparkles, Timer, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AiProgress } from '../components/AiProgress'
import { RateBars, ScoreLine } from '../components/charts'
import { useUser } from '../components/Layout'
import { MathText } from '../components/MathText'
import { Badge, Button, Empty, Field, Hero, LinkButton, Load, PageTitle, Section, Stat, useAction } from '../components/ui'
import { api } from '../lib/api'
import { duration, KINDS, LEVELS, num, when } from '../lib/format'
import type { AiStatus, Kind, Level, Stats } from '../lib/types'
import { useAiJob } from '../lib/useAiJob'

interface Task { id: string; title: string; duration_min: number | null; class_name: string; teacher: string; opens_at: string; closes_at: string | null; max_attempts: number; questions: number; used: number; best: number | null; open_id: string | null; last_id: string | null }
const useStats = () => useQuery({ queryKey: ['stats'], queryFn: () => api.get<Stats>('/student/stats') })
const useStart = () => {
  const nav = useNavigate()
  return useAction((path: string) => api.post<{ id: string }>(path), { refresh: [['tasks']], done: (r) => nav(`/lam-bai/${r.id}`) })
}

function TaskCard({ t }: { t: Task }) {
  const start = useStart()
  const now = Date.now()
  const closed = !!t.closes_at && Date.parse(t.closes_at) <= now, soon = Date.parse(t.opens_at) > now, left = t.max_attempts - t.used
  const canStart = !closed && !soon && left > 0
  return (
    <li className="flex flex-col gap-4 rounded-xl border border-line p-4 transition hover:border-brand/40 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap gap-1.5">
          {t.open_id ? <Badge tone="yellow">Đang làm dở</Badge> : closed ? <Badge>Đã đóng</Badge> : soon ? <Badge tone="yellow">Mở lúc {when(t.opens_at)}</Badge> : t.used ? <Badge tone="green">Đã nộp</Badge> : <Badge tone="blue">Chưa làm</Badge>}
          {t.closes_at && !closed && <Badge>Hạn {when(t.closes_at)}</Badge>}
        </div>
        <h3 className="font-bold">{t.title}</h3>
        <p className="mt-0.5 text-sm text-soft">{t.class_name} · {t.teacher} · {t.questions} câu{t.duration_min ? ` · ${t.duration_min} phút` : ''}{t.max_attempts > 1 && left > 0 ? ` · còn ${Math.max(0, left)} lượt` : ''}</p>
      </div>
      <div className="flex items-center gap-3">
        {t.best !== null && <div className="mr-1 text-center"><div className="text-2xl leading-none font-extrabold">{num(t.best)}</div><div className="text-xs text-soft">điểm</div></div>}
        {t.last_id && <LinkButton to={`/bai-lam/${t.last_id}`} look="outline">Xem lại</LinkButton>}
        {t.open_id ? <LinkButton to={`/lam-bai/${t.open_id}`} look="marker">Làm tiếp</LinkButton> : canStart && <Button look={t.used ? 'soft' : 'primary'} busy={start.isPending} onClick={() => start.mutate(`/student/assignments/${t.id}/start`)}>{t.used ? 'Làm lại' : 'Bắt đầu làm'}</Button>}
      </div>
    </li>
  )
}
export function StudentHome() {
  const u = useUser()
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: () => api.get<Task[]>('/student/assignments') })
  const stats = useStats()
  const [code, setCode] = useState('')
  const join = useAction((c: string) => api.post<{ name: string }>('/student/classes', { code: c }), { refresh: [['tasks'], ['my-classes']], done: () => setCode(''), ok: 'Đã vào lớp' })
  const classes = useQuery({ queryKey: ['my-classes'], queryFn: () => api.get<{ id: string; name: string; teacher: string }[]>('/student/classes') })
  const s = stats.data
  return (
    <>
      <Hero title={`Chào ${u.name.split(' ').at(-1)}!`}>
        <p className="mt-2 text-white/85 sm:text-lg">{s?.topics[0] && s.topics[0].rate < 0.7 ? <>Phần <b className="text-white">{s.topics[0].topic}</b> đang yếu nhất. Ôn lại một lượt nhé.</> : 'Làm vài câu hôm nay để giữ nhịp nhé.'}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <LinkButton to="/luyen-tap" look="marker">Luyện tập ngay</LinkButton>
          <Link to="/cau-sai" className="inline-flex min-h-10 items-center rounded-xl bg-white/15 px-4 text-sm font-semibold hover:bg-white/25">Ôn câu sai</Link>
          {!!s?.streak && <span className="flex items-center gap-1.5 px-1 text-sm font-semibold"><Flame className="size-5 fill-marker text-marker" />{s.streak} ngày liên tiếp</span>}
        </div>
      </Hero>
      {s && s.attempts > 0 && <div className="mb-5"><StatRow s={s} /></div>}
      <div className="grid gap-5 lg:grid-cols-[1fr_320px] 2xl:grid-cols-[1fr_400px]">
        <Section title="Bài được giao">
          <Load q={tasks} shape="tasks">{(list) => {
            const rank = (t: Task) => (t.open_id ? 0 : t.closes_at && Date.parse(t.closes_at) <= Date.now() ? 3 : t.used ? 2 : 1)
            return list.length ? <ul className="grid gap-3">{list.toSorted((a, b) => rank(a) - rank(b)).map((t) => <TaskCard key={t.id} t={t} />)}</ul>
              : <Empty title="Chưa có bài nào được giao"><span>Nhập mã lớp thầy cô gửi, hoặc tự luyện tập ngay.</span><LinkButton to="/luyen-tap">Luyện tập</LinkButton></Empty>
          }}</Load>
        </Section>
        <div className="grid content-start gap-5">
          <Section title="Vào lớp">
            <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), join.mutate(code))}>
              <input className="field uppercase" aria-label="Mã lớp" placeholder="Mã lớp" required maxLength={10} value={code} onChange={(e) => setCode(e.target.value)} />
              <Button type="submit" busy={join.isPending}>Vào</Button>
            </form>
            {!!classes.data?.length && <ul className="mt-3 space-y-1 text-sm">{classes.data.map((c) => <li key={c.id}><b>{c.name}</b> <span className="text-soft">· {c.teacher}</span></li>)}</ul>}
          </Section>
          {!!s?.topics.length && <Section title="Nên ôn thêm"><RateBars items={s.topics.slice(0, 5).map((t) => ({ ...t, label: t.topic }))} /></Section>}
        </div>
      </div>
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
  const begin = useStart()
  const job = useAiJob((exam) => begin.mutate(`/student/practice/${exam}/start`))
  const stats = useStats()
  const left = ai.data ? Math.max(0, ai.data.generate.limit - ai.data.generate.used) : 0
  return (
    <>
      <PageTitle title="Luyện tập" note="Nộp xong là xem được lời giải và hỏi AI từng câu." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Chọn từ kho câu hỏi">
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); start.mutate({ grade, topic: f.get('topic'), level: f.get('level'), count: Number(f.get('count')), duration_min: Number(f.get('minutes')) || null }) }}>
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

interface Past { id: string; exam_id: string; title: string; kind: string; started_at: string; submitted_at: string | null; score: number | null }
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
                <div className="min-w-0 flex-1 basis-48"><p className="truncate font-semibold">{a.title}</p><p className="text-sm text-soft">{a.kind === 'practice' ? 'Tự luyện' : 'Bài được giao'} · {when(a.submitted_at ?? a.started_at)}</p></div>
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
        <Section title="Tỉ lệ đúng theo mức độ"><RateBars items={s.levels.map((l) => ({ ...l, label: LEVELS[l.level] }))} /></Section>
        <Section title="Tỉ lệ đúng theo chuyên đề, yếu nhất trước" className="lg:col-span-2"><RateBars items={s.topics.map((t) => ({ ...t, label: t.topic }))} /></Section>
      </div>
    </>
  )
}
