import { sin, cos, abs, max, lerp, smoothstep, bell, PI, tint } from './rig.js'

// A shell folded behind the actual lip, with the same jaw weights on its
// outer loop. The last ring collapses to a point in front of the throat.
function aperture(g, skull, jaw, lips) {
  const outline = [...lips[0], ...lips[1].slice(1, -1).reverse()]
  const layers = [
    [1, 0, 0.57],
    [0.991, 0.0011, 0.79],
    [0.988, 0.003, 0.53],
    [1, 0.007, 0.46],
    [1, 0.016, 0.31],
    [0.99, 0.023, 0.094],
    [0.83, 0.032, 0.017],
    [0.65, 0.04, 0.004],
    [0.01, 0.04, 0.001],
  ]
  g.loft(skull, 6, [0.283, 0.041, 0.034], outline.length, layers, (p, a, j) => {
    const lip = outline[Math.round((1 - p.u) * outline.length) % outline.length]
    const [size, dz, light] = layers[j]
    const fold = smoothstep(j, 4, 8)
    p.x = lip.x * size
    p.y = 0.034 + (lip.y - 0.034) * size
    p.z = lerp(lip.z + dz, -0.054, fold)
    p.other = jaw
    p.weight = lerp(lip.weight, 0.44, fold)
    p.light = light * (0.92 + 0.13 * cos(a * 31))
    p.gloss = light * 3.4
  })
}

// Widths and crown lengths vary from the chipped incisors to worn molars.
// A few roots are gone. There is still a brass cap on one upper canine.
const crowns = [
  [-39, 2.7, 6, 0.4],
  [-33.6, 2.6, 8, -1],
  [-28.9, 2.6, 6, 0.9],
  [-23, 3.3, 10, 1.1],
  [-16.5, 3.5, 12, -1.2],
  [-10.1, 3.4, 8, 0.63],
  [-3.1, 4.2, 11.6, -0.55],
  [5.4, 4, 10.1, -0.34],
  [12.9, 3.6, 4, -1],
  [20.1, 3.76, 12.9, -1.8],
  [26.7, 2.95, 9, 0.75],
  [32, 2.88, 7, -0.8],
  [37.5, 2.52, 5, 0.4],
]
const roots = [
  [-36.8, 2.71, 4.8, 0.38],
  [-31.2, 2.66, 6, -1],
  [-25.4, 2.45, 3.5, 1.3],
  [-19.8, 2.9, 8.4, 0.74],
  [-13.9, 2.71, 7.4, 0.72],
  [-8.4, 2.89, 9, -0.61],
  [-2.4, 2.9, 6.9, 0.73],
  [3.28, 2.9, 8.7, -0.1],
  [9.15, 2.88, 7.7, -0.7],
  [16.5, 3.3, 9.2, 1.44],
  [22.8, 2.88, 8.2, -0.8],
  [28.5, 2.92, 6.9, -0.6],
  [34, 2.53, 4.7, -1.2],
]
const height = (x, top) => (top ? 47.4 + 0.006 * x * x : 18.5 + 0.0078 * x * x) + 0.058 * x
const depth = (x, top) => (top ? -84.9 : -81.5) + 0.0156 * x * x
function teeth(g, skull, jaw, top) {
  const dir = top ? -1 : 1
  const gums = [
    [-1, -5, 0.11],
    [-1.5, -3.7, 0.39],
    [-1, -1.7, 0.74],
    [0, 0, 0.97],
    [2, 1, 0.79],
    [6, 2, 0.48],
    [12, 0.89, 0.23],
    [17, -3, 0.04],
  ]
  g.loft(
    skull,
    6,
    [0.52, 0.093, 0.082],
    48,
    gums,
    (p, a, j) => {
      const x = 84 * (0.5 - p.u),
        [dz, dy, light] = gums[j]
      p.x = x * 0.001
      p.z = (depth(x, top) + dz - 0.6 * cos(x)) * 0.001
      p.y = (height(x, top) + dir * (dy + 0.96 * sin(x + 0.54) + 0.3 * sin(3.4 * x))) * 0.001
      p.other = jaw
      p.weight = top ? 0 : 1
      p.gloss = light * 2.42
      p.light = light * (1 - 0.7 * (x / 42) ** 2)
    },
    0,
    1,
  )
  for (const [x, w, h, tilt] of top ? crowns : roots) {
    const cap = top && x === -16.5
    const tone = cap
      ? [1.94, 0.95, 0.19]
      : tint([1.66, 1.48, 1.04], 0.71 + 0.16 * sin(2.4 * x) + 0.11 * sin(x * 4.4))
    const shape = [
      [0, 0.31, 0.21],
      [0.17, 0.81, 0.41],
      [0.34, 0.92, 0.74],
      [0.62, 1, 0.91],
      [0.86, 0.98, 1],
      [0.96, 0.91, 0.89],
      [1, 0.77, 0.68],
      [0.985, 0.03, 0.31],
    ]
    g.loft(skull, 6, tone, 10, shape, (p, a, j) => {
      const [f, scale, light] = shape[j]
      const v = sin(a),
        d = cos(a)
      const chip = bell((v + 0.6 * sin(x)) / 0.32) * smoothstep(f, 0.73, 1)
      const lacuna = bell((v - 0.68 * sin(x * 2.17)) / 0.18) * bell((f - 0.4) / 0.28)
      const sx = x + tilt * f + w * scale * Math.sign(v) * abs(v) ** 0.76
      const canine = abs(x) > 15 && abs(x) < 21
      p.x = sx * 0.001
      p.y =
        (height(x, top) +
          dir *
            (lerp(-3, h, f) +
              f * (0.68 * sin(x + 2 * a) - 0.54 * sin(3 * a + x)) -
              chip * (cap ? 0.06 : 1.32) -
              (canine ? 2.34 * abs(v) * f * f : 0))) *
        0.001
      p.z =
        (depth(sx, top) - scale * (3.16 * d + 0.63 * cos(x * 1.7)) + (top ? -0.4 : 0.81) * f + 0.78 * lacuna) *
        0.001
      p.light =
        light *
        (0.91 + 0.14 * d - 0.23 * abs(v) ** 4) *
        (1 - 0.62 * (x / 41) ** 2) *
        (1 - (cap ? 0.1 : 0.67) * lacuna)
      p.gloss = (cap ? 4.3 : 1.91) * light
      p.u = 0.38 + 0.11 * v + x * 0.006
      p.v = 0.14 + f * 0.38 + 0.09 * sin(x * 3)
      p.other = jaw
      p.weight = top ? 0 : 1
    })
  }
}

function saliva(g, skull, jaw) {
  for (const [x, s, r, bead] of [
    [29, 25, 0.57, 0.39],
    [28.4, 26, 0.25, 0.46],
    [-17.6, -22, 0.41, 0.57],
    [-26, -28.1, 0.8, 0.78],
    [-28, -29.6, 0.33, 0.26],
    [12, 9.3, 0.29, 0.38],
  ]) {
    const along = [0, 0.12, bead - 0.08, bead - 0.04, bead, bead + 0.023, bead + 0.068, 0.91, 1]
    const points = along.map((f, j) => {
      const width = r * (1.17 - 0.64 * sin(PI * f) + 0.79 * bell((j - 4.5) / 0.96))
      return [
        lerp(x, s, f) + 0.9 * sin(f * PI),
        lerp(height(x, true) - 1, height(s, false), f),
        lerp(depth(x, true) - 3.6, depth(s, false) - 3, f) + 0.31 * sin(PI * 3 * f),
        width,
      ].map((n) => n * 0.001)
    })
    g.strand(skull, 6, [0.54, 0.48, 0.39], points, 4, (p, a, j) => {
      p.gloss = 4.84
      p.light = 0.82 + 0.51 * sin(a + 1.125 * j)
      p.other = jaw
      p.weight = along[j]
    })
  }
}

export function mouth(g, skull, jaw, tongue, lips) {
  aperture(g, skull, jaw, lips)
  teeth(g, skull, jaw, true)
  teeth(g, skull, jaw, false)
  // A furrowed tongue is attached behind the lower teeth. It curls back
  // with the intake of breath, without travelling through the upper row.
  g.loft(
    tongue,
    6,
    [0.43, 0.084, 0.071],
    28,
    [
      [0, 0.004, 0.004, -0.007],
      [-0.005, 0.019, 0.01, -0.006],
      [-0.011, 0.021, 0.01, -0.004],
      [-0.014, 0.022, 0.0098, -0.003],
      [-0.017, 0.022, 0.0094, -0.002],
      [-0.019, 0.021, 0.009, -0.0016],
      [-0.021, 0.019, 0.008, -0.0013],
      [-0.023, 0.016, 0.006, -0.0012],
      [-0.024, 0.012, 0.0046, -0.0011],
      [-0.0248, 0.007, 0.0029, -0.0011],
      [-0.025, 0.0001, 0.0001, -0.0011],
    ],
    (p, a) => {
      const groove = bell(p.x / 0.0029)
      const z = p.y
      p.y = -p.z - 0.009 * groove * max(0, cos(a)) * (1 - smoothstep(p.v, 0.56, 1)) + 0.001 * sin(p.x * 388)
      p.z = z
      p.gloss = 0.72 * p.v
      p.light = (0.11 + 0.48 * p.v) * (1 - 0.48 * groove)
    },
  )
  saliva(g, skull, jaw)
}
