import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const { ACCOUNTABLE_API_PORT: apiPort = '8000', ACCOUNTABLE_WEB_PORT: webPort = '5173' } = process.env

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Two servers can't share a cache. The browser tests get their own, so they also run while the app is open.
  cacheDir: webPort === '5173' ? undefined : `node_modules/.vite-${webPort}`,
  server: {
    host: '127.0.0.1',
    port: Number(webPort),
    strictPort: true,
    proxy: { '/api': `http://127.0.0.1:${apiPort}` },
  },
  test: {
    // The setup check in scripts/ is tested here too. Other folders in the repo are not ours to run.
    dir: fileURLToPath(new URL('..', import.meta.url)),
    include: ['frontend/src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs'],
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    coverage: {
      include: ['src/**/*.{ts,tsx}', '../scripts/*.mjs'],
      exclude: ['**/*.test.*', 'src/test-*'],
      allowExternal: true,
      reporter: [['text', { skipFull: true }]],
      thresholds: { statements: 80, branches: 80, functions: 80, lines: 80 },
    },
  },
})
