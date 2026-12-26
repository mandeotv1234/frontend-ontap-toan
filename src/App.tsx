import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Layout, useMe, UserCtx, WakeNotice } from './components/Layout'
import { AppSkeleton } from './components/Skeleton'
import { Button, Empty, LinkButton } from './components/ui'
import { ApiError } from './lib/api'
import { Welcome } from './pages/Welcome'

const S = () => import('./pages/student')
const T = () => import('./pages/teacher')
const StudentHome = lazy(() => S().then((m) => ({ default: m.StudentHome })))
const StudentClass = lazy(() => S().then((m) => ({ default: m.StudentClass })))
const Practice = lazy(() => S().then((m) => ({ default: m.Practice })))
const Mistakes = lazy(() => S().then((m) => ({ default: m.Mistakes })))
const Progress = lazy(() => S().then((m) => ({ default: m.Progress })))
const TakeExam = lazy(() => import('./pages/TakeExam').then((m) => ({ default: m.TakeExam })))
const Review = lazy(() => import('./pages/Review').then((m) => ({ default: m.Review })))
const TeacherHome = lazy(() => T().then((m) => ({ default: m.TeacherHome })))
const Exams = lazy(() => T().then((m) => ({ default: m.Exams })))
const Classes = lazy(() => T().then((m) => ({ default: m.Classes })))
const ClassPage = lazy(() => T().then((m) => ({ default: m.ClassPage })))
const StudentPage = lazy(() => T().then((m) => ({ default: m.StudentPage })))
const Results = lazy(() => T().then((m) => ({ default: m.Results })))
const CreateExam = lazy(() => import('./pages/CreateExam').then((m) => ({ default: m.CreateExam })))
const EditExam = lazy(() => import('./pages/EditExam').then((m) => ({ default: m.EditExam })))
const PrintExam = lazy(() => import('./pages/EditExam').then((m) => ({ default: m.PrintExam })))
const Bank = lazy(() => import('./pages/Bank').then((m) => ({ default: m.Bank })))
const Account = lazy(() => import('./pages/Account').then((m) => ({ default: m.Account })))
const A = () => import('./pages/Admin')
const AdminHome = lazy(() => A().then((m) => ({ default: m.AdminHome })))
const AdminUsers = lazy(() => A().then((m) => ({ default: m.AdminUsers })))
const AdminFeedback = lazy(() => A().then((m) => ({ default: m.AdminFeedback })))
const AdminSettings = lazy(() => A().then((m) => ({ default: m.AdminSettings })))

export function App() {
  const me = useMe()
  const signedOut = me.data === null || (me.error instanceof ApiError && me.error.status === 401)
  let page
  if (signedOut) page = <Welcome />
  else if (me.data) {
    const student = me.data.role === 'student', admin = me.data.role === 'admin'
    page = (
      <UserCtx value={me.data}>
        <Suspense fallback={<AppSkeleton />}>
          <Routes>
            {student && <Route path="/lam-bai/:id" element={<TakeExam />} />}
            {!student && <Route path="/de/:id/in" element={<PrintExam />} />}
            <Route element={<Layout />}>
              {student ? (
                <>
                  <Route index element={<StudentHome />} />
                  <Route path="/lop/:id" element={<StudentClass />} />
                  <Route path="/luyen-tap" element={<Practice />} />
                  <Route path="/cau-sai" element={<Mistakes />} />
                  <Route path="/tien-bo" element={<Progress />} />
                </>
              ) : (
                <>
                  <Route index element={admin ? <AdminHome /> : <TeacherHome />} />
                  <Route path="/de" element={<Exams />} />
                  <Route path="/de/moi" element={<CreateExam />} />
                  <Route path="/de/:id" element={<EditExam />} />
                  <Route path="/ngan-hang" element={<Bank />} />
                  <Route path="/lop" element={<Classes />} />
                  <Route path="/lop/:id" element={<ClassPage />} />
                  <Route path="/hoc-sinh/:id" element={<StudentPage />} />
                  <Route path="/ket-qua/:id" element={<Results />} />
                </>
              )}
              <Route path="/bai-lam/:id" element={<Review />} />
              <Route path="/tai-khoan" element={<Account />} />
              {admin && (
                <>
                  <Route path="/nguoi-dung" element={<AdminUsers />} />
                  <Route path="/danh-gia" element={<AdminFeedback />} />
                  <Route path="/cai-dat" element={<AdminSettings />} />
                  <Route path="/quan-tri" element={<Navigate to="/" replace />} />
                </>
              )}
              <Route path="/dang-nhap" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Empty title="Không có trang này"><LinkButton to="/">Về trang chủ</LinkButton></Empty>} />
            </Route>
          </Routes>
        </Suspense>
      </UserCtx>
    )
  } else if (me.error) page = <div className="mx-auto max-w-md px-4 py-20"><Empty title={me.error.message}><Button onClick={() => me.refetch()} busy={me.isFetching}>Thử lại</Button></Empty></div>
  else page = <AppSkeleton />
  return <><WakeNotice />{page}</>
}
