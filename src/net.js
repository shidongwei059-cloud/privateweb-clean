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
    else if (reconnectCode() === code) sessionStorage.removeItem(recentSeat)
  } catch {}
}

export function connectGame({ onLobby, onState, onMessage, onClose } = {}) {
  let socket = null,
    hello = null,
    ready = false,
    id = '',
    code = '',
    token = ''
  let watchdog,
    retryTimer,
    attempt = 0,
    deadline = 0,
    lastMessage = 0,
    lastRemembered = 0
  let lastInput = -Infinity,
    lastRoom = '',
    lastYaw,
    lastPitch,
    moving = false

  function clear() {
    clearTimeout(retryTimer)
    clearInterval(watchdog)
    ready = false
    lastInput = -Infinity
    lastRoom = ''
    moving = false
    const ws = socket
    socket = null
    ws?.close()
  }
  function finish(reason) {
    clear()
    if (code) rememberSeat(code, false)
    hello = null
    id = code = token = ''
    attempt = deadline = 0
    onClose?.(reason)
  }
  function disconnected(event) {
    clear()
    if (event?.code === 4000) return finish(event.reason || '已断开连接')
    if (!id || !token) return finish('连接失败，请检查网络或服务器')
    if (!deadline) deadline = Date.now() + 33000
    if (Date.now() >= deadline) return finish('重连超时，请重新加入房间')
    // A retry always resumes an existing seat. Replaying "create" here would
    // leave the original team behind in a different lobby.
    hello = { type: 'join', code, resumeToken: token, resumeOnly: true }
    retryTimer = setTimeout(open, Math.min(3000, 400 * 2 ** attempt))
    if (attempt++ === 0) onMessage?.('连接中断，正在重连…')
  }
  function open() {
    if (!hello) return
    if (deadline && Date.now() >= deadline) return finish('重连超时，请重新加入房间')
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
      if (socket === ws) ws.send(JSON.stringify(hello))
    }
    ws.onclose = (event) => {
      if (socket === ws) disconnected(event)
    }
    ws.onmessage = (event) => {
      if (socket !== ws) return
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
        id = msg.id
        code = msg.code
        token = msg.resumeToken
        ticket(code, token)
        rememberSeat(code, true)
        lastRemembered = lastMessage
      } else if (msg?.type === 'lobby') {
        const resumed = attempt > 0
        ready = true
        deadline = attempt = 0
        if (msg.lobby.phase !== 'playing') lastRoom = ''
        onLobby?.(msg.lobby)
        if (resumed && socket === ws) onMessage?.('已恢复连接')
      } else if (msg?.type === 'state' && ready) onState?.(msg.state)
      else if (msg?.type === 'notice') onMessage?.(msg.text)
    }
  }
  function leave() {
    if (socket?.readyState === 1) socket.send(JSON.stringify({ type: 'leave' }))
    clear()
    if (code && token && ticket(code) === token) {
      rememberSeat(code, false)
      ticket(code, null)
    }
    id = code = token = ''
    attempt = deadline = 0
    hello = null
  }
  function begin(request) {
    if (hello) leave()
    hello = request
    open()
  }
  function send(packet) {
    if (!ready || socket?.readyState !== 1 || socket.bufferedAmount > 16384) return
    socket.send(JSON.stringify(packet))
  }
  return {
    get id() {
      return id
    },
    create({ name, mode, difficulty }) {
      begin({ type: 'create', name, mode, difficulty })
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
      const now = performance.now(),
        active = !!(x || z)
      // Rate limit identical movement, but a release or teleport must go
      // through immediately. No stale inputs are queued across a reconnect.
      if (room === lastRoom && active === moving) {
        const still = !active && yaw === lastYaw && pitch === lastPitch
        if (now - lastInput < (still ? 500 : 1000 / 36)) return
      }
      moving = active
      lastInput = now
      lastRoom = room
      lastYaw = yaw
      lastPitch = pitch
      send({ type: 'input', input: { room, x, z, yaw, pitch, sprint } })
    },
    action({ type, target, value, yaw, pitch, room }) {
      send({ type: 'action', action: { type, target, value, yaw, pitch, room } })
    },
    leave,
  }
}
