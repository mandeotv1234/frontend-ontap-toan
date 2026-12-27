import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { CheckedField, NewPassword } from '../components/CheckedField'
import { useUser } from '../components/Layout'
import { Button, Field, PageTitle, Section, useAction } from '../components/ui'
import { api } from '../lib/api'
import { checkName } from '../lib/validate'

export function Account() {
  const u = useUser()
  const qc = useQueryClient()
  const profile = useAction((b: object) => api.put('/me', b), { refresh: [['me'], ['rooms'], ['tasks']], ok: 'Đã lưu hồ sơ' })
  const pass = useAction((b: object) => api.put('/me/password', b), { ok: 'Đã đổi mật khẩu, các thiết bị khác đã đăng xuất' })
  const [round, setRound] = useState(0)
  const data = (e: FormEvent<HTMLFormElement>) => (e.preventDefault(), Object.fromEntries(new FormData(e.currentTarget)))
  return (
    <>
      <PageTitle title="Tài khoản" note={u.email} />
      <div className="fill grid gap-5 md:grid-cols-2">
        <Section title="Hồ sơ">
          <form className="space-y-4" onSubmit={(e) => { const f = data(e); profile.mutate({ name: f.name, grade: f.grade ? Number(f.grade) : null, ...(u.role === 'student' && { streak_mail: f.streak_mail === 'on' }) }, { onSuccess: () => void qc.invalidateQueries({ queryKey: ['me'] }) }) }}>
            <CheckedField label="Họ và tên" name="name" initial={u.name} check={checkName} />
            {u.role === 'student' && <Field label="Khối lớp"><select className="field" name="grade" defaultValue={u.grade ?? 12}><option value="10">Lớp 10</option><option value="11">Lớp 11</option><option value="12">Lớp 12</option></select></Field>}
            {u.role === 'student' && <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" name="streak_mail" defaultChecked={u.streak_mail} className="size-5 accent-brand" />Gửi email nhắc tôi khi mất chuỗi ngày học</label>}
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
