import { tailor, hangerYaw, firstContact } from './linen-panel.js'

// The coat stays on its hanger. These are points on the two front panels,
// just above the marked cuff and just below the breast pocket.
const head = { x: -0.905, y: 1.706, z: -1.19 }
const palm = { x: -0.627, y: 1.477, z: -1.234 }
const sounds = [
  [firstContact, 'linenTug', head, 0.72],
  [0.7, 'linenPalm', palm, 0.88],
  [1.06, 'linenMouth', head, 0.9],
  [2.64, 'linenDrop', palm, 0.75],
]

function facingCoat(p, range, angle) {
  return (
    range < 2.34 &&
    Math.cos(angle - hangerYaw) > 0.49 &&
    Math.cos(angle - p.yaw) > 0.905 &&
    Math.abs(p.pitch - Math.atan2(head.y - 1.575, range)) < 0.406
  )
}

export function createLinen(scene, u, room, cue, witnessed = new Set()) {
  let panels,
    entry,
    turn,
    age = 0
  function cancel() {
    panels?.dispose()
    panels = null
    age = 0
  }
  function update(s, p, settings, lo, dt) {
    if (!age && witnessed.has('coat')) return
    if (
      !settings.frights ||
      s.status !== 'playing' ||
      !s.notes.includes('laundry-omen') ||
      !p ||
      p.room !== 'laundry' ||
      p.hidden ||
      p.down ||
      p.offline ||
      (age && entry !== p.entered) ||
      s.enemies.some((e) => e.room === 'laundry' && !e.dead)
    )
      return cancel()
    // A menu, a note, or a paused frame cannot start or advance the scare.
    if (!(dt > 0)) return
    const range = Math.hypot(p.x - head.x, p.z - head.z)
    const angle = Math.atan2(p.x - head.x, p.z - head.z)
    if (range > 3.2 || (age < firstContact && !facingCoat(p, range, angle))) return cancel()
    const previous = age
    // Keep contact, the opened mouth and the release on separate frames
    // if the software driver stalls while the note closes.
    age += Math.min(dt, 0.095)
    if (age >= 3.56) return cancel()
    if (!panels) {
      const small = lo || u.viewport.value < 580
      panels = tailor(scene, room, small)
      entry = p.entered
      turn = Math.max(-0.459, Math.min(0.459, angle - hangerYaw))
    }
    if (previous < firstContact && age >= firstContact) witnessed.add('coat')
    panels.pose(age, settings.motion, settings.flashes, turn)
    for (const [at, name, pos, level] of sounds) {
      if (previous < at && age >= at) cue?.(name, pos, level * (settings.motion ? 1 : 0.58))
    }
  }
  return {
    update,
    dispose: cancel,
    get active() {
      return age > 0
    },
  }
}
