import { existsSync } from 'node:fs'
import { normalize, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'

const baseSrc = fileURLToPath(new URL('../admin/src', import.meta.url))
const proSrc = fileURLToPath(new URL('./src', import.meta.url))

// 本地开发：页面没有经过服务器渲染，由这里提供 config.js（GV_API、GV_SECURE、GV_BACKEND 环境变量）。
function devConfig(): Plugin {
  return {
    name: 'dev-config',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/config.js', (_req, res) => {
        res.setHeader('Content-Type', 'text/javascript')
        res.end(
          `window.APP_CONFIG=${JSON.stringify({
            api: process.env.GV_API || '/api/dev',
            secure_path: process.env.GV_SECURE || '',
            theme: { id: 'gvboard-pro' },
          })}`,
        )
      })
    },
  }
}

// 编译期主题覆写插件：优先解析 admin-pro/src 下的 Pro 定制页面与组件，其余无缝复用 admin/src 完整业务模块。
function themeOverlay(baseDir: string, proDir: string): Plugin {
  const normBase = normalize(baseDir).replace(/\\/g, '/')
  return {
    name: 'gvboard-admin-pro-overlay',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!importer || source.startsWith('\0') || source.startsWith('@base/')) return null
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true })
      if (!resolved) return null
      const qIdx = resolved.id.indexOf('?')
      const rawPath = qIdx >= 0 ? resolved.id.slice(0, qIdx) : resolved.id
      const query = qIdx >= 0 ? resolved.id.slice(qIdx) : ''
      const normPath = normalize(rawPath).replace(/\\/g, '/')
      if (!normPath.startsWith(normBase + '/')) return null
      const rel = normPath.slice(normBase.length + 1)
      const candidate = resolve(proDir, rel)
      if (!existsSync(candidate)) return null
      const normCandidate = normalize(candidate).replace(/\\/g, '/')
      const normImporter = normalize(importer.split('?', 1)[0]).replace(/\\/g, '/')
      if (normCandidate === normImporter) return null
      return normCandidate + query
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [themeOverlay(baseSrc, proSrc), vue(), tailwindcss(), devConfig()],
  resolve: {
    alias: {
      '@gv/shared': fileURLToPath(new URL('../shared/src', import.meta.url)),
      '@pro': proSrc,
      '@base': baseSrc,
      '@': baseSrc,
    },
  },
  server: {
    proxy: { '/api': process.env.GV_BACKEND || 'http://127.0.0.1:8080' },
  },
  build: {
    outDir: '../../internal/web/admin-pro',
    emptyOutDir: true,
    assetsDir: 'assets',
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('echarts') || id.includes('zrender')) return 'charts'
          if (id.includes('@codemirror') || id.includes('@lezer') || id.includes('node_modules/codemirror') || id.includes('crelt') || id.includes('style-mod') || id.includes('w3c-keyname')) return 'editor'
          if (id.includes('reka-ui') || id.includes('@floating-ui') || id.includes('@tanstack')) return 'ui'
          if (id.includes('node_modules')) return 'vendor'
        },
      },
    },
  },
})
