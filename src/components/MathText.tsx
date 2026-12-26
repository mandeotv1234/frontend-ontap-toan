import 'katex/dist/katex.min.css'
import { createContext, memo, useContext, useState } from 'react'
import Markdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import remarkBreaks from 'remark-breaks'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'

/** remark-math chỉ coi $$ là công thức đứng riêng khi nằm trên dòng của nó. */
const normalize = (s: string) =>
  s
    .replace(/\\\[([\s\S]+?)\\\]/g, (_, m) => `$$${m}$$`)
    .replace(/\\\(([\s\S]+?)\\\)/g, (_, m) => `$${m}$`)
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => `\n\n$$\n${m.trim()}\n$$\n\n`)

/** Trang in cần tải hết hình ngay, nơi khác chỉ tải khi cuộn gần tới. */
export const EagerImages = createContext(false)
function Picture({ src, alt }: { src?: string; alt?: string }) {
  const eager = useContext(EagerImages)
  const [state, setState] = useState<'wait' | 'ok' | 'bad'>('wait')
  if (state === 'bad') return <span className="my-1 block rounded-lg bg-paper px-3 py-6 text-center text-sm text-soft">Không tải được hình</span>
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className={state === 'wait' ? 'bone min-h-40 w-full max-w-md' : 'appear'} ref={(el) => { if (el?.complete && el.naturalWidth) setState('ok') }} onLoad={() => setState('ok')} onError={() => setState('bad')} />
}
const components = { img: ({ src, alt }: { src?: string | Blob; alt?: string }) => <Picture key={String(src)} src={src as string} alt={alt} /> }

export const MathText = memo(function MathText({ children, className = '' }: { children: string; className?: string }) {
  return (
    <div className={`math ${className}`}>
      <Markdown components={components} remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]} rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}>
        {normalize(children)}
      </Markdown>
    </div>
  )
})
