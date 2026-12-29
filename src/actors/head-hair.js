import { PI, sin, cos, abs, pow, min, max, TAU, tint, soot, sides, smoothstep, lerp, bell } from './rig.js'

export function hairAndAccessories(g, b, dead, variant) {
  const locks = g.bone(b, 0, 0.137, 0)
  if (g.template) return locks
  const long = !dead && variant % 2 === 1
  const cap = dead ? [0.041, 0.045, 0.042] : [0.028, 0.024, 0.022]
  const part = long ? -0.13 : variant === 2 ? -0.46 : dead ? 0.26 : 0.34
  const top = dead ? 246 : 248
  const hairline = (a) => {
    const front = max(0, cos(a))
    return (
      103 +
      (!long ? 24 * bell(cos(a) / 0.24) : 0) +
      (dead ? 68 : 74) * front ** 0.68 -
      35 * max(0, -cos(a)) +
      4 * sin(8 * a + variant) +
      1.7 * sin(19 * a) +
      0.91 * sin(27 * a + 0.8)
    )
  }
  const dome = (p, a, h, raise) => {
    const front = cos(a)
    const r = Math.sqrt(max(0, 1 - (max(0, h - 155) / (top - 155)) ** 2))
    const taper = 1 - smoothstep(h, 45, 150)
    const side = long ? 0.995 : 1 - taper * 0.071
    p.y = (h + raise * (1 - r) * 0.48) / 1000
    const drape = long ? 13 * bell(front / 0.41) * smoothstep(161 - h, 0, 43) : 0
    p.x = ((85 * r * side + raise * r + drape) * sin(a) - part * 25 * (1 - r)) / 1000
    p.other = locks
    p.weight = smoothstep(151 - h, 0, long ? 118 : 91)
    p.z = (8 - ((front < 0 ? 110 : 106) * r + raise * r) * (front < 0 ? front : pow(front, 0.71))) / 1000
  }
  // Break up the highlight at the parting. The narrow trailing ribbons
  // stay tangent to the wet scalp until they reach the brow.
  g.loft(b, 7, cap, 56, Array(10).fill([0, 1]), (p, a, j) => {
    // Keep the same ring budget but use shorter arcs over the exposed brow.
    if (dead || long) a -= 0.39 * sin(a)
    const f = min(1, j / 8)
    const phi = a - part * (1 - f)
    const h = lerp(top, hairline(a), 1 - cos((f * PI) / 2))
    dome(p, phi, h, j === 9 ? -10 : 1.2 * sin(13 * a + f * 2))
    p.light = (0.74 + 0.32 * sin(19 * a)) * (j === 9 ? 0.26 : 1)
    p.gloss = 0.47
  })
  // Short roots break the edge of the wet hairline. These end on the
  // forehead, below the longer locks, and are omitted at a distance.
  if (dead || long) {
    for (let i = 0; i < 36; i++) {
      const a = -0.95 + (1.9 / 35) * (i + 0.37 * sin(37 * i))
      const dir = sin(2.7 * a - part) * 0.077 + 0.051 * sin(4 * i)
      const length = 7 + 4 * sin(2.61 * i) + 6 * abs(sin(4.6 * a - part))
      const w = (0.013 + 0.008 * sin(11 * i)) * (i % 4 === 0 ? 1.67 : 1)
      g.loft(
        b,
        7,
        tint(cap, 1.65 + 0.66 * sin(i)),
        2,
        Array(4).fill([0, 1]),
        (p, across, j) => {
          const f = j / 3
          const phi = a + f * dir + 0.016 * sin(PI * f + i) + across * w * (1 - f * f)
          dome(p, phi, hairline(a) + 9 - f * (length + 9), 2.8 - f * 2 - abs(across) * 0.89)
          p.gloss = 0.94
          p.light = 1.1 - 0.47 * abs(across)
          p.u = 0.42 + 0.27 * cos(i) + across * 0.011
          p.v = 0.57 + 0.24 * f
        },
        -1,
        2,
        true,
      )
    }
  }
  if (long) {
    // Continuous underlayer behind the loose shoulder-length locks.
    g.loft(
      b,
      7,
      tint(cap, 0.77),
      32,
      Array(8).fill([0, 1]),
      (p, a, j) => {
        const f = j / 7
        dome(p, a, lerp(154, -93 + 14 * sin(a * 12), f), 1.5 * cos(14 * a + f * 2))
        p.z += 0.037 * f
        p.x += 0.005 * sin(3 * a + f * 9)
        p.gloss = 0.33
        p.light = 0.75 + 0.29 * cos(14 * a + f * 2)
      },
      1.1,
      TAU - 2.2,
    )
  }
  const clumps = 62,
    flyaways = 37
  for (let i = 0; i < clumps + flyaways; i++) {
    const fine = i >= clumps
    const a = fine
      ? (i % 2 ? 1.52 : 3.1) * sin(i * 21.58 + variant)
      : -PI + (TAU * (i + 0.26 * sin(i * 41))) / clumps
    const front = max(0, cos(a))
    const fringe = smoothstep(front, 0.13, long ? 0.83 : 0.71)
    const hem = hairline(a)
    const fall = long ? 138 + 103 * abs(sin(i * 12)) : dead ? 40 + 61 * abs(sin(i * 8.3)) : 14 + 18 * sin(i)
    const fringeLength =
      (dead ? 32 : long ? 12 : 20) + (fine ? 51 : 21) * sin(i * 41.3 + variant) + 11 * sin(4 * a)
    const length = lerp(fall, fringeLength, fringe) * (long || fine ? 1 : 1 - 0.8 * bell(cos(a) / 0.22))
    const size = fine ? 0.011 + 0.005 * sin(i) : (0.081 + 0.035 * sin(i * 5)) * (1 - 0.55 * fringe)
    const n = long ? 12 : fine ? 8 : 10
    g.loft(
      b,
      7,
      tint(cap, 1.24 + 0.52 * sin(i * 5.31)),
      fine ? 1 : 2,
      Array(n).fill([0, 1]),
      (p, across, j) => {
        const f = j / (n - 1)
        const t = lerp(fine ? 0.49 : 0.058, 1, f)
        const drift = sin(t * PI * 0.85) * (0.12 * sin(i * 3.1) + 0.051 * sin(t * 8 + i))
        const h = lerp(top, hem - length, 1 - cos((t * PI) / 2))
        const path = 1 - smoothstep(h, hem - 50, top)
        let phi =
          a -
          part * (1 - path) +
          drift +
          (long ? 0.29 * sin(a) * fringe * path : 0.14 * sin(t * 5 + i) * path) +
          0.14 * sin(5 * a) * path
        if (!long) phi -= Math.sign(cos(a) * sin(a)) * 0.15 * bell(cos(phi) / 0.25) * smoothstep(152 - h, 0, 31)
        const w = size * (1 - t ** (fine ? 5 : 2.1))
        const raise = (fine ? 5 : 3) + 1.65 * sin(i * 0.64 + t * 7) + 2 * cos(i * 23.4) - abs(across) * w * 29
        dome(p, phi + across * w, h, raise)
        p.x += 0.005 * sin(i + f * 9) * path
        p.z +=
          path * (long ? 0.026 * (1 - fringe) : -0.002) * sin(t * PI * 0.56) +
          0.007 * fringe * (1 - smoothstep(h, 115, 170))
        p.light = (0.57 + 0.54 * (1 - abs(across))) * (1 - 0.4 * f)
        p.gloss = (fine ? 0.87 : 1.14) * (1 - 0.69 * abs(across))
        p.u = 0.4 + 0.3 * sin(i) + across * 0.025
        p.v = 0.14 + 0.68 * f
      },
      -1,
      2,
      fine,
    )
  }
  // Stray clumps pull away from the part, splitting into thinner hairs
  // before the ends stick to the forehead.
  const fringe = dead
    ? [
        [-0.76, -0.63, -0.51, 98],
        [-0.52, -0.35, -0.22, 127],
        [-0.28, -0.08, 0.06, 119],
        [0.02, 0.24, 0.35, 141],
        [0.43, 0.59, 0.77, 96],
        [0.67, 0.74, 0.91, 46],
      ]
    : long
      ? [
          [-0.25, -0.48, -0.67, 134],
          [-0.04, 0.26, 0.48, 136],
          [0.14, 0.47, 0.71, 103],
        ]
      : [
          [-0.65, -0.34, -0.15, 144],
          [-0.33, -0.24, -0.09, 151],
          [0.11, 0.21, 0.48, 149],
          [0.24, 0.51, 0.68, 129],
        ]
  for (const [a, bend, c, hem] of fringe)
    for (const offset of [0, 0.034]) {
      g.loft(
        b,
        7,
        cap,
        2,
        Array(9).fill([0, 1]),
        (p, across, j) => {
          const t = j / 8
          const phi =
            lerp(lerp(a, bend, t), lerp(bend, c, t), t) + 0.029 * sin(10 * t + a * 13) + offset * t * t
          const w = (offset ? 0.008 : 0.019) * (1 - t * t)
          const h = lerp(211, hem + offset * 241, t)
          dome(p, phi + across * w, h, 3.8 + 2.2 * sin(t * 5 + a) - w * 46 * abs(across))
          p.gloss = 1.1 - 0.77 * abs(across)
          p.u = 0.37 + across * 0.02
        },
        -1,
        2,
      )
    }
  if (!dead && variant === 2) {
    // Old thin wire spectacles.
    for (const s of sides) {
      const frame = Array.from({ length: 15 }, (_, i) => {
        const a = (TAU * i) / 14
        return [s * (0.034 + 0.028 * cos(a)), 0.121 + 0.019 * sin(a), -0.101 + 0.007 * cos(a), 0.00132]
      })
      g.strand(b, 7, soot, frame, 4)
      g.strand(
        b,
        7,
        soot,
        [
          [0.062 * s, 0.125, -0.094, 0.0016],
          [0.082 * s, 0.126, -0.026, 0.0016],
          [0.084 * s, 0.121, 0.011, 0.0014],
        ],
        4,
      )
    }
    g.strand(
      b,
      7,
      soot,
      [
        [-0.006, 0.122, -0.108, 0.002],
        [0, 0.122, -0.104, 0.002],
        [0.006, 0.122, -0.108, 0.002],
      ],
      4,
    )
  }
  if (!dead && variant === 3) {
    // Faded wool field cap.
    g.loft(
      b,
      7,
      [0.2, 0.21, 0.21],
      22,
      [
        [0.263, 0.005],
        [0.254, 0.055, 0.077],
        [0.23, 0.088, 0.113],
        [0.18, 0.097, 0.123],
        [0.175, 0.094, 0.124],
        [0.174, 0.098, 0.126],
        [0.146, 0.096, 0.119],
        [0.142, 0.09, 0.115],
      ],
      (p, a) => {
        p.y += 0.021 * cos(a)
        p.z += 0.006
        p.light *= 0.86 + 0.14 * sin(42 * a)
      },
    )
  }
  return locks
}
