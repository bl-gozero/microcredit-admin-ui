import { fileURLToPath, URL } from 'node:url'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'API_PROXY_TARGET')
  const proxy = { '/api': env.API_PROXY_TARGET || 'http://127.0.0.1:2500' }
  const local = { host: '127.0.0.1', port: 2501, strictPort: true, proxy }
  return {
    plugins: [vueJsx()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: local,
    preview: local,
  }
})
