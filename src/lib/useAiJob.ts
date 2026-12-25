import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useUi } from '../components/ui'
import { api } from './api'

interface Job { id: string; status: 'running' | 'done' | 'failed'; step: string; exam_id: string | null; error: string | null; seconds: number }
/** Tạo đề mất vài phút. Lưu mã việc vào sessionStorage để tải lại trang vẫn theo dõi tiếp. */
export function useAiJob(onDone: (examId: string) => void) {
  const [id, setId] = useState(() => sessionStorage.getItem('ai-job'))
  const [busy, setBusy] = useState(false)
  const { toast } = useUi()
  const qc = useQueryClient()
  const done = useRef(onDone)
  useEffect(() => void (done.current = onDone))
  const job = useQuery({ queryKey: ['job', id], queryFn: () => api.get<Job>(`/ai/jobs/${id}`), enabled: !!id, refetchInterval: 2500, gcTime: 0 })
  const { data, error } = job
  useEffect(() => {
    if (!id || (!error && (!data || data.status === 'running'))) return
    sessionStorage.removeItem('ai-job')
    setId(null)
    void qc.invalidateQueries({ queryKey: ['ai'] })
    if (data?.exam_id) done.current(data.exam_id)
    else toast(data?.error ?? error?.message ?? 'Không tạo được đề', true)
  }, [id, data, error, qc, toast])
  const start = async (prompt: string, grade: number | null) => {
    setBusy(true)
    try {
      const r = await api.post<{ id: string }>('/ai/exams', { prompt, grade })
      sessionStorage.setItem('ai-job', r.id)
      setId(r.id)
    } catch (e) {
      toast((e as Error).message, true)
    } finally {
      setBusy(false)
    }
  }
  return { start, running: busy || !!id, step: data?.step, seconds: data?.seconds ?? 0 }
}
