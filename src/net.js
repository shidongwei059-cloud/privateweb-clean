// The ticket belongs only to this tab. Denying storage should still allow
// normal play and reconnecting while the current page is open.
function ticket(code, value) {
  const key = 'floor-zero:room:' + code
  try {
    if (value === undefined) return sessionStorage.getItem(key)
    if (value) sessionStorage.setItem(key, value)
    else sessionStorage.removeItem(key)
  } catch {}
}

// Keep just enough information to prefill the join screen on a quick reload.
// A code alone never grants the old seat, and leaving clears it immediately.
const recentSeat = 'floor-zero:last-room'
export function reconnectCode() {
  try {
    const last = JSON.parse(sessionStorage.getItem(recentSeat))
    if (last && Date.now() < last.until && /^[A-Z0-9]{5}$/.test(last.code) && ticket(last.code))
      return last.code
  } catch {}
  return ''
}
function rememberSeat(code, active) {
  try {
    if (active) sessionStorage.setItem(recentSeat, JSON.stringify({ code, until: Date.now() + 35000 }))
    else if (JSON.parse(sessionStorage.getItem(recentSeat))?.code === code)
      sessionStorage.removeItem(recentSeat)
  } catch {}
}

// A replacement may receive the same ticket before the previous client gets
// its close event. Only the current owner can retry or remove that ticket.
const owners = new Map()
const retryWindow = 33000
export function connectGame({ onLobby, onState, onMessage, onClose, onRetry } = {}) {
  const owner = Symbol()
  let socket = null,
    hello = null,
    ready = false,
    id = '',
    code = '',
    token = ''
  let watchdog,
    retryTimer,
    expiryTimer,
    attempt = 0,
    deadline = 0,
    lastMessage = 0,
    lastRemembered = 0
  let lastInput = null,
    lastSent = 0

  function clear() {
    clearTimeout(retryTimer)
    clearInterval(watchdog)
    ready = false
    lastInput = null
    const ws = socket
    socket = null
    ws?.close()
  }
  function endRetry() {
    if (!deadline) return
    clearTimeout(expiryTimer)
    attempt = deadline = 0
    onRetry?.(0)
  }
  function reset(discard) {
    clear()
    // The server can reject a saved seat before sending a new ticket.
    const room = code || (discard && hello?.code)
    const saved = token || hello?.resumeToken
    if (owners.get(saved) === owner) owners.delete(saved)
    if (room && saved && !owners.has(saved) && ticket(room) === saved) {
      rememberSeat(room, false)
      if (discard) ticket(room, null)
    }
    hello = null
    id = code = token = ''
    endRetry()
  }
  function finish(reason, discard = false) {
    reset(discard)
    onClose?.(reason)
  }
  function expired() {
    finish('重连超时，请重新加入房间')
  }
  function current() {
    if (token && owners.get(token) !== owner) finish('已在其他窗口恢复连接')
    else if (deadline && Date.now() >= deadline) expired()
    else return true
    return false
  }
  function disconnected(event) {
    if (event?.code === 4000) return finish(event.reason || '已断开连接', true)
    if (!id || !token) return finish('连接失败，请检查网络或服务器')
    if (!current()) return
    clear()
    if (!deadline) {
      deadline = Date.now() + retryWindow
      // Also cover a stalled handshake or backoff that straddles the deadline.
      expiryTimer = setTimeout(expired, retryWindow)
    }
    // A retry always resumes an existing seat. Replaying "create" here would
    // leave the original team behind in a different lobby.
    hello = { type: 'join', code, resumeToken: token, resumeOnly: true }
    retryTimer = setTimeout(open, Math.min(3000, 400 * 2 ** attempt))
    if (attempt++ === 0) {
      onRetry?.(deadline)
      if (deadline) onMessage?.('连接中断，正在重连…')
    }
  }
  function open() {
    if (!hello || !current()) return
    let ws
    try {
      ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/room')
    } catch {
      return finish('无法连接联机服务器')
    }
    socket = ws
    lastMessage = Date.now()
    watchdog = setInterval(() => {
      if (socket !== ws) return
      if (Date.now() - lastMessage > (ready ? 16000 : 8000)) disconnected()
    }, 2000)
    // Browsers follow a connection error with a close event. Handle it once.
    ws.onerror = () => {}
    ws.onopen = () => {
      if (socket === ws && current()) ws.send(JSON.stringify(hello))
    }
    ws.onclose = (event) => {
      if (socket === ws) disconnected(event)
    }
    ws.onmessage = (event) => {
      if (socket !== ws || !current()) return
      lastMessage = Date.now()
      if (ready && code && lastMessage - lastRemembered >= 2500) {
        rememberSeat(code, true)
        lastRemembered = lastMessage
      }
      let msg
      try {
        msg = JSON.parse(event.data)
      } catch {
        return finish('服务器响应异常')
      }
      if (msg?.type === 'ticket') {
        if (!msg.id || !msg.code || !msg.resumeToken || (token && token !== msg.resumeToken))
          return finish('服务器响应异常')
        id = msg.id
        code = msg.code
        token = msg.resumeToken
        owners.set(token, owner)
        ticket(code, token)
        rememberSeat(code, true)
        lastRemembered = lastMessage
      } else if (msg?.type === 'lobby') {
        if (!token || !msg.lobby?.phase) return finish('服务器响应异常')
        const resumed = attempt > 0
        ready = true
        endRetry()
        if (socket !== ws) return
        if (msg.lobby.phase !== 'playing') lastInput = null
        onLobby?.(msg.lobby)
        if (resumed && socket === ws) onMessage?.('已恢复连接')
      } else if (msg?.type === 'state' && ready) onState?.(msg.state)
      else if (msg?.type === 'notice') onMessage?.(msg.text)
    }
  }
  function leave() {
    const connected = socket?.readyState === 1
    if (connected) socket.send(JSON.stringify({ type: 'leave' }))
    // Cancelling a reload before the socket opens never touched the old seat.
    reset(connected || !!token)
  }
  function begin(request) {
    if (hello) leave()
    hello = request
    open()
  }
  function send(packet, stop = false) {
    if (!ready || socket?.readyState !== 1 || (!stop && socket.bufferedAmount > 16384)) return false
    socket.send(JSON.stringify(packet))
    return true
  }
  return {
    get id() {
      return id
    },
    create({ name, mode, difficulty, daily }) {
      begin({ type: 'create', name, mode, difficulty, ...(daily ? { daily: true } : {}) })
    },
    join({ name, code }) {
      const key = String(code || '')
        .trim()
        .toUpperCase()
      begin({ type: 'join', name, code: key, resumeToken: ticket(key) || undefined })
    },
    start() {
      send({ type: 'start' })
    },
    back() {
      send({ type: 'back' })
    },
    sendInput({ room, x, z, yaw, pitch, sprint }) {
      if (!ready) return
      const prev = lastInput,
        now = performance.now(),
        active = !!(x || z)
      // The server holds movement for one second. Refresh held controls well
      // inside that window, sampling continuous look and stick changes faster.
      if (
        prev &&
        room === prev.room &&
        sprint === prev.sprint &&
        Math.sign(x) === Math.sign(prev.x) &&
        Math.sign(z) === Math.sign(prev.z)
      ) {
        const same = x === prev.x && z === prev.z && yaw === prev.yaw && pitch === prev.pitch
        if (now - lastSent < (same ? (active ? 250 : 500) : 1000 / 36)) return
      }
      // A pause can be the last input before rendering stops. Allow exactly
      // one release after an enqueued move, even on a congested socket.
      const stop = !active && !!(prev?.x || prev?.z)
      const input = { room, x, z, yaw, pitch, sprint }
      if (send({ type: 'input', input }, stop)) {
        lastSent = now
        lastInput = input
      }
    },
    action({ type, target, value, yaw, pitch, room }) {
      send({ type: 'action', action: { type, target, value, yaw, pitch, room } })
    },
    leave,
  }
}
