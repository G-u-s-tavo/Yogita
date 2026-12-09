import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Em desenvolvimento (npm run dev) o app abre em http://localhost:5173/ .
// No build de produção a base é o nome do repositório (GitHub Pages); mude com VITE_BASE se o repositório tiver outro nome.
export default defineConfig(({ command, isPreview }) => ({
  // 'serve' = npm run dev (raiz). O preview serve o build final, então usa a mesma base do build.
  base: process.env.VITE_BASE ?? (command === 'serve' && !isPreview ? '/' : '/Yogita/'),
  plugins: [react()],
  build: {
    target: 'es2020', sourcemap: false,
    rollupOptions: { output: { manualChunks(id: string) {
      if (id.includes('@supabase')) return 'supa'
      if (id.includes('dexie')) return 'dexie'
      if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) return 'vendor'
      return undefined
    } } },
  },
  test: { environment: 'node', globals: true, include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup.ts'] },
}) as never)
