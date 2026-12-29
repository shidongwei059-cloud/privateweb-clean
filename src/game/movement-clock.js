import { move } from './engine.js'

// A compositor stall can deliver both edges of a key press after the
// simulation timer has already ticked past them. Measure the actual interval
// between changes of direction and subtract the motion already simulated.
// It is a local correction only. Never rewind a threat or a challenge clock.
export function movementClock() {
  let since,
    paid = 0
  function reset() {
    since = undefined
    paid = 0
  }
  function sample(timestamp, seconds, transition, blocked) {
    if (blocked) {
      reset()
      return 0
    }
    paid += seconds
    if (!transition) return 0
    const expected = since === undefined ? 0 : (timestamp - since) / 1000
    const missing = Math.max(0, Math.min(1.4, expected) - paid)
    since = Math.max(since ?? timestamp, timestamp)
    paid = 0
    return missing
  }
  return { sample, reset }
}

export function settleMotion(p, packet, missing) {
  if (
    missing < 1 / 60 ||
    (!packet.x && !packet.z) ||
    p.down ||
    p.offline ||
    p.hidden ||
    p.pryTarget ||
    p.climbing !== undefined ||
    packet.room !== p.room
  )
    return
  // Bound a correction to a few steps and preserve all collision sweeps.
  // Lost focus, long compilation stalls or sticky keys cannot send the
  // player across a room. Stamina already recovered by the clock stays put.
  const fraction = Math.min(1, Math.hypot(packet.x, packet.z))
  let remaining = Math.min(1.4, missing, (packet.sprint ? 0.63 : 1.17) / fraction)
  while (remaining > 1e-6) {
    const dt = Math.min(remaining, 1 / 60)
    const stamina = p.stamina,
      rest = p.rest
    move(p, packet, dt)
    p.stamina = Math.min(stamina, p.stamina)
    if (rest && stamina < 32) p.rest = rest
    remaining -= dt
  }
}
