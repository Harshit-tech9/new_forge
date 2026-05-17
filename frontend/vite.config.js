import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Default 8001 avoids conflict with war_room_app (port 8000) in this monorepo
const backendPort = process.env.INSIGHT_FORGE_PORT || '8001'
const backendOrigin = `http://127.0.0.1:${backendPort}`

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: '../backend/static',
    emptyOutDir: true
  },
  server: {
    proxy: {
      '/api': {
        target: backendOrigin,
        changeOrigin: true
      },
      '/ws': {
        target: `ws://127.0.0.1:${backendPort}`,
        ws: true,
        changeOrigin: true
      }
    }
  }
})