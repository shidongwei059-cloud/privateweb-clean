// Profile of the contact under the wet fabric, in millimetres. The brow,
// bridge, cheekbones and lip rim carry the tension. The cloth gets drawn
// into the hollows as the mouth opens. Sampled just once per vertex.
const { abs, exp, min, max, sqrt, sin, cos } = Math
const clamp = (x) => min(1, max(0, x))
const sq = (x) => x * x
const g = (x, y) => exp(-x * x - y * y)

export function smooth(x, a, b) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

export function features(x, y) {
  const r = abs(x)
  const a = abs(x + 1.7 * sin(0.049 * y))
  const b = y - 0.034 * x
  const q = sq(x / (97 - 21 * smooth(-y, 54, 154))) + sq((y + 27) / 157)
  const contact = 1 - smooth(q, 0.59, 1.74)
  const dome = 76 * exp(-0.65 * q) + 63 * (1 - smooth(q, 0.31, 1.66))

  const orbit = g((a - 35) / 26, (b - 2) / 19)
  const arch = 19 + (34 - a) * 0.31 - 0.009 * sq(a - 34)
  const brow = g((a - 35) / 30, (b - arch) / 10)
  const lidY = b + 4 - 0.012 * sq(a - 36)
  const lid = g((a - 35) / 18, (lidY - 4) / 6.4)
  const lashes = g((a - 36) / 21, lidY / 3.6)
  const trough = g((a - 34) / 17, (lidY + 14) / 5)
  const furrow = g((a - 8 - b * 0.11) / 3.8, (b - 32) / 18)
  const strain = g(x / 47, (b - 49) / 20) * sin(0.53 * b + 0.14 * r)
  const eyes = 16 * brow - 22 * orbit + 9 * lid - 5 * lashes - 4 * trough - 5 * furrow + 1.4 * strain

  const nostril = g((r - 11) / 4.8, (b + 49) / 3.8)
  const nose =
    23 * g(x / 13, (y + 21) / 36) +
    23 * g(x / 13, (b + 39) / 11) +
    14 * g((r - 16) / 8.1, (b + 44) / 8.2) -
    11 * nostril -
    6 * g(x / 22, (b + 51) / 5)
  const fold = g((a - 25 + (b + 49) * 0.41) / 5.4, (b + 67) / 27)
  const cheeks =
    16 * g((a - 56) / 22, (b + 26) / 17) -
    12 * g((a - 56) / 14, (b + 74) / 27) -
    7 * fold +
    4 * g((r - 8) / 6, (b + 58) / 12)
  // The upper lip barely moves. Below it compress the same strip of
  // cloth when the jaw closes, keeping its inner surface continuous.
  const u = clamp((-y - 58) / 95)
  const jaw = 0.8 * u + 0.2 * smooth(u, 0, 1)
  const cupid = 3.7 * g(x / 7.8, (b + 67) / 18)
  const width = 28 + 6 * g(0, (b + 91) / 18) - 2 * g(0, (b + 126) / 15)
  const mx = (x + 2 - 8 * jaw) / width
  const my = (b + 107 + cupid + 5 * sq(mx) * smooth(b, -112, -77)) / 38
  const mouth = (abs(mx) ** 2.45 + abs(my) ** 2.45) ** 0.408
  const opening = 1 - smooth(mouth, 0.57, 1.12)
  const rim = exp(-sq((mouth - 1.04) / 0.18)) * (1 - 0.59 * smooth(r, 15, 37))
  const chin = g((x - 5) / 28, (b + 165) / 16)
  const lips = 9 * rim + 11 * exp(-sq(mouth * 0.75)) + 33 * chin - 5 * g(x / 18, (b + 154) / 5)

  // Radial pull at the temples, long vertical creases off the lower jaw.
  const angle = Math.atan2(y + 16, x)
  const rays = 5.2 * sin(17 * angle + 0.029 * y + 0.012 * x) + 2.6 * cos(31 * angle - 0.023 * x)
  const throat = 6.3 * sin(0.166 * x + y * 0.023) + 2.4 * sin(0.314 * x - 0.026 * y)
  const creases = rays * smooth(q, 0.37, 1.35) + throat * smooth(-y, 116, 187)
  const relief = eyes + nose + cheeks + lips
  const shadow = clamp(
    0.66 * orbit + 0.48 * lashes + 0.88 * nostril + 0.26 * fold + 0.18 * furrow + 0.22 * trough,
  )
  // Water wicks down the weave beneath the two shut eyelids.
  const trail = abs(x + 2) - 35 + 0.113 * y + 1.7 * sin(0.137 * y)
  const trace = g(trail / (x < 0 ? 5.1 : 4.2), (y + 61) / 106) * smooth(-y, 4, 21)
  return { dome, contact, creases, relief, shadow, opening, jaw, trace }
}

// Four long fingers and an opposed thumb. Each centreline bends at the
// second knuckle. Taper the last bone towards a rounded finger pad.
const digits = [
  [-32, -16, -63, 8, -90, 39, 15],
  [-36, 42, -50, 85, -59, 127, 13],
  [-10, 47, -8, 94, -3, 144, 13.5],
  [17, 44, 33, 83, 50, 122, 12.5],
  [38, 32, 66, 62, 84, 91, 11],
]

function bone(x, y, ax, ay, bx, by, r) {
  const dx = bx - ax,
    dy = by - ay
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))
  return g((x - ax - t * dx) / (r - 1.9 * t), (y - ay - t * dy) / (r - 1.9 * t))
}

export function hand(x, y) {
  const thumb = g((x + 26 - 0.23 * y) / 29, (y + 11) / 39)
  const heel = g((x - 21 - 0.1 * y) / 23, (y + 6) / 46)
  const wrist = g((x + 14 + 0.21 * y) / 41, (y + 84) / 78)
  const palm = g(x / 57, (y - 13) / 66)
  let pressure = 0,
    finger = 0,
    tendon = 0
  if (y > -72 && y < 188)
    for (const [a, b, c, d, e, f, size] of digits) {
      const base = bone(x, y, a, b, c, d, size + 1)
      const tip = bone(x, y, c, d, e, f, size)
      const pad = g((x - e) / size, (y - f) / size)
      const fold = g((x - c) / size, (y - d) / size)
      const knuckle = g((x - a) / 13, (y - b) / 17)
      const run = max(base, tip)
      finger = max(finger, run)
      pressure = max(pressure, 13 * run + 12 * pad + 6 * knuckle - 3 * fold)
      tendon = max(tendon, bone(x, y, a / 2 - 5, -18, a, b, 9))
    }
  const web = sqrt(finger)
  const contact = clamp(1.14 * palm + 0.44 * wrist + 1.1 * finger)
  const dome = 63 * g(x / 123, (y - 52) / 147) + 16 * wrist + 19 * palm + (16 + 21 * smooth(y, 34, 140)) * web
  const furrow = g(x / 40, (y - 23 + x * 0.15) / 5)
  const relief = pressure + 19 * thumb + 14 * heel + 5 * tendon - 7 * furrow
  const creases = (3.2 * sin(0.191 * x + y * 0.062) + 4 * sin(0.091 * x - 0.077 * y)) * (1 - contact)
  const shadow = 0.31 * furrow + 1.02 * smooth(y, 26, 55) * (1 - web) * sqrt(web)
  return { dome, contact, creases, relief, shadow, opening: 0, jaw: 0, trace: max(finger, 0.65 * palm) }
}
