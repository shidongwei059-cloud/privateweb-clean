import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { attachRooms } from './socket-server.js'

const host = process.env.CODEX_PREVIEW_HOST
const single = (mode) => mode === 'offline' || mode === 'encounters'
export default defineConfig(async ({ mode }) => ({
  base: './',
  publicDir: single(mode) ? false : 'public',
  define: {
    __ENCOUNTERS__:
      mode === 'encounters'
        ? JSON.stringify((await import('./tools/encounters.mjs')).previewChapters())
        : 'null',
  },
  // Keep the background builder separately cacheable on the web; only the
  // downloadable single-page edition needs a blob-backed worker.
  resolve: {
    alias: {
      '#room-worker':
        fileURLToPath(new URL('./src/render/room.worker.js', import.meta.url)) +
        (single(mode) ? '?worker&inline' : '?worker'),
    },
  },
  server: { port: 3000, strictPort: true, allowedHosts: host ? [host] : [] },
  plugins: [
    {
      name: 'floor-zero-homescreen',
      transformIndexHtml(html) {
        if (mode === 'encounters') return html.replace('<title>第零层 · 雨夜筒子楼', '<title>第零层 · 试胆')
        if (mode === 'offline') return
        return [
          { tag: 'link', attrs: { rel: 'manifest', href: './assets/game.webmanifest' }, injectTo: 'head' },
          { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './assets/seal192.png' }, injectTo: 'head' },
        ]
      },
    },
    {
      name: 'floor-zero-compression',
      apply: 'build',
      // Vite removes its temporary CSS hash marker during generateBundle.
      // Only compress the final bytes sent to clients without gzip.
      enforce: 'post',
      generateBundle(_, bundle) {
        if (single(mode)) return
        for (const file of Object.values(bundle)) {
          if (!/\.(css|js)$/.test(file.fileName)) continue
          const source = file.type === 'chunk' ? file.code : file.source
          if (source.length < 2048) continue
          this.emitFile({
            type: 'asset',
            fileName: file.fileName + '.gz',
            source: gzipSync(source, { level: 9 }),
          })
        }
      },
    },
    {
      name: 'floor-zero-rooms',
      apply: 'serve',
      configureServer(server) {
        if (!server.httpServer) return
        const rooms = attachRooms(server.httpServer)
        server.httpServer.once('close', () => rooms.close())
      },
    },
    ...(single(mode) ? [viteSingleFile()] : []),
  ],
  build: {
    outDir: mode === 'encounters' ? 'dist/try' : mode === 'offline' ? 'offline' : 'dist',
    chunkSizeWarningLimit: 1100,
  },
}))
