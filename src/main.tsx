import '@fontsource/be-vietnam-pro/400.css'
import '@fontsource/be-vietnam-pro/500.css'
import '@fontsource/be-vietnam-pro/600.css'
import '@fontsource/be-vietnam-pro/700.css'
import '@fontsource/be-vietnam-pro/800.css'
import './index.css'
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { UiProvider } from './components/ui'
import { ApiError } from './lib/api'

// Phiên hết hạn ở bất kỳ đâu cũng đưa về màn hình đăng nhập.
const onError = (e: Error) => {
  if (e instanceof ApiError && e.status === 401 && qc.getQueryData(['me'])) qc.setQueryData(['me'], null)
}
const qc = new QueryClient({
  queryCache: new QueryCache({ onError }),
  mutationCache: new MutationCache({ onError }),
  defaultOptions: { queries: { staleTime: 10_000, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) } },
})
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={qc}>
      <BrowserRouter><UiProvider><App /></UiProvider></BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
