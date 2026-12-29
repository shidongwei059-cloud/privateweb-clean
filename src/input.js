import { clamp, wrap } from './game/world.js'
import { stickMotion, onMoveSide } from './ui/stick.js'

export const isTouch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
export function controls({ canvas, stick, knob, settings, command, playing, assist, sync, changed }) {
  let yaw = 0,
    pitch = 0,
    drag = null,
    thumb = null,
    sprint = false,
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
      sprint: !!(move('ShiftLeft') || move('ShiftRight') || sprint),
    }
  }
  function releaseStick() {
    if (!thumb) return
    const { id, owner } = thumb
    thumb = null
    sx = sz = 0
    sprint = false
    if (owner.hasPointerCapture(id)) owner.releasePointerCapture(id)
    knob.style.transform = stick.style.transform = ''
    stick.classList.remove('held', 'running')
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
  let lastCycle = -1000
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!playing() || e.ctrlKey || !e.deltaY) return
      e.preventDefault()
      // A single flick on a trackpad generates many wheel events.
      if (e.timeStamp - lastCycle > 180) command('swap')
      lastCycle = e.timeStamp
    },
    { passive: false },
  )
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
    if (
      e.pointerType === 'touch' &&
      onMoveSide(e.clientX, e.clientY, innerWidth, innerHeight, settings.swapStick)
    ) {
      if (!thumb) beginStick(e, true)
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
    changed()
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
    const next = stickMotion(e.clientX - thumb.x, e.clientY - thumb.y, thumb.radius, sprint)
    sx = next.x
    sz = next.z
    sprint = next.sprint
    stick.classList.toggle('running', sprint)
    knob.style.transform = 'translate(' + next.dx + 'px,' + next.dz + 'px)'
    changed()
  }
  function beginStick(e, floating) {
    if (!playing() || thumb || e.button !== 0) return
    sync(e.timeStamp)
    if (!playing()) return
    e.preventDefault()
    const rect = stick.getBoundingClientRect()
    const cx = rect.left + rect.width * 0.5,
      cy = rect.top + rect.height * 0.5
    const owner = floating ? canvas : stick
    const x = floating ? e.clientX : cx,
      y = floating ? e.clientY : cy
    owner.setPointerCapture(e.pointerId)
    thumb = { id: e.pointerId, owner, x, y, radius: rect.width * 0.42 }
    if (floating) {
      // Keep the visual ring inside the viewport. The finger is always
      // the neutral point, even for a press near a rounded screen edge.
      const r = rect.width * 0.5 + 4
      const dx = clamp(x, r, innerWidth - r) - cx,
        dy = clamp(y, r, innerHeight - r) - cy
      stick.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
    }
    stick.classList.add('held')
    steer(e)
  }
  stick.addEventListener('pointerdown', (e) => beginStick(e, false))
  for (const owner of [stick, canvas]) {
    owner.addEventListener('pointermove', (e) => {
      if (thumb?.id !== e.pointerId) return
      sync(e.timeStamp)
      if (thumb && playing()) steer(e)
    })
    for (const event of ['lostpointercapture', 'pointerup', 'pointercancel']) {
      owner.addEventListener(event, (e) => {
        if (thumb?.id !== e.pointerId || thumb.owner !== owner) return
        sync(e.timeStamp)
        releaseStick()
        changed()
      })
    }
  }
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
      KeyC: 'toss',
      KeyH: 'heal',
      KeyQ: 'swap',
      Digit1: 'equipGun',
      Digit2: 'equipBar',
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
      if (!keys.has(e.code)) {
        sync(e.timeStamp)
        if (playing()) {
          keys.add(e.code)
          changed()
        }
      }
    }
  })
  window.addEventListener('keyup', (e) => {
    if (keys.has(e.code)) {
      sync(e.timeStamp)
      keys.delete(e.code)
      changed()
    }
  })
  window.addEventListener('blur', () => {
    if (playing()) command('pause')
    stop()
  })
  window.addEventListener('orientationchange', () => {
    releaseStick()
    keys.clear()
    if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
    drag = null
    changed()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing()) command('pause')
  })
  return { input, view, lock, stop, locked }
}
