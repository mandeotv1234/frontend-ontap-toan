import { useQuery } from '@tanstack/react-query'
import { Activity, Check, FileCheck, Hourglass, Undo2, UserPlus, Users as People, X } from 'lucide-react'
import { useDeferredValue, useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { CheckedField } from '../components/CheckedField'
import { Columns } from '../components/charts'
import { Face } from '../components/Survey'
import { Select } from '../components/Select'
import { Avatar, Badge, Button, Empty, Field, LinkButton, Load, Modal, Paged, PageTitle, Section, Stat, useAction, useFilters, useUi } from '../components/ui'
import { api } from '../lib/api'
import { clock, day, num, pct, when } from '../lib/format'
import { DIFFICULTY, MOODS, WANTS } from '../lib/survey'
import type { Role } from '../lib/types'
import { checkEmail, checkName, checkPassword } from '../lib/validate'

const ROLES: Record<Role, string> = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Quản trị viên' }
function ago(s: string | null) {
  if (!s) return 'chưa ghi nhận'
  const m = Math.floor((Date.now() - Date.parse(s)) / 60000)
  return m < 1 ? 'vừa xong' : m < 60 ? `${m} phút trước` : m < 1440 ? `${Math.floor(m / 60)} giờ trước` : when(s)
}
const Online = () => <span className="inline-flex items-center gap-1.5 font-semibold text-good"><i className="size-2 rounded-full bg-good" />Đang trực tuyến</span>
/** Hàng nút lọc, giá trị nằm trên địa chỉ trang. */
function Pick({ name, label, options }: { name: string; label: string; options: Record<string, ReactNode> }) {
  const f = useFilters()
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {Object.entries(options).map(([k, text]) => <button key={k} type="button" aria-pressed={f.get(name) === k} onClick={() => f.set(name, k)} className={`min-h-10 rounded-xl px-3.5 text-sm font-semibold transition ${f.get(name) === k ? 'bg-brand text-white' : 'bg-white text-soft ring-1 ring-line ring-inset hover:text-brand'}`}>{text}</button>)}
    </div>
  )
}

interface Live { id: string; student: string; email: string; title: string; class_name: string | null; timed: boolean; started_at: string; deadline_at: string | null; active_at: string; tab_leaves: number; questions: number; answered: number }
interface Overview {
  students: number; teachers: number; pending: number; new_week: number; new_before: number; online: number; active_week: number; submitted: number; submitted_today: number; exams: number
  feedback_unread: number; feedback_rating: number | null; feedback_count: number; server_now: string
  live: Live[]; days: { day: string; signups: number; submitted: number }[]; newest: { id: string; name: string; email: string; grade: number | null; created_at: string }[]
  comments: { id: string; name: string; rating: number; comment: string; created_at: string }[]
}
export function AdminHome() {
  const q = useQuery({ queryKey: ['admin', 'overview'], queryFn: async () => { const o = await api.get<Overview>('/admin/overview'); return { ...o, skew: Date.parse(o.server_now) - Date.now() } }, refetchInterval: 30_000 })
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  return (
    <>
      <PageTitle title="Tổng quan hệ thống" note="Tự cập nhật mỗi 30 giây" />
      <Load q={q} shape="stats">{(o) => {
        const chart = (key: 'signups' | 'submitted', unit: string) => <Columns small latest items={o.days.map((d) => ({ key: d.day, value: d[key], text: d[key] ? String(d[key]) : '', label: day(d.day), title: `Ngày ${day(d.day)}: ${d[key]} ${unit}` }))} />
        return (
          <>
            {o.pending > 0 && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-marker-wash px-4 py-3 sm:px-5"><p className="flex items-center gap-2.5 font-semibold"><Hourglass className="size-5 shrink-0 text-[#7a5700]" />{o.pending} giáo viên đang chờ duyệt</p><LinkButton to="/nguoi-dung?loc=pending" look="marker">Xem và duyệt</LinkButton></div>}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat label="Học sinh mới, 7 ngày" value={o.new_week} note={`7 ngày trước đó: ${o.new_before}`} icon={UserPlus} />
              <Stat label="Đang trực tuyến" value={o.online} note={`${o.live.length} bài đang làm`} icon={Activity} />
              <Stat label="Bài nộp hôm nay" value={o.submitted_today} note={`Tổng cộng ${num(o.submitted)} bài`} icon={FileCheck} />
              <Stat label="Tổng học sinh" value={num(o.students)} note={`${o.active_week} em làm bài trong 7 ngày · ${o.teachers} giáo viên`} icon={People} />
            </div>
            <Section title={`Đang làm bài (${o.live.length})`} className="mt-5">
              {o.live.length ? (
                <ul className="divide-y divide-line">
                  {o.live.map((l) => {
                    const left = l.deadline_at ? (Date.parse(l.deadline_at) - now - o.skew) / 1000 : null
                    return (
                      <li key={l.id} className="grid items-center gap-x-6 gap-y-2 py-3 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.5fr)_minmax(0,1fr)_auto]">
                        <div className="flex min-w-0 items-center gap-3"><Avatar name={l.student} /><div className="min-w-0"><p className="truncate font-semibold">{l.student}</p><p className="truncate text-sm text-soft">{l.email}</p></div></div>
                        <div className="min-w-0"><p className="truncate font-medium" title={l.title}>{l.title}</p><p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-soft"><Badge tone={l.timed ? 'blue' : 'gray'}>{l.timed ? 'Thi' : 'Luyện'}</Badge>{l.class_name && `Lớp ${l.class_name} · `}Bắt đầu {when(l.started_at)}</p></div>
                        <div className="text-sm">
                          <p className="mb-1 flex justify-between gap-3 tabular-nums"><span>Đã trả lời <b>{l.answered}/{l.questions}</b></span>{l.tab_leaves > 0 && <span className="text-pen">Rời trang {l.tab_leaves} lần</span>}</p>
                          <div className="h-2 overflow-hidden rounded bg-brand-wash"><div className="h-full rounded-r bg-chart" style={{ width: pct(l.questions ? l.answered / l.questions : 0) }} /></div>
                        </div>
                        <p className="text-sm font-semibold whitespace-nowrap tabular-nums md:w-36 md:text-right">{left === null ? <span className="font-normal text-soft">Không tính giờ</span> : left > 0 ? <span className={left < 300 ? 'text-pen' : ''}>Còn {clock(left)}</span> : 'Hết giờ'}</p>
                      </li>
                    )
                  })}
                </ul>
              ) : <p className="py-4 text-sm text-soft">Lúc này không có học sinh nào đang làm bài.</p>}
            </Section>
            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <Section title="Học sinh mới theo ngày">{chart('signups', 'học sinh mới')}</Section>
              <Section title="Bài nộp theo ngày">{chart('submitted', 'bài nộp')}</Section>
              <Section title="Mới đăng ký" action={<Link to="/nguoi-dung?loc=new" className="text-sm font-semibold text-brand">Xem tất cả</Link>}>
                {o.newest.length ? <ul className="divide-y divide-line">{o.newest.map((u) => <li key={u.id} className="flex items-center gap-3 py-2.5"><Avatar name={u.name} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{u.name}</p><p className="truncate text-sm text-soft">{u.email}</p></div><p className="text-right text-sm text-soft">{u.grade && <span className="block font-medium text-ink">Lớp {u.grade}</span>}{ago(u.created_at)}</p></li>)}</ul> : <p className="text-sm text-soft">Chưa có học sinh nào.</p>}
              </Section>
              <Section title="Đánh giá của học sinh" action={<Link to="/danh-gia" className="text-sm font-semibold text-brand">Xem đánh giá</Link>}>
                {o.feedback_count ? <><div className="flex items-center gap-4"><Face rating={Math.max(1, Math.round(o.feedback_rating!))} className="size-12" /><div><p className="text-2xl font-extrabold">{num(o.feedback_rating)}<span className="text-base font-semibold text-soft"> / 5</span></p><p className="text-sm text-soft">{o.feedback_count} đánh giá, {o.feedback_unread} chưa xem</p></div></div><ul className="mt-4 divide-y divide-line border-t border-line">{o.comments.map((c) => <li key={c.id} className="flex gap-3 py-3"><Face rating={c.rating} /><div className="min-w-0"><p className="line-clamp-2 text-sm wrap-anywhere">{c.comment}</p><p className="mt-0.5 text-xs text-soft">{c.name} · {ago(c.created_at)}</p></div></li>)}</ul></> : <p className="text-sm text-soft">Chưa có đánh giá. Học sinh được hỏi sau khi nộp bài.</p>}
              </Section>
            </div>
          </>
        )
      }}</Load>
    </>
  )
}

interface Row { id: string; email: string; name: string; role: Role; grade: number | null; active: boolean; pending: boolean; created_at: string; last_seen_at: string | null; online: boolean; attempts: number; average: number | null; doing: string | null }
/** Duyệt giáo viên tự đăng ký, chọn luôn lớp phụ trách vì chưa có lớp thì chưa ra đề được. */
function Approve({ who, onClose }: { who: Row; onClose: () => void }) {
  const q = useQuery({ queryKey: ['admin', 'classes'], queryFn: () => api.get<Rooms>('/admin/classes') })
  const [picked, setPicked] = useState('')
  const { confirm, toast } = useUi()
  const send = useAction((b: { approve: boolean; class_id?: string }) => api.post(`/admin/users/${who.id}/decision`, b), { refresh: [['admin']], done: (_, b) => { toast(b.approve ? `Đã duyệt ${who.name}` : 'Đã từ chối yêu cầu'); onClose() } })
  const names = (ids: string[]) => q.data?.teachers.filter((t) => ids.includes(t.id)).map((t) => t.name).join(', ')
  const reject = async () => {
    if (await confirm({ title: 'Từ chối yêu cầu?', body: `Yêu cầu của ${who.name} (${who.email}) sẽ bị xóa. Người này vẫn đăng ký lại được.`, action: 'Từ chối', danger: true })) send.mutate({ approve: false })
  }
  return (
    <Modal title="Duyệt giáo viên" onClose={onClose}>
      <div className="flex items-center gap-3"><Avatar name={who.name} /><div className="min-w-0"><p className="font-semibold">{who.name}</p><p className="text-sm wrap-anywhere text-soft">{who.email}</p></div></div>
      <p className="mt-3 text-sm text-soft">Gửi lúc {when(who.created_at)}{who.grade && <>, xin dạy <b className="text-ink">khối {who.grade}</b></>}. Hãy chắc chắn đây đúng là thầy cô của trường, vì giáo viên xem được bài làm của học sinh trong lớp.</p>
      <Field label="Giao lớp phụ trách" className="mt-4"><Select value={picked} onChange={setPicked} options={[['', 'Để sau'], ...(q.data?.classes ?? []).map((c) => [c.id, `Lớp ${c.name}`, names(c.teacher_ids) || 'Chưa có giáo viên'] as const)]} /></Field>
      <p className="mt-2 text-sm text-soft">{picked ? 'Duyệt xong là vào dạy lớp này được ngay.' : 'Chưa có lớp thì đăng nhập được nhưng chưa ra đề được. Giao lớp sau ở mục Cài đặt.'}</p>
      <div className="mt-6 flex justify-end gap-2"><Button look="danger" disabled={send.isPending} onClick={reject}>Từ chối</Button><Button busy={send.isPending} onClick={() => send.mutate({ approve: true, class_id: picked || undefined })}>Duyệt</Button></div>
    </Modal>
  )
}
export function AdminUsers() {
  const f = useFilters()
  const [text, setText] = useState(f.get('tim'))
  const [edit, setEdit] = useState<Row | 'new'>()
  const [review, setReview] = useState<Row>()
  const path = '/admin/users?' + new URLSearchParams({ q: useDeferredValue(text), role: f.get('vai'), show: f.get('loc'), page: f.get('trang') || '1' })
  const users = useQuery({ queryKey: ['admin', 'users', path], queryFn: () => api.get<{ total: number; items: Row[] }>(path), placeholderData: (p) => p, refetchInterval: 60_000 })
  const save = useAction((b: Record<string, unknown>) => (edit === 'new' ? api.post('/admin/users', b) : api.put(`/admin/users/${(edit as Row).id}`, b)), { refresh: [['admin']], ok: 'Đã lưu tài khoản', done: () => setEdit(undefined) })
  return (
    <>
      <PageTitle title="Người dùng"><Button onClick={() => setEdit('new')}><UserPlus className="size-4" />Thêm tài khoản</Button></PageTitle>
      <div className="mb-4 grid gap-3 lg:grid-cols-[1fr_auto]">
        <input className="field" type="search" aria-label="Tìm tài khoản" placeholder="Tìm theo tên hoặc email" value={text} onChange={(e) => { setText(e.target.value); f.set('tim', e.target.value) }} />
        <Select className="w-full lg:w-48" aria-label="Vai trò" value={f.get('vai')} onChange={(v) => f.set('vai', v)} options={[['', 'Mọi vai trò'], ...Object.entries(ROLES)]} />
      </div>
      <div className="mb-4"><Pick name="loc" label="Lọc tài khoản" options={{ '': 'Tất cả', pending: 'Chờ duyệt', online: 'Đang trực tuyến', doing: 'Đang làm bài', new: 'Mới trong 7 ngày', locked: 'Đã khóa' }} /></div>
      <Load q={users} shape="rows">{(d) => d.items.length ? (
        <Paged items={d.items} total={d.total} size={10} always unit="tài khoản">{(list) => (
          <ul className="card divide-y divide-line px-4 sm:px-5">
            {list.map((r) => (
              <li key={r.id} className="grid items-center gap-x-6 gap-y-2 py-3.5 max-md:grid-cols-[1fr_auto] md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1.3fr)_auto]">
                <div className="flex min-w-0 items-center gap-3"><Avatar name={r.name} /><div className="min-w-0"><p className="truncate font-semibold">{r.name}</p><p className="truncate text-sm text-soft">{r.email}</p></div></div>
                <div className="flex flex-wrap items-center gap-1.5 max-md:order-3 max-md:col-span-2"><Badge tone={r.role === 'student' ? 'gray' : 'blue'}>{ROLES[r.role]}{r.grade ? ` lớp ${r.grade}` : ''}</Badge>{r.pending && <Badge tone="yellow">Chờ duyệt</Badge>}{!r.active && <Badge tone="red">Đã khóa</Badge>}{r.role === 'student' && <span className="text-sm text-soft">{r.attempts ? `${r.attempts} bài, điểm TB ${num(r.average)}` : 'Chưa nộp bài'}</span>}</div>
                <div className="min-w-0 text-sm text-soft max-md:order-4 max-md:col-span-2">
                  {r.doing ? <p className="truncate font-semibold text-brand" title={r.doing}>Đang làm: {r.doing}</p> : !r.pending && <p>{r.online ? <Online /> : `Hoạt động: ${ago(r.last_seen_at)}`}</p>}
                  <p>{r.pending ? 'Gửi yêu cầu' : 'Tham gia'} {when(r.created_at)}</p>
                </div>
                {r.pending ? <Button aria-label={`Duyệt ${r.name}`} onClick={() => setReview(r)}>Duyệt</Button> : <Button look="outline" aria-label={`Sửa ${r.name}`} onClick={() => setEdit(r)}>Sửa</Button>}
              </li>
            ))}
          </ul>
        )}</Paged>
      ) : <Empty title={d.total ? 'Trang này không còn tài khoản nào' : 'Không có tài khoản nào khớp'}>{d.total > 0 && <Button look="soft" onClick={() => f.set('trang', '')}>Về trang đầu</Button>}</Empty>}</Load>
      {review && <Approve who={review} onClose={() => setReview(undefined)} />}
      {edit && (
        <Modal title={edit === 'new' ? 'Thêm tài khoản' : edit.name} onClose={() => setEdit(undefined)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const b = Object.fromEntries(new FormData(e.currentTarget)); save.mutate({ ...b, active: b.active === 'on', password: b.password || null }) }}>
            {edit === 'new' && <><CheckedField label="Họ và tên" name="name" check={checkName} /><CheckedField label="Email" name="email" type="text" inputMode="email" autoCapitalize="none" spellCheck={false} check={checkEmail} /></>}
            <Field label="Vai trò"><Select name="role" defaultValue={edit === 'new' ? 'teacher' : edit.role} options={Object.entries(ROLES)} /></Field>
            <CheckedField label={edit === 'new' ? 'Mật khẩu ban đầu' : 'Đặt lại mật khẩu'} name="password" type="text" autoComplete="off" check={(v) => ((v || edit === 'new') && checkPassword(v) ? 'Cần 8 đến 64 ký tự, có chữ hoa, chữ thường, chữ số và ký tự đặc biệt, không dấu' : '')} below={<p className="mt-1 text-xs text-soft">{edit === 'new' ? 'Gửi mật khẩu này cho người dùng, họ tự đổi sau.' : 'Để trống nếu không đổi.'}</p>} />
            {edit !== 'new' && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="active" defaultChecked={edit.active} className="size-5 accent-brand" />Cho phép đăng nhập</label>}
            <Button type="submit" busy={save.isPending} className="w-full">Lưu</Button>
          </form>
        </Modal>
      )}
    </>
  )
}

interface Item { id: string; rating: number; ease: number | null; helpful: number | null; ai: number | null; difficulty: string | null; wants: string[]; comment: string; created_at: string; read_at: string | null; name: string; email: string; grade: number | null; exam: string | null }
interface Feedback { count: number; unread: number; low: number; comments: number; rating: number | null; ease: number | null; ease_n: number; helpful: number | null; helpful_n: number; ai: number | null; ai_n: number; spread: number[]; wants: { key: string; n: number }[]; difficulty: Record<string, number>; total: number; items: Item[] }
const Counts = ({ items, none }: { items: { label: string; n: number }[]; none: string }) => {
  const top = Math.max(1, ...items.map((i) => i.n))
  return items.some((i) => i.n) ? (
    <ul className="space-y-3">{items.map((i) => <li key={i.label}><p className="mb-1 flex justify-between gap-3 text-sm"><span>{i.label}</span><b className="tabular-nums">{i.n}</b></p><div className="h-2.5 overflow-hidden rounded bg-brand-wash"><div className="grow h-full rounded-r bg-chart" style={{ width: pct(i.n / top) }} /></div></li>)}</ul>
  ) : <p className="text-sm text-soft">{none}</p>
}
export function AdminFeedback() {
  const f = useFilters()
  const path = '/admin/feedback?' + new URLSearchParams({ days: f.get('ky') || '0', show: f.get('loc'), page: f.get('trang') || '1' })
  const q = useQuery({ queryKey: ['admin', 'feedback', path], queryFn: () => api.get<Feedback>(path), placeholderData: (p) => p })
  const mark = useAction((v: { id: string; read: boolean }) => api.put(`/admin/feedback/${v.id}`, { read: v.read }), { refresh: [['admin']] })
  return (
    <>
      <PageTitle title="Đánh giá của học sinh"><Pick name="ky" label="Khoảng thời gian" options={{ '': 'Tất cả', 30: '30 ngày', 7: '7 ngày' }} /></PageTitle>
      <Load q={q} shape="stats">{(d) => !d.count ? <Empty title="Chưa có đánh giá nào">Học sinh được hỏi sau khi nộp bài, và có thể bấm Góp ý trong menu bất cứ lúc nào.</Empty> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Đánh giá chung" value={<>{num(d.rating)}<span className="text-base text-soft"> / 5</span></>} note={`${d.count} lượt đánh giá`} />
            {([['Dễ dùng', d.ease, d.ease_n], ['Giúp học tốt hơn', d.helpful, d.helpful_n], ['AI dễ hiểu', d.ai, d.ai_n]] as const).map(([label, v, n]) => <Stat key={label} label={label} value={v === null ? '–' : <>{num(v)}<span className="text-base text-soft"> / 5</span></>} note={n ? `${n} lượt trả lời` : 'Chưa ai trả lời'} />)}
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <Section title="Mức hài lòng"><Columns small items={d.spread.map((n, i) => ({ key: String(i), value: n, text: String(n), label: MOODS[i], title: `${MOODS[i]}: ${n} lượt` }))} /></Section>
            <Section title="Tính năng được mong nhất"><Counts none="Chưa ai chọn tính năng nào." items={d.wants.map((w) => ({ label: WANTS[w.key] ?? w.key, n: w.n }))} /></Section>
            <Section title="Độ khó của đề"><Counts none="Chưa ai đánh giá độ khó." items={Object.entries(DIFFICULTY).map(([k, label]) => ({ label, n: d.difficulty[k] }))} /></Section>
          </div>
          <div className="mt-6 mb-4"><Pick name="loc" label="Lọc đánh giá" options={{ '': `Tất cả (${d.count})`, unread: `Chưa xem (${d.unread})`, low: `Chưa hài lòng (${d.low})`, comment: `Có lời góp ý (${d.comments})` }} /></div>
          {d.items.length ? (
            <Paged items={d.items} total={d.total} size={10} always unit="đánh giá">{(list) => (
              <ul className="grid gap-3">
                {list.map((x) => (
                  <li key={x.id} className="card p-4 sm:p-5">
                    <div className="flex items-start gap-3">
                      <Face rating={x.rating} className="mt-0.5 size-9" />
                      <div className="min-w-0 flex-1">
                        <p><b>{MOODS[x.rating - 1]}</b> <span className="text-sm text-soft">· {x.name}{x.grade ? `, lớp ${x.grade}` : ''} · {when(x.created_at)}</span></p>
                        {x.exam && <p className="truncate text-sm text-soft" title={x.exam}>Sau bài: {x.exam}{x.difficulty && <> · <span className="font-semibold text-ink">{DIFFICULTY[x.difficulty]}</span></>}</p>}
                      </div>
                      <Button look={x.read_at ? 'ghost' : 'soft'} disabled={mark.isPending} onClick={() => mark.mutate({ id: x.id, read: !x.read_at })}>{x.read_at ? <><Undo2 className="size-4" /><span className="max-sm:sr-only">Đánh dấu chưa xem</span></> : <><Check className="size-4" /><span className="max-sm:sr-only">Đánh dấu đã xem</span></>}</Button>
                    </div>
                    {x.comment && <p className="mt-3 rounded-xl bg-paper px-4 py-3 whitespace-pre-wrap wrap-anywhere">{x.comment}</p>}
                    {(x.wants.length > 0 || x.ease || x.helpful || x.ai) && (
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-soft">
                        {([['Dễ dùng', x.ease], ['Giúp học tốt', x.helpful], ['AI dễ hiểu', x.ai]] as const).map(([k, v]) => v && <span key={k}>{k} <b className="text-ink">{v}/5</b></span>)}
                        {x.wants.map((w) => <Badge key={w} tone="blue">{WANTS[w] ?? w}</Badge>)}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}</Paged>
          ) : <Empty title="Không có đánh giá nào khớp" />}
        </>
      )}</Load>
    </>
  )
}

interface Settings { limits: Record<string, number>; usage: { kind: string; calls: number; input_tokens: number; output_tokens: number }[] }
const LIMITS = [['student_chat_daily', 'Lượt hỏi AI mỗi học sinh'], ['student_gen_daily', 'Đề AI mỗi học sinh'], ['teacher_gen_daily', 'Đề AI mỗi giáo viên']] as const
interface Rooms { classes: { id: string; name: string; grade: number; teacher_ids: string[] }[]; teachers: { id: string; name: string; email: string }[] }
function ClassTeachers() {
  const q = useQuery({ queryKey: ['admin', 'classes'], queryFn: () => api.get<Rooms>('/admin/classes') })
  const { confirm } = useUi()
  const save = useAction((v: { id: string; teacher_ids: string[] }) => api.put(`/admin/classes/${v.id}`, { teacher_ids: v.teacher_ids }), { refresh: [['admin', 'classes'], ['me'], ['classes'], ['class'], ['home']], ok: 'Đã cập nhật giáo viên của lớp' })
  return (
    <Section title="Lớp và giáo viên phụ trách">
      <Load q={q} shape="rows">{(r) => {
        const roomOf = (t: string) => r.classes.find((c) => c.teacher_ids.includes(t))
        const add = async (c: Rooms['classes'][number], id: string) => {
          const t = r.teachers.find((x) => x.id === id), from = roomOf(id)
          if (!t) return
          if (from && !await confirm({ title: `Chuyển ${t.name} sang lớp ${c.name}?`, body: `${t.name} đang phụ trách lớp ${from.name}. Mỗi giáo viên chỉ phụ trách một lớp nên sẽ rời lớp ${from.name}.`, action: 'Chuyển lớp' })) return
          save.mutate({ id: c.id, teacher_ids: [...c.teacher_ids, id] })
        }
        return (
          <div className="grid gap-4 lg:grid-cols-3">
            {r.classes.map((c) => (
              <div key={c.id} role="group" aria-label={`Lớp ${c.name}`} className="flex flex-col rounded-2xl border border-line p-4">
                <div className="flex items-center justify-between gap-2"><h3 className="font-bold">Lớp {c.name}</h3><Badge tone={c.teacher_ids.length ? 'blue' : 'gray'}>{c.teacher_ids.length ? `${c.teacher_ids.length} giáo viên` : 'Chưa có giáo viên'}</Badge></div>
                <ul className="mt-2 mb-3 flex-1 divide-y divide-line">
                  {c.teacher_ids.map((id) => {
                    const t = r.teachers.find((x) => x.id === id)
                    return t && (
                      <li key={id} className="flex items-center gap-3 py-2.5">
                        <Avatar name={t.name} />
                        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{t.name}</p><p className="truncate text-xs text-soft">{t.email}</p></div>
                        <button type="button" disabled={save.isPending} aria-label={`Bỏ ${t.name} khỏi lớp ${c.name}`} onClick={() => save.mutate({ id: c.id, teacher_ids: c.teacher_ids.filter((x) => x !== id) })} className="grid size-10 shrink-0 place-items-center rounded-xl text-soft transition hover:bg-paper hover:text-pen disabled:opacity-50"><X className="size-4" /></button>
                      </li>
                    )
                  })}
                </ul>
                <Select aria-label={`Thêm giáo viên cho lớp ${c.name}`} disabled={save.isPending} value="" onChange={(v) => void add(c, v)} options={[['', 'Thêm giáo viên'], ...r.teachers.filter((t) => !c.teacher_ids.includes(t.id)).map((t) => [t.id, t.name, roomOf(t.id) ? `${t.email} · đang dạy ${roomOf(t.id)!.name}` : t.email] as const)]} />
              </div>
            ))}
          </div>
        )
      }}</Load>
      <p className="mt-3 text-xs text-soft">Một lớp có thể có nhiều giáo viên, cùng xem học sinh, kết quả và cùng giao bài. Mỗi giáo viên phụ trách một lớp và chỉ tạo được đề cho khối của lớp đó.</p>
    </Section>
  )
}
export function AdminSettings() {
  const q = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => api.get<Settings>('/admin/settings') })
  const { toast } = useUi()
  const limits = useAction((b: object) => api.put('/admin/settings', b), { refresh: [['admin'], ['ai']], ok: 'Đã lưu hạn mức' })
  const mail = useAction(() => api.post<{ to: string }>('/admin/mail-test'), { done: (r) => toast(`Đã gửi thư thử tới ${r.to}`) })
  return (
    <>
      <PageTitle title="Cài đặt" />
      {/* Thanh dưới trên điện thoại không đủ chỗ cho hai mục này */}
      <div className="mb-5 flex gap-2 lg:hidden"><LinkButton to="/lop" look="outline">Lớp học</LinkButton><LinkButton to="/ngan-hang" look="outline">Ngân hàng câu hỏi</LinkButton></div>
      <ClassTeachers />
      <div className="mt-5"><Load q={q} shape="rows">{(o) => (
        <div className="grid gap-5 md:grid-cols-2">
          <Section title="Hạn mức AI mỗi ngày">
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); limits.mutate(Object.fromEntries(LIMITS.map(([k]) => [k, Number(f.get(k))]))) }}>
              {LIMITS.map(([k, label]) => <label key={k} className="flex items-center justify-between gap-3 text-sm">{label}<input className="field max-w-24 text-right" type="number" name={k} min={0} max={1000} required defaultValue={o.limits[k]} /></label>)}
              <Button type="submit" busy={limits.isPending}>Lưu hạn mức</Button>
            </form>
          </Section>
          <Section title="AI đã dùng trong 30 ngày">
            {o.usage.length ? (
              <table className="w-full text-sm"><thead><tr className="text-left text-soft"><th className="pb-2 font-medium">Việc</th><th className="pb-2 text-right font-medium">Lượt</th><th className="pb-2 text-right font-medium">Token vào</th><th className="pb-2 text-right font-medium">Token ra</th></tr></thead>
                <tbody>{o.usage.map((r) => <tr key={r.kind} className="border-t border-line tabular-nums"><td className="py-2">{{ generate: 'Tạo đề', question: 'Soạn câu', chat: 'Giải thích', starters: 'Gợi ý hỏi' }[r.kind] ?? r.kind}</td><td className="text-right">{r.calls ? num(r.calls) : '–'}</td><td className="text-right">{num(r.input_tokens)}</td><td className="text-right">{num(r.output_tokens)}</td></tr>)}</tbody></table>
            ) : <p className="text-sm text-soft">Chưa có lượt dùng AI nào.</p>}
          </Section>
        </div>
      )}</Load></div>
      <Section title="Email thông báo" className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="max-w-2xl text-sm text-soft">Quản trị viên nhận thư khi có người đăng ký. Học sinh nhận thư khi chuỗi từ 2 ngày bị ngắt, mỗi chuỗi một lần.</p>
          <Button look="outline" busy={mail.isPending} onClick={() => mail.mutate()}>Gửi thư thử</Button>
        </div>
      </Section>
    </>
  )
}
