import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Trên Vercel, vercel.json chuyển /api sang Render y như vậy, nên cookie luôn cùng tên miền.
  server: { proxy: { '/api': process.env.API_URL ?? 'http://localhost:8080' } },
})
