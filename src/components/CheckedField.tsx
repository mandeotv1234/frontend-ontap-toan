import { Check as Tick, Circle, Eye, EyeOff } from 'lucide-react'
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import { checkPassword, PASSWORD_RULES, type Check } from '../lib/validate'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange'> & { label: string; check: Check; initial?: string; onValue?: (v: string) => void; below?: ReactNode }

/** Ô nhập báo lỗi ngay bên dưới. Lỗi gắn vào chính ô nhập nên form tự chặn gửi khi còn ô sai. */
export function CheckedField({ label, check, initial = '', onValue, below, type, ...p }: Props) {
  const id = useId()
  const box = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState(initial)
  const [touched, setTouched] = useState(false)
  const [shown, setShown] = useState(false)
  const error = check(value)
  useEffect(() => box.current?.setCustomValidity(error), [error])
  const bad = touched && !!error
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">{label}</label>
      <div className="relative">
        <input {...p} ref={box} id={id} type={type === 'password' && shown ? 'text' : type} value={value} aria-invalid={bad} aria-describedby={bad ? `${id}-loi` : undefined}
          className={`field ${type === 'password' ? 'pr-12' : ''} ${bad ? 'border-pen focus:border-pen focus:ring-pen/10' : ''}`}
          onChange={(e) => { setValue(e.target.value); onValue?.(e.target.value) }}
          onBlur={() => value && setTouched(true)}
          onInvalid={(e) => { e.preventDefault(); setTouched(true); if (e.currentTarget.form?.querySelector('input:invalid') === e.currentTarget) e.currentTarget.focus() }} />
        {type === 'password' && (
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} className="absolute inset-y-0 right-0 grid w-11 place-items-center text-soft hover:text-brand">{shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
        )}
      </div>
      {bad && <p id={`${id}-loi`} role="alert" className="mt-1 text-xs font-medium text-pen">{error}</p>}
      {below}
    </div>
  )
}

/** Mật khẩu mới kèm ô nhập lại và danh sách yêu cầu đánh dấu theo lúc gõ. */
export function NewPassword({ name, label = 'Mật khẩu' }: { name: string; label?: string }) {
  const [value, setValue] = useState('')
  const rules = (
    <ul className="mt-2 grid gap-x-3 gap-y-1 text-xs sm:grid-cols-2" aria-label="Yêu cầu của mật khẩu">
      {PASSWORD_RULES.map(([text, test]) => {
        const ok = test(value)
        return <li key={text} className={`flex items-center gap-1.5 ${ok ? 'font-medium text-good' : 'text-soft'}`}>{ok ? <Tick className="size-3.5 shrink-0" aria-label="Đạt:" /> : <Circle className="size-3.5 shrink-0 opacity-40" aria-label="Chưa đạt:" />}{text}</li>
      })}
    </ul>
  )
  return (
    <>
      <CheckedField label={label} name={name} type="password" autoComplete="new-password" check={checkPassword} onValue={setValue} below={rules} />
      <CheckedField label={`Nhập lại ${label.toLowerCase()}`} type="password" autoComplete="new-password" check={(v) => (!v ? 'Hãy nhập lại mật khẩu' : v === value ? '' : 'Hai mật khẩu không giống nhau')} />
    </>
  )
}
