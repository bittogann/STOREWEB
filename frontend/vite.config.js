import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => ({
  // mode "demo": gộp toàn bộ thành 1 file HTML chạy không cần backend (npm run build:demo)
  plugins: mode === 'demo' ? [react(), viteSingleFile()] : [react()],
  server: { port: 5173 },
  build: mode === 'demo' ? { outDir: 'dist-demo' } : undefined,
}))
