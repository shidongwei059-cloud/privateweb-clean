import { PI, sin, cos, abs, lerp, tint } from './rig.js'

// The cavity begins *on* the skin loop. On both sides its weights match
// the cheeks exactly, including during the sideways snap of the jaw.
export function throat(g, b, jaw, rows) {
  const rim = [
    ...rows[0],
    ...rows.slice(1, -1).map((line) => line.at(-1)),
    ...rows.at(-1).slice().reverse(),
    ...rows
      .slice(1, -1)
      .reverse()
      .map((line) => line[0]),
  ]
  const folds = [
    [1, 0, 0.6],
    [0.963, 0.002, 0.7],
    [0.945, 0.004, 0.42],
    [1, 0.013, 0.25],
    [1, 0.021, 0.09],
    [0.62, 0.027, 0.007],
    [0, 0.031, 0],
  ]
  g.loft(b, 6, [0.24, 0.068, 0.051], rim.length, folds, (p, a, j) => {
    const edge = rim[Math.round((1 - p.u) * rim.length) % rim.length]
    const [scale, depth, light] = folds[j]
    p.x = edge.x * scale
    p.y = 0.03 + (edge.y - 0.03) * scale
    // Collapse the last ring to one point with one weight. A deeper
    // recess would let the neck show through when the skull tips back.
    const seal = Math.max(0, (j - 3) / 3)
    p.z = lerp(edge.z + depth, -0.054, seal)
    p.other = jaw
    p.weight = lerp(edge.weight, 0.45, seal)
    p.light = light
    p.gloss = light * 2.4
  })

  // Each surviving tooth has a different socket, chipped edge and tilt.
  // Measurements are (x, half width, exposed crown, tilt at tip) in mm.
  const upper = [
    [-21, 2.6, 5, -0.6],
    [-16, 2.5, 9, -1],
    [-10.3, 2.3, 3, 1],
    [-4, 3.9, 12, 0.6],
    [4, 3.55, 10, -0.4],
    [11, 2.8, 7, 1.5],
    [17, 2.35, 9, -1],
  ]
  const lower = [
    [-19, 2.3, 4, -1],
    [-11, 2.1, 6, 0.2],
    [-5, 2.9, 8, -0.5],
    [1.8, 2.7, 7, 0.3],
    [7.4, 2.1, 3, 0.5],
    [16, 2.3, 5, 0.6],
  ]
  for (const arc of [upper, lower]) {
    const top = arc === upper
    const weight = top ? 0 : 1
    const height = (x) => (top ? 55 - 0.011 * x * x : 3 + 0.016 * x * x)
    const depth = (x) => (top ? -80 : -74) + 0.029 * x * x
    const gums = [
      [-3, -3, 0.22],
      [-1, 0, 0.58],
      [1, 2, 0.78],
      [4, 3, 0.68],
      [8, 2, 0.39],
      [11, -2, 0.13],
      [14, -10, 0.06],
    ]
    g.loft(
      b,
      6,
      [0.19, 0.066, 0.047],
      16,
      gums,
      (p, a, j) => {
        const [dz, dy, light] = gums[j]
        const x = 28 - 56 * p.u
        p.x = x / 1000
        p.y = (height(x) + (top ? -1 : 1) * (dy + 0.6 * sin(x))) / 1000
        p.z = (depth(x) + dz) / 1000
        p.other = jaw
        p.weight = weight
        p.light = light * (1 - 0.73 * (abs(x) / 28) ** 2)
        p.gloss = light * 0.91
      },
      0,
      1,
    )
    for (const [x, w, h, tilt] of arc) {
      const rings = [
        [0, 0.18, 0.1],
        [0.26, 0.81, 0.34],
        [0.53, 1, 0.73],
        [0.9, 0.92, 1],
        [1, 0.69, 0.91],
        [1.01, 0.01, 0.33],
      ]
      const enamel = tint([1.1, 0.91, 0.59], 0.69 + 0.24 * sin(x))
      g.loft(b, 6, enamel, 7, rings, (p, a, j) => {
        const [f, scale, light] = rings[j]
        p.x = (x + tilt * f + w * scale * sin(a)) / 1000
        p.y =
          (height(x) + (top ? -1 : 1) * (lerp(-4, h, f) + f * (0.57 * sin(a + x) + 0.42 * sin(a * 3 + x)))) /
          1000
        p.z = (depth(x) - scale * 3.3 * cos(a) - f * 0.92) / 1000
        p.light = light * (0.85 + 0.19 * cos(a * 2 + x))
        p.gloss = light * 1.46
        p.other = jaw
        p.weight = weight
        p.u = 0.32 + 0.09 * sin(a) + x * 0.006
        p.v = 0.27 + f * 0.34
      })
    }
  }
  // Stringy water catches the light as the lower teeth move across the upper.
  for (const [x1, x2, r, bead] of [
    [-15, -11, 0.73, 0.59],
    [-13, -9, 0.33, 0.48],
    [11, 15, 0.46, 0.29],
    [18, 14, 0.81, 0.34],
  ]) {
    const lengths = [0, 0.12, bead - 0.052, bead, bead + 0.019, bead + 0.072, 0.88, 1]
    const points = lengths.map((f, j) => {
      const droplet = j === 3 ? 0.8 : j === 4 ? 0.65 : 0
      return [
        (lerp(x1, x2, f) + 1.02 * sin(f * 3.1 + x1)) / 1000,
        0.052 - 0.044 * f,
        (-78 + 0.03 * x1 * x1 + 5 * f + 1.3 * sin(f * 6 + x2)) / 1000,
        (r * (1.31 + droplet - 0.72 * sin(f * PI))) / 1000,
      ]
    })
    g.strand(b, 6, [0.42, 0.41, 0.38], points, 3, (p, a, j) => {
      p.other = jaw
      p.weight = lengths[j]
      p.gloss = j === 4 ? 5.5 : 2.77
    })
  }
}
