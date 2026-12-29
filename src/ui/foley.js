import { clear, dist, clamp } from '../game/world.js'

export function pan(p, source) {
  const distance = dist(p, source)
  return clamp(
    ((source.x - p.x) * Math.cos(p.yaw) - (source.z - p.z) * Math.sin(p.yaw)) / Math.max(0.28, distance),
    -0.95,
    0.95,
  )
}

// Drive sounds by distance actually traversed. This also works at the lower
// update rate of remote players, without separate timers for each character.
export function movementSounds(sound) {
  const tracks = new Map()
  let room,
    seed,
    previous = 0
  return function update(s, p) {
    if (s.seed !== seed || p.room !== room || previous > s.time) {
      tracks.clear()
      room = p.room
      seed = s.seed
    }
    previous = s.time
    const keys = new Set()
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
      const level =
        ((clear(room, a, p) ? 1 : 0.36) * (p.hidden ? 0.51 : 1) * (ally ? 0.31 : 0.86)) / (1 + 0.051 * d * d)
      sound.cue(veil ? 'curtain' : 'step', pan(p, a), level)
    }
    for (const a of s.enemies) listen(a, false)
    if (s.team) for (const a of Object.values(s.players)) listen(a, true)
    for (const id of tracks.keys()) if (!keys.has(id)) tracks.delete(id)
  }
}
