import { defineConfig } from '@playwright/test'
// No CI usa o Chromium do próprio Playwright. Localmente, defina CHROMIUM_PATH para um binário existente.
export default defineConfig({
  testDir: 'e2e', timeout: 30000, retries: 1,
  use: { baseURL: 'http://localhost:4173/Yogita/', launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH, args: ['--no-sandbox'] } : {} },
  projects: [{ name: 'celular-360', use: { viewport: { width: 360, height: 760 } } }, { name: 'tablet-768', use: { viewport: { width: 768, height: 1024 } } }, { name: 'notebook-1280', use: { viewport: { width: 1280, height: 800 } } }],
  webServer: { command: 'npm run build && npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/Yogita/', reuseExistingServer: true, timeout: 120000, env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_ANON_KEY: '' } },
})
