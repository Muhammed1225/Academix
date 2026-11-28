import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api/auth': 'http://localhost:3001',
      '/api/events': 'http://localhost:3001',
      '/api/notifications': 'http://localhost:3001',
      '/api/people': 'http://localhost:3001',
    },
  },
})
