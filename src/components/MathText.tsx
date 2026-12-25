import 'katex/dist/katex.min.css'
import { memo } from 'react'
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

export const MathText = memo(function MathText({ children, className = '' }: { children: string; className?: string }) {
  return (
    <div className={`math ${className}`}>
      <Markdown remarkPlugins={[remarkGfm, remarkMath, remarkBreaks]} rehypePlugins={[[rehypeKatex, { strict: false, throwOnError: false }]]}>
        {normalize(children)}
      </Markdown>
    </div>
  )
})
