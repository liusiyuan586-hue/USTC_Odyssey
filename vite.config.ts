import { cpSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
const pages = ['index', 'world', 'rendering', 'gameplay'].map((n) => n + '.html')
export default defineConfig(({ mode }) => {
  const entry = pages.find((p) => p === mode + '.html') ?? pages[0]
  return {
    base: './',
    cacheDir: 'node_modules/.vite-' + mode,
    server: { strictPort: true, watch: { ignored: ['**/release/**'] } },
    optimizeDeps: { entries: [entry] },
    plugins: [
      {
        name: 'sandbox-home',
        writeBundle(options) {
          // Keep the unoptimized Blender export in the workspace only.
          if (options.dir)
            cpSync('public', options.dir, {
              recursive: true,
              filter: (src) => resolve(src) !== resolve('public/models/USTC_Gaoxin_v6_3.glb'),
            })
        },
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url === '/') req.url = '/' + entry
            next()
          })
        },
      },
    ],
    build: { copyPublicDir: false, rollupOptions: { input: pages } },
  }
})
