import { dist, wrap, bearing, clamp } from '../game/world.js'
import { pan } from '../ui/foley.js'

// The ward has a physical curtain. This apparition is attached to the
// bed behind it, never to the player's view or the other investigators.
const seam = { x: 0.978, z: 1.927 }
const mix = (a, b, f) => a + (b - a) * f
function ease(x, a, b) {
  const f = clamp((x - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
export function watching(p) {
  return (
    p.x < 0.69 &&
    Math.abs(p.z - seam.z) < 1.14 &&
    dist(seam, p) < 1.98 &&
    Math.abs(wrap(p.yaw - bearing(p, seam))) < 0.64 &&
    Math.abs(p.pitch) < 0.64
  )
}

export function behindCurtain(sound) {
  let age = 0,
    finished = false,
    slide = false,
    chatter = false,
    knock = false,
    mark
  function reset() {
    age = 0
    finished = slide = chatter = knock = false
    mark = null
  }
  function cancel() {
    if (slide) finished = true
    age = 0
  }
  function frame(s, p, dt) {
    if (finished) return
    if (!slide && !watching(p)) {
      cancel()
      return
    }
    age += Math.min(dt, 0.085)
    const t = age - 0.205 - ((s.seed >>> 2) % 11) * 0.014
    if (t < 0) return
    if (!slide) {
      slide = true
      sound.cue('rail', pan(p, seam), 0.83)
    }
    if (t >= 0.514 && !chatter) {
      chatter = true
      sound.cue('teeth', pan(p, seam), 0.96)
    }
    const closing = t >= 1.27 && !knock
    if (closing) {
      knock = true
      sound.cue('curtain', pan(p, seam), 0.69)
    }
    if (t >= 1.68 || dist(p, seam) > 3.06) {
      cancel()
      return
    }
    // The hand pulls the linen aside, then the head dips forward in two
    // uneven steps. End at the foot of the bed, not in the aisle.
    const open = ease(t, 0.018, 0.21) * (1 - ease(t, 1.35, 1.59))
    const snap = ease(t, 0.43, 0.535) * (1 - ease(t, 0.84, 1.019))
    const rush = ease(t, 0.52, 0.696) * (1 - ease(t, 1.089, 1.34))
    const lift = ease(t, 0.05, 0.262) * (1 - ease(t, 1.295, 1.49))
    if (!mark || t < 0.49) {
      // Lean toward the initial witness. The bed limits the reach, so
      // backing into the aisle or turning aside still avoids the lunge.
      const radius = Math.hypot(1.067 - p.x, seam.z - p.z)
      const amount = clamp(1 - 0.303 / radius, 0, 0.723)
      mark = {
        x: clamp((1.067 - p.x) * amount, 0, 0.672),
        z: clamp((p.z - seam.z) * amount, -0.369, 0.36),
      }
    }
    const x = mix(1.324, 1.067, lift) - rush * mark.x
    const z = seam.z + rush * mark.z + 0.019 * Math.sin(23 * t) * snap + 0.018 * Math.sin(3.53 * t)
    const dx = x - p.x,
      dz = z - p.z
    const range = Math.hypot(dx, dz)
    const yaw = Math.PI / 2 + clamp(wrap(bearing({ x, z }, p) - Math.PI / 2), -0.76, 0.76)
    const dissolve = Math.max(1 - ease(range, 0.115, 0.194), 1 - ease(t, 0, 0.064), ease(t, 1.406, 1.552))
    return {
      type: 'patient',
      whisper: closing,
      x,
      y: 1.402 + 0.201 * lift - 0.086 * rush + 0.016 * Math.sin(47 * t) * snap,
      z,
      yaw,
      pitch: -0.033 + 0.144 * rush,
      snap,
      attack: 0.12 + lift * 0.55,
      fear: rush,
      veil: 0,
      darkness: 0.53 * open,
      tremor: 0.56 * snap,
      light: 0.31 + 0.43 * lift + 0.21 * rush,
      dissolve,
      presence: Math.max(0.81 * rush, 0.64 * open),
      drape: open,
    }
  }
  return {
    frame,
    reset,
    cancel,
    get active() {
      return age > 0
    },
    get done() {
      return finished
    },
  }
}
