import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ChartNoAxesColumn, CircleUserRound, Dumbbell, FileText, House, Library, LogOut, MessageSquareHeart, NotebookPen, Settings, UserCog, Users, type LucideIcon } from 'lucide-react'
import { createContext, Suspense, useContext, useEffect, useState, useSyncExternalStore } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { api, slowRequests } from '../lib/api'
import type { User } from '../lib/types'
import { prefetch } from '../lib/prefetch'
import { Skeleton } from './Skeleton'
import { Survey } from './Survey'

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => api.get<User>('/me'), staleTime: 5 * 60_000, retry: false })
export const UserCtx = createContext<User>(null!)
export const useUser = () => useContext(UserCtx)

export const Logo = () => (
  <span className="flex items-center gap-2 text-lg font-extrabold tracking-tight"><img src="/favicon.svg" alt="" className="size-8" />Ôn Toán</span>
)
export function WakeNotice() {
  const slow = useSyncExternalStore(slowRequests.subscribe, slowRequests.get)
  return slow ? <div role="status" className="fixed inset-x-0 top-0 z-50 bg-marker px-4 py-2 text-center text-sm font-semibold">Máy chủ đang khởi động, có thể mất tới một phút. Bạn chờ chút nhé.</div> : null
}
type Item = [string, string, LucideIcon]
const student: Item[] = [['/', 'Trang chủ', House], ['/luyen-tap', 'Luyện tập', Dumbbell], ['/cau-sai', 'Câu sai', NotebookPen], ['/tien-bo', 'Tiến bộ', ChartNoAxesColumn], ['/tai-khoan', 'Tài khoản', CircleUserRound]]
const teacher: Item[] = [['/', 'Tổng quan', House], ['/de', 'Đề thi', FileText], ['/ngan-hang', 'Ngân hàng', Library], ['/lop', 'Lớp học', Users], ['/tai-khoan', 'Tài khoản', CircleUserRound]]
const admin: Item[] = [['/', 'Tổng quan', House], ['/nguoi-dung', 'Người dùng', UserCog], ['/danh-gia', 'Đánh giá', MessageSquareHeart], ['/de', 'Đề thi', FileText], ['/ngan-hang', 'Ngân hàng', Library], ['/lop', 'Lớp học', Users], ['/cai-dat', 'Cài đặt', Settings], ['/tai-khoan', 'Tài khoản', CircleUserRound]]
/** Thanh dưới điện thoại chỉ đủ năm mục, phần còn lại mở từ nút Cài đặt ở đầu trang. */
const adminSmall = admin.filter(([to]) => !['/ngan-hang', '/lop', '/cai-dat'].includes(to))

export function Layout() {
  const u = useUser()
  const qc = useQueryClient()
  const items = { student, teacher, admin }[u.role]
  const [survey, setSurvey] = useState(false)
  // Trang đầu tải xong thì tải sẵn mã của các trang còn lại
  useEffect(() => { const t = setTimeout(() => items.forEach(([to]) => prefetch(to)), 1500); return () => clearTimeout(t) }, [items])
  const warm = (to: string) => ({ onPointerEnter: () => prefetch(to, qc, u.role), onFocus: () => prefetch(to, qc, u.role) })
  const logout = async () => {
    await api.post('/auth/logout').catch(() => {})
    qc.clear()
    location.assign('/')
  }
  return (
    <div className="lg:flex">
      <aside className="no-print sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-white p-4 lg:flex">
        <Link to="/" className="px-2 py-2"><Logo /></Link>
        <nav className="mt-6 grid gap-1">
          {items.map(([to, label, Icon]) => (
            <NavLink key={to} to={to} {...warm(to)} end={to === '/'} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand text-white' : 'text-soft hover:bg-brand-wash hover:text-brand'}`}><Icon className="size-5" />{label}</NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-line pt-4">
          <p className="truncate px-3 text-sm font-bold">{u.name}</p>
          <p className="px-3 text-xs text-soft">{{ admin: 'Quản trị viên', teacher: 'Giáo viên', student: 'Học sinh' }[u.role]}</p>
          {u.role === 'student' && <button type="button" onClick={() => setSurvey(true)} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-soft hover:bg-brand-wash hover:text-brand"><MessageSquareHeart className="size-4" />Góp ý</button>}
          <button type="button" onClick={logout} className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-soft hover:bg-pen-wash hover:text-pen"><LogOut className="size-4" />Đăng xuất</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="no-print flex items-center justify-between border-b border-line bg-white px-4 py-2.5 lg:hidden">
          <Link to="/"><Logo /></Link>
          <div className="flex">
            {u.role === 'admin' && <Link to="/cai-dat" aria-label="Cài đặt" className="grid size-10 place-items-center rounded-xl text-soft"><Settings className="size-5" /></Link>}
            {u.role === 'student' && <button type="button" onClick={() => setSurvey(true)} aria-label="Góp ý" className="grid size-10 place-items-center rounded-xl text-soft"><MessageSquareHeart className="size-5" /></button>}
            <button type="button" onClick={logout} aria-label="Đăng xuất" className="grid size-10 place-items-center rounded-xl text-soft"><LogOut className="size-5" /></button>
          </div>
        </header>
        <main className="page pt-6 pb-28 lg:py-8"><Suspense fallback={<Skeleton />}><Outlet /></Suspense></main>
      </div>
      <nav className="no-print fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {(u.role === 'admin' ? adminSmall : items).map(([to, label, Icon]) => (
          <NavLink key={to} to={to} {...warm(to)} end={to === '/'} className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 pt-2 pb-1.5 text-[11px] font-semibold ${isActive ? 'text-brand' : 'text-soft'}`}><Icon className="size-5.5" />{label}</NavLink>
        ))}
      </nav>
      {survey && <Survey onClose={() => setSurvey(false)} />}
    </div>
  )
}
