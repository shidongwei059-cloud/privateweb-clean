import { clamp } from '../game/world.js'

// Keep the original outer travel. Near centre, fade in gradually so aiming
// with the other thumb doesn't spend stamina or nudge a player out of cover.
export function stickMotion(x, z, radius, running) {
  const d = Math.hypot(x, z)
  const raw = Math.min(1, d / radius)
  const t = clamp((raw - 0.1) / 0.4, 0, 1)
  const speed = raw * t * t * (3 - 2 * t)
  const length = d || 1
  return {
    x: (x / length) * speed,
    z: (z / length) * speed,
    sprint: raw >= (running ? 0.8 : 0.93),
    dx: (x * radius * 0.72) / Math.max(radius, d),
    dz: (z * radius * 0.72) / Math.max(radius, d),
  }
}

export function onMoveSide(x, y, width, height, swap) {
  return y >= height * 0.38 && (swap ? width - x : x) <= width * 0.39
}
