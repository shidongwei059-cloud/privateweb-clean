import { serviceDay } from './src/game/daily.js'
import { randomBytes, randomInt } from 'node:crypto'
import { WebSocket, WebSocketServer } from 'ws'

const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const slots = ['1', '2', '3', '4']
const actions = new Set([
  'use',
  'solve',
  'fire',
  'toss',
  'swap',
  'track',
  'torch',
  'heal',
  'give',
  'ping',
  'ack',
  'choose',
  'focus',
  'escape',
  'revive',
])
const framesPerSecond = 30
const isObject = (o) => o !== null && typeof o === 'object' && !Array.isArray(o)
const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

function nickname(name) {
  if (typeof name !== 'string') return ''
  const clean = name
    .normalize('NFKC')
    .replace(/[^\p{L}\p{N} _·-]/gu, '')
    .trim()
  return [...clean].slice(0, 10).join('').trim()
}

function asAction(o) {
  if (!isObject(o) || !actions.has(o.type)) return
  const action = { type: o.type }
  if (o.target !== undefined) {
    if (typeof o.target !== 'string' || o.target.length > 64) return
    action.target = o.target
  }
  if (o.value !== undefined) {
    if (
      typeof o.value === 'string'
        ? o.value.length > 100
        : typeof o.value !== 'boolean' && !Number.isFinite(o.value)
    )
      return
    action.value = o.value
  }
  return action
}

function canMove(player, room) {
  return (
    player &&
    player.room === room &&
    !player.down &&
    !player.hidden &&
    !player.offline &&
    player.climbing === undefined &&
    !player.pryTarget
  )
}

// Run immediately after each simulation update, including discrete actions.
// Otherwise two opposing transitions (e.g. downed, then revived) within one
// tick could reapply a stale direction, even with matching room names.
function clearInactive(room) {
  for (const p of Object.values(room.members)) {
    if (p.input && !canMove(room.state.players[p.id], p.input.room)) p.input = null
  }
}

function asInput(o, player, now) {
  if (!isObject(o) || typeof o.room !== 'string' || !canMove(player, o.room)) return
  if (!Number.isFinite(o.x) || !Number.isFinite(o.z)) return
  const x = clamp(o.x, -1, 1),
    z = clamp(o.z, -1, 1)
  const length = Math.max(1, Math.hypot(x, z))
  const data = { x: x / length, z: z / length, sprint: o.sprint === true }
  if (Number.isFinite(o.yaw)) data.yaw = o.yaw
  if (Number.isFinite(o.pitch)) data.pitch = clamp(o.pitch, -1.42, 1.4)
  return { room: o.room, at: now, data }
}

// Origins are compared as hosts including non-default ports. Standalone
// tools can omit Origin. A proxied preview can name its public host explicitly.
function originAllowed(req) {
  if (!req.headers.origin) return true
  try {
    const origin = new URL(req.headers.origin)
    const forwarded = req.headers['x-forwarded-host']?.split(',')[0].trim().toLowerCase()
    return (
      ['http:', 'https:'].includes(origin.protocol) &&
      (origin.host === req.headers.host?.toLowerCase() ||
        (req.headers['sec-fetch-site'] === 'same-origin' && origin.host === forwarded) ||
        origin.host === process.env.CODEX_PREVIEW_HOST?.toLowerCase())
    )
  } catch {
    return false
  }
}

function send(ws, packet, compress = false) {
  if (ws?.readyState !== WebSocket.OPEN) return
  if (ws.bufferedAmount > 1024 * 1024) return ws.terminate()
  ws.send(typeof packet === 'string' ? packet : JSON.stringify(packet), { compress })
}
const notice = (ws, text) => send(ws, { type: 'notice', text })
const reject = (ws, text) => ws.close(4000, text)

// WebSocket lobbies contain transport metadata only. The engine receives a
// fresh, public copy of the roster and never sees tokens, sockets or timers.
function lobby(room) {
  const { code, host, phase, mode, difficulty, daily } = room
  const members = Object.values(room.members)
  const roster = members.map(({ id, name, ws }) => ({ id, name, offline: !ws }))
  for (const { id, ws } of members) {
    send(ws, { type: 'lobby', lobby: { code, id, host, mode, difficulty, phase, roster, daily } })
  }
}

function snapshot(room, force = false) {
  const packet = JSON.stringify({ type: 'state', state: room.state })
  for (const { ws } of Object.values(room.members)) {
    if (!ws) continue
    // Skip redundant snapshots for slow peers. Never skip the last one.
    if (!force && ws.bufferedAmount > 65536) continue
    // Only shared simulation data goes into the compression history. The
    // private seat ticket, lobby and notices never use this dictionary.
    send(ws, packet, true)
  }
}

function settle(room) {
  if (room.phase === 'playing' && room.state.status !== 'playing') {
    room.phase = 'ended'
    if (!room.members[room.host].ws) chooseHost(room)
    for (const p of Object.values(room.members)) p.input = null
    lobby(room)
    snapshot(room, true)
    return true
  }
  return false
}

function chooseHost(room) {
  const members = Object.values(room.members)
  room.host = (members.find((p) => p.ws) || members[0]).id
}

export function attachRooms(httpServer, options = {}) {
  const { graceMs = 35000, maxRooms = 48, maxClients = 208 } = options
  const rooms = new Map()
  const sockets = new WebSocketServer({
    noServer: true,
    maxPayload: 2048,
    // Repeated case data is most of a snapshot. Keep a small rolling window
    // for each compatible browser without making clients track message deltas.
    perMessageDeflate: {
      clientNoContextTakeover: true,
      serverMaxWindowBits: 14,
      zlibDeflateOptions: { level: 2, memLevel: 5 },
      concurrencyLimit: 6,
    },
  })
  let engine = options.engine,
    closed = false

  function fail(room, error) {
    console.error('房间运行失败', error)
    rooms.delete(room.code)
    for (const { ws } of Object.values(room.members)) if (ws) reject(ws, '房间发生错误，请重新创建')
  }

  function remove(room, p) {
    delete room.members[p.id]
    if (!Object.keys(room.members).length) {
      rooms.delete(room.code)
      return
    }
    if (room.host === p.id) chooseHost(room)
    if (room.state) engine.dropPlayer(room.state, p.id)
    if (!settle(room)) {
      lobby(room)
      if (room.state) snapshot(room, true)
    }
  }

  function expire(room, now) {
    for (const p of Object.values(room.members)) {
      if (!p.ws && now >= p.expires) remove(room, p)
    }
  }

  function disconnect(ws, voluntary) {
    const { room, member: p } = ws
    if (!room || p?.ws !== ws || rooms.get(room.code) !== room) return
    p.ws = null
    p.input = null
    try {
      if (voluntary) return remove(room, p)
      p.expires = performance.now() + graceMs
      if (room.state?.players[p.id]) {
        room.state.players[p.id].offline = true
        delete room.state.players[p.id].pryTarget
        delete room.state.players[p.id].climbing
      }
      if (room.phase === 'ended' && room.host === p.id) chooseHost(room)
      lobby(room)
      if (room.state) snapshot(room, true)
    } catch (error) {
      fail(room, error)
    }
  }

  function admit(ws, msg) {
    let room, p
    if (msg.type === 'create') {
      if (rooms.size >= maxRooms) return reject(ws, '房间已满，请稍后再试')
      let code
      do {
        code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('')
      } while (rooms.has(code))
      const mode = ['film', 'challenge'].includes(msg.mode) ? msg.mode : 'story'
      const difficulty = ['calm', 'normal', 'nightmare'].includes(msg.difficulty) ? msg.difficulty : 'normal'
      const daily = mode === 'challenge' && msg.daily === true ? serviceDay() : undefined
      room = { code, mode, difficulty, daily, members: {}, host: '1', phase: 'lobby', state: null }
      rooms.set(code, room)
    } else if (msg.type === 'join') {
      const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase() : ''
      room = rooms.get(code)
      if (room) {
        try {
          expire(room, performance.now())
        } catch (error) {
          fail(room, error)
        }
      }
      if (!rooms.has(code)) return reject(ws, '房间不存在或已关闭')
      p = Object.values(room.members).find((m) => m.token === msg.resumeToken)
      if (!p && msg.resumeOnly) return reject(ws, '重连已超时，请重新加入')
      if (!p && room.phase !== 'lobby') return reject(ws, '游戏已开始，请等待下一局')
    } else return reject(ws, '请先创建或加入房间')

    if (!p) {
      const id = slots.find((id) => !room.members[id])
      if (!id) return reject(ws, '房间已满，最多四人')
      const name = nickname(msg.name) || '调查员' + id
      p = { id, name, token: randomBytes(24).toString('base64url') }
      room.members[id] = p
    }

    // A reload can arrive before the original socket finishes closing. Rebind
    // atomically so its late close event cannot take the replacement offline.
    const previous = p.ws
    ws.room = room
    ws.member = p
    p.ws = ws
    p.input = null
    if (previous) reject(previous, '已在其他窗口恢复连接')
    if (room.state?.players[p.id]) room.state.players[p.id].offline = false
    if (!room.members[room.host].ws && room.phase === 'ended') chooseHost(room)
    send(ws, { type: 'ticket', id: p.id, code: room.code, resumeToken: p.token })
    lobby(room)
    if (room.state) snapshot(room, true)
  }

  async function start(ws) {
    const { room } = ws
    try {
      if (!engine) engine = await import('./src/game/engine.js')
      if (closed || ws.member.ws !== ws || room.phase !== 'lobby' || ws.member.id !== room.host) return
      const members = Object.values(room.members)
      if (members.length < 2) return notice(ws, '至少需要两人才能开始')
      if (members.some((p) => !p.ws)) return notice(ws, '有队友正在重连，请稍候')
      const roster = members.map(({ id, name }) => ({ id, name }))
      room.state = engine.createGame({
        seed: randomInt(2 ** 32),
        daily: room.daily,
        mode: room.mode,
        difficulty: room.difficulty,
        roster,
      })
      room.phase = 'playing'
      for (const p of members) p.input = null
      lobby(room)
      snapshot(room, true)
    } catch (error) {
      fail(room, error)
    }
  }

  function receive(ws, msg, now) {
    if (!ws.room) return admit(ws, msg)
    const { room, member: p } = ws
    if (p.ws !== ws || rooms.get(room.code) !== room) return
    if (msg.type === 'leave') {
      disconnect(ws, true)
      ws.close(1000)
      return
    }
    if (msg.type === 'start' || msg.type === 'back') {
      if (p.id !== room.host) return notice(ws, '仅房主可以操作')
      if (msg.type === 'start' && room.phase === 'lobby') void start(ws)
      if (msg.type === 'back' && room.phase === 'ended') {
        room.phase = 'lobby'
        room.state = null
        for (const member of Object.values(room.members)) member.input = null
        lobby(room)
      }
      return
    }
    if (room.phase !== 'playing') return
    if (msg.type === 'input') {
      p.input = asInput(msg.input, room.state.players[p.id], now)
    } else if (msg.type === 'action' && ++ws.actions <= 20) {
      const action = asAction(msg.action)
      if (!action) return
      // Carry the exact sight line with a shot. A turn can land between two
      // simulation ticks, or before the send interval for continuous movement.
      if ((action.type === 'fire' || action.type === 'toss') && msg.action.room !== undefined) {
        const player = room.state.players[p.id]
        const { yaw, pitch, room: from } = msg.action
        if (!canMove(player, from) || !Number.isFinite(yaw) || !Number.isFinite(pitch)) return
        player.yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw))
        player.pitch = clamp(pitch, -1.42, 1.4)
        if (p.input) {
          p.input.data.yaw = player.yaw
          p.input.data.pitch = player.pitch
        }
      }
      engine.act(room.state, p.id, action)
      clearInactive(room)
      settle(room)
    }
  }

  sockets.on('connection', (ws) => {
    ws.started = ws.window = ws.lastPong = performance.now()
    ws.count = ws.actions = 0
    ws.on('pong', () => {
      ws.lastPong = performance.now()
    })
    ws.on('error', () => ws.terminate())
    ws.on('close', () => disconnect(ws, false))
    ws.on('message', (bytes, binary) => {
      if (ws.readyState !== WebSocket.OPEN) return
      const now = performance.now()
      if (now - ws.window >= 1000) {
        ws.window = now
        ws.count = ws.actions = 0
      }
      if (++ws.count > 128) return reject(ws, '操作过于频繁')
      let msg
      try {
        if (!binary) msg = JSON.parse(bytes.toString())
      } catch {}
      if (!isObject(msg) || typeof msg.type !== 'string') return reject(ws, '消息格式错误')
      try {
        receive(ws, msg, now)
      } catch (error) {
        if (ws.room) fail(ws.room, error)
        else reject(ws, '连接异常，请重试')
      }
    })
  })

  function upgrade(req, socket, head) {
    // Leave the Vite HMR socket to Vite when sharing a development server.
    if (req.url !== '/room') {
      if (options.standalone) socket.destroy()
      return
    }
    if (!originAllowed(req)) return socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')
    if (sockets.clients.size >= maxClients)
      return socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n')
    sockets.handleUpgrade(req, socket, head, (ws) => sockets.emit('connection', ws))
  }
  httpServer.on('upgrade', upgrade)

  let frame = 0
  const tick = setInterval(() => {
    const now = performance.now()
    frame++
    for (const room of rooms.values()) {
      try {
        expire(room, now)
        if (room.phase !== 'playing' || !rooms.has(room.code)) continue
        let online = false
        const inputs = {}
        for (const m of Object.values(room.members)) {
          if (!m.ws) continue
          online = true
          if (m.input && now - m.input.at < 1000 && canMove(room.state.players[m.id], m.input.room)) {
            inputs[m.id] = m.input.data
          } else m.input = null
        }
        if (!online) continue
        engine.step(room.state, 1 / framesPerSecond, inputs)
        clearInactive(room)
        if (!settle(room) && frame % 2 === 0) snapshot(room)
      } catch (error) {
        fail(room, error)
      }
    }
  }, 1000 / framesPerSecond)
  const heartbeat = setInterval(() => {
    const now = performance.now()
    for (const ws of sockets.clients) {
      if (
        ws.readyState !== WebSocket.OPEN ||
        (!ws.member && now - ws.started > 6000) ||
        now - ws.lastPong > 14000
      ) {
        ws.terminate()
        continue
      }
      ws.ping()
      if (ws.room && ws.room.phase !== 'playing') send(ws, { type: 'beat' })
    }
  }, 6000)
  tick.unref()
  heartbeat.unref()
  function close() {
    if (closed) return
    closed = true
    clearInterval(tick)
    clearInterval(heartbeat)
    httpServer.off('upgrade', upgrade)
    httpServer.off('close', close)
    rooms.clear()
    for (const ws of sockets.clients) ws.terminate()
    sockets.close()
  }
  httpServer.once('close', close)
  return { close }
}
