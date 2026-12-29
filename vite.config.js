import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { attachRooms } from './socket-server.js'

const host = process.env.CODEX_PREVIEW_HOST
export default defineConfig(({ mode }) => ({
  base: './',
  publicDir: mode === 'offline' ? false : 'public',
  // Keep the background builder separately cacheable on the web; only the
  // downloadable single-page edition needs a blob-backed worker.
  resolve: {
    alias: {
      '#room-worker':
        fileURLToPath(new URL('./src/render/room.worker.js', import.meta.url)) +
        (mode === 'offline' ? '?worker&inline' : '?worker'),
    },
  },
  server: { port: 3000, strictPort: true, allowedHosts: host ? [host] : [] },
  plugins: [
    {
      name: 'floor-zero-homescreen',
      transformIndexHtml() {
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
      generateBundle(_, bundle) {
        if (mode === 'offline') return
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
    ...(mode === 'offline' ? [viteSingleFile()] : []),
  ],
  build: { outDir: mode === 'offline' ? 'offline' : 'dist', chunkSizeWarningLimit: 1100 },
}))
