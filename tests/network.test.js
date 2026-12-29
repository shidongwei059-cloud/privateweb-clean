import test from 'node:test'
import assert from 'node:assert/strict'
import { on, once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { WebSocket } from 'ws'
import { createGameServer } from '../server.js'
import { connectGame } from '../src/net.js'

// Keep the transport tests independent of room layouts, story content and rendering.
function fakeEngine() {
  return {
    createGame(options) {
      const players = Object.fromEntries(
        options.roster.map((p) => [p.id, { ...p, room: 'hall', offline: false }]),
      )
      return (this.state = { status: 'playing', players, options, steps: 0, inputs: {}, actions: [] })
    },
    step(s, dt, inputs) {
      s.steps++
      s.dt = dt
      s.inputs = inputs
      if (s.timeout) s.status = 'lost'
    },
    act(s, id, action) {
      s.actions.push({ id, action })
      if (action.type === 'use') s.players[id].room = 'ward'
      if (action.type === 'focus') s.players[id].hidden = action.value
      if (action.type === 'solve') s.status = 'won'
      if (action.type === 'escape') s.timeout = true
    },
    dropPlayer(s, id) {
      delete s.players[id]
    },
  }
}

async function fixture(t, options = {}) {
  const engine = fakeEngine()
  const { server, close } = createGameServer({ engine, ...options })
  t.after(close)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port
  const url = 'ws://' + host + '/room'
  async function peer(perMessageDeflate = true) {
    const ws = new WebSocket(url, { origin: 'http://' + host, perMessageDeflate })
    const packets = on(ws, 'message', { close: ['close'] })
    const closed = once(ws, 'close')
    await once(ws, 'open')
    const send = (msg) => ws.send(JSON.stringify(msg))
    async function next(type, match = () => true) {
      for (;;) {
        const { value, done } = await packets.next()
        assert.ok(!done, 'closed while waiting for ' + type)
        const msg = JSON.parse(value[0])
        if (!type || (msg.type === type && match(msg))) return msg
      }
    }
    return {
      ws,
      closed,
      send,
      next,
      async lobby(check = () => true) {
        return (await next('lobby', (p) => check(p.lobby))).lobby
      },
      async state(check = () => true) {
        return (await next('state', (p) => check(p.state))).state
      },
      async enter(request) {
        send(request)
        const ticket = await next()
        assert.equal(ticket.type, 'ticket')
        const msg = await next()
        assert.equal(msg.type, 'lobby')
        return { ...ticket, lobby: msg.lobby }
      },
    }
  }
  return { engine, host, url, peer }
}
async function pair(t, options) {
  const fixtureData = await fixture(t, options)
  const a = await fixtureData.peer(),
    b = await fixtureData.peer()
  const first = await a.enter({ type: 'create', name: '陈桥', difficulty: 'nightmare', mode: 'challenge' })
  const second = await b.enter({ type: 'join', name: '杨雨', code: first.code })
  await a.lobby()
  a.send({ type: 'start' })
  for (const client of [a, b]) {
    const lobby = await client.next()
    assert.equal(lobby.lobby.phase, 'playing')
    const initial = await client.next()
    assert.equal(initial.state.status, 'playing')
    assert.equal(initial.state.steps, 0)
    assert.equal(initial.state.options.seed >>> 0, initial.state.options.seed)
    assert.equal(initial.state.options.mode, 'challenge')
    assert.equal(initial.state.options.difficulty, 'nightmare')
    assert.ok(!JSON.stringify(initial).includes(first.resumeToken))
    assert.ok(!JSON.stringify(initial).includes(second.resumeToken))
  }
  return { ...fixtureData, a, b, first, second }
}
const options = { timeout: 6000 }

test('compressed and uncompressed clients receive identical complete snapshots', options, async (t) => {
  const { peer } = await fixture(t)
  const a = await peer()
  const b = await peer(false)
  assert.equal(a.ws.extensions, 'permessage-deflate')
  assert.equal(b.ws.extensions, '')
  const { code } = await a.enter({ type: 'create' })
  await b.enter({ type: 'join', code })
  a.send({ type: 'start' })
  const identical = async () => {
    const [compressed, raw] = await Promise.all([a.state(), b.state()])
    assert.deepEqual(compressed, raw)
    return raw
  }
  await identical()
  a.send({ type: 'input', input: { room: 'hall', x: 0, z: -1, yaw: 1.1 } })
  let current
  do current = await identical()
  while (!current.inputs[1])
  b.send({ type: 'action', action: { type: 'solve' } })
  do current = await identical()
  while (current.status !== 'won')
  assert.equal(current.actions.at(-1).id, '2')
})

test('four ordered slots, private tickets, sanitized names and voluntary host transfer', options, async (t) => {
  const { peer } = await fixture(t)
  const a = await peer(),
    b = await peer(),
    c = await peer(),
    d = await peer()
  const first = await a.enter({
    type: 'create',
    name: '  吴<>\n 小山路一二三四五六七八九  ',
    mode: 'other',
    difficulty: 'invalid',
  })
  assert.match(first.code, /^[A-HJKMNP-Z2-9]{5}$/)
  assert.equal(first.lobby.mode, 'story')
  assert.equal(first.lobby.difficulty, 'normal')
  assert.equal(first.lobby.roster[0].name, '吴 小山路一二三四五')
  a.send({ type: 'start' })
  assert.match((await a.next()).text, /至少/)
  const join = { type: 'join', code: first.code.toLowerCase(), name: '队友' }
  const second = await b.enter(join)
  assert.notEqual(second.resumeToken, first.resumeToken)
  assert.ok(!JSON.stringify(second).includes(first.resumeToken))
  await c.enter(join)
  const fourth = await d.enter(join)
  assert.deepEqual(
    fourth.lobby.roster.map((p) => p.id),
    ['1', '2', '3', '4'],
  )
  const extra = await peer()
  extra.send(join)
  assert.match((await extra.closed)[1].toString(), /已满/)
  b.send({ type: 'start' })
  assert.match((await b.next('notice')).text, /房主/)
  a.send({ type: 'leave' })
  const reduced = await b.lobby((l) => l.host === '2')
  assert.deepEqual(
    reduced.roster.map((p) => p.id),
    ['2', '3', '4'],
  )
  const replacement = await (await peer()).enter({ ...join, resumeToken: first.resumeToken })
  assert.equal(replacement.id, '1')
  assert.equal(replacement.lobby.host, '2')
  assert.notEqual(replacement.resumeToken, first.resumeToken)
})

test(
  'authoritative input, action filtering, teleport and inactivity stop, win/loss and replay',
  options,
  async (t) => {
    const { a, b, engine } = await pair(t)
    const input = { room: 'hall', x: 3, z: -4, pitch: 6, yaw: 25, sprint: 'false', extra: 99 }
    a.send({ type: 'input', input, id: '2' })
    const moved = await b.state((s) => s.inputs[1])
    assert.equal(moved.dt, 1 / 30)
    assert.deepEqual(moved.inputs, {
      1: { x: 1 / Math.sqrt(2), z: -(1 / Math.sqrt(2)), pitch: 1.4, yaw: 25, sprint: false },
    })
    // Hide and unhide without another movement packet.
    for (const value of [true, false]) a.send({ type: 'action', action: { type: 'focus', value } })
    assert.deepEqual((await b.state((s) => s.actions.length === 2)).inputs, {})
    a.send({ type: 'input', input })
    await b.state((s) => s.inputs[1])
    for (const action of [
      null,
      { type: 'bad' },
      { type: 'fire', value: {} },
      { type: 'fire', value: 'x'.repeat(101) },
      { type: 'use', target: 'a'.repeat(65) },
    ])
      a.send({ type: 'action', action })
    a.send({ type: 'action', action: { type: 'use', target: 'door', value: true, forged: 1 } })
    a.send({ type: 'input', input })
    const jumped = await b.state((s) => s.players[1].room === 'ward')
    assert.deepEqual(jumped.actions.slice(2), [
      { id: '1', action: { type: 'use', target: 'door', value: true } },
    ])
    assert.deepEqual(jumped.inputs, {})
    a.send({ type: 'input', input: { ...input, room: 'ward' } })
    await b.state((s) => s.inputs[1])
    await b.state((s) => !s.inputs[1])
    a.send({ type: 'action', action: { type: 'solve', target: 'puzzle', value: 3 } })
    await b.lobby((l) => l.phase === 'ended')
    const won = await b.state()
    assert.equal(won.status, 'won')
    await wait(100)
    assert.equal(engine.state.steps, won.steps)
    b.send({ type: 'back' })
    await b.next('notice')
    a.send({ type: 'back' })
    assert.equal((await b.lobby()).phase, 'lobby')
    a.send({ type: 'start' })
    assert.equal((await b.lobby()).phase, 'playing')
    assert.deepEqual((await b.state()).inputs, {})
    b.send({ type: 'action', action: { type: 'escape' } })
    assert.equal((await b.lobby()).phase, 'ended')
    assert.equal((await b.state()).status, 'lost')
  },
)

test(
  'disconnect pauses empty rooms, ticket resumes a seat, stale sockets and late joins cannot interfere',
  options,
  async (t) => {
    const { a, b, first, second, engine, peer } = await pair(t)
    const late = await peer()
    late.send({ type: 'join', code: first.code, resumeToken: 'invalid' })
    assert.match((await late.closed)[1].toString(), /已开始/)
    a.ws.terminate()
    assert.equal((await b.lobby()).roster[0].offline, true)
    assert.equal((await b.state()).players[1].offline, true)
    b.ws.terminate()
    await until(() => engine.state.players[2].offline)
    const paused = engine.state.steps
    await wait(80)
    assert.equal(engine.state.steps, paused)
    const fresh = await peer()
    const resumed = await fresh.enter({ ...first, type: 'join', resumeOnly: true, name: 'ignored' })
    assert.equal(resumed.id, first.id)
    assert.equal(resumed.lobby.roster[0].name, '陈桥')
    assert.equal(resumed.lobby.roster[1].offline, true)
    const restored = await fresh.state()
    assert.equal(restored.players[1].offline, false)
    assert.equal(restored.steps, paused)
    const reloaded = await peer()
    await reloaded.enter({ ...first, type: 'join' })
    assert.equal((await fresh.closed)[0], 4000)
    const friend = await peer()
    await friend.enter({ ...second, type: 'join' })
    assert.equal((await friend.state()).players[1].offline, false)
    reloaded.send({ type: 'leave' })
    assert.equal((await friend.lobby()).host, '2')
    const remaining = await friend.state()
    assert.deepEqual(Object.keys(remaining.players), ['2'])
    friend.send({ type: 'leave' })
    await friend.closed
    const absent = await peer()
    absent.send({ ...second, type: 'join' })
    assert.match((await absent.closed)[1].toString(), /不存在/)
  },
)

test('grace expiration releases the host slot and garbage collects the last room', options, async (t) => {
  const { a, b, first, peer } = await pair(t, { graceMs: 100, maxRooms: 1 })
  a.ws.terminate()
  await b.lobby((l) => l.host === '2')
  const late = await peer()
  late.send({ ...first, type: 'join', resumeOnly: true })
  assert.match((await late.closed)[1].toString(), /重连已超时/)
  b.ws.terminate()
  await wait(210)
  const next = await peer()
  assert.equal((await next.enter({ type: 'create' })).id, '1')
})

test('protocol size, rate, packet formats and origin checks keep other rooms working', options, async (t) => {
  const { peer, url } = await fixture(t)
  const foreign = new WebSocket(url, { origin: 'https://other.invalid' })
  assert.match((await once(foreign, 'error'))[0].message, /403/)
  for (const data of ['not JSON', 'null', '[]', Buffer.from('text'), 'x'.repeat(3000)]) {
    const client = await peer()
    client.ws.send(data)
    assert.notEqual((await client.closed)[0], 1000)
  }
  const burst = await peer()
  await burst.enter({ type: 'create' })
  for (let i = 0; i < 140; i++) burst.send({ type: 'input' })
  assert.match((await burst.closed)[1].toString(), /频繁/)
  assert.equal((await (await peer()).enter({ type: 'create' })).lobby.phase, 'lobby')
})

test('static server only exposes built files, honors caching, HEAD and health checks', options, async (t) => {
  const dist = await mkdtemp(join(tmpdir(), 'zero-test-'))
  t.after(() => rm(dist, { recursive: true, force: true }))
  await mkdir(join(dist, 'assets'))
  await mkdir(join(dist, 'try'))
  await writeFile(join(dist, 'try/index.html'), '试胆')
  await writeFile(join(dist, 'index.html'), '第零层')
  await writeFile(join(dist, 'assets/index-abcD2345.js'), 'void 0')
  const { gzipSync } = await import('node:zlib')
  await writeFile(join(dist, 'assets/index-abcD2345.js.gz'), gzipSync('void 0'))
  const { host } = await fixture(t, { dist })
  const get = (path, method = 'GET') => fetch('http://' + host + path, { method })
  const index = await get('/')
  assert.equal(index.headers.get('cache-control'), 'no-cache')
  assert.equal(await index.text(), '第零层')
  for (const path of ['/try', '/try/', '/try/index.html']) {
    const trial = await get(path)
    assert.equal(trial.headers.get('cache-control'), 'no-cache')
    assert.match(trial.headers.get('content-type'), /text\/html/)
    assert.equal(await trial.text(), '试胆')
  }
  const script = await get('/assets/index-abcD2345.js?v=2', 'HEAD')
  assert.match(script.headers.get('cache-control'), /immutable/)
  assert.match(script.headers.get('content-type'), /javascript/)
  assert.equal(await script.text(), '')
  const compressed = await get('/assets/index-abcD2345.js')
  assert.equal(compressed.headers.get('content-encoding'), 'gzip')
  assert.equal(await compressed.text(), 'void 0')
  const raw = await fetch('http://' + host + '/assets/index-abcD2345.js', {
    headers: { 'Accept-Encoding': 'br, gzip;q=0' },
  })
  assert.equal(raw.headers.get('content-encoding'), null)
  assert.equal(raw.headers.get('vary'), 'Accept-Encoding')
  assert.equal(await raw.text(), 'void 0')
  assert.equal((await get('/assets/index-abcD2345.js.gz')).status, 404)
  assert.deepEqual(await (await get('/healthz')).json(), { ok: true })
  for (const path of [
    '/assets/',
    '/try/other.html',
    '/try/scene.js',
    '/assets/index-abcD2345.js.map',
    '/assets/..%2findex.html',
    '/server.js',
    '/src/net.js',
  ])
    assert.equal((await get(path)).status, 404)
  assert.equal((await get('/', 'POST')).status, 405)
})

function emulateTab(t, host) {
  const sessions = new Map(),
    sockets = []
  const storage = {
    getItem: (key) => sessions.get(key) || null,
    setItem: (key, value) => sessions.set(key, value),
    removeItem: (key) => sessions.delete(key),
  }
  function mock(name, value) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { value, configurable: true })
    t.after(() => {
      if (old) Object.defineProperty(globalThis, name, old)
      else delete globalThis[name]
    })
  }
  mock('location', { protocol: 'http:', host })
  mock('sessionStorage', storage)
  mock(
    'WebSocket',
    class extends WebSocket {
      constructor(url) {
        super(url, { origin: 'http://' + host })
        sockets.push(this)
      }
    },
  )
  return { sockets, sessions, storage }
}

async function until(condition) {
  for (let tries = 0; tries < 150; tries++) {
    if (condition()) return
    await wait(15)
  }
  assert.fail('condition timed out: ' + String(condition))
}

test(
  'tab client reclaims its live session, supports reload, stops immediately and clears its ticket on leave',
  options,
  async (t) => {
    const { peer, host, engine } = await fixture(t)
    const { sockets, sessions } = emulateTab(t, host)
    const events = [],
      notes = [],
      closed = []
    let lobby
    const callbacks = {
      onLobby: (l) => {
        events.push('lobby')
        lobby = l
      },
      onState: (s) => events.push(s.status),
      onMessage: (text) => notes.push(text),
      onClose: (text) => closed.push(text),
    }
    const user = connectGame(callbacks)
    t.after(() => user.leave())
    assert.equal(sockets.length, 0)
    user.create({ name: '赵云舟', mode: 'story', difficulty: 'normal' })
    await until(() => lobby)
    const code = lobby.code
    assert.equal(user.id, '1')
    assert.equal(sessions.size, 2)
    assert.ok(sessions.get('floor-zero:room:' + code))
    const recent = JSON.parse(sessions.get('floor-zero:last-room'))
    assert.deepEqual(Object.keys(recent).sort(), ['code', 'until'])
    assert.equal(recent.code, code)
    assert.ok(recent.until > Date.now())
    const friend = await peer()
    await friend.enter({ type: 'join', code })
    await until(() => lobby.roster.length === 2)
    user.start()
    await until(() => events.includes('playing'))
    assert.deepEqual(events.slice(0, 4), ['lobby', 'lobby', 'lobby', 'playing'])
    user.sendInput({ room: 'hall', x: 0, z: -1, yaw: 0, pitch: 0, sprint: true })
    user.sendInput({ room: 'hall', x: 0, z: 0, yaw: 0.2, pitch: 0.1, sprint: false })
    await until(() => engine.state.inputs[1]?.yaw === 0.2)
    assert.equal(engine.state.inputs[1].z, 0)

    sockets[0].terminate()
    await until(() => notes.some((s) => s.includes('重连')))
    await until(() => notes.some((s) => s.includes('恢复')))
    assert.equal(sockets.length, 2)
    assert.equal(user.id, '1')
    assert.equal(lobby.roster.length, 2)
    assert.equal(lobby.phase, 'playing')
    assert.deepEqual(closed, [])
    user.action({ type: 'solve', target: 'puzzle', value: '2468' })
    await until(() => events.includes('won'))
    user.back()
    await until(() => lobby.phase === 'lobby')

    // A page reload can finish its handshake before the old connection closes.
    const reload = connectGame(callbacks)
    t.after(() => reload.leave())
    reload.join({ code: code.toLowerCase(), name: 'old name preserved' })
    await until(() => reload.id === '1' && closed.length === 1)
    assert.equal(lobby.roster[0].name, '赵云舟')
    assert.equal(lobby.roster[0].offline, false)
    reload.leave()
    await friend.lobby((l) => l.host === '2')
    assert.equal(sessions.size, 0)
    assert.equal(reload.id, '')
    await wait(460)
    assert.equal(sockets.length, 3)
    assert.equal(closed.length, 1)
  },
)

test(
  'a failed join is terminal, blocked storage works, and leaving during retry cancels it',
  options,
  async (t) => {
    const { host } = await fixture(t)
    const { sockets, storage } = emulateTab(t, host)
    storage.getItem = storage.setItem = () => {
      throw Error('blocked')
    }
    const failures = [],
      notices = []
    const user = connectGame({ onClose: (t) => failures.push(t), onMessage: (t) => notices.push(t) })
    t.after(() => user.leave())
    user.join({ code: 'ABCDE', name: '甲' })
    await until(() => failures.length === 1)
    assert.match(failures[0], /不存在/)
    user.create({ name: '甲' })
    await until(() => user.id === '1')
    sockets[1].terminate()
    await until(() => notices.length === 1)
    user.leave()
    await wait(530)
    assert.equal(sockets.length, 2)
    assert.equal(failures.length, 1)
  },
)
