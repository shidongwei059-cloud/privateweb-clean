import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { readFileSync } from 'node:fs'
import { createGameServer } from './play.mjs'

function listen(server, port, host) {
  server.listen(port, host)
  return once(server, 'listening')
}

async function choosePort(request) {
  const ports = request ? [Number(request)] : [80, 3000]
  for (const port of ports) {
    if (![80, 3000].includes(port)) throw new Error('Expected port 80 or 3000')
    const server = createServer()
    try {
      await listen(server, port, '0.0.0.0')
      await new Promise((done) => server.close(done))
      return port
    } catch (e) {
      if (e.code !== 'EADDRINUSE') throw e
    }
  }
  throw new Error('No free game port. Existing services were left alone.')
}

async function probe(port) {
  const base = 'http://127.0.0.1:' + port
  async function get(route, status = 200) {
    const r = await fetch(base + route, {
      signal: AbortSignal.timeout(3000),
      redirect: 'error',
      headers: { Connection: 'close' },
    })
    assert.equal(r.status, status)
    return r.text()
  }
  assert.equal(await get('/healthz'), '{"ok":true}')
  assert.equal(await get('/'), readFileSync(new URL('./dist/index.html', import.meta.url), 'utf8'))
  await get('/try/', 404)
  await get('/play.mjs', 404)
  await get('/assets/game.webmanifest')
  const socket = new WebSocket('ws://127.0.0.1:' + port + '/room')
  try {
    await once(socket, 'open', { signal: AbortSignal.timeout(4000) })
  } finally {
    socket.close()
  }
}

const [, , op, arg] = process.argv
if (op === 'port') {
  console.log(await choosePort(arg))
} else if (op === 'test') {
  const { server, close } = createGameServer()
  try {
    await listen(server, 0, '127.0.0.1')
    await probe(server.address().port)
  } finally {
    close()
  }
} else if (op === 'live') {
  if (!['80', '3000'].includes(arg)) throw new Error('Invalid port')
  await probe(arg)
} else {
  throw new Error('Unknown probe')
}
