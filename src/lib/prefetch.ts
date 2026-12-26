import type { QueryClient } from '@tanstack/react-query'
import { api } from './api'

const student = () => import('../pages/student')
const teacher = () => import('../pages/teacher')
const account = () => import('../pages/Account')
const admin = () => import('../pages/Admin')
/** Mã trang và dữ liệu chính của từng mục menu; khóa và đường dẫn phải trùng với useQuery trong trang đó. */
const pages: Record<string, { code: () => Promise<unknown>; data?: [string, string][] }> = {
  '/luyen-tap': { code: student, data: [['topics', '/topics'], ['ai', '/ai/status']] },
  '/cau-sai': { code: student, data: [['mistakes', '/student/mistakes']] },
  '/tien-bo': { code: student, data: [['stats', '/student/stats'], ['history', '/student/history']] },
  '/de': { code: teacher, data: [['exams', '/exams']] },
  '/ngan-hang': { code: () => import('../pages/Bank'), data: [['topics', '/topics']] },
  '/lop': { code: teacher, data: [['classes', '/classes']] },
  '/tai-khoan': { code: account },
  '/nguoi-dung': { code: admin },
  '/danh-gia': { code: admin },
  '/cai-dat': { code: admin },
}
const home = { student: [['rooms', '/student/classes'], ['tasks', '/student/assignments'], ['stats', '/student/stats']], teacher: [['home', '/teacher/home']], admin: [] as string[][] }

/** Tải trước khi người dùng vừa rê chuột hoặc chạm vào menu. Không có `qc` thì chỉ tải mã trang. */
export function prefetch(to: string, qc?: QueryClient, role?: string) {
  const page = pages[to]
  page?.code().catch(() => {})
  const data = to === '/' ? home[role as keyof typeof home] : page?.data
  if (qc) data?.forEach(([key, url]) => void qc.prefetchQuery({ queryKey: [key], queryFn: () => api.get(url), staleTime: 30_000 }))
}
