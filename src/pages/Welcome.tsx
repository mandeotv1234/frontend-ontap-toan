import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { CheckedField, NewPassword } from '../components/CheckedField'
import { Logo } from '../components/Layout'
import { MathText } from '../components/MathText'
import { Button, Field, useAction } from '../components/ui'
import { api } from '../lib/api'
import type { User } from '../lib/types'
import { checkEmail, checkName } from '../lib/validate'

export function Welcome() {
  const [isNew, setNew] = useState(false)
  const qc = useQueryClient()
  const go = useAction((b: Record<string, unknown>) => api.post<User>(isNew ? '/auth/register' : '/auth/login', b), { done: (u) => { qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' }); qc.setQueryData(['me'], u) } })
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget))
    go.mutate({ ...f, grade: f.grade ? Number(f.grade) : null })
  }
  return (
    <div className="grid-paper min-h-dvh">
      <div className="mx-auto grid min-h-dvh max-w-6xl items-center gap-10 px-4 py-8 sm:px-6 lg:grid-cols-[1.15fr_1fr] 2xl:max-w-[1440px]">
        <div>
          <Logo />
          <h1 className="mt-8 text-4xl leading-tight font-extrabold tracking-tight text-balance sm:text-5xl sm:leading-tight">
            Làm đề Toán, hiểu <span className="bg-linear-to-t from-marker from-40% to-transparent to-40% px-1">từng câu sai</span>
          </h1>
          <p className="mt-4 max-w-lg text-soft sm:text-lg">Đề lớp 10, 11, 12 theo chương trình mới. Nộp bài là có điểm, có lời giải, và có AI giảng lại ngay tại câu bạn chưa hiểu.</p>
          <div className="mt-8 hidden max-w-lg rounded-2xl border border-line bg-white p-5 shadow-[0_12px_40px_-20px_rgb(29_86_214/.35)] lg:block" aria-hidden>
            <MathText>{'Hàm số $y=x^3-3x$ nghịch biến trên khoảng nào?'}</MathText>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg border-2 border-pen bg-pen-wash px-3 py-1.5"><MathText>{'$(-\\infty;-1)$'}</MathText></div>
              <div className="rounded-lg border-2 border-good bg-good-wash px-3 py-1.5"><MathText>{'$(-1;1)$'}</MathText></div>
            </div>
            <div className="mt-4 ml-auto w-fit rounded-2xl rounded-br-md bg-brand px-3.5 py-2 text-sm text-white">Sao mình chọn sai vậy?</div>
            <div className="mt-2 w-fit max-w-[88%] rounded-2xl rounded-bl-md bg-brand-wash px-3.5 py-2 text-sm"><MathText>{"Có thể bạn nhầm dấu của $y'=3x^2-3$. Thử xét $y'(0)=-3<0$ xem."}</MathText></div>
          </div>
        </div>
        <div className="card w-full max-w-md justify-self-center p-6 shadow-[0_12px_40px_-20px_rgb(20_33_61/.3)] sm:p-8 lg:justify-self-end">
          <h2 className="text-2xl font-extrabold">{isNew ? 'Tạo tài khoản học sinh' : 'Đăng nhập'}</h2>
          <form key={isNew ? 'dang-ky' : 'dang-nhap'} className="mt-5 space-y-4" onSubmit={submit}>
            {isNew && <CheckedField label="Họ và tên" name="name" autoComplete="name" check={checkName} />}
            <CheckedField label="Email" name="email" type="text" inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete="email" check={checkEmail} />
            {isNew ? <NewPassword name="password" /> : <CheckedField label="Mật khẩu" name="password" type="password" autoComplete="current-password" check={(v) => (v ? '' : 'Hãy nhập mật khẩu')} />}
            {isNew && <Field label="Khối lớp"><select className="field" name="grade" defaultValue="12"><option value="10">Lớp 10</option><option value="11">Lớp 11</option><option value="12">Lớp 12</option></select></Field>}
            <Button type="submit" busy={go.isPending} className="w-full">{isNew ? 'Tạo tài khoản' : 'Đăng nhập'}</Button>
          </form>
          <p className="mt-5 text-center text-sm text-soft">
            {isNew ? 'Đã có tài khoản?' : 'Học sinh mới?'} <button type="button" className="font-semibold text-brand hover:underline" onClick={() => setNew(!isNew)}>{isNew ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
          </p>
          <p className="mt-2 text-center text-xs text-soft">Giáo viên nhận tài khoản từ quản trị viên.</p>
        </div>
      </div>
    </div>
  )
}
