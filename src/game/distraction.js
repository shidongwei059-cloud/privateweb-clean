import { clamp, clear, dist, layouts, navigation } from './world.js'
import { issue } from './daily.js'
import { facing } from './actions.js'

export const tossCooldown = 7
export const tossInterval = (s) => (issue(s.daily)?.kind === 'echo' ? 3.5 : tossCooldown)
export const canToss = (s, p) =>
  !p.down &&
  !p.offline &&
  !p.hidden &&
  !p.pryTarget &&
  p.room !== 'refuge' &&
  s.time - (p.toss?.at ?? -20) >= tossInterval(s)
// A single launch simulation defines the location of the sound, the world
// marker and the visible washer. Only the server (or solo game) chooses a hit.
// Coordinates are metres, y up. Slight upward release from a bent arm.
export function flight(p) {
  const {
    bounds: [left, back, right, front],
    solids,
    blocks,
  } = layouts[p.room]
  const pitch = clamp(p.pitch + 0.272, -1.3, 0.75),
    v = 7.45,
    vy = v * Math.sin(pitch),
    horizontal = v * Math.cos(pitch),
    vx = -Math.sin(p.yaw) * horizontal,
    vz = -Math.cos(p.yaw) * horizontal
  const sx = p.x,
    sz = p.z,
    sy = 1.38
  const end = (vy + Math.sqrt(vy * vy + 19.62 * (sy - 0.035))) / 9.81
  let x = sx,
    y = sy,
    z = sz,
    t = 0
  for (let i = 1; t < end; i++) {
    const dt = Math.min(i / 160, end),
      nx = sx + vx * dt,
      nz = sz + vz * dt,
      ny = sy + vy * dt - 4.905 * dt * dt
    let blocked =
      nx < left + 0.04 ||
      nx > right - 0.04 ||
      nz < back + 0.04 ||
      nz > front - 0.04 ||
      ny > (p.room === 'cinema' ? 6 : 2.84)
    for (let j = 0; !blocked && j < solids.length; j++) {
      const a = solids[j]
      if (nx < a.a - 0.04 || nx > a.c + 0.04 || nz < a.b - 0.04 || nz > a.d + 0.04) continue
      if (a.high || ny < (blocks[j][4] || 0.94) + 0.035) blocked = true // non-walkable scenery
    }
    if (blocked) break
    x = nx
    z = nz
    y = ny
    t = dt
  }
  return { room: p.room, sx, sy, sz, x, y, z, t, vy }
}
export function castWasher(s, p, event, notice) {
  if (!canToss(s, p)) return notice(s, p, '等垫圈的回声散去')
  const arc = flight(p)
  if (arc.t < 0.065) return notice(s, p, '这里太近了 · 朝空处扔')
  p.toss = { ...arc, at: s.time }
  event(s, 'toss', { id: p.id, room: p.room })
}
export function listenForWasher(s, p, event) {
  const toss = p.toss
  if (!toss || toss.landed || s.time < toss.at + toss.t) return
  toss.landed = true
  let count = 0
  for (const e of s.enemies) {
    if (
      e.dead ||
      e.born > s.time ||
      e.room !== toss.room ||
      e.type === 'bride' ||
      e.strike ||
      e.temper > s.time
    )
      continue
    if (dist(e, toss) > (e.type === 'usher' ? 16 : 11)) continue
    const n = navigation(toss.room).near(toss)
    delete e.rush
    e.repath = 0
    e.trail = null
    e.bait = { x: n.x, z: n.z, until: s.time + (e.type === 'usher' ? 6.45 : 4.9) }
    count++
  }
  event(s, 'clink', { id: p.id, room: toss.room, x: toss.x, z: toss.z, count })
}
export function investigate(s, e, people) {
  if (!e.bait) return
  const close = people.some((a) => dist(e, a) < 1.35 && clear(e.room, e, a))
  if (s.time >= e.bait.until || close || people.some((a) => s.time - a.lastFire < 0.22)) {
    delete e.bait
    e.repath = 0
    return
  }
  if (!e.bait.arrived && dist(e, e.bait) < 0.36) {
    e.bait.arrived = true
    e.bait.until = Math.min(e.bait.until, s.time + 1.85)
  }
  return e.bait
}

// Warm paper begins to smoke. Raising the beam in short bursts buys a
// crossing, while leaving it on gives the usher a brief rush in darkness.
export function freezeUsher(s, e, people, dt, event) {
  const now = s.time
  const lit =
    e.stun <= now && !(e.temper > now) && people.some((a) => a.torch && dist(a, e) < 9.4 && facing(a, e, 0.218))
  e.light = clamp(
    e.light +
      (lit ? dt / (s.difficulty === 'calm' ? 3.4 : s.difficulty === 'normal' ? 2.42 : 1.94) : -dt * 0.64),
    0,
    1,
  )
  e.frozen = lit ? e.light : 0
  if (!lit) return false
  e.strike = 0
  if (e.light === 1) {
    e.light = e.frozen = 0
    e.temper = now + 3.55
    e.stun = now + 0.58
    delete e.bait
    e.repath = 0
    event(s, 'breakout', { who: e.id, room: e.room })
  }
  return true
}
export function hearsStep(s, e, p) {
  const d = dist(e, p)
  if (d < 1.68) return true
  if (s.time - p.lastFire < 4 || s.time - p.lastSwing < 1.6 || (p.speed > 2.55 && d < 17)) return true
  if (e.temper > s.time && clear(e.room, e, p)) return true
  return p.speed > 0.19 && d < (s.difficulty === 'calm' ? 6 : s.difficulty === 'normal' ? 9.8 : 12.5)
}
