import { clock } from '../lib/format'

export const AiProgress = ({ step, seconds }: { step?: string; seconds: number }) => (
  <div role="status" className="grid-paper rounded-2xl border border-line p-3">
    <div className="rounded-xl bg-white px-6 py-8 text-center">
      <svg viewBox="0 0 120 50" className="mx-auto h-14" aria-hidden>
        <path d="M4 34h16l10 12 18-40h68" fill="none" stroke="var(--color-brand)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1">
          <animate attributeName="stroke-dashoffset" values="1;0;0" keyTimes="0;.7;1" dur="2.2s" repeatCount="indefinite" />
        </path>
      </svg>
      <p className="mt-3 font-bold">{step ?? 'Đang gửi yêu cầu'}</p>
      <p className="mt-1 text-sm text-soft">Đã chạy {clock(seconds)}. Đề nhiều câu có thể mất vài phút.</p>
    </div>
  </div>
)
