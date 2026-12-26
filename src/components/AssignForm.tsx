import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { api } from '../lib/api'
import { fromLocal, toLocal } from '../lib/format'
import type { Assignment, ClassRow } from '../lib/types'
import { Button, Field, Load, useAction, useUi } from './ui'

export function AssignForm({ exam, current, onDone }: { exam?: string; current?: Pick<Assignment, 'id' | 'opens_at' | 'closes_at' | 'max_attempts' | 'shuffle' | 'show_answers'>; onDone: () => void }) {
  const { toast } = useUi()
  const classes = useQuery({ queryKey: ['classes'], queryFn: () => api.get<ClassRow[]>('/classes'), enabled: !current })
  const [chosen, setIds] = useState<string[]>()
  // Mỗi thầy cô thường chỉ có một lớp nên chọn sẵn
  const ids = chosen ?? (classes.data?.length === 1 ? [classes.data[0].id] : [])
  const save = useAction((b: object) => (current ? api.put(`/assignments/${current.id}`, b) : api.post(`/exams/${exam}/assign`, b)), { refresh: [['exam'], ['class'], ['classes'], ['home'], ['result']], ok: current ? 'Đã lưu lịch' : 'Đã giao bài', done: onDone })
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault()
      const f = new FormData(e.currentTarget)
      if (!current && !ids.length) return toast('Hãy chọn ít nhất một lớp', true)
      save.mutate({ class_ids: ids, opens_at: fromLocal(String(f.get('opens'))), closes_at: fromLocal(String(f.get('closes'))), max_attempts: Number(f.get('max')), shuffle: f.get('shuffle') === 'on', show_answers: f.get('show') })
    }}>
      {!current && (
        <Load q={classes} shape="rows">{(list) => list.length ? (
            <fieldset><legend className="mb-1.5 text-sm font-semibold">Giao cho lớp</legend><div className="flex flex-wrap gap-2">{list.map((c) => <label key={c.id} className="cursor-pointer rounded-xl border border-line px-3.5 py-2 text-sm font-semibold has-checked:border-brand has-checked:bg-brand has-checked:text-white has-focus-visible:ring-3"><input type="checkbox" className="sr-only" checked={ids.includes(c.id)} onChange={(e) => setIds(e.target.checked ? [...ids, c.id] : ids.filter((x) => x !== c.id))} />{c.name} ({c.students})</label>)}</div></fieldset>
          ) : <p className="text-sm">Thầy cô chưa được phân lớp, hãy báo quản trị viên.</p>}</Load>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Mở lúc" hint={current ? undefined : 'Để trống là mở ngay'}><input className="field" type="datetime-local" name="opens" defaultValue={toLocal(current?.opens_at ?? null)} /></Field>
        <Field label="Đóng lúc" hint="Để trống là không hạn"><input className="field" type="datetime-local" name="closes" defaultValue={toLocal(current?.closes_at ?? null)} /></Field>
      </div>
      <Field label="Số lượt thi có tính giờ" hint="Học sinh luyện không tính giờ thì không giới hạn và không tính vào điểm lớp."><input className="field" type="number" name="max" min={1} max={20} required defaultValue={current?.max_attempts ?? 1} /></Field>
      <Field label="Hiện đáp án và lời giải" hint="Nếu lớp thi không cùng lúc, nên chọn sau khi đóng để đáp án không bị truyền tay.">
        <select className="field" name="show" defaultValue={current?.show_answers ?? 'after_submit'}><option value="after_submit">Ngay sau khi nộp</option><option value="after_close">Sau khi bài đóng</option><option value="never">Không hiện</option></select>
      </Field>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="shuffle" defaultChecked={current?.shuffle ?? true} className="size-5 accent-brand" />Trộn câu và phương án cho từng học sinh</label>
      <Button type="submit" busy={save.isPending} className="w-full">{current ? 'Lưu lịch' : 'Giao bài'}</Button>
    </form>
  )
}
