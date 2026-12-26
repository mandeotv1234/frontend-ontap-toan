import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Bot, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { Columns, Outcome, RateBars } from '../components/charts'
import { useUser } from '../components/Layout'
import { MathText } from '../components/MathText'
import { QuestionView } from '../components/QuestionView'
import { SurveyAfterExam } from '../components/Survey'
import { Badge, Button, Empty, LinkButton, Load, PageTitle, Section } from '../components/ui'
import { api, ApiError, streamChat } from '../lib/api'
import { day, duration, KINDS, LEVELS, num, progress, when } from '../lib/format'
import type { AiStatus, Attempt, AttemptQuestion } from '../lib/types'

export function Review() {
  const { id } = useParams()
  const student = useUser().role === 'student'
  const nav = useNavigate()
  // Bài vừa nộp xong; đổi câu làm mất state của địa chỉ nên giữ lại từ đầu.
  const [fresh] = useState((useLocation().state as { submitted?: string } | null)?.submitted)
  const q = useQuery({ queryKey: ['review', id], queryFn: () => api.get<Attempt>(`${student ? '' : '/teacher'}/attempts/${id}`) })
  return (
    <Load q={q} shape="review">{(a) => (
      <>
        <button type="button" onClick={() => nav(-1)} className="no-print mb-3 flex items-center gap-1.5 text-sm font-semibold text-soft hover:text-brand"><ArrowLeft className="size-4" />Quay lại</button>
        <PageTitle title={a.title} note={<>{!student && <b className="text-ink">{a.student} · </b>}{a.submitted_at ? `Nộp lúc ${when(a.submitted_at)}` : 'Chưa nộp'}</>} />
        {!a.submitted_at ? <Empty title="Bài này chưa nộp"><LinkButton to={`/lam-bai/${a.id}`}>Làm tiếp</LinkButton></Empty> : (
          <>
            {student && fresh === a.id && <SurveyAfterExam attempt={a.id} />}
            <div className="grid gap-5 xl:grid-cols-2"><Score a={a} />{a.tries.length > 0 && <Tries a={a} />}</div>
            {a.reviewable ? <Questions a={a} student={student} /> : <div className="mt-5"><Empty title={a.show_answers === 'after_close' ? `Đáp án sẽ mở sau ${when(a.closes_at)}` : 'Thầy cô không mở đáp án cho bài này'} /></div>}
          </>
        )}
      </>
    )}</Load>
  )
}
function Score({ a }: { a: Attempt }) {
  const qs = a.questions ?? [], right = qs.filter((q) => q.correct).length, blank = qs.filter((q) => progress(q.response) === 'none').length, part = qs.filter((q) => !q.correct && q.earned).length
  return (
    <div className="card flex flex-wrap items-center gap-x-8 gap-y-4 p-5">
      {/* Điểm viết bút đỏ, khoanh tròn như trên bài kiểm tra giấy */}
      <div className="relative grid size-28 place-items-center text-pen">
        <svg viewBox="0 0 100 100" className="absolute inset-0" aria-hidden><path d="M52 6C22 5 6 27 7 52s22 43 46 41 41-21 40-45S74 9 44 10" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" /></svg>
        <span className="text-4xl font-extrabold tracking-tight" aria-label={`${num(a.score)} điểm`}>{num(a.score)}</span>
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-3">
        {[...(qs.length ? [['Đúng trọn vẹn', `${right}/${qs.length} câu`], ['Bỏ trống', `${blank} câu`]] : []), ['Thời gian', duration((Date.parse(a.submitted_at!) - Date.parse(a.started_at)) / 1000 | 0)], ...(a.tab_leaves && a.assignment_id ? [['Rời trang', `${a.tab_leaves} lần`]] : [])].map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="text-lg font-bold">{v}</dd></div>)}
      </dl>
      {qs.length > 0 && <div className="w-full"><Outcome n={[right, part, qs.length - right - part - blank, blank]} /></div>}
    </div>
  )
}
/** Mọi lần đã làm của cùng một đề, bấm cột nào mở bài lần đó. */
function Tries({ a }: { a: Attempt }) {
  const best = Math.max(...a.tries.map((t) => t.score))
  const now = a.tries.findIndex((t) => t.id === a.id)
  return (
    <Section title={`Các lần làm đề này (${a.tries.length})`}>
      {a.tries.length > 1 && <Columns small max={10} items={a.tries.map((t, i) => ({ key: t.id, value: t.score, text: num(t.score), label: `Lần ${i + 1}`, title: `Lần ${i + 1}, ${t.practice ? 'luyện' : 'thi'}, ${when(t.submitted_at)}: ${num(t.score)} điểm`, to: `/bai-lam/${t.id}`, on: i === now }))} />}
      <ul className="mt-3 max-h-44 divide-y divide-line overflow-y-auto">
        {a.tries.map((t, i) => (
          <li key={t.id}><Link to={`/bai-lam/${t.id}`} replace aria-current={i === now} className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm ${i === now ? 'bg-brand-wash' : 'hover:bg-paper'}`}>
            <b>Lần {i + 1}</b><Badge tone={t.practice ? 'gray' : 'blue'}>{t.practice ? 'Luyện' : 'Thi'}</Badge>{t.score === best && a.tries.length > 1 && <Badge tone="green">Cao nhất</Badge>}
            <span className="ml-auto text-soft max-sm:hidden">{when(t.submitted_at)}</span><span className="ml-auto text-soft sm:hidden">{day(t.submitted_at)}</span><b className="w-10 text-right tabular-nums">{num(t.score)}</b>
          </Link></li>
        )).reverse()}
      </ul>
    </Section>
  )
}
function group(qs: AttemptQuestion[], by: (q: AttemptQuestion) => string) {
  const m: Record<string, { label: string; total: number; got: number; max: number }> = {}
  for (const q of qs) {
    const g = (m[by(q)] ??= { label: by(q), total: 0, got: 0, max: 0 })
    g.total++
    g.got += q.earned!
    g.max += q.points
  }
  return Object.values(m).map((g) => ({ ...g, rate: g.got / g.max })).sort((x, y) => x.rate - y.rate)
}
const tone = (q: AttemptQuestion) => (q.correct ? 'bg-good text-white' : q.earned ? 'bg-marker' : 'bg-pen text-white')
function Questions({ a, student }: { a: Attempt; student: boolean }) {
  const qs = a.questions!
  const [params, setParams] = useSearchParams()
  const [chat, setChat] = useState(false)
  const at = Math.max(0, qs.findIndex((q) => q.id === params.get('cau')))
  const q = qs[at]
  const ai = useQuery({ queryKey: ['ai'], queryFn: () => api.get<AiStatus>('/ai/status'), enabled: student })
  const go = (i: number) => setParams({ cau: qs[i].id }, { replace: true, preventScrollReset: true })
  const hasAi = student && ai.data?.enabled
  return (
    <>
    <div className={`mt-5 grid items-start gap-5 ${hasAi ? 'lg:grid-cols-[1fr_380px] 2xl:grid-cols-[1fr_460px]' : ''}`}>
      <div className="min-w-0">
        <nav className="mb-4 flex gap-1.5 overflow-x-auto p-1" aria-label="Các câu">
          {qs.map((x, i) => <button key={x.id} type="button" onClick={() => go(i)} aria-current={i === at} aria-label={`Câu ${i + 1}, ${x.correct ? 'đúng' : x.earned ? 'đúng một phần' : 'sai'}`} className={`size-10 shrink-0 rounded-lg text-sm font-bold ${tone(x)} ${i === at ? 'ring-3 ring-brand/50' : ''}`}>{i + 1}</button>)}
        </nav>
        <article className="card p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center gap-1.5">
            <b className="mr-1 text-lg">Câu {at + 1}</b><Badge tone={q.correct ? 'green' : q.earned ? 'yellow' : 'red'}>{num(q.earned)}/{num(q.points)} điểm</Badge><Badge tone="blue">{q.topic}</Badge><Badge>{LEVELS[q.level!]}</Badge><Badge>{KINDS[q.kind]}</Badge>
          </div>
          <QuestionView q={q} value={q.response} answer={q.answer} />
          {q.solution && <section className="mt-6 rounded-xl bg-marker-wash p-4"><h3 className="mb-2 font-bold">Lời giải</h3><MathText>{q.solution}</MathText></section>}
          {hasAi && <Button className="mt-5 w-full lg:hidden" onClick={() => setChat(true)}><Bot className="size-4" />Hỏi AI về câu này</Button>}
          <div className="mt-5 flex justify-between"><Button look="outline" disabled={!at} onClick={() => go(at - 1)}>Câu trước</Button><Button look="soft" disabled={at === qs.length - 1} onClick={() => go(at + 1)}>Câu sau</Button></div>
        </article>
      </div>
      {hasAi && (
        <div className={chat ? 'fixed inset-0 z-30 bg-white lg:sticky lg:inset-auto lg:top-6 lg:z-auto lg:bg-transparent' : 'sticky top-6 max-lg:hidden'}>
          <Tutor key={q.id} attempt={a.id} question={q.id} next={qs[at + 1]?.id} number={at + 1} fallback={guess(q)} left={Math.max(0, ai.data!.chat.limit - ai.data!.chat.used)} onClose={() => setChat(false)} />
        </div>
      )}
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <Section title="Theo chuyên đề, yếu nhất trước"><RateBars unit="câu" items={group(qs, (x) => x.topic!)} /></Section>
      <Section title="Theo mức độ"><RateBars unit="câu" items={Object.entries(LEVELS).flatMap(([k, label]) => group(qs.filter((x) => x.level === k), () => label))} /></Section>
    </div>
    </>
  )
}

/** Gợi ý tạm khi AI chưa viết được gợi ý riêng cho câu này. */
function guess(q: AttemptQuestion): string[] {
  const topic = q.topic!.toLowerCase(), state = progress(q.response)
  if (q.correct) return ['Cho mình một câu nâng cao hơn từ câu này', 'Có cách nào giải nhanh hơn không?', 'Nếu đổi dữ kiện thì cách làm khác đi thế nào?', `Học tiếp gì sau phần ${topic}?`]
  if (state === 'none') return ['Câu này nên bắt đầu từ đâu?', 'Nhìn vào đâu để nhận ra dạng này?', 'Cần nhớ công thức nào cho câu này?', 'Cho mình một câu dễ hơn cùng dạng']
  if (q.kind === 'tf') {
    const mine = q.response as (boolean | null)[], bad = (q.answer as boolean[]).flatMap((x, i) => (x === mine[i] ? [] : ['abcd'[i]]))
    return [`Vì sao ý ${bad[0]} lại ${(q.answer as boolean[])['abcd'.indexOf(bad[0])] ? 'đúng' : 'sai'}?`, bad.length > 1 ? `Giải thích giúp mình các ý ${bad.join(', ')}` : `Chỉ mình từng bước xét ý ${bad[0]}`, 'Lỗi nào hay gặp ở câu này?', `Cho mình một ý tương tự ý ${bad[0]} để thử lại`]
  }
  return [q.kind === 'short' ? `Mình ra ${q.response as string}, sai ở bước nào?` : 'Vì sao phương án mình chọn không đúng?', 'Chỉ mình từng bước giải câu này', `Phần ${topic} mình cần ôn lại gì?`, 'Cho mình một câu tương tự để sửa lỗi này']
}

const firstAsk = (attempt: string, question: string) => ({ queryKey: ['starters', attempt, question], queryFn: () => api.get<string[]>(`/attempts/${attempt}/questions/${question}/suggestions`), staleTime: Infinity, retry: false })

interface Msg { id: number; role: 'user' | 'assistant'; content: string; suggestions: string[] }
function Tutor({ attempt, question, next, number, fallback, left, onClose }: { attempt: string; question: string; next?: string; number: number; fallback: string[]; left: number; onClose: () => void }) {
  const path = `/attempts/${attempt}/questions/${question}/chat`
  const qc = useQueryClient()
  const old = useQuery({ queryKey: ['chat', attempt, question], queryFn: () => api.get<Msg[]>(path) })
  const [text, setText] = useState('')
  const [live, setLive] = useState<{ ask: string; reply: string }>()
  const [error, setError] = useState<Error>()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }) }, [old.data, live])
  const send = async (ask: string) => {
    if (!ask.trim() || live) return
    setError(undefined)
    setText('')
    setLive({ ask, reply: '' })
    try {
      await streamChat(path, ask, (t) => setLive((l) => l && { ...l, reply: l.reply + t }))
      await qc.invalidateQueries({ queryKey: ['chat', attempt, question] })
    } catch (e) {
      setError(e as Error)
      setText(ask)
    }
    setLive(undefined)
    void qc.invalidateQueries({ queryKey: ['ai'] })
  }
  // Chưa hỏi gì thì gợi ý theo câu và câu trả lời; hỏi rồi thì theo gợi ý AI viết từ câu trả lời gần nhất.
  const first = useQuery({ ...firstAsk(attempt, question), enabled: old.data?.length === 0 })
  // AI viết lâu quá thì hiện gợi ý tạm và giữ nguyên, không đổi nút ngay dưới tay người bấm.
  const [late, setLate] = useState(false)
  const waiting = first.isFetching && !first.data
  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setLate(true), 8000)
    return () => clearTimeout(timer)
  }, [waiting])
  // Soạn sẵn gợi ý cho câu kế tiếp để chuyển câu là có ngay.
  useEffect(() => { if (next && first.data) void qc.prefetchQuery(firstAsk(attempt, next)) }, [qc, attempt, next, first.data])
  const starters = old.data?.length ? old.data.at(-1)!.suggestions : late || first.isError ? fallback : first.data
  // Đang thi dở bài khác thì máy chủ khóa AI, chỉ đường về bài đó.
  const locked = [error, first.error].find((e) => e instanceof ApiError && e.status === 423)
  const bubble = (m: Pick<Msg, 'role' | 'content'>, k: React.Key) => m.role === 'user'
    ? <div key={k} className="ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-sm whitespace-pre-wrap text-white">{m.content}</div>
    : <div key={k} className="max-w-full rounded-2xl rounded-bl-md bg-brand-wash px-3.5 py-2.5 text-sm">{m.content ? <MathText>{m.content}</MathText> : <span role="status" aria-label="Đang suy nghĩ" className="flex h-5 items-center gap-1.5">{[0, 150, 300].map((d) => <i key={d} className="size-2 animate-bounce rounded-full bg-brand/60" style={{ animationDelay: `${d}ms` }} />)}</span>}</div>
  return (
    <section aria-label="Hỏi AI" className="flex h-dvh flex-col lg:card lg:h-[min(680px,calc(100dvh-3rem))] lg:overflow-hidden">
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Bot className="size-5 text-brand" /><h2 className="flex-1 font-bold">Hỏi AI về câu {number}</h2><span className="text-xs text-soft">Còn {left} lượt</span>
        <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-10 place-items-center rounded-xl text-soft lg:hidden"><X className="size-5" /></button>
      </header>
      <div ref={box} className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {old.data?.length === 0 && !live && <p className="text-sm text-soft">AI đã biết đề, đáp án và câu trả lời của bạn. Chọn một gợi ý hoặc tự gõ câu hỏi.</p>}
        {old.isPending && <><div className="bone ml-auto h-9 w-1/2 rounded-2xl" /><div className="bone h-24 rounded-2xl" /></>}
        {old.data?.map((m) => bubble(m, m.id))}
        {live && <>{bubble({ role: 'user', content: live.ask }, 'ask')}{bubble({ role: 'assistant', content: live.reply }, 'reply')}</>}
        {!live && old.data && !starters && <div className="flex flex-wrap gap-2" role="status" aria-label="Đang soạn gợi ý">{['w-4/5', 'w-3/5', 'w-2/3', 'w-3/4'].map((w) => <div key={w} className={`bone h-9 rounded-xl ${w}`} />)}</div>}
        {!live && !locked && !!starters?.length && <div className="flex flex-wrap gap-2" role="group" aria-label="Gợi ý hỏi tiếp">{starters.map((s) => <button key={s} type="button" disabled={!left} onClick={() => void send(s)} className="rounded-xl border border-line px-3 py-2 text-left text-sm font-medium hover:border-brand hover:text-brand disabled:opacity-50">{s}</button>)}</div>}
      </div>
      <form className="border-t border-line p-3" onSubmit={(e) => (e.preventDefault(), void send(text))}>
        {locked ? <p role="alert" className="mb-2 rounded-xl bg-marker-wash px-3 py-2.5 text-sm">{locked.message} <Link to="/" className="font-semibold text-brand underline">Tới bài đang thi</Link></p> : error && <p role="alert" className="mb-2 text-sm font-medium text-pen">{error.message}</p>}
        <div className="flex items-end gap-2">
          <textarea className="field max-h-32 min-h-11 resize-none" rows={1} aria-label="Câu hỏi cho AI" placeholder={left ? 'Hỏi về câu này' : 'Hết lượt hỏi hôm nay'} disabled={!left} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text) } }} />
          <Button type="submit" aria-label="Gửi" disabled={!text.trim() || !!live || !left} className="h-11"><Send className="size-4" /></Button>
        </div>
        <p className="mt-1.5 text-xs text-soft">AI có thể nhầm. Khi thấy khác lời giải, hãy hỏi lại thầy cô.</p>
      </form>
    </section>
  )
}
