import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Clock, CloudCheck, CloudOff, Flag, LayoutGrid } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { QuestionView } from '../components/QuestionView'
import { Button, Load, Modal, useUi } from '../components/ui'
import { api, ApiError } from '../lib/api'
import { clock, KINDS, num, progress } from '../lib/format'
import type { Answer, Attempt } from '../lib/types'

export function TakeExam() {
  const { id } = useParams()
  // Chỉ tải một lần: từ đó câu trả lời trên màn hình là bản mới nhất.
  const q = useQuery({ queryKey: ['take', id], queryFn: async () => ({ ...(await api.get<Attempt>(`/attempts/${id}`)), loaded: Date.now() }), staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false })
  return <div className="min-h-dvh"><Load q={q} shape="take">{(a) => (a.submitted_at ? <Navigate to={`/bai-lam/${id}`} replace /> : <Player key={a.id} a={a} />)}</Load></div>
}

type State = Record<string, { response: Answer; flagged: boolean }>
function Player({ a }: { a: Attempt & { loaded: number } }) {
  const qs = a.questions!
  const nav = useNavigate()
  const qc = useQueryClient()
  const { toast, confirm } = useUi()
  const key = `bai-${a.id}`
  // Câu chưa kịp gửi khi mất mạng được giữ trong máy và gửi lại sau.
  const [pending0] = useState<State>(() => { try { return JSON.parse(localStorage.getItem(key) ?? '{}') } catch { return {} } })
  const [state, setState] = useState<State>(() => ({ ...Object.fromEntries(qs.map((q) => [q.id, { response: q.response ?? null, flagged: q.flagged }])), ...pending0 }))
  const dirty = useRef<State>(pending0)
  const [sync, setSync] = useState<'saved' | 'saving' | 'offline'>('saved')
  const [at, setAt] = useState(0)
  const [map, setMap] = useState(false)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now())
  const finished = useRef(false)
  const skew = Date.parse(a.server_now) - a.loaded
  const left = a.deadline_at ? (Date.parse(a.deadline_at) - (now + skew)) / 1000 : null
  const items = (s: State) => Object.entries(s).map(([question_id, v]) => ({ question_id, ...v }))

  const flush = useCallback(async (keepalive = false) => {
    const batch = dirty.current
    if (finished.current || !Object.keys(batch).length) return
    dirty.current = {}
    setSync('saving')
    try {
      await api.put(`/attempts/${a.id}`, { items: items(batch) }, { keepalive })
      if (Object.keys(dirty.current).length) localStorage.setItem(key, JSON.stringify(dirty.current))
      else localStorage.removeItem(key)
      setSync('saved')
    } catch (e) {
      dirty.current = { ...batch, ...dirty.current }
      setSync('offline')
      if (e instanceof ApiError && e.status === 409) { finished.current = true; localStorage.removeItem(key); nav(`/bai-lam/${a.id}`, { replace: true, state: { submitted: a.id } }) }
    }
  }, [a.id, key, nav])

  const submit = useCallback(async (auto: boolean) => {
    if (finished.current) return
    setBusy(true)
    try {
      await api.post(`/attempts/${a.id}/submit`, { items: items(dirty.current) })
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 409)) {
        setBusy(false)
        toast(auto ? 'Hết giờ nhưng chưa nộp được, đang thử lại' : (e as Error).message, true)
        return
      }
    }
    finished.current = true
    localStorage.removeItem(key)
    for (const k of ['tasks', 'stats', 'history', 'mistakes']) void qc.invalidateQueries({ queryKey: [k] })
    nav(`/bai-lam/${a.id}`, { replace: true, state: { submitted: a.id } })
  }, [a.id, key, nav, qc, toast])

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  useEffect(() => { const t = setInterval(() => void flush(), 3000); return () => clearInterval(t) }, [flush])
  const over = left !== null && left <= 0
  useEffect(() => {
    if (!over) return
    void submit(true)
    const t = setInterval(() => void submit(true), 5000)
    return () => clearInterval(t)
  }, [over, submit])
  useEffect(() => {
    const f = () => {
      if (document.visibilityState !== 'hidden') return
      void flush(true)
      if (a.assignment_id && !finished.current) api.post(`/attempts/${a.id}/leave`, {}, { keepalive: true }).catch(() => {})
    }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [a.id, a.assignment_id, flush])

  const q = qs[at], cur = state[q.id]
  const change = (p: Partial<State[string]>) => {
    const v = { ...cur, ...p }
    setState({ ...state, [q.id]: v })
    dirty.current = { ...dirty.current, [q.id]: v }
    localStorage.setItem(key, JSON.stringify(dirty.current))
  }
  const go = (i: number) => { setAt(Math.max(0, Math.min(qs.length - 1, i))); setMap(false); scrollTo(0, 0) }
  const count = (p: 'part' | 'full') => qs.filter((x) => progress(state[x.id].response) === p).length
  const done = count('full'), part = count('part')
  const finish = async () => {
    setMap(false)
    const blank = qs.length - done - part, half = qs.flatMap((x, i) => (progress(state[x.id].response) === 'part' ? [i + 1] : [])), flags = qs.filter((x) => state[x.id].flagged).length
    const body = [half.length > 0 && `Câu ${half.join(', ')} mới chọn một phần, còn ý chưa chọn.`, blank && `Còn ${blank} câu chưa trả lời.`, flags && `Có ${flags} câu bạn đánh dấu xem lại.`, 'Nộp rồi thì không sửa được nữa.'].filter(Boolean).join(' ')
    if (await confirm({ title: 'Nộp bài?', body, action: 'Nộp bài' })) void submit(false)
  }
  const board = (
    <>
      {(['mcq', 'tf', 'short'] as const).map((k) => {
        const part = qs.map((x, i) => ({ x, i })).filter(({ x }) => x.kind === k)
        return !!part.length && (
          <div key={k} className="mb-4">
            <p className="mb-2 text-sm font-semibold text-soft">{KINDS[k]}</p>
            <div className="grid grid-cols-6 gap-2 lg:grid-cols-5">
              {part.map(({ x, i }) => {
                const s = state[x.id], st = progress(s.response)
                return (
                  <button key={x.id} type="button" onClick={() => go(i)} aria-current={i === at} aria-label={`Câu ${i + 1}${{ full: ', đã trả lời', part: ', chưa chọn đủ ý', none: '' }[st]}${s.flagged ? ', đã đánh dấu' : ''}`}
                    className={`relative grid h-11 place-items-center rounded-lg text-sm font-bold ${{ full: 'bg-brand text-white', part: 'border-2 border-[#e0a800] bg-marker leading-none', none: 'border border-line bg-white text-soft' }[st]} ${i === at ? 'ring-3 ring-ink/70 ring-offset-1' : ''}`}>
                    <span>{i + 1}{st === 'part' && <span className="mt-0.5 block text-center text-[10px]">{(s.response as unknown[]).filter((v) => v !== null).length}/4</span>}</span>{s.flagged && <Flag className="absolute -top-1.5 -right-1.5 size-4 fill-pen text-pen" />}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
      <ul className="mb-4 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-soft">
        {[['bg-brand', 'Đã xong', done], ['border-2 border-[#e0a800] bg-marker', 'Chưa đủ ý', part], ['border border-line bg-white', 'Chưa làm', qs.length - done - part]].map(([c, t, n]) => <li key={t} className="flex items-center gap-1.5"><span className={`size-4 shrink-0 rounded ${c}`} />{t}: <b className="text-ink tabular-nums">{n}</b></li>)}
        <li className="flex items-center gap-1.5"><Flag className="size-4 shrink-0 fill-pen text-pen" />Đánh dấu: <b className="text-ink tabular-nums">{qs.filter((x) => state[x.id].flagged).length}</b></li>
      </ul>
    </>
  )
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-white">
        <div className="page flex items-center gap-3 py-2.5">
          <h1 className="min-w-0 flex-1 truncate font-bold">{a.title}</h1>
          <span className={`flex items-center gap-1 text-xs font-semibold ${sync === 'offline' ? 'text-pen' : 'text-soft'}`} role="status">
            {sync === 'offline' ? <><CloudOff className="size-4" />Chưa lưu được</> : <><CloudCheck className="size-4" /><span className="max-sm:sr-only">{sync === 'saving' ? 'Đang lưu' : 'Đã lưu'}</span></>}
          </span>
          {left === null && <span className="rounded-xl bg-good-wash px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-good">Không tính giờ</span>}
          {left !== null && <span role="timer" className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold tabular-nums ${left < 300 ? 'bg-pen-wash text-pen' : 'bg-brand-wash text-brand'}`}><Clock className="size-4" />{clock(left)}</span>}
          <Button busy={busy} onClick={finish} className="max-lg:hidden">Nộp bài</Button>
        </div>
        <div className="flex h-1 bg-brand-wash"><div className="h-full bg-brand transition-[width]" style={{ width: `${(done / qs.length) * 100}%` }} /><div className="h-full bg-marker transition-[width]" style={{ width: `${(part / qs.length) * 100}%` }} /></div>
      </header>
      <div className="page grid flex-1 gap-5 py-5 max-lg:pb-24 lg:grid-cols-[1fr_290px] 2xl:grid-cols-[1fr_340px]">
        <main className="card flex flex-col p-4 sm:p-7">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p><b className="text-lg">Câu {at + 1}</b> <span className="text-sm text-soft">/ {qs.length} · {KINDS[q.kind]} · {num(q.points)} điểm</span></p>
            <button type="button" aria-pressed={cur.flagged} onClick={() => change({ flagged: !cur.flagged })} className={`flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold ${cur.flagged ? 'bg-pen-wash text-pen' : 'text-soft hover:bg-pen-wash'}`}><Flag className="size-4" /><span className="whitespace-nowrap max-sm:sr-only">{cur.flagged ? 'Đã đánh dấu' : 'Đánh dấu'}</span></button>
          </div>
          <div className="mb-8"><QuestionView key={q.id} q={q} value={cur.response} onChange={over || busy ? undefined : (response) => change({ response })} /></div>
          <div className="mt-auto flex justify-between border-t border-line pt-5 max-lg:hidden">
            <Button look="outline" disabled={!at} onClick={() => go(at - 1)}><ChevronLeft className="size-4" />Câu trước</Button>
            <Button look="soft" disabled={at === qs.length - 1} onClick={() => go(at + 1)}>Câu sau<ChevronRight className="size-4" /></Button>
          </div>
        </main>
        <aside className="card p-4 max-lg:hidden"><div className="sticky top-20 max-h-[calc(100dvh-6rem)] overflow-y-auto p-1.5">{board}</div></aside>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-10 flex gap-2 border-t border-line bg-white px-4 pt-2.5 pb-[calc(.625rem+env(safe-area-inset-bottom))] lg:hidden">
        <Button look="outline" aria-label="Câu trước" disabled={!at} onClick={() => go(at - 1)}><ChevronLeft className="size-5" /></Button>
        <Button look="soft" className="flex-1" onClick={() => setMap(true)}><LayoutGrid className="size-4" />{done}/{qs.length} câu{part > 0 && <span className="rounded-md bg-marker px-1.5 text-xs text-ink">{part} chưa đủ</span>}</Button>
        {at === qs.length - 1 ? <Button busy={busy} onClick={finish}>Nộp bài</Button> : <Button look="outline" aria-label="Câu sau" onClick={() => go(at + 1)}><ChevronRight className="size-5" /></Button>}
      </div>
      {map && <Modal title="Danh sách câu" onClose={() => setMap(false)}>{board}<Button busy={busy} className="w-full" onClick={finish}>Nộp bài</Button></Modal>}
    </div>
  )
}
