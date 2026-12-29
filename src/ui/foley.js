import { clear, dist, clamp, layouts, asPoint } from '../game/world.js'

export function pan(p, source) {
  const distance = dist(p, source)
  return clamp(
    ((source.x - p.x) * Math.cos(p.yaw) - (source.z - p.z) * Math.sin(p.yaw)) / Math.max(0.28, distance),
    -0.95,
    0.95,
  )
}

// Prefer the same anchors as the interaction prompts. The remaining sources
// are unmarked props from the room models.
const anchors = {
  foyer: { drip: 'exit', paper: 'board', punching: 'counter', surge: 'breaker' },
  wings: { cloth: 'rope', paper: 'list', punching: 'mirror' },
  cinema: { seats: { x: 2.06, z: -3.63 }, punching: 'seat', cloth: 'screen' },
  booth: { radio: 'desk', filmrun: 'projector', splice: 'splicer', switch: 'projector', punching: 'locker' },
  hall: { visitor: { x: 0, z: -17 }, surge: 'lift', procession: { x: -5.4, z: -6.4 } },
  home: { television: 'omen', tick: 'puzzle', visitor: 'exit' },
  office: { ring: 'omen', radio: { x: -3.22, z: 0.94 }, television: { x: -0.34, z: -3.52 }, switch: 'puzzle' },
  ward: { curtain: 'omen', drip: { x: -2.36, z: 1.13 } },
  wedding: { curtain: 'omen', hush: 'puzzle' },
  laundry: { valve: { x: -4.46, z: -1.21 }, drip: { x: 4.26, z: -0.02 } },
  archive: { radio: 'puzzle', paper: 'clue' },
  zero: { radio: 'puzzle', siren: 'puzzle', drip: 'valveB', surge: 'valveA' },
}
function origin(p, name) {
  const anchor = anchors[p.room]?.[name]
  if (anchor) return typeof anchor === 'string' ? asPoint(layouts[p.room].spots[anchor]) : anchor
  if (name === 'step') {
    // One impossible wet heel just behind the listener.
    return {
      x: p.x + Math.sin(p.yaw) - 0.4 * Math.cos(p.yaw),
      z: p.z + Math.cos(p.yaw) + 0.4 * Math.sin(p.yaw),
      type: 'drowned',
    }
  }
  if (name === 'knock' || name === 'veil') {
    if (p.room !== 'hall') return asPoint(layouts[p.room].spots.exit)
    const door = clamp(Math.round((p.z + 3.1) / 4) + 404, 401, 406)
    return asPoint(layouts.hall.spots[door])
  }
}

// Retain the world position of sustained sounds as the listener turns.
// High frequencies are lost first behind the listener or through partitions.
export function spatialCue(sound, name, p, source, level = 1) {
  source ??= origin(p, name)
  if (!source) return sound.cue(name, name === 'lunge' ? 0 : -0.37, level)
  if (source.room && source.room !== p.room) return
  const range = name === 'step' || name === 'curtain' ? 5 : 8
  function locate(listener) {
    const d = dist(listener, source)
    const blocked = !clear(listener.room, listener, source)
    const rear =
      ((source.x - listener.x) * Math.sin(listener.yaw) + (source.z - listener.z) * Math.cos(listener.yaw)) /
      Math.max(0.28, d)
    const gain = ((blocked ? 0.5 : 1) * (listener.hidden ? 0.53 : 1)) / (1 + (d / range) ** 2)
    const cutoff = (blocked || listener.hidden ? 1080 : 8600) / (1 + d * 0.075 + Math.max(0, rear) * 1.75)
    return { pan: pan(listener, source), amount: level * gain * (name === 'shot' ? 0.63 : 1), cutoff }
  }
  const point = locate(p)
  sound.cue(name, point.pan, point.amount, { source, room: p.room, cutoff: point.cutoff, locate })
}

const reload = [
  [0.226, 'breech'],
  [0.355, 'eject'],
  [0.638, 'insert'],
  [0.827, 'closeBreech'],
]

// Listen to the same simulation clock as the hinge. A pause holds the next
// click and a dropped snapshot never replays an entire reload in one frame.
function cycle(sound, p, a, last, now) {
  if (
    !a ||
    a.weapon !== 'gun' ||
    a.room !== p.room ||
    a.offline ||
    a.down ||
    a.hidden ||
    a.pryTarget ||
    !(a.lastFire >= 0 && a.lastFire >= a.lastPry && a.lastFire >= a.lastSwap && a.nextShot > a.lastFire)
  )
    return
  const dt = a.nextShot - a.lastFire
  if (now < a.lastFire || last > a.nextShot) return
  for (let i = reload.length - 1; i >= 0; i--) {
    const [phase, name] = reload[i]
    const at = a.lastFire + dt * phase
    if (at > now) continue
    if (at <= last || now - at > 0.23 || (name === 'insert' && !a.ammo)) return
    if (a === p) sound.cue(name, -0.24)
    else if (dist(p, a) < 7) spatialCue(sound, name, p, a, 0.46)
    return
  }
}

// Drive sounds by distance actually traversed. This also works at the lower
// update rate of remote players, without separate timers for each character.
export function movementSounds(sound) {
  const tracks = new Map()
  const keys = new Set()
  let room,
    seed,
    previous = 0
  return function update(s, p) {
    if (s.seed !== seed || p.room !== room || previous > s.time) {
      tracks.clear()
      room = p.room
      seed = s.seed
      previous = s.time
    }
    if (s.time > previous) {
      cycle(sound, p, p, previous, s.time)
      if (s.team) for (const a of Object.values(s.players)) if (a !== p) cycle(sound, p, a, previous, s.time)
    }
    previous = s.time
    keys.clear()
    function listen(a, ally) {
      if (a.room !== room || a.dead || a.down || a.hidden || a.offline || a.born > s.time || p === a) return
      const d = dist(p, a)
      if (d > (ally ? 7.8 : 13.5)) return
      const id = (ally ? 'p' : 'm') + a.id
      keys.add(id)
      const last = tracks.get(id)
      if (!last) {
        tracks.set(id, { x: a.x, z: a.z, walk: 0 })
        return
      }
      const dx = dist(a, last)
      last.x = a.x
      last.z = a.z
      if (dx > 1.89 || a.speed < 0.115) return
      const veil = a.type === 'bride'
      const stride = veil ? 1.74 : ally ? (a.speed > 2.6 ? 0.91 : 0.72) : 0.54
      last.walk += dx
      if (last.walk < stride) return
      last.walk %= stride
      spatialCue(sound, veil ? 'curtain' : 'step', p, a, ally ? 0.31 : 0.86)
    }
    for (const a of s.enemies) listen(a, false)
    if (s.team) for (const a of Object.values(s.players)) listen(a, true)
    for (const id of tracks.keys()) if (!keys.has(id)) tracks.delete(id)
  }
}
