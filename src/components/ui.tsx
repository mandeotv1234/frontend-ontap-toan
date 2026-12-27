import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, LoaderCircle, X, type LucideIcon } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { LabelId } from './Select'
import { Skeleton, type Shape } from './Skeleton'

const looks = {
  primary: 'bg-brand text-white shadow-[0_6px_16px_-8px_rgb(29_86_214/.9)] hover:bg-brand-dark',
  soft: 'bg-brand-wash text-brand hover:bg-brand/15',
  outline: 'border border-line bg-white hover:bg-paper',
  ghost: 'text-soft hover:bg-brand-wash hover:text-brand',
  danger: 'bg-pen-wash text-pen hover:bg-pen/15',
  marker: 'bg-marker text-ink hover:brightness-95',
}
const base = 'relative inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50'
type Look = keyof typeof looks

export function Button({ look = 'primary', busy, children, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: Look; busy?: boolean }) {
  return (
    <button type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={`${base} ${looks[look]} ${className}`}>
      {/* Vòng chờ nằm đè lên chữ để nút giữ nguyên bề rộng: nút xê dịch thì Safari trên iPhone để lại vệt hình cũ. */}
      {busy && <span className="absolute inset-0 grid place-items-center" aria-hidden><LoaderCircle className="size-5 animate-spin" /></span>}
      <span className={busy ? 'contents text-transparent' : 'contents'}>{children}</span>
    </button>
  )
}
export const LinkButton = ({ to, look = 'primary', children, className = '' }: { to: string; look?: Look; children: ReactNode; className?: string }) => (
  <Link to={to} className={`${base} ${looks[look]} ${className}`}>{children}</Link>
)

const tones = { blue: 'bg-brand-wash text-brand', yellow: 'bg-marker-wash text-[#7a5700]', green: 'bg-good-wash text-good', red: 'bg-pen-wash text-pen', gray: 'bg-slate-100 text-soft' }
export const Badge = ({ tone = 'gray', children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>
)
export const Field = ({ label, hint, children, className = '' }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) => {
  const id = useId()
  return (
    <label className={`block ${className}`}>
      <span id={id} className="mb-1.5 block text-sm font-semibold">{label}</span>
      <LabelId value={id}>{children}</LabelId>
      {hint && <span className="mt-1 block text-xs text-soft">{hint}</span>}
    </label>
  )
}
export const PageTitle = ({ title, note, children }: { title: ReactNode; note?: ReactNode; children?: ReactNode }) => (
  <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <h1 className="text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">{title}</h1>
      {note && <div className="mt-1 text-sm text-soft">{note}</div>}
    </div>
    {children && <div className="flex flex-wrap gap-2">{children}</div>}
  </header>
)
/** Khối mở đầu trang: bảng ô ly xanh với đường đồ thị vẽ bằng phấn vàng. */
export const Hero = ({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) => (
  <section className="relative mb-6 overflow-hidden rounded-3xl bg-brand p-5 text-white sm:p-8">
    <div aria-hidden className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/.09)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.09)_1px,transparent_1px)] bg-size-[28px_28px]" />
    <svg aria-hidden viewBox="0 0 400 240" className="absolute -right-6 bottom-0 h-full opacity-90 max-lg:hidden" fill="none">
      <path d="M0 190H400M120 240V0" stroke="#fff" strokeOpacity=".3" strokeWidth="1.5" />
      <path d="M20 250C70 -60 130 40 190 130S300 260 390 -20" stroke="var(--color-marker)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="105" cy="40" r="7" fill="#fff" /><circle cx="266" cy="197" r="7" fill="#fff" />
    </svg>
    <div className="relative flex flex-wrap items-end justify-between gap-5">
      <div className="min-w-0 flex-1 basis-80 lg:max-w-2xl"><h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>{children}</div>
      {aside}
    </div>
  </section>
)
const hues = ['bg-[#dfeaff] text-[#1644ad]', 'bg-[#dcf5e7] text-[#0a6b3b]', 'bg-[#fff0c2] text-[#7a5700]', 'bg-[#ffe3dc] text-[#a03a1c]', 'bg-[#e9e2ff] text-[#5434b8]']
/** Bộ lọc nằm trên địa chỉ trang, nên bấm quay lại vẫn đúng chỗ cũ. Đổi bộ lọc thì về trang 1. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  return {
    get: (k: string) => params.get(k) ?? '',
    set: (k: string, v: string) => setParams((p) => {
      if (v) p.set(k, v)
      else p.delete(k)
      if (k !== 'trang') p.delete('trang')
      return p
    }, { replace: true, preventScrollReset: true }),
  }
}
/** Chia danh sách thành từng trang, số trang hiện tại nằm ở ?trang=. Có `total` là máy chủ đã chia sẵn, `items` chỉ gồm trang này. `always`: một trang vẫn hiện thanh phân trang.
 *  `fill`: danh sách dạng lưới, thêm hàng cho vừa chiều cao màn hình, `size` là số mục ít nhất. */
export function Paged<T>({ items, total, size: least, unit, always, fill, children }: { items: T[]; total?: number; size: number; unit: string; always?: boolean; fill?: boolean; children: (part: T[]) => ReactNode }) {
  const f = useFilters()
  const top = useRef<HTMLDivElement>(null)
  const all = total ?? items.length
  const [fit, setFit] = useState({ size: least, height: 0 })
  useLayoutEffect(() => {
    if (!fill) return
    const measure = () => {
      const grid = top.current?.firstElementChild as HTMLElement | null
      if (!grid?.children.length) return
      const was = grid.style.minHeight
      grid.style.minHeight = '' // đo chiều cao thật của thẻ, chưa bị kéo giãn
      const css = getComputedStyle(grid), cols = css.gridTemplateColumns.split(' ').length, gap = parseFloat(css.rowGap) || 0
      const row = Math.max(...[...grid.children].map((c) => c.getBoundingClientRect().height))
      const below = 60 + parseFloat(getComputedStyle(grid.closest('main') ?? grid).paddingBottom) // thanh phân trang và lề dưới
      const height = Math.floor(innerHeight - grid.getBoundingClientRect().top - scrollY - below)
      grid.style.minHeight = was
      const rows = Math.max(Math.ceil(least / cols), Math.floor((height + gap) / (row + gap)))
      setFit((o) => (o.size === rows * cols && o.height === height ? o : { size: rows * cols, height }))
    }
    measure()
    void document.fonts.ready.then(measure)
    addEventListener('resize', measure)
    return () => removeEventListener('resize', measure)
  }, [fill, least, all])
  const size = fill ? fit.size : least
  const pages = Math.max(1, Math.ceil(all / size))
  const at = Math.min(pages, Math.max(1, Math.floor(Number(f.get('trang'))) || 1))
  const go = (p: number) => {
    f.set('trang', p > 1 ? String(p) : '')
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView()
  }
  // Trang đủ thẻ thì chia đều phần dư cho các hàng; trang cuối ít thẻ thì giữ nguyên cỡ thẻ, chỉ đẩy thanh phân trang xuống đáy.
  useLayoutEffect(() => {
    const grid = top.current?.firstElementChild as HTMLElement | null
    if (!fill || !grid) return
    grid.style.setProperty('min-height', pages > 1 && fit.height > 0 ? `${fit.height}px` : '')
    grid.style.setProperty('align-content', at * size <= all ? '' : 'start')
  })
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - at) <= 1)
  const box = 'grid size-10 place-items-center rounded-xl text-sm font-semibold transition disabled:opacity-40'
  return (
    <div ref={top} className="scroll-mt-20">
      {children(total === undefined ? items.slice((at - 1) * size, at * size) : items)}
      {(pages > 1 || always) && (
        <nav aria-label="Phân trang" className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-soft tabular-nums">{(at - 1) * size + 1}–{Math.min(at * size, all)} trong {all} {unit}</p>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Trang trước" disabled={at === 1} onClick={() => go(at - 1)} className={`${box} text-soft enabled:hover:bg-brand-wash enabled:hover:text-brand`}><ChevronLeft className="size-5" /></button>
            {near.map((p, i) => (
              <span key={p} className="contents">
                {i > 0 && p - near[i - 1] > 1 && <span className="px-1 text-soft">…</span>}
                <button type="button" aria-label={`Trang ${p}`} aria-current={p === at ? 'page' : undefined} onClick={() => go(p)} className={`${box} tabular-nums ${p === at ? 'bg-brand text-white' : 'text-soft hover:bg-brand-wash hover:text-brand'}`}>{p}</button>
              </span>
            ))}
            <button type="button" aria-label="Trang sau" disabled={at === pages} onClick={() => go(at + 1)} className={`${box} text-soft enabled:hover:bg-brand-wash enabled:hover:text-brand`}><ChevronRight className="size-5" /></button>
          </div>
        </nav>
      )}
    </div>
  )
}
export const Avatar = ({ name }: { name: string }) => (
  <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${hues[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % hues.length]}`}>{name.trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase()}</span>
)
export const Section = ({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`card p-4 sm:p-5 ${className}`}>
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="font-bold">{title}</h2>
      {action}
    </div>
    {children}
  </section>
)
export const Stat = ({ label, value, note, icon: Icon }: { label: string; value: ReactNode; note?: string; icon?: LucideIcon }) => (
  <div className="card relative p-4">
    {Icon && <span className="absolute top-3.5 right-3.5 grid size-9 place-items-center rounded-xl bg-brand-wash text-brand max-sm:hidden"><Icon className="size-4.5" /></span>}
    <div className="text-sm text-soft">{label}</div>
    <div className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{value}</div>
    {note && <div className="mt-0.5 text-xs text-soft">{note}</div>}
  </div>
)
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="grid-paper rounded-2xl border border-line p-3">
    <div className="rounded-xl bg-white px-6 py-8 text-center">
      <p className="font-bold">{title}</p>
      {children && <div className="mt-2 flex flex-col items-center gap-3 text-sm text-soft">{children}</div>}
    </div>
  </div>
)
/** Gom ba trạng thái tải, lỗi, có dữ liệu của một truy vấn. Dữ liệu cũ đang chờ thay (đổi bộ lọc, sang trang) thì làm mờ. */
export function Load<T>({ q, shape, children }: { q: { data?: T; error: Error | null; refetch: () => unknown; isPlaceholderData?: boolean }; shape?: Shape; children: (d: T) => ReactNode }) {
  const [waited] = useState(q.data === undefined)
  if (q.data !== undefined) return <div aria-busy={q.isPlaceholderData} className={`transition-opacity ${waited ? 'appear' : ''} ${q.isPlaceholderData ? 'opacity-50' : ''}`}>{children(q.data)}</div>
  if (q.error) return <Empty title={q.error.message}><Button look="soft" onClick={() => q.refetch()}>Thử lại</Button></Empty>
  return <Skeleton shape={shape} />
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => (e.preventDefault(), onClose())}
      className={`m-auto max-h-[94dvh] w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-2xl bg-white text-ink backdrop:bg-ink/40 open:flex ${wide ? 'max-w-6xl' : 'max-w-lg'}`}>
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="text-lg font-bold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Đóng" className="-mr-2 grid size-10 place-items-center rounded-xl text-soft hover:bg-paper"><X className="size-5" /></button>
      </div>
      <div className="overflow-y-auto p-5">{children}</div>
    </dialog>
  )
}

type Ask = { title: string; body?: string; action: string; danger?: boolean }
const Ctx = createContext<{ toast: (m: string, bad?: boolean) => void; confirm: (a: Ask) => Promise<boolean> }>(null!)
export const useUi = () => useContext(Ctx)
export function UiProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ m: string; bad?: boolean; k: number }>()
  const [ask, setAsk] = useState<Ask & { done: (v: boolean) => void }>()
  const toast = useCallback((m: string, bad?: boolean) => setMsg({ m, bad, k: Date.now() }), [])
  const confirm = useCallback((a: Ask) => new Promise<boolean>((done) => setAsk({ ...a, done })), [])
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(undefined), msg.bad ? 6000 : 3000)
    return () => clearTimeout(t)
  }, [msg])
  const finish = (v: boolean) => (ask?.done(v), setAsk(undefined))
  return (
    <Ctx value={{ toast, confirm }}>
      {children}
      {ask && (
        <Modal title={ask.title} onClose={() => finish(false)}>
          {ask.body && <p className="text-soft">{ask.body}</p>}
          <div className="mt-6 flex justify-end gap-2">
            <Button look="outline" onClick={() => finish(false)}>Quay lại</Button>
            <Button look={ask.danger ? 'danger' : 'primary'} onClick={() => finish(true)}>{ask.action}</Button>
          </div>
        </Modal>
      )}
      {/* popover để nổi trên cả hộp thoại đang mở */}
      {msg && <Toast key={msg.k} {...msg} />}
    </Ctx>
  )
}
function Toast({ m, bad }: { m: string; bad?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.showPopover(), [])
  return (
    <div ref={ref} popover="manual" role="status" className={`fixed inset-auto bottom-20 left-1/2 m-0 w-max max-w-[92vw] -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg ${bad ? 'bg-pen' : 'bg-ink'}`}>{m}</div>
  )
}

/** Gọi API ghi dữ liệu: tự báo lỗi, báo thành công và làm mới các truy vấn liên quan. */
export function useAction<V = void, R = unknown>(fn: (v: V) => Promise<R>, o: { refresh?: QueryKey[]; ok?: string; done?: (r: R, v: V) => void } = {}) {
  const qc = useQueryClient()
  const { toast } = useUi()
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, v) => {
      o.refresh?.forEach((queryKey) => qc.invalidateQueries({ queryKey }))
      if (o.ok) toast(o.ok)
      o.done?.(r, v)
    },
    onError: (e) => toast(e.message, true),
  })
}
