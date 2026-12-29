import assert from 'node:assert/strict'
import test from 'node:test'
import { connectGame, reconnectCode } from '../src/net.js'

const seat = { type: 'ticket', id: '1', code: 'MCZ64', resumeToken: 'mine' }
const lobby = { type: 'lobby', lobby: { id: seat.id, code: seat.code, phase: 'playing' } }
const walk = { room: 'hall', x: 0, z: -1, yaw: 0, pitch: 0, sprint: false }
const stop = { ...walk, z: 0 }

function tab(t) {
  const sockets = [],
    clients = [],
    retries = [],
    closed = [],
    messages = [],
    rooms = []
  const data = new Map()
  t.mock.timers.enable({ apis: ['Date', 'setTimeout', 'setInterval'], now: 100000 })
  t.mock.method(performance, 'now', Date.now)
  const originals = new Map()
  function install(key, value) {
    originals.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, { value, configurable: true })
  }
  t.after(() => {
    for (const user of clients) user.leave()
    for (const [key, original] of originals) {
      if (original) Object.defineProperty(globalThis, key, original)
      else delete globalThis[key]
    }
  })
  install('location', { protocol: 'https:', host: 'game.test' })
  install('sessionStorage', {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  })
  install(
    'WebSocket',
    class {
      readyState = 0
      bufferedAmount = 0
      sent = []
      constructor() {
        sockets.push(this)
      }
      send(text) {
        assert.equal(this.readyState, 1)
        this.sent.push(JSON.parse(text))
      }
      open() {
        this.readyState = 1
        this.onopen()
      }
      close() {
        this.readyState = 3
      }
      drop(code = 1006, reason = '') {
        this.close()
        this.onclose({ code, reason })
      }
      receive(packet) {
        this.onmessage({ data: JSON.stringify(packet) })
      }
    },
  )
  function client() {
    const user = connectGame({
      onRetry: (deadline) => retries.push(deadline),
      onClose: (reason) => closed.push(reason),
      onMessage: (message) => messages.push(message),
      onLobby: (room) => rooms.push(room),
    })
    clients.push(user)
    return user
  }
  const user = client()
  user.create({ name: '甲' })
  const ws = sockets[0]
  ws.open()
  ws.receive(seat)
  ws.receive(lobby)
  return {
    user,
    client,
    ws,
    sockets,
    retries,
    closed,
    messages,
    rooms,
    data,
    tick: (ms) => t.mock.timers.tick(ms),
  }
}

test('held controls keep the server input alive while turns, sprint, release and room changes go immediately', (t) => {
  const { user, ws, tick } = tab(t)
  for (let i = 0; i < 100; i++) {
    user.sendInput(walk)
    tick(10)
  }
  const inputs = () => ws.sent.filter((p) => p.type === 'input').map((p) => p.input)
  assert.deepEqual(inputs(), Array(4).fill(walk))
  const turn = { ...walk, z: 1 }
  const changes = [walk, turn, { ...turn, sprint: true }, stop, { ...stop, room: 'ward' }]
  for (const input of changes) user.sendInput(input)
  assert.deepEqual(inputs().slice(4), changes)
  tick(499)
  user.sendInput(changes.at(-1))
  assert.equal(inputs().length, 9)
  tick(1)
  user.sendInput(changes.at(-1))
  assert.equal(inputs().length, 10)
  for (let i = 1; i <= 100; i++) {
    tick(1)
    user.sendInput({ ...walk, x: i / 100, yaw: i * 0.03 })
  }
  assert.equal(inputs().length, 14)
})

test('backpressure permits one release without another frame and dropped moves do not advance the throttle', (t) => {
  const { user, ws, tick } = tab(t)
  user.sendInput(walk)
  ws.bufferedAmount = 65536
  user.sendInput(stop)
  assert.deepEqual(ws.sent.at(-1), { type: 'input', input: stop })
  for (let i = 0; i < 10; i++) {
    tick(500)
    user.sendInput(walk)
    user.sendInput(stop)
  }
  user.sendInput(walk)
  assert.equal(ws.sent.length, 3)
  ws.bufferedAmount = 0
  user.sendInput(walk)
  assert.equal(ws.sent.length, 4)
  assert.deepEqual(ws.sent.at(-1).input, walk)
})

test('one deadline spans retry attempts until the first recovered lobby, ignoring stale callbacks', (t) => {
  const { user, ws, sockets, tick, retries, closed, rooms, messages } = tab(t)
  user.sendInput(walk)
  const deadline = Date.now() + 33000
  ws.drop()
  tick(400)
  sockets[1].open()
  assert.deepEqual(sockets[1].sent, [
    { type: 'join', code: seat.code, resumeToken: seat.resumeToken, resumeOnly: true },
  ])
  sockets[1].drop()
  tick(800)
  const next = sockets[2]
  next.open()
  ws.drop(4000, '旧连接')
  sockets[1].receive(lobby)
  next.receive(seat)
  user.sendInput(walk)
  assert.equal(next.sent.length, 1)
  assert.deepEqual(retries, [deadline])
  assert.equal(rooms.length, 1)
  next.receive(lobby)
  next.receive(lobby)
  assert.deepEqual(retries, [deadline, 0])
  assert.equal(messages.length, 2)
  user.sendInput(walk)
  assert.deepEqual(next.sent.at(-1).input, walk)
  for (let i = 0; i < 6; i++) {
    tick(6000)
    next.receive({ type: 'beat' })
  }
  assert.deepEqual(closed, [])
  assert.equal(sockets.length, 3)
  next.drop()
  assert.deepEqual(retries, [deadline, 0, Date.now() + 33000])
  user.leave()
  tick(40000)
  assert.equal(retries.at(-1), 0)
  assert.equal(sockets.length, 3)
  assert.deepEqual(closed, [])
  assert.equal(reconnectCode(), '')
})

test('a stalled handshake cannot extend the retry window even after background timer suspension', (t) => {
  const { user, ws, tick, sockets, retries, closed } = tab(t)
  ws.drop()
  tick(32999)
  assert.deepEqual(closed, [])
  assert.equal(sockets.at(-1).readyState, 0)
  tick(1)
  assert.equal(sockets.at(-1).readyState, 3)
  sockets.at(-1).receive(lobby)
  tick(30000)
  assert.equal(user.id, '')
  assert.deepEqual(retries, [133000, 0])
  assert.equal(closed.length, 1)
  assert.match(closed[0], /超时/)
})

test('a rejected resume is terminal and removes the saved seat', (t) => {
  const { ws, tick, sockets, retries, closed, data } = tab(t)
  ws.drop()
  tick(400)
  sockets[1].open()
  sockets[1].drop(4000, '房间不存在')
  tick(40000)
  assert.deepEqual(retries, [133000, 0])
  assert.deepEqual(closed, ['房间不存在'])
  assert.equal(data.size, 0)
  assert.equal(sockets.length, 2)
})

test('late close of a replaced client cannot erase the reloaded seat or start another reconnect', (t) => {
  const { ws, tick, sockets, client, retries, data } = tab(t)
  const reload = client()
  reload.join({ code: seat.code.toLowerCase() })
  sockets[1].open()
  assert.equal(sockets[1].sent[0].resumeToken, seat.resumeToken)
  sockets[1].receive(seat)
  sockets[1].receive(lobby)
  ws.drop(4000, '已在其他窗口恢复连接')
  tick(500)
  assert.equal(reconnectCode(), seat.code)
  assert.deepEqual(retries, [])
  assert.equal(sockets.length, 2)
  reload.leave()
  assert.equal(data.size, 0)
})

test('a previous retry opening late cannot reclaim the seat from its replacement', (t) => {
  const { ws, tick, sockets, client, retries, closed } = tab(t)
  ws.drop()
  tick(400)
  const pending = sockets[1]
  const reload = client()
  reload.join({ code: seat.code })
  sockets[2].open()
  sockets[2].receive(seat)
  sockets[2].receive(lobby)
  pending.open()
  assert.deepEqual(pending.sent, [])
  assert.equal(pending.readyState, 3)
  assert.equal(closed.length, 1)
  assert.deepEqual(retries, [133000, 0])
  assert.equal(reconnectCode(), seat.code)
})

test('a saved ticket survives cancellation before opening and network failure, but not server rejection', (t) => {
  const { user, data, sockets, client } = tab(t)
  const saved = [...data]
  user.leave()
  for (const [key, value] of saved) data.set(key, value)
  const reload = client()
  reload.join({ code: seat.code })
  reload.leave()
  assert.equal(reconnectCode(), seat.code)
  reload.join({ code: seat.code })
  sockets.at(-1).drop()
  assert.equal(reconnectCode(), seat.code)
  reload.join({ code: seat.code })
  sockets.at(-1).open()
  sockets.at(-1).drop(4000, '房间不存在')
  assert.equal(reconnectCode(), '')
  assert.equal(data.size, 0)
})
