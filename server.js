import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { lstat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { pipeline } from 'node:stream'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { attachRooms } from './socket-server.js'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary',
}
const build = fileURLToPath(new URL('./dist/', import.meta.url))

function acceptsGzip(value = '') {
  return value.split(',').some((entry) => {
    const [method, quality] = entry.trim().split(/\s*;\s*/)
    if (method.toLowerCase() !== 'gzip') return false
    return quality === undefined || Number(quality.replace(/^q\s*=\s*/i, '')) > 0
  })
}

async function serve(req, res, root) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-store')
  function empty(status) {
    res.writeHead(status)
    res.end()
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD')
    return empty(405)
  }
  const path = req.url.split('?')[0]
  if (path === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    return res.end('{"ok":true}')
  }
  // Only the entry points and built assets are public. No fallback to the
  // workspace, directory indexes, source maps, or arbitrary decoded paths.
  const entry = path === '/' || path === '/index.html'
  const trial = path === '/try' || path === '/try/' || path === '/try/index.html'
  if (!entry && !trial && !/^\/assets\/[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(path)) return empty(404)
  const filename = entry ? 'index.html' : trial ? 'try/index.html' : path.slice(1)
  const mime = types[extname(filename)]
  if (!mime) return empty(404)
  let target = join(root, filename)
  let file
  try {
    file = await lstat(target)
  } catch {
    return empty(404)
  }
  if (!file.isFile()) return empty(404)
  const hashed = /-[\w-]{8,}\.[a-z0-9]+$/i.test(filename)
  if (hashed && /\.(js|css)$/.test(filename)) {
    res.setHeader('Vary', 'Accept-Encoding')
    if (acceptsGzip(req.headers['accept-encoding'])) {
      const gz = await lstat(target + '.gz').catch(() => null)
      if (gz?.isFile()) {
        file = gz
        target += '.gz'
        res.setHeader('Content-Encoding', 'gzip')
      }
    }
  }
  res.writeHead(200, {
    'Content-Type': mime,
    'Content-Length': file.size,
    'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
  })
  if (req.method === 'HEAD') return res.end()
  pipeline(createReadStream(target), res, () => {})
}

export function createGameServer({ dist = build, ...options } = {}) {
  const server = createServer((req, res) => {
    serve(req, res, dist).catch(() => {
      if (!res.headersSent) res.writeHead(500)
      res.end()
    })
  })
  const rooms = attachRooms(server, { ...options, standalone: true })
  function close() {
    rooms.close()
    server.close()
  }
  return { server, close }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.env.PORT || 3000)
  const host = process.env.HOST || '0.0.0.0'
  const { server, close } = createGameServer()
  server.listen(port, host, () => {
    const { address, port: activePort } = server.address()
    console.log('《第零层》联机服务器已启动，端口 ' + activePort)
    console.log('单人试胆可在下方网址末尾加上 try/')
    if (address === '0.0.0.0' || address === '127.0.0.1') {
      console.log('本机游戏  http://127.0.0.1:' + activePort + '/')
    }
    // Show private LAN instructions to the person running the process only.
    // No network interface data is served by HTTP or WebSocket.
    for (const card of Object.values(networkInterfaces()).flat()) {
      if (!card || card.internal || card.family !== 'IPv4') continue
      if (address !== '0.0.0.0' && card.address !== address) continue
      if (!/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(card.address)) continue
      console.log('同网访问  http://' + card.address + ':' + activePort + '/')
    }
  })
  process.once('SIGINT', close)
  process.once('SIGTERM', close)
}
