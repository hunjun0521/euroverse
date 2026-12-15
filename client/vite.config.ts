import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: ['yjs', 'y-webrtc', 'lib0'],
  },
  server: {
    host: '0.0.0.0',
    port: 4521,
    proxy: {
      '/socket.io': {
        target: 'http://127.0.0.1:4522',
        ws: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4521,
  },
})
