import type { Category } from './format'

export type Role = 'admin' | 'teacher' | 'student'
export type Kind = 'mcq' | 'tf' | 'short'
export type Level = 'NB' | 'TH' | 'VD' | 'VDC'
export type Answer = number | (boolean | null)[] | string | null
export interface User { id: string; email: string; name: string; role: Role; grade: number | null; streak_mail: boolean }
export interface Draft { kind: Kind; topic: string; level: Level; stem: string; options: string[]; answer: Answer; solution: string; points?: number }
export interface Question extends Draft { id: string; points: number; review_flag: string | null }
export interface BankQuestion extends Draft { id: string; grade: number; is_public: boolean; mine: boolean; total: number }
export interface ExamRow { id: string; title: string; grade: number; category: Category | null; duration_min: number | null; status: 'draft' | 'published'; updated_at: string; questions: number; flags: number; attempts: number }
export type ShowAnswers = 'after_submit' | 'after_close' | 'never'
export interface Assignment { id: string; class_id: string; class_name: string; opens_at: string; closes_at: string | null; max_attempts: number; shuffle: boolean; show_answers: ShowAnswers; submitted: number; students: number }
export interface Exam { id: string; title: string; description: string; grade: number; category: Category | null; duration_min: number | null; status: 'draft' | 'published'; attempts: number; questions: Question[]; assignments: Assignment[] }
export interface ClassRow { id: string; name: string; grade: number; students: number; assignments: number }
export interface Rate { topic: string; total: number; rate: number }
export interface LevelRate { level: Level; total: number; rate: number }
export interface Week { monday: string; attempts: number }
export interface KindRate { kind: Kind; total: number; rate: number; correct: number; partial: number; blank: number }
export interface Try { id: string; score: number; submitted_at: string; practice: boolean }
export interface Stats {
  attempts: number; average: number | null; best: number | null; seconds: number; streak?: number
  series: { id: string; title: string; kind: string; submitted_at: string; score: number }[]
  topics: Rate[]; levels: LevelRate[]; kinds: KindRate[]; weeks: Week[]
}
export interface AttemptQuestion {
  id: string; kind: Kind; stem: string; options: string[]; points: number; response: Answer; flagged: boolean
  topic?: string; level?: Level; answer?: Answer; solution?: string; earned?: number; correct?: boolean
}
export interface Attempt {
  id: string; exam_id: string; assignment_id: string | null; practice_of: string | null; title: string; kind: 'exam' | 'practice'; student: string
  started_at: string; deadline_at: string | null; submitted_at: string | null; server_now: string; score: number | null; tab_leaves: number
  reviewable: boolean; show_answers: ShowAnswers | null; closes_at: string | null; tries: Try[]; questions?: AttemptQuestion[]
}
export interface AiStatus { enabled: boolean; generate: { used: number; limit: number }; chat: { used: number; limit: number } }
