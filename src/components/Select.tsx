import { Check, ChevronDown } from 'lucide-react'
import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'

/** Id của chữ nhãn trong `Field`, để trình đọc màn hình đọc đúng tên ô chọn. */
export const LabelId = createContext<string | undefined>(undefined)
/** [giá trị, chữ hiện ra, dòng phụ nhỏ bên dưới] */
export type Option = readonly [value: string | number, label: string, note?: string]

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()
const GAP = 6, EDGE = 8

/** Ô chọn dùng chung. Có `name` thì gửi kèm form như ô nhập thường; dùng `value` hoặc `defaultValue` như thẻ select.
 *  Danh sách là popover của trình duyệt nên luôn nằm trên cùng, kể cả khi ô chọn ở trong hộp thoại. */
export function Select({ options, value, defaultValue, onChange, name, required, disabled, className = 'w-full', 'aria-label': label }: {
  options: readonly Option[]; value?: string | number; defaultValue?: string | number; onChange?: (v: string) => void
  name?: string; required?: boolean; disabled?: boolean; className?: string; 'aria-label'?: string
}) {
  const id = useId(), labelId = useContext(LabelId)
  const root = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null)
  const typed = useRef({ text: '', at: 0 })
  const [own, setOwn] = useState(defaultValue)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const now = String(value ?? own ?? options[0]?.[0] ?? '')
  const at = options.findIndex((o) => String(o[0]) === now)

  const show = () => { if (!disabled) { button.current?.focus(); setActive(Math.max(0, at)); setOpen(true) } }
  const choose = (i: number) => {
    const o = options[i]
    setOpen(false)
    if (!o || i === at) return
    setOwn(o[0])
    onChange?.(String(o[0]))
  }

  useLayoutEffect(() => {
    const ul = list.current, b = button.current
    if (!open || !ul || !b) return
    const place = () => {
      const r = b.getBoundingClientRect(), below = innerHeight - r.bottom - GAP - EDGE, above = r.top - GAP - EDGE
      ul.style.minWidth = `${r.width}px`
      ul.style.maxHeight = ''
      const up = below < Math.min(ul.scrollHeight + 2, 320) && above > below
      ul.style.maxHeight = `${Math.max(96, Math.min(320, up ? above : below))}px`
      ul.style.left = `${Math.max(EDGE, Math.min(r.left, innerWidth - ul.offsetWidth - EDGE))}px`
      ul.style.top = `${up ? r.top - GAP - ul.offsetHeight : r.bottom + GAP}px`
    }
    ul.showPopover?.()
    place()
    const area = root.current?.closest('label') ?? root.current
    const outside = (e: PointerEvent) => { if (!area?.contains(e.target as Node)) setOpen(false) }
    const scroll = (e: Event) => { if (e.target !== ul) place() }
    addEventListener('pointerdown', outside, true)
    addEventListener('scroll', scroll, true)
    addEventListener('resize', place)
    return () => {
      removeEventListener('pointerdown', outside, true)
      removeEventListener('scroll', scroll, true)
      removeEventListener('resize', place)
    }
  }, [open])
  useLayoutEffect(() => {
    const ul = list.current, li = ul?.children[active] as HTMLElement | undefined
    if (!open || !ul || !li) return
    // Tự cuộn trong danh sách, không dùng scrollIntoView vì nó kéo theo cả trang.
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop - 6
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight) ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight + 6
  }, [open, active])

  const key = (e: KeyboardEvent) => {
    const stop = () => (e.preventDefault(), e.stopPropagation())
    const last = options.length - 1, t = typed.current, typing = Date.now() - t.at < 700
    if (e.ctrlKey || e.metaKey || (e.altKey && e.key.length === 1)) return
    if (e.key.length === 1 && (e.key !== ' ' || (typing && t.text))) {
      stop()
      typed.current = { text: (typing ? t.text : '') + plain(e.key), at: Date.now() }
      const { text } = typed.current, from = open ? active : at
      // Gõ một chữ thì nhảy sang mục kế tiếp bắt đầu bằng chữ đó, gõ nhiều chữ thì tìm đúng cụm.
      const order = options.map((_, i) => (i + from + (text.length === 1 ? 1 : 0)) % options.length)
      const hit = order.find((i) => plain(options[i][1]).startsWith(text))
      if (!open) show()
      if (hit !== undefined) setActive(hit)
      return
    }
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { stop(); show() }
      return
    }
    if (e.key === 'Tab') return setOpen(false)
    if (e.key === 'Escape') { stop(); return setOpen(false) }
    if (e.key === 'Enter' || e.key === ' ') { stop(); return choose(active) }
    const to = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last, PageDown: Math.min(last, active + 6), PageUp: Math.max(0, active - 6) }[e.key]
    if (to !== undefined) { stop(); setActive(to) }
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      <button ref={button} type="button" role="combobox" disabled={disabled} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} aria-required={required || undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined} aria-label={label} aria-labelledby={!label && labelId ? `${labelId} ${id}-now` : undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={key} onKeyUp={(e) => { if (e.key === ' ') e.preventDefault() }} onBlur={() => setOpen(false)}
        className={`field flex items-center gap-2 text-left hover:border-brand/50 disabled:opacity-60 ${open ? 'border-brand ring-4 ring-brand/10' : ''}`}>
        <span id={`${id}-now`} className={`min-w-0 flex-1 truncate ${now ? '' : 'text-soft'}`}>{options[at]?.[1] ?? (now || '\u00a0')}</span>
        <ChevronDown aria-hidden className={`-mr-1 size-4 shrink-0 text-soft transition-transform ${open ? 'rotate-180 text-brand' : ''}`} />
      </button>
      {/* Ô ẩn mang giá trị cho form và cho kiểm tra bắt buộc của trình duyệt. */}
      {(name || required) && <input tabIndex={-1} aria-hidden name={name} value={now} required={required} disabled={disabled} onChange={() => {}} onFocus={() => button.current?.focus()} className="pointer-events-none absolute inset-0 -z-10 size-full opacity-0" />}
      {open && (
        <ul ref={list} id={id} role="listbox" popover="manual" aria-label={label} aria-labelledby={label ? undefined : labelId}
          onMouseDown={(e) => e.preventDefault()} onClick={(e) => e.preventDefault()}
          className="pop fixed inset-auto m-0 max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-1.5 text-ink shadow-[0_16px_40px_-12px_rgb(20_33_61/.28)]">
          {options.map(([v, text, note], i) => (
            <li key={v} id={`${id}-${i}`} role="option" aria-selected={i === at} onPointerMove={() => i !== active && setActive(i)} onClick={() => choose(i)}
              className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm select-none sm:min-h-10 ${i === at ? 'font-semibold text-brand' : ''} ${i === active ? 'bg-brand-wash' : ''}`}>
              <span className="min-w-0 flex-1"><span className="block">{text}</span>{note && <span className="block text-xs font-normal wrap-anywhere text-soft">{note}</span>}</span>
              <Check aria-hidden className={`size-4 shrink-0 ${i === at ? '' : 'invisible'}`} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
