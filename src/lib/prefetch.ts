import type { QueryClient } from '@tanstack/react-query'
import { api } from './api'

const student = () => import('../pages/student')
const teacher = () => import('../pages/teacher')
const account = () => import('../pages/Account')
/** Mã trang và dữ liệu chính của từng mục menu; khóa và đường dẫn phải trùng với useQuery trong trang đó. */
const pages: Record<string, { code: () => Promise<unknown>; data?: [string, string][] }> = {
  '/luyen-tap': { code: student, data: [['topics', '/topics'], ['ai', '/ai/status']] },
  '/cau-sai': { code: student, data: [['mistakes', '/student/mistakes']] },
  '/tien-bo': { code: student, data: [['stats', '/student/stats'], ['history', '/student/history']] },
  '/de': { code: teacher, data: [['exams', '/exams']] },
  '/ngan-hang': { code: () => import('../pages/Bank'), data: [['topics', '/topics']] },
  '/lop': { code: teacher, data: [['classes', '/classes']] },
  '/tai-khoan': { code: account },
  '/quan-tri': { code: account },
}
const home = { student: [['rooms', '/student/classes'], ['tasks', '/student/assignments'], ['stats', '/student/stats']], teacher: [['home', '/teacher/home']] }

/** Tải trước khi người dùng vừa rê chuột hoặc chạm vào menu. Không có `qc` thì chỉ tải mã trang. */
export function prefetch(to: string, qc?: QueryClient, role?: string) {
  const page = pages[to]
  page?.code().catch(() => {})
  const data = to === '/' ? home[role === 'student' ? 'student' : 'teacher'] : page?.data
  if (qc) data?.forEach(([key, url]) => void qc.prefetchQuery({ queryKey: [key], queryFn: () => api.get(url), staleTime: 30_000 }))
}
