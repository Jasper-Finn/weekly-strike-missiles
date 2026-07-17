import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  // 防止 Vite 在 Tauri 打开时清除日志
  clearScreen: false,
  server: {
    port: 5173,
    strictPort: true,
  },
})
