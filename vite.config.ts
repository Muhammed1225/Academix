import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const RENDER_API = 'https://academix-backend-8m9x.onrender.com'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // The live backend on Render by default. For a local one: API_TARGET=http://localhost:8080 npm run dev
  const target = loadEnv(mode, '.', 'API_TARGET').API_TARGET || RENDER_API

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target,
          // Render routes by Host; a local backend keeps the original one.
          changeOrigin: target.startsWith('https://'),
          configure: (proxy) => {
            // The live session cookie is Secure, which some browsers refuse on http://localhost.
            proxy.on('proxyRes', (res) => {
              const cookies = res.headers['set-cookie']
              if (cookies) res.headers['set-cookie'] = cookies.map((c: string) => c.replace(/;\s*Secure/i, ''))
            })
          },
        },
      },
    },
  }
})
