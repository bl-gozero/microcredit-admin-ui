import { fileURLToPath, URL } from 'node:url'
import { execFileSync } from 'node:child_process'
import vueJsx from '@vitejs/plugin-vue-jsx'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode, command, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), ['API_PROXY_TARGET', 'ADMIN_API_PROXY_TARGET'])
  let target = env.ADMIN_API_PROXY_TARGET || env.API_PROXY_TARGET
  if (command === 'serve' && !isPreview) {
    const address = execFileSync('go', ['run','./cmd/server','-print-address'], {
      cwd: fileURLToPath(new URL('../api', import.meta.url)), encoding:'utf8',
      stdio:['ignore','pipe','inherit'],
    }).trim().replace(/^(0\.0\.0\.0|\[::\]|):/,'127.0.0.1:')
    target ||= 'http://' + address
  }
  const proxy = { '/api': { target: target || 'http://127.0.0.1:2500', changeOrigin: !!env.ADMIN_API_PROXY_TARGET, ws: true } }
  const local = { host: '127.0.0.1', port: 2501, strictPort: true, proxy }
  return {
    plugins: [vueJsx()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: local,
    preview: local,
  }
})
