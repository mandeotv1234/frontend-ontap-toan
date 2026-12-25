export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Render bản miễn phí ngủ khi vắng khách; báo cho người dùng biết khi phải chờ lâu. */
let waiting = 0
const listeners = new Set<() => void>()
const notify = (d: number) => {
  waiting += d
  listeners.forEach((f) => f())
}
export const slowRequests = {
  subscribe: (f: () => void) => (listeners.add(f), () => void listeners.delete(f)),
  get: () => waiting > 0,
}

const failure = async (r: Response) =>
  new ApiError(
    r.status,
    await r.json().then(
      (b) => b.error,
      () => (r.status >= 500 ? 'Máy chủ chưa phản hồi, hãy thử lại sau ít giây' : 'Dữ liệu gửi lên không hợp lệ'),
    ),
  )

async function send(method: string, path: string, body?: unknown, extra?: RequestInit) {
  let slow = false
  const timer = setTimeout(() => ((slow = true), notify(1)), 4000)
  try {
    return await fetch('/api' + path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      ...extra,
    })
  } catch {
    throw new ApiError(0, 'Mất kết nối mạng, hãy kiểm tra Internet')
  } finally {
    clearTimeout(timer)
    if (slow) notify(-1)
  }
}
async function call<T>(method: string, path: string, body?: unknown, extra?: RequestInit): Promise<T> {
  const r = await send(method, path, body, extra)
  if (!r.ok) throw await failure(r)
  return r.json()
}
export const api = {
  get: <T>(path: string) => call<T>('GET', path),
  post: <T = unknown>(path: string, body: unknown = {}, extra?: RequestInit) => call<T>('POST', path, body, extra),
  put: <T = unknown>(path: string, body: unknown = {}, extra?: RequestInit) => call<T>('PUT', path, body, extra),
  del: <T = unknown>(path: string) => call<T>('DELETE', path),
}

/** Thu nhỏ hình ngay trên máy trước khi gửi, trả về đoạn Markdown để chèn vào câu hỏi. */
export async function uploadImage(file: Blob) {
  const bmp = await createImageBitmap(file).catch(() => {
    throw new ApiError(400, 'Không đọc được hình này, hãy thử PNG hoặc JPG')
  })
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * scale), height: Math.round(bmp.height * scale) })
  const g = canvas.getContext('2d')!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.85))
  let blob = await encode('image/webp')
  // Safari cũ không xuất được WebP mà trả về PNG rất nặng.
  if (blob?.type !== 'image/webp') blob = await encode('image/jpeg')
  const r = await send('POST', '/images', undefined, { body: blob })
  if (!r.ok) throw await failure(r)
  return ((await r.json()) as { markdown: string }).markdown
}

/** Đọc câu trả lời của AI theo từng đoạn. */
export async function streamChat(path: string, message: string, onText: (t: string) => void) {
  const r = await send('POST', path, { message })
  if (!r.ok) throw await failure(r)
  const reader = r.body!.pipeThrough(new TextDecoderStream()).getReader()
  let buffer = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) throw new ApiError(0, 'Mất kết nối với AI giữa chừng, hãy thử lại')
    buffer += value
    const events = buffer.split('\n\n')
    buffer = events.pop()!
    for (const e of events) {
      const data = e.split('\n').find((l) => l.startsWith('data:'))
      if (!data) continue
      const m = JSON.parse(data.slice(5)) as { text?: string; error?: string; done?: boolean }
      if (m.error) throw new ApiError(502, m.error)
      if (m.text) onText(m.text)
      if (m.done) return
    }
  }
}
