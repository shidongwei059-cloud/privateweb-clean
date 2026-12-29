import { clamp, wrap } from './game/world.js'

export const isTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
export function controls({ canvas, stick, knob, settings, command, playing, assist, sync }) {
  let yaw = 0,
    pitch = 0,
    drag = null,
    left = null,
    lockRequested = false,
    unlockedAt = -2000
  let sx = 0,
    sz = 0
  const keys = new Set()
  const locked = () => document.pointerLockElement === canvas
  const move = (key) => (keys.has(key) ? 1 : 0)
  function view(p) {
    yaw = p.yaw
    pitch = p.pitch
  }
  function aim(dx, dy) {
    yaw = wrap(yaw - settings.sensitivity * dx)
    pitch = clamp(pitch - settings.sensitivity * dy, -1.42, 1.4)
  }
  function input(dt, p) {
    aim((move('ArrowRight') - move('ArrowLeft')) * dt * 1.7, (move('ArrowDown') - move('ArrowUp')) * dt * 1.32)
    return {
      room: p.room,
      x: clamp(sx + move('KeyD') - move('KeyA'), -1, 1),
      z: clamp(sz + move('KeyS') - move('KeyW'), -1, 1),
      yaw,
      pitch,
      sprint: !!(move('ShiftLeft') || move('ShiftRight') || Math.hypot(sx, sz) > 0.93),
    }
  }
  function releaseStick() {
    const id = left
    left = null
    sx = sz = 0
    if (id !== null && stick.hasPointerCapture(id)) stick.releasePointerCapture(id)
    knob.style.transform = ''
  }
  function stop() {
    releaseStick()
    keys.clear()
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
    drag = null
    lockRequested = false
    if (locked()) document.exitPointerLock?.()
  }
  async function lock() {
    if (isTouch || locked() || !playing() || lockRequested) return
    if (!canvas.requestPointerLock) {
      assist()
      return
    }
    lockRequested = true
    try {
      await canvas.requestPointerLock()
    } catch {
      lockRequested = false
      if (playing()) assist()
    }
  }
  document.addEventListener('pointerlockchange', () => {
    lockRequested = false
    if (!locked()) {
      unlockedAt = performance.now()
      if (playing()) command('pause')
    } else if (!playing()) document.exitPointerLock?.()
  })
  document.addEventListener('pointerlockerror', () => {
    lockRequested = false
    if (playing()) assist()
  })
  document.addEventListener('mousemove', (e) => {
    // Chromium can report the entire offset from a menu button to (0, 0)
    // after pointerLockElement changes but before pointerlockchange fires.
    // Begin reading relative movement only once the lock is acknowledged.
    if (playing() && !lockRequested && locked()) aim(e.movementX * 0.00226, e.movementY * 0.00226)
  })
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing()) return
    if (e.button === 2) {
      e.preventDefault()
      command('use')
      return
    }
    if (e.button !== 0) return
    if (e.pointerType === 'mouse' && locked()) {
      command('fire')
      return
    }
    if (drag) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, total: 0 }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || !playing() || locked()) return
    const mouse = e.pointerType === 'mouse'
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    drag.total += Math.abs(dx) + Math.abs(dy)
    aim(dx * (mouse ? 0.004 : 2.77 / innerHeight), dy * (mouse ? 0.004 : 2.16 / innerHeight))
    drag.x = e.clientX
    drag.y = e.clientY
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const click = drag.total < 7
    drag = null
    if (!playing()) return
    if (e.pointerType === 'mouse' && click) lock()
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (drag?.id === e.pointerId) drag = null
  })
  function steer(e) {
    const rect = stick.getBoundingClientRect(),
      max = rect.width * 0.42
    const x = e.clientX - rect.left - rect.width / 2,
      z = e.clientY - rect.top - rect.height / 2
    const size = Math.max(max, Math.hypot(x, z))
    sx = x / size
    sz = z / size
    knob.style.transform = 'translate(' + sx * max * 0.72 + 'px,' + sz * max * 0.72 + 'px)'
  }
  stick.addEventListener('pointerdown', (e) => {
    if (!playing() || left !== null) return
    sync(e.timeStamp)
    if (!playing()) return
    e.preventDefault()
    left = e.pointerId
    stick.setPointerCapture(left)
    steer(e)
  })
  stick.addEventListener('pointermove', (e) => {
    if (left === e.pointerId) steer(e)
  })
  for (const event of ['lostpointercapture', 'pointerup', 'pointercancel'])
    stick.addEventListener(event, (e) => {
      if (e.pointerId === left) {
        sync(e.timeStamp)
        releaseStick()
      }
    })
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    if (e.code === 'Escape' && !e.repeat) {
      if (locked()) {
        stop()
        command('pause')
        return
      }
      if (performance.now() - unlockedAt > 172) command(playing() ? 'pause' : 'back')
      return
    }
    if (!playing()) {
      if (
        (e.code === 'KeyE' || e.code === 'KeyJ') &&
        !e.repeat &&
        !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)
      )
        command(e.code === 'KeyE' ? 'noteBack' : 'journalBack')
      return
    }
    const binding = {
      Tab: 'journal',
      KeyJ: 'journal',
      KeyE: 'use',
      KeyF: 'torch',
      KeyH: 'heal',
      Space: 'fire',
      KeyM: 'sound',
      KeyG: 'ping',
      KeyP: 'pause',
    }
    const op = binding[e.code]
    if (op) {
      e.preventDefault()
      if (!e.repeat) command(op)
    } else if (/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)) {
      e.preventDefault()
      if (!keys.has(e.code)) sync(e.timeStamp)
      if (playing()) keys.add(e.code)
    }
  })
  window.addEventListener('keyup', (e) => {
    if (keys.has(e.code)) {
      sync(e.timeStamp)
      keys.delete(e.code)
    }
  })
  window.addEventListener('blur', () => {
    if (playing()) command('pause')
    stop()
  })
  window.addEventListener('orientationchange', () => {
    releaseStick()
    keys.clear()
    drag = null
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing()) command('pause')
  })
  return { input, view, lock, stop, locked }
}
