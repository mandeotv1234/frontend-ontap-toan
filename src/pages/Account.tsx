import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus } from 'lucide-react'
import { useDeferredValue, useState, type FormEvent } from 'react'
import { CheckedField, NewPassword } from '../components/CheckedField'
import { useUser } from '../components/Layout'
import { Badge, Button, Field, Load, Modal, PageTitle, Section, Stat, useAction } from '../components/ui'
import { api } from '../lib/api'
import { num, when } from '../lib/format'
import type { Role } from '../lib/types'
import { checkEmail, checkName, checkPassword } from '../lib/validate'

export function Account() {
  const u = useUser()
  const qc = useQueryClient()
  const profile = useAction((b: object) => api.put('/me', b), { refresh: [['me']], ok: 'Đã lưu hồ sơ' })
  const pass = useAction((b: object) => api.put('/me/password', b), { ok: 'Đã đổi mật khẩu, các thiết bị khác đã đăng xuất' })
  const [round, setRound] = useState(0)
  const data = (e: FormEvent<HTMLFormElement>) => (e.preventDefault(), Object.fromEntries(new FormData(e.currentTarget)))
  return (
    <>
      <PageTitle title="Tài khoản" note={u.email} />
      <div className="fill grid gap-5 md:grid-cols-2">
        <Section title="Hồ sơ">
          <form className="space-y-4" onSubmit={(e) => { const f = data(e); profile.mutate({ name: f.name, grade: f.grade ? Number(f.grade) : null }, { onSuccess: () => void qc.invalidateQueries({ queryKey: ['me'] }) }) }}>
            <CheckedField label="Họ và tên" name="name" initial={u.name} check={checkName} />
            {u.role === 'student' && <Field label="Khối lớp"><select className="field" name="grade" defaultValue={u.grade ?? 12}><option value="10">Lớp 10</option><option value="11">Lớp 11</option><option value="12">Lớp 12</option></select></Field>}
            <Button type="submit" busy={profile.isPending}>Lưu hồ sơ</Button>
          </form>
        </Section>
        <Section title="Đổi mật khẩu">
          <form key={round} className="space-y-4" onSubmit={(e) => pass.mutate(data(e), { onSuccess: () => setRound(round + 1) })}>
            <CheckedField label="Mật khẩu hiện tại" name="current" type="password" autoComplete="current-password" check={(v) => (v ? '' : 'Hãy nhập mật khẩu hiện tại')} />
            <NewPassword name="next" label="Mật khẩu mới" />
            <Button type="submit" busy={pass.isPending}>Đổi mật khẩu</Button>
          </form>
        </Section>
      </div>
    </>
  )
}

interface Row { id: string; email: string; name: string; role: Role; grade: number | null; active: boolean; created_at: string }
interface Overview { students: number; teachers: number; exams: number; attempts: number; settings: Record<string, number>; usage: { kind: string; calls: number; input_tokens: number; output_tokens: number }[] }
const ROLES: Record<Role, string> = { student: 'Học sinh', teacher: 'Giáo viên', admin: 'Quản trị viên' }
const LIMITS = [['student_chat_daily', 'Lượt hỏi AI mỗi học sinh'], ['student_gen_daily', 'Đề AI mỗi học sinh'], ['teacher_gen_daily', 'Đề AI mỗi giáo viên']] as const

interface Rooms { classes: { id: string; name: string; grade: number; teacher_id: string | null }[]; teachers: { id: string; name: string; email: string }[] }
function ClassTeachers() {
  const q = useQuery({ queryKey: ['admin', 'classes'], queryFn: () => api.get<Rooms>('/admin/classes') })
  const save = useAction((v: { id: string; teacher_id: string | null }) => api.put(`/admin/classes/${v.id}`, { teacher_id: v.teacher_id }), { refresh: [['admin', 'classes'], ['me'], ['classes'], ['home']], ok: 'Đã đổi giáo viên của lớp' })
  return (
    <Section title="Lớp và giáo viên phụ trách" className="mt-5">
      <Load q={q} shape="rows">{(r) => (
        <div className="grid gap-4 md:grid-cols-3">
          {r.classes.map((c) => <Field key={c.id} label={`Lớp ${c.name}`}><select className="field" disabled={save.isPending} value={c.teacher_id ?? ''} onChange={(e) => save.mutate({ id: c.id, teacher_id: e.target.value || null })}><option value="">Chưa có giáo viên</option>{r.teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.email})</option>)}</select></Field>)}
        </div>
      )}</Load>
      <p className="mt-3 text-xs text-soft">Mỗi giáo viên phụ trách một lớp và chỉ tạo được đề cho khối của lớp đó. Chọn người đang dạy lớp khác thì hai lớp đổi giáo viên cho nhau.</p>
    </Section>
  )
}
export function Admin() {
  const [text, setText] = useState('')
  const q = useDeferredValue(text)
  const [edit, setEdit] = useState<Row | 'new'>()
  const over = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => api.get<Overview>('/admin/overview') })
  const users = useQuery({ queryKey: ['admin', 'users', q], queryFn: () => api.get<Row[]>('/admin/users?q=' + encodeURIComponent(q)), placeholderData: (p) => p })
  const limits = useAction((b: object) => api.put('/admin/settings', b), { refresh: [['admin'], ['ai']], ok: 'Đã lưu hạn mức' })
  const save = useAction((b: Record<string, unknown>) => (edit === 'new' ? api.post('/admin/users', b) : api.put(`/admin/users/${(edit as Row).id}`, b)), { refresh: [['admin']], ok: 'Đã lưu tài khoản', done: () => setEdit(undefined) })
  return (
    <>
      <PageTitle title="Quản trị"><Button onClick={() => setEdit('new')}><UserPlus className="size-4" />Thêm tài khoản</Button></PageTitle>
      <Load q={over} shape="stats">{(o) => (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Học sinh" value={o.students} /><Stat label="Giáo viên" value={o.teachers} /><Stat label="Đề thi" value={o.exams} /><Stat label="Bài đã nộp" value={o.attempts} /></div>
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <Section title="Hạn mức AI mỗi ngày">
              <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); limits.mutate(Object.fromEntries(LIMITS.map(([k]) => [k, Number(f.get(k))]))) }}>
                {LIMITS.map(([k, label]) => <label key={k} className="flex items-center justify-between gap-3 text-sm">{label}<input className="field max-w-24 text-right" type="number" name={k} min={0} max={1000} required defaultValue={o.settings[k]} /></label>)}
                <Button type="submit" busy={limits.isPending}>Lưu hạn mức</Button>
              </form>
            </Section>
            <Section title="AI đã dùng trong 30 ngày">
              {o.usage.length ? (
                <table className="w-full text-sm"><thead><tr className="text-left text-soft"><th className="pb-2 font-medium">Việc</th><th className="pb-2 text-right font-medium">Lượt</th><th className="pb-2 text-right font-medium">Token vào</th><th className="pb-2 text-right font-medium">Token ra</th></tr></thead>
                  <tbody>{o.usage.map((r) => <tr key={r.kind} className="border-t border-line tabular-nums"><td className="py-2">{{ generate: 'Tạo đề', question: 'Soạn câu', chat: 'Giải thích' }[r.kind] ?? r.kind}</td><td className="text-right">{num(r.calls)}</td><td className="text-right">{num(r.input_tokens)}</td><td className="text-right">{num(r.output_tokens)}</td></tr>)}</tbody></table>
              ) : <p className="text-sm text-soft">Chưa có lượt dùng AI nào.</p>}
            </Section>
          </div>
        </>
      )}</Load>
      <ClassTeachers />
      <Section title="Tài khoản" className="mt-5">
        <input className="field mb-3" type="search" aria-label="Tìm tài khoản" placeholder="Tìm theo tên hoặc email" value={text} onChange={(e) => setText(e.target.value)} />
        <Load q={users} shape="rows">{(list) => (
          <ul className="divide-y divide-line">
            {list.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1"><p className="truncate font-semibold">{r.name}</p><p className="truncate text-sm text-soft">{r.email} · {when(r.created_at)}</p></div>
                {!r.active && <Badge tone="red">Đã khóa</Badge>}
                <Badge tone={r.role === 'student' ? 'gray' : 'blue'}>{ROLES[r.role]}</Badge>
                <Button look="outline" onClick={() => setEdit(r)}>Sửa</Button>
              </li>
            ))}
            {!list.length && <li className="py-4 text-sm text-soft">Không tìm thấy tài khoản nào.</li>}
          </ul>
        )}</Load>
      </Section>
      {edit && (
        <Modal title={edit === 'new' ? 'Thêm tài khoản' : edit.name} onClose={() => setEdit(undefined)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); save.mutate({ ...f, active: f.active === 'on', password: f.password || null }) }}>
            {edit === 'new' && <><CheckedField label="Họ và tên" name="name" check={checkName} /><CheckedField label="Email" name="email" type="text" inputMode="email" autoCapitalize="none" spellCheck={false} check={checkEmail} /></>}
            <Field label="Vai trò"><select className="field" name="role" defaultValue={edit === 'new' ? 'teacher' : edit.role}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <CheckedField label={edit === 'new' ? 'Mật khẩu ban đầu' : 'Đặt lại mật khẩu'} name="password" type="text" autoComplete="off" check={(v) => ((v || edit === 'new') && checkPassword(v) ? 'Cần 8 đến 64 ký tự, có chữ hoa, chữ thường, chữ số và ký tự đặc biệt, không dấu' : '')} below={<p className="mt-1 text-xs text-soft">{edit === 'new' ? 'Gửi mật khẩu này cho người dùng, họ tự đổi sau.' : 'Để trống nếu không đổi.'}</p>} />
            {edit !== 'new' && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="active" defaultChecked={edit.active} className="size-5 accent-brand" />Cho phép đăng nhập</label>}
            <Button type="submit" busy={save.isPending} className="w-full">Lưu</Button>
          </form>
        </Modal>
      )}
    </>
  )
}
