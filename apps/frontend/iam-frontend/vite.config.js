import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.VITE_BACKEND_URL || 'http://localhost:8080'

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api/v1': { target: backend, changeOrigin: true },
        '/oauth2': { target: backend, changeOrigin: true },
        '/userinfo': { target: backend, changeOrigin: true },
      },
    },
  }
})