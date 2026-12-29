import { bearing, clear, clamp, dist, wrap } from '../game/world.js'
import { facing } from '../game/actions.js'
import { pan } from '../ui/foley.js'
import { behindCurtain } from './patient.js'

const mix = (a, b, t) => a + (b - a) * t
function ease(value, a, b) {
  const u = clamp((value - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}

// A strike lands at 620 ms on the server. Hold the anticipation pose, hit
// at contact (not halfway through the windup), and let the hand recoil.
export function strikePose(age, distance) {
  if (age < 0 || age > 1) return { attack: 0, contact: 0 }
  const push = ease(age, 0.335, 0.603)
  const close = push * (1 - ease(age, 0.658, 0.959))
  const attack = 0.175 * ease(age, 0, 0.31) + 0.35 * push + 0.475 * ease(age, 0.65, 1)
  return { attack, contact: close * (1 - ease(distance, 1.22, 1.68)) }
}

function aim(p, yaw, range) {
  return {
    x: p.x - Math.sin(yaw) * range,
    z: p.z - Math.cos(yaw) * range,
    y: 1.565 + Math.tan(clamp(p.pitch, -0.59, 0.37)) * range,
  }
}

// These hauntings only affect the local witness. The server owns the
// monster, the inventory and the damage window. Never move the camera,
// pull an investigator along, or add a second copy of a banished enemy.
export function frights(sound) {
  const curtain = behindCurtain(sound)
  let pending = false,
    beat,
    lastShriek,
    lastStrike,
    seen
  function reset() {
    beat = null
    pending = false
    lastShriek = lastStrike = -Infinity
    seen = null
    curtain.reset()
  }
  reset()

  function photo() {
    pending = true
  }
  function cancel() {
    curtain.cancel()
    pending = false
    beat = null
  }
  function lunge(now, actor, p, enabled) {
    if (!enabled || beat || pending || p.down || p.hidden || actor.strike === 0) return
    if (now - lastStrike < 7.4 || now - lastShriek < 3) return
    lastStrike = now
    sound.cue('intake', pan(p, actor), 0.68)
  }
  function land(now, actor, p, enabled) {
    if (!enabled || beat || pending || p.hidden || now - lastShriek < 7.4 || now - lastStrike > 1.04) return
    lastShriek = now
    sound.cue(actor.type === 'bride' ? 'shriek' : 'gasp', pan(p, actor), 0.79)
  }
  function watchingBride(p, foe) {
    return foe.type === 'bride' && foe.room === p.room && p.torch && dist(foe, p) < 8.55 && facing(p, foe, 0.3)
  }
  function canStart(s) {
    return !pending && !seen && s.time - lastShriek > 8 && s.time - lastStrike > 3
  }
  function waitForBride(s, foe) {
    beat = { room: foe.room, type: 'bride', id: foe.id, age: 0, hush: 0, wait: true, since: s.time }
  }
  // A graphics stall can span the entire final half second of the light
  // meter. Latch the position on the simulation clock, before the enemy
  // is removed. Check the witness's aim again when a frame is available.
  function repel(s, p, id) {
    if (p.hidden || p.down || p.offline || s.status !== 'playing' || !canStart(s)) return
    const foe = s.enemies.find((e) => e.id === id)
    if (!foe?.dead || foe.light < 1 || !watchingBride(p, foe)) return
    if (!beat) waitForBride(s, foe)
    if (beat.wait && beat.id === id) {
      beat.release = { x: foe.x, z: foe.z, light: foe.light, dead: foe.dead }
    }
  }
  function track(s, p, dt, playing, enabled) {
    if (
      !s ||
      !enabled ||
      s.status !== 'playing' ||
      !p ||
      p.hidden ||
      p.offline ||
      p.down ||
      (pending && p.room !== 'home') ||
      (beat && beat.room !== p.room)
    ) {
      cancel()
      return
    }
    if (!playing) return
    if (
      p.room === 'ward' &&
      !beat &&
      s.flags.ecurtain &&
      !curtain.done &&
      s.time - lastShriek > 7 &&
      !s.enemies.some((e) => e.room === 'ward' && !e.dead && e.born < s.time + 1.75)
    ) {
      const apparition = curtain.frame(s, p, dt)
      if (curtain.done) lastShriek = s.time
      if (apparition) return apparition
    } else if (curtain.active) curtain.cancel()
    if (!beat && pending) {
      pending = false
      // Leave a pause after closing the photo. Other players can still be
      // reading it; its display time never consumes the motion itself.
      beat = { room: 'home', type: 'drowned', age: 0, hush: 0.48 + ((s.seed >>> 4) % 33) * 0.014 }
    }
    if (!beat && canStart(s)) {
      // Only the investigator looking directly into the veil sees the
      // parting rush. Illumination by a teammate through a wall won't do it.
      const ghost = s.enemies.find(
        (e) => e.light > 0.57 && (!e.dead || s.time - e.dead < 0.25) && watchingBride(p, e),
      )
      if (ghost) waitForBride(s, ghost)
    }
    if (!beat) return
    const b = beat
    if (b.id && b.wait) {
      const foe = b.release || s.enemies.find((e) => e.id === b.id)
      if (
        !foe ||
        !p.torch ||
        !facing(p, foe, 0.32) ||
        dist(foe, p) >= 8.55 ||
        foe.light < 0.42 ||
        foe.strike ||
        (!b.release && s.time - b.since > 1.34)
      ) {
        beat = null
        return
      }
      if (!b.inhale) {
        b.inhale = true
        sound.cue('intake', pan(p, foe), 0.94)
      }
      if (!foe.dead) return
      if (foe.light < 1) {
        beat = null
        return
      }
      b.wait = false
      b.start = { x: foe.x, y: 1.714, z: foe.z }
      b.age = 0
      seen = b.id
    }
    // On very slow software drivers avoid skipping from the first dark
    // frame to the end of the reveal while a shader is uploading.
    const delta = Math.min(0.106, dt)
    b.age += delta
    const bride = b.type === 'bride'
    if (b.age < b.hush) return
    const t = b.age - b.hush
    const wind = bride ? 0.022 : 0.399
    if (!b.start) {
      b.start = { x: -0.21, y: 1.391, z: 0.76 }
      if (dist(b.start, p) < 0.71 || !clear(p.room, p, b.start)) {
        const at = aim(p, p.yaw, 1.35)
        b.start = { ...at, y: 1.23 }
      }
      sound.cue('intake', pan(p, b.start), 0.92)
    }
    if (!b.end || t < wind) {
      const yaw = bride ? bearing(p, b.start) : p.yaw
      b.yaw = yaw
      b.end = aim(p, yaw, bride ? 0.253 : 0.276)
      b.pitch = clamp(p.pitch, -0.59, 0.37)
    }
    const leap = t - wind
    if (leap > 0.91 || dist(p, b.end) > 1.55 || !clear(p.room, p, b.end)) {
      beat = null
      return
    }
    if (leap >= 0 && !b.roar) {
      b.roar = true
      lastShriek = s.time
      sound.cue(bride ? 'shriek' : 'gasp', pan(p, b.end), 1)
    }
    const bent = ease(leap, -0.041, bride ? 0.263 : 0.21)
    const surge = 1 - (1 - bent) ** 1.68
    const retract = ease(leap, 0.616, 0.856)
    const grab = ease(leap, 0.009, 0.214) * (1 - retract)
    const dark = ease(t, 0, bride ? 0.067 : 0.284) * (1 - ease(leap, 0.68, 1.02))
    const approach = 1 - (1 - surge) ** 1.23
    // Two beats: the impact and a second, lopsided snap of the head. Stop
    // following the witness as soon as the rush starts, even on touch.
    const snap = ease(leap, 0.355, 0.449) * (1 - ease(leap, 0.491, 0.697))
    const returning = 0.46 * retract * retract
    const forward = 0.044 * grab * (1 - ease(leap, 0.227, 0.343)) + 0.059 * snap - returning
    const lean =
      (0.025 * snap - 0.012 * grab + Math.sin(t * 29.1) * Math.cos(t * 9.6) * 0.009 * grab) * (bride ? -1 : 1)
    const x = mix(b.start.x, b.end.x, approach) + Math.sin(b.yaw) * forward + Math.cos(b.yaw) * lean
    const z = mix(b.start.z, b.end.z, approach) + Math.cos(b.yaw) * forward - Math.sin(b.yaw) * lean
    const y =
      mix(b.start.y - (bride ? 0 : 0.2 * ease(t, 0, wind)), b.end.y, approach) +
      0.145 * Math.sin(surge * Math.PI) -
      0.44 * retract -
      forward * Math.tan(b.pitch) +
      0.014 * snap +
      0.015 * grab
    const fadeIn = bride ? 1 : ease(t, 0, 0.155)
    const range = dist({ x, z }, p)
    const dissolve = Math.max(1 - fadeIn, ease(leap, 0.597, 0.776), 1 - ease(range, 0.107, 0.175))
    return {
      id: b.id,
      type: b.type,
      yaw: b.yaw + Math.PI,
      x,
      y,
      z,
      pitch: -b.pitch,
      snap,
      attack: 0.14 + 0.313 * surge + 0.144 * snap + 0.546 * retract,
      vault: bride ? 0 : ease(leap, -0.159, 0.008) * (1 - ease(leap, 0.436, 0.761)),
      fear: grab,
      veil: mix(0.61, 1, surge),
      darkness: dark,
      tremor: ease(leap, 0.038, 0.167) * (1 - ease(leap, 0.17, 0.441)),
      light: mix(bride ? 0.68 : 0.13, 0.921, surge) * (1 - 0.88 * retract),
      dissolve,
      presence: Math.max(grab, dark * 0.65),
    }
  }
  return {
    track,
    repel,
    photo,
    reset,
    lunge,
    land,
    get active() {
      return !!beat || pending || curtain.active
    },
    get departed() {
      return seen
    },
  }
}
