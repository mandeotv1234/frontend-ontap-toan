import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { blank, QuestionEditor } from '../components/QuestionEditor'
import { useUser } from '../components/Layout'
import { QuestionPreview } from '../components/QuestionView'
import { Badge, Button, Empty, Load, PageTitle, useAction, useUi } from '../components/ui'
import { api } from '../lib/api'
import { KINDS, LEVELS } from '../lib/format'
import type { BankQuestion, Draft } from '../lib/types'

interface ListProps { grade?: number; picked?: string[]; onPick?: (id: string) => void; onEdit?: (q: BankQuestion) => void }
export function BankList({ grade, picked, onPick, onEdit }: ListProps) {
  const [f, setF] = useState({ grade: String(grade ?? ''), topic: '', kind: '', level: '', q: '' })
  const [page, setPage] = useState(0)
  const late = useDeferredValue(f)
  const { confirm } = useUi()
  const topics = useQuery({ queryKey: ['topics'], queryFn: () => api.get<Record<string, string[]>>('/topics'), staleTime: Infinity })
  const params = new URLSearchParams({ ...late, page: String(page) })
  if (!late.grade) params.delete('grade')
  const q = useQuery({ queryKey: ['bank', params.toString()], queryFn: () => api.get<BankQuestion[]>('/bank?' + params), placeholderData: (p) => p })
  const share = useAction((x: BankQuestion) => api.put(`/bank/${x.id}`, { ...x, is_public: !x.is_public }), { refresh: [['bank']], ok: 'Đã cập nhật' })
  const remove = useAction((id: string) => api.del(`/bank/${id}`), { refresh: [['bank']], ok: 'Đã xóa câu' })
  const set = (p: Partial<typeof f>) => (setF({ ...f, ...p }), setPage(0))
  const pick = (name: string, value: string, on: (v: string) => void, all: string, opts: [string, string][]) => <select className="field" aria-label={name} value={value} onChange={(e) => on(e.target.value)}><option value="">{all}</option>{opts.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
  return (
    <>
      <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-5">
        <input className="field col-span-2 lg:col-span-1" type="search" aria-label="Tìm nội dung" placeholder="Tìm nội dung" value={f.q} onChange={(e) => set({ q: e.target.value })} />
        {pick('Khối', f.grade, (v) => set({ grade: v, topic: '' }), 'Mọi khối', [10, 11, 12].map((g) => [String(g), `Lớp ${g}`]))}
        {pick('Chuyên đề', f.topic, (v) => set({ topic: v }), 'Mọi chuyên đề', (topics.data?.[f.grade] ?? Object.values(topics.data ?? {}).flat()).map((t) => [t, t]))}
        {pick('Loại câu', f.kind, (v) => set({ kind: v }), 'Mọi loại', Object.entries(KINDS))}
        {pick('Mức độ', f.level, (v) => set({ level: v }), 'Mọi mức độ', Object.entries(LEVELS))}
      </div>
      <Load q={q} shape="questions">{(list) => {
        const total = list[0]?.total ?? 0
        return list.length ? (
          <>
            <div className="@container"><ul className="grid gap-3 @5xl:grid-cols-2">
              {list.map((x) => (
                <li key={x.id} className={`card p-4 ${picked?.includes(x.id) ? 'border-brand! ring-3 ring-brand/15' : ''}`}>
                  <div className="mb-3 flex flex-wrap items-center gap-1.5"><Badge tone="blue">Lớp {x.grade}</Badge><Badge>{x.topic}</Badge><Badge>{LEVELS[x.level]}</Badge><Badge>{KINDS[x.kind]}</Badge>{x.is_public && <Badge tone="green">Học sinh được luyện</Badge>}{onPick && <Button look={picked?.includes(x.id) ? 'primary' : 'soft'} className="ml-auto" onClick={() => onPick(x.id)}>{picked?.includes(x.id) ? 'Đã chọn' : 'Chọn'}</Button>}</div>
                  <QuestionPreview q={x} />
                  {onEdit && x.mine && <div className="mt-3 flex flex-wrap gap-2"><Button look="outline" onClick={() => onEdit(x)}>Sửa</Button><Button look="ghost" onClick={() => share.mutate(x)}>{x.is_public ? 'Chỉ mình tôi dùng' : 'Cho học sinh luyện'}</Button><Button look="ghost" onClick={async () => { if (await confirm({ title: 'Xóa câu khỏi ngân hàng?', body: 'Các đề đã dùng câu này không bị ảnh hưởng.', action: 'Xóa câu', danger: true })) remove.mutate(x.id) }}>Xóa</Button></div>}
                </li>
              ))}
            </ul></div>
            {total > 20 && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><Button look="outline" disabled={!page} onClick={() => setPage(page - 1)}>Trang trước</Button>{page + 1}/{Math.ceil(total / 20)}<Button look="outline" disabled={(page + 1) * 20 >= total} onClick={() => setPage(page + 1)}>Trang sau</Button></div>}
          </>
        ) : <Empty title="Không có câu nào khớp">Thử bỏ bớt bộ lọc.</Empty>
      }}</Load>
    </>
  )
}
export function Bank() {
  const mine = useUser().grade
  const [open, setOpen] = useState<BankQuestion | 'new'>()
  const [grade, setGrade] = useState(mine ?? 12)
  const save = useAction((d: Draft) => (open === 'new' ? api.post('/bank', { ...d, grade }) : api.put(`/bank/${(open as BankQuestion).id}`, { ...d, grade: (open as BankQuestion).grade, is_public: (open as BankQuestion).is_public })), { refresh: [['bank']], ok: 'Đã lưu câu hỏi', done: () => setOpen(undefined) })
  return (
    <>
      <PageTitle title="Ngân hàng câu hỏi" note="Câu mở cho học sinh luyện sẽ hiện cả đáp án sau khi các em nộp bài.">{!mine && <select className="field w-28" aria-label="Khối của câu mới" value={grade} onChange={(e) => setGrade(+e.target.value)}>{[10, 11, 12].map((g) => <option key={g} value={g}>Lớp {g}</option>)}</select>}<Button onClick={() => setOpen('new')}><Plus className="size-4" />Thêm câu</Button></PageTitle>
      <BankList grade={mine ?? undefined} onEdit={setOpen} />
      {open && <QuestionEditor title={open === 'new' ? `Thêm câu lớp ${grade}` : 'Sửa câu hỏi'} grade={open === 'new' ? grade : open.grade} initial={open === 'new' ? blank() : open} busy={save.isPending} onSave={(d) => save.mutate(d)} onClose={() => setOpen(undefined)} />}
    </>
  )
}
