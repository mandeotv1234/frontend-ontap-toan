import type { ReactNode } from 'react'

const Bone = ({ className = '' }: { className?: string }) => <div className={`bone ${className}`} />
const times = (n: number, f: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => f(i))
const WIDTHS = ['w-11/12', 'w-4/5', 'w-3/5', 'w-2/3']

const Title = () => <div className="mb-6"><Bone className="h-8 w-56 max-w-full" /><Bone className="mt-2.5 h-4 w-72 max-w-full" /></div>
const Tiles = () => <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">{times(4, (i) => <div key={i} className="card p-4"><Bone className="h-4 w-24" /><Bone className="mt-3 h-8 w-16" /></div>)}</div>
const Rows = ({ n = 4 }: { n?: number }) => <div className="space-y-5 py-1">{times(n, (i) => <div key={i} className="flex items-center gap-3"><Bone className="size-10 shrink-0 rounded-full" /><div className="flex-1"><Bone className={`h-4 ${WIDTHS[i % 4]}`} /><Bone className="mt-2 h-3 w-2/5" /></div><Bone className="h-6 w-10" /></div>)}</div>
const Bars = () => <div className="space-y-5 py-1">{times(5, (i) => <div key={i}><Bone className={`h-3.5 ${WIDTHS[(i + 2) % 4]}`} /><Bone className="mt-2 h-2.5 w-full" /></div>)}</div>
const Panel = ({ children }: { children: ReactNode }) => <div className="card p-4 sm:p-5"><Bone className="mb-5 h-5 w-40" />{children}</div>
const Tasks = () => <div className="grid gap-3">{times(3, (i) => <div key={i} className="rounded-xl border border-line p-4"><Bone className="h-5 w-24" /><Bone className={`mt-3 h-5 ${WIDTHS[i]}`} /><Bone className="mt-2 h-4 w-2/5" /></div>)}</div>
const Cards = () => <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">{times(6, (i) => <div key={i} className="card p-5"><Bone className="h-5 w-28" /><Bone className={`mt-3 h-5 ${WIDTHS[i % 4]}`} /><Bone className="mt-2.5 h-4 w-1/2" /></div>)}</div>
const Question = () => <div className="card p-4 sm:p-6"><div className="flex gap-2"><Bone className="h-6 w-16" /><Bone className="h-6 w-24" /></div><Bone className="mt-5 h-5 w-11/12" /><Bone className="mt-2.5 h-5 w-3/5" /><div className="mt-6 grid gap-2.5 md:grid-cols-2">{times(4, (i) => <Bone key={i} className="h-13 rounded-xl" />)}</div></div>
const Questions = () => <div className="@container"><div className="grid gap-3 @5xl:grid-cols-2">{times(4, (i) => <Question key={i} />)}</div></div>
const Stats = () => <><Tiles /><div className="mt-5 grid gap-5 lg:grid-cols-2"><Panel><Bone className="h-48 w-full" /></Panel><Panel><Bars /></Panel></div></>

const shapes = {
  rows: <Rows />,
  tasks: <Tasks />,
  cards: <Cards />,
  questions: <Questions />,
  stats: <Stats />,
  page: <><Title /><Stats /></>,
  exam: <><Title /><Questions /></>,
  review: <><Title /><div className="card flex items-center gap-8 p-5"><Bone className="size-28 rounded-full" /><Bone className="h-10 w-28" /><Bone className="h-10 w-28 max-sm:hidden" /></div><div className="my-5 flex gap-1.5 overflow-hidden">{times(10, (i) => <Bone key={i} className="size-10 shrink-0" />)}</div><Question /></>,
  take: <><div className="border-b border-line bg-white"><div className="page flex items-center justify-between py-3"><Bone className="h-6 w-48" /><Bone className="h-9 w-24 rounded-xl" /></div></div><div className="page grid items-start gap-5 py-5 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[1fr_290px] 2xl:grid-cols-[1fr_340px]"><div className="flex *:flex-1"><Question /></div><div className="card grid content-start self-stretch grid-cols-5 gap-2 p-4 max-lg:hidden">{times(20, (i) => <Bone key={i} className="h-11" />)}</div></div></>,
}
export type Shape = keyof typeof shapes

/** Khung chờ có dáng giống nội dung sắp hiện, nên trang không nhảy khi dữ liệu về. */
export const Skeleton = ({ shape = 'page' }: { shape?: Shape }) => (
  <div role="status" aria-busy="true" className="waiting"><span className="sr-only">Đang tải</span><div aria-hidden>{shapes[shape]}</div></div>
)
/** Khung cả ứng dụng, hiện lúc chưa biết ai đang đăng nhập. */
export const AppSkeleton = () => (
  <div className="lg:flex">
    <aside className="hidden h-dvh w-60 shrink-0 border-r border-line bg-white p-6 lg:block" aria-hidden><Bone className="h-8 w-32" /><div className="mt-10 space-y-5">{times(5, (i) => <Bone key={i} className="h-6 w-full" />)}</div></aside>
    <main className="page min-w-0 flex-1 py-8"><Skeleton /></main>
  </div>
)
