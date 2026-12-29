import * as T from 'three'
import { corner, sheet } from './workshop.js'

const { PI, sin, cos } = Math

export const layout = {
  bounds: [-3.5, -6, 3.5, 5],
  spawn: [0, 3.7, 0, -0.12],
  blocks: [
    // Partition and the two posts of the beaded doorway.
    [-1.39, -0.82, 4.22, 0.21],
    [2.85, -0.82, 1.3, 0.21],
    [-0.96, -0.34, 3.06, 0.78],
    [-0.54, 1.64, 1.75, 0.91],
    [2.92, 1.13, 1.05, 2.85],
    [-3.01, -0.09, 0.8, 0.93],
    [-2.89, 2.01, 1.2, 1.56],
    [-2.86, 3.14, 0.49, 0.54],
    [-2.89, 1.02, 0.5, 0.46],
    [-2.02, 4.64, 2.23, 0.67],
    [1.56, 4.72, 1.33, 0.5],
    [3.04, 4.49, 0.72, 0.76],
    // Bedroom.
    [1.26, -4.71, 1.94, 2.43],
    [2.76, -5.43, 0.78, 0.77],
    [1.26, -3.11, 1.66, 0.7],
    [-1.47, -5.56, 2.1, 0.88],
    [-3.12, -3.11, 0.74, 1.77],
    [-2.42, -3.45, 0.44, 0.51],
    [-1.08, -1.29, 1.48, 0.63],
  ],
  spots: {
    exit: [0, 1.26, 4.91, PI],
    hide: [-1.47, 1.21, -5.08, 0],
    puzzle: [-0.64, 2.04, -0.49, 0],
    clue: [-0.25, 0.602, 1.79, 0.15],
    omen: [-1.72, 1.2, 0.025, 0],
    loot1: [-2.54, 0.814, 2.14, PI / 2],
    loot2: [-2.94, 0.789, -2.72, PI / 2],
    cache: [1.26, 0.55, -3.07, 0],
  },
  lights: [
    [3.13, 1.98, 1.08, 0x8abaff, 1.2, 5.4],
    [-0.26, 1.6, -0.15, 0xff9651, 1.32, 3.25],
    [-1.68, 1.22, 0.27, 0x94deff, 1.03, 2.5],
    [-1.62, 2.49, 3.64, 0xffba6a, 0.57, 4.0],
    [3.11, 1.94, -4.05, 0x87beff, 0.94, 4.75],
    [-3.0, 1.36, -3.73, 0xff7d4d, 0.56, 3.5],
  ],
}

// All small props are modeled in their own local coordinates. They are emitted
// straight into the static batch, including the turned and upholstered pieces.
const sides = [-1, 1]
const brass = 0xcb9852,
  iron = 0x493d32,
  black = 0x242226,
  trim = 0x60412b
const oak = 0xc18a63,
  cherry = 0x996048,
  ivory = 0xead8af,
  rose = 0xb1372b
const white = 0xffffff

function panel({ b }, x, y, z, w, h, c = oak) {
  b(x, y, z, w, h, 0.035, c, 'wood')
  for (const s of sides) {
    b(x + s * (w / 2 - 0.027), y, z + 0.026, 0.053, h, 0.022, c, 'wood')
    b(x, y + s * (h / 2 - 0.027), z + 0.026, w - 0.108, 0.053, 0.022, c, 'wood')
    b(x + s * (w / 2 - 0.057), y, z + 0.023, 0.009, h - 0.113, 0.013, trim, 'wood')
  }
}

function frame({ b, a }, x, y, z, w, h, kind) {
  b(x, y, z, w + 0.091, h + 0.091, 0.062, trim, 'wood')
  b(x, y, z + 0.036, w + 0.022, h + 0.022, 0.018, brass, 'polish')
  b(x, y, z + 0.049, w, h, 0.012, ivory, 'paper')
  a(new T.PlaneGeometry(w - 0.036, h - 0.036), [x, y, z + 0.056], white, kind)
  for (const s of sides) {
    b(x + s * (w / 2 + 0.023), y, z + 0.04, 0.032, h + 0.084, 0.035, cherry, 'wood')
    b(x, y + s * (h / 2 + 0.023), z + 0.04, w + 0.018, 0.032, 0.035, cherry, 'wood')
  }
}

function shell(kit) {
  const { b, r, wire, nest } = corner(kit, 0, 0, 0)
  b(0, -0.062, -0.5, 7.22, 0.124, 11.2, 0xf1d7c3, 'tile')
  b(0, 3.15, -0.5, 7.22, 0.14, 11.2, 0xb4a68e, 'plaster')
  for (const s of sides) {
    b(0, 1.54, -0.5 + s * 5.57, 7.25, 3.08, 0.14, 0xe8d8bc, 'wall')
    b(s * 3.57, 1.54, -0.5, 0.14, 3.08, 11.17, 0xe3d6ba, 'wall')
    b(0, 0.06, -0.5 + s * 5.48, 7.02, 0.12, 0.043, trim, 'wood')
    b(s * 3.48, 0.06, -0.5, 0.045, 0.12, 11, trim, 'wood')
    b(0, 3.034, -0.5 + s * 5.47, 7.04, 0.098, 0.066, 0xcfbca4, 'plaster')
    b(s * 3.47, 3.034, -0.5, 0.069, 0.098, 11, 0xcfbca4, 'plaster')
  }
  for (const [x, z, w, d] of layout.blocks.slice(0, 2)) {
    b(x, 1.54, z, w, 3.08, d, 0xf1dabf, 'wall')
    b(x, 0.062, z, w, 0.124, d + 0.054, trim, 'wood')
  }
  b(1.46, 2.75, -0.82, 1.48, 0.66, 0.21, 0xe9dbc4, 'wall')
  for (const s of sides) {
    b(1.46 + s * 0.736, 1.215, -0.82, 0.093, 2.43, 0.265, cherry, 'wood')
    b(1.46 + s * 0.787, 1.225, -0.82, 0.022, 2.45, 0.249, oak, 'wood')
    b(0, 3.035, -0.82 + s * 0.135, 7, 0.09, 0.066, 0xd8c8aa, 'plaster')
  }
  b(1.46, 2.411, -0.82, 1.6, 0.129, 0.266, trim, 'wood')
  b(1.46, 0.013, -0.82, 1.43, 0.026, 0.226, oak, 'wood')
  beads(nest(1.46, 0, -0.83))
  for (const [x, z, w, d] of layout.blocks.slice(2)) kit.shadow(x, z, w * 1.55, d * 1.63, 0.92)
  // The original electrical conduit makes the turn just under the cornice.
  for (const y of [2.77, 2.824]) {
    r([-3.48, y, -0.672], [3.46, y, -0.672], 0.02, 0x988878, 'steel')
    r([3.46, y, -0.672], [3.46, y, 4.98], 0.02, 0x8a7b71, 'steel')
    for (let i = 0; i < 6; i++)
      r([-3 + i * 1.15, y, -0.672], [-2.96 + i * 1.15, y, -0.672], 0.029, iron, 'steel')
  }
  wire(
    [
      [-2.36, 2.77, -0.692],
      [-2.41, 2.41, -0.689],
      [-2.41, 1.08, -0.685],
    ],
    0.011,
    0x705e4b,
    'steel',
  )
  b(-2.41, 1.06, -0.679, 0.154, 0.113, 0.061, ivory)
  for (const x of [-2.45, -2.37]) {
    b(x, 1.06, -0.637, 0.052, 0.047, 0.042, iron)
    wire(
      [
        [x, 1.064, -0.617],
        [x, 0.93, -0.56],
        [-2.32, 0.73, -0.58],
        [-2.08, 0.68, -0.6],
      ],
      0.007,
      black,
    )
  }
  windowBay(nest(3.5, 0, 1.13, -PI / 2), 3.06)
  windowBay(nest(3.5, 0, -4.04, -PI / 2), 2.3)
  frontDoor(nest(0, 0, 5, PI))
  // A shallow saucer pendant in the entry.
  const pendant = nest(-1.62, 0, 3.64)
  pendant.r([0, 3.08, 0], [0, 2.58, 0], 0.011, iron)
  pendant.turn(
    0,
    2.51,
    0,
    [
      [0.321, 0],
      [0.318, 0.016],
      [0.248, 0.041],
      [0.12, 0.101],
      [0.059, 0.114],
      [0.046, 0.18],
      [0.012, 0.18],
    ],
    0x55806b,
    'steel',
  )
  pendant.ring(0, 2.516, 0, 0.319, 0.009, 0xd3c7a8, 'paint', true)
  pendant.e(0, 2.475, 0, 0.074, 0.092, 0.074, 0xffd590, 'light')
}

function windowBay(g, width) {
  const { b, r, a, ring } = g
  const top = 2.66,
    bottom = 0.92
  a(new T.PlaneGeometry(width, top - bottom), [0, (top + bottom) / 2, 0.02], 0xd6e8ff, 'window')
  for (const s of sides) {
    b((s * width) / 2, 1.8, 0.072, 0.097, 1.87, 0.14, 0x77695b, 'wood')
    b(s * (width / 2 - 0.058), 1.8, 0.11, 0.025, 1.79, 0.069, iron, 'steel')
    b(0, 1.79 + s * 0.878, 0.073, width + 0.09, 0.084, 0.145, trim, 'wood')
  }
  b(0, 0.88, 0.115, width + 0.24, 0.09, 0.24, 0xb9ab92, 'plaster')
  b(0, 0.825, 0.089, width + 0.12, 0.046, 0.18, 0x837969, 'plaster')
  for (let i = -2; i <= 2; i++) {
    const x = (width * i) / 6
    b(x, 1.78, 0.052, i % 2 === 0 ? 0.05 : 0.027, 1.73, 0.058, iron, 'steel')
    b(x + 0.012, 1.78, 0.084, 0.008, 1.73, 0.008, 0x948b79, 'polish')
  }
  for (const y of [1.36, 1.98, 2.28]) b(0, y, 0.066, width, 0.035, 0.06, iron, 'steel')
  r([-width / 2 - 0.18, 2.81, 0.215], [width / 2 + 0.18, 2.81, 0.215], 0.018, brass, 'steel')
  for (const s of sides) {
    // Tied curtains. The long pleats gather off-center and lift at the selvage.
    const cloth = (u, v) => {
      const t = 1 - v
      const q = sin(t * 3.93)
      const x = width / 2 + 0.106 - u * (0.68 - 0.42 * q + 0.05 * sin(u * 6 + t * 8))
      const y = 2.78 - 1.94 * t + t ** 4 * (0.09 * u + 0.028 * sin(u * 18))
      const depth = 0.21 + 0.058 * cos(u * 36 + 0.45 * sin(t * 6)) + 0.08 * t + 0.08 * u * q
      return [s * x, y, depth]
    }
    a(sheet(43, 14, cloth), [0, 0, 0], 0xcebea7, 'linen')
    a(
      sheet(42, 1, (u, v) => cloth(u, 0.022 + 0.021 * v)),
      [0, 0, 0.007],
      0xb4926f,
      'silk',
    )
    for (let i = 0; i < 8; i++) {
      const [x] = cloth(i / 7, 1)
      ring(x, 2.802, 0.217, 0.034, 0.005, brass, 'polish', false, 10)
    }
  }
}

function beads({ a, r, wire }) {
  // The curtain strands bow toward a pair of looped tiebacks. Alternating
  // amber and cream beads share one buffer geometry.
  for (const s of sides) {
    for (let i = 0; i < 12; i++) {
      const pts = []
      for (let j = 0; j <= 44; j++) {
        const y = 2.363 - 0.048 * j + (0.018 * sin(i * 3) * j) / 44
        const gather = Math.min(1, j / 23)
        const u = i / 11
        const x = 0.668 - u * (0.603 - 0.485 * gather ** 1.24) + 0.012 * sin(3 * gather)
        const z = 0.027 * sin(i * 3.61) + 0.045 * sin(j * 0.083 + i * 0.32)
        pts.push([s * x, y, z])
        if (j % 6 === 0 || j === 44) {
          if (j > 0)
            r(pts[j - 6 < 0 ? 0 : j === 44 ? 42 : j - 6], pts[j], 0.0036, 0x986137, 'wood', 0.0036, 0.1, 5)
        }
        a(
          new T.OctahedronGeometry(1, 0),
          pts[j],
          j % 4 === 2 ? ivory : j % 2 ? 0xc88b39 : 0x9e542a,
          'polish',
          0.33,
          undefined,
          [0.014, 0.021, 0.014],
        )
      }
    }
    wire(
      [
        [0.69 * s, 1.3, 0],
        [0.63 * s, 1.24, 0.086],
        [0.534 * s, 1.27, 0.064],
        [0.517 * s, 1.33, 0],
        [0.57 * s, 1.36, -0.085],
        [0.69 * s, 1.34, -0.064],
      ],
      0.016,
      brass,
      'silk',
    )
  }
}

function frontDoor(g) {
  const { b, r, e, wire, sign } = g
  b(0, 1.125, 0.026, 1.17, 2.25, 0.054, cherry, 'wood')
  for (const s of sides) {
    b(0.6 * s, 1.151, 0.057, 0.092, 2.302, 0.128, trim, 'wood')
    b(0.663 * s, 1.153, 0.055, 0.025, 2.306, 0.105, oak, 'wood')
    for (const y of [0.62, 1.68]) panel(g, s * 0.253, y, 0.054, 0.477, 0.94, cherry)
  }
  b(0, 2.263, 0.061, 1.35, 0.135, 0.116, cherry, 'wood')
  b(0, 0.026, 0.048, 1.15, 0.046, 0.107, 0x140e0a)
  b(0, 0.027, 0.124, 1.08, 0.014, 0.022, 0xffaa55, 'light')
  b(0.439, 1.025, 0.102, 0.117, 0.203, 0.045, brass, 'steel')
  r([0.439, 1.046, 0.123], [0.439, 1.046, 0.188], 0.031, iron, 'polish')
  e(0.439, 1.046, 0.193, 0.054, 0.054, 0.045, brass, 'polish')
  r([0, 1.568, 0.069], [0, 1.568, 0.126], 0.025, brass, 'polish')
  b(0.552, 1.429, 0.125, 0.239, 0.055, 0.023, brass, 'polish')
  wire(
    [
      [0.46, 1.427, 0.133],
      [0.49, 1.29, 0.163],
      [0.576, 1.229, 0.179],
      [0.633, 1.296, 0.168],
      [0.654, 1.426, 0.13],
    ],
    0.009,
    iron,
    'polish',
  )
  b(-0.891, 1.31, 0.028, 0.127, 0.158, 0.072, 0xd7c9a1)
  b(-0.891, 1.31, 0.073, 0.076, 0.111, 0.032, ivory, 'paint', [0.21, 0, 0])
  sign('出\n入\n平\n安', 0.85, 1.78, 0.011, 0.196, 0.747, '#231514', '#c73c29')
  b(0, 1.947, 0.096, 0.317, 0.317, 0.009, rose, 'paper', [0, 0, PI / 4])
  sign('福', 0, 1.947, 0.104, 0.234, 0.234, '#260c07', 'transparent')
  b(0, 0.008, 0.534, 1.29, 0.015, 0.668, 0x9a4f37, 'silk')
  for (const s of sides) {
    g.soft(s * 0.122, 0.052, 0.497 + s * 0.03, 0.144, 0.061, 0.313, 0.026, 0x633529, 'paint', [0, s * 0.15, 0])
    e(s * 0.122, 0.09, 0.425 + s * 0.03, 0.084, 0.068, 0.102, 0xae4739, 'silk', [0, s * 0.15, 0])
  }
}

function television(g) {
  const { b, a, r, e, soft, ring, sign, stool, turn } = g
  stool(0, 0, 0, 1.55, 0.18, 0.712, trim)
  b(0, 0.417, -0.157, 1.466, 0.59, 0.382, cherry, 'wood')
  for (const s of sides) {
    b(0.709 * s, 0.424, 0, 0.06, 0.611, 0.689, cherry, 'wood')
    panel(g, 0.367 * s, 0.282, 0.306, 0.721, 0.31, cherry)
    r([0.071 * s, 0.316, 0.347], [0.071 * s, 0.316, 0.375], 0.02, iron, 'steel')
    e(0.071 * s, 0.316, 0.381, 0.023, 0.023, 0.015, brass, 'polish')
  }
  for (const y of [0.12, 0.448, 0.724]) b(0, y, 0, 1.504, 0.042, 0.708, trim, 'wood')
  soft(0, 0.748, 0, 1.562, 0.049, 0.741, 0.014, 0xb6785d, 'wood')
  // Tape deck and four cassettes.
  soft(-0.211, 0.556, 0.19, 0.787, 0.166, 0.28, 0.014, black, 'steel')
  b(-0.211, 0.559, 0.334, 0.759, 0.139, 0.017, 0x363330)
  b(-0.282, 0.58, 0.346, 0.447, 0.06, 0.016, 0x161413)
  b(-0.282, 0.582, 0.354, 0.426, 0.049, 0.008, 0x312f32)
  b(0.078, 0.579, 0.346, 0.102, 0.032, 0.01, 0x0f1313, 'glass')
  b(0.095, 0.58, 0.354, 0.025, 0.011, 0.008, 0xff5430, 'light')
  for (let i = 0; i < 8; i++)
    b(-0.442 + 0.047 * i, 0.519, 0.352, 0.036, 0.021, 0.01, i === 5 ? 0x86312c : 0x6b665e, 'steel')
  for (let i = 0; i < 4; i++) {
    const x = 0.343 + 0.081 * i
    b(x, 0.588, 0.222, 0.069, 0.232, 0.205, black, 'paint', [0, 0, i ? -0.026 : -0.23])
    b(x, 0.593, 0.327, 0.053, 0.18, 0.005, i === 1 ? 0xa24f36 : ivory, 'paper', [0, 0, i ? -0.026 : -0.23])
  }
  // Deep walnut case, silver receiver bezel, and a bowed CRT face.
  soft(0, 1.206, -0.01, 1.318, 0.858, 0.61, 0.056, 0x654631, 'wood')
  soft(0, 1.206, 0.276, 1.297, 0.842, 0.069, 0.03, 0x211e1b, 'steel')
  soft(-0.106, 1.205, 0.307, 1.058, 0.786, 0.071, 0.029, 0x5f615e, 'polish')
  soft(-0.106, 1.205, 0.329, 1.032, 0.758, 0.052, 0.023, 0x151719, 'paint')
  a(
    sheet(26, 20, (u, v) => {
      const x = 2 * u - 1,
        y = 2 * v - 1
      return [
        0.493 * x * (1 - 0.038 * y ** 8),
        0.352 * y * (1 - 0.062 * x ** 8),
        0.034 * (1 - x * x) * (1 - y * y),
      ]
    }),
    [-0.106, 1.205, 0.357],
    white,
    'tv',
  )
  soft(0.53, 1.205, 0.321, 0.198, 0.775, 0.034, 0.014, 0x49413a, 'steel')
  for (const y of [1.286, 1.479]) {
    for (const [z, size, c] of [
      [0.34, 0.088, 0x161615],
      [0.357, 0.071, iron],
      [0.371, 0.057, 0x242528],
    ])
      r([0.53, y, z], [0.53, y, z + 0.019], size, c, 'polish', size, 0.65, 28)
    ring(0.53, y, 0.377, 0.065, 0.004, 0xbcb6a9)
    b(0.53, y, 0.399, 0.021, 0.097, 0.02, 0x888780, 'polish', [0, 0, y > 1.35 ? -0.62 : 0.51])
    for (let i = 0; i < 13; i++) {
      const t = PI * (i / 8 - 0.75)
      b(0.53 + 0.084 * sin(t), y + 0.084 * cos(t), 0.362, 0.004, 0.01, 0.004, ivory, 'paint', [0, 0, -t])
    }
  }
  b(0.53, 1.021, 0.346, 0.173, 0.269, 0.016, 0x161514)
  for (let i = 0; i < 16; i++) b(0.53, 0.893 + i * 0.017, 0.359, 0.169, 0.005, 0.013, 0x6a5c50, 'steel')
  sign('长  虹', 0.53, 1.184, 0.345, 0.122, 0.032, '#e6c879', 'transparent')
  turn(
    -0.21,
    1.635,
    -0.124,
    [
      [0.092, 0],
      [0.088, 0.037],
      [0.04, 0.058],
      [0, 0.058],
    ],
    black,
    'steel',
  )
  for (const s of sides) {
    const end = [-0.21 + s * 0.449, 2.284 + s * 0.052, -0.139]
    r([-0.21, 1.688, -0.124], end, 0.011, 0xabaaa1, 'polish', 0.006)
    e(...end, 0.014, 0.014, 0.014, 0xbab4a0, 'polish')
  }
  // Scalloped crochet cloth. The ends turn down around the case.
  const lace = (u, v) => {
    const q = (u - 0.5) * 1.64,
      drop = Math.max(0, Math.abs(q) - 0.613)
    return [
      Math.sign(q) * (Math.min(0.613, Math.abs(q)) + 0.06 * (1 - Math.exp(-drop * 24))),
      1.644 + 0.006 * sin(v * 34 + u * 17) - drop ** 1.14 - 0.03 * v ** 10 * (1 + 0.63 * cos(87 * u)),
      -0.279 + 0.582 * v + 0.021 * v ** 4 * sin(87 * u) + drop * 0.036 * cos(8 * v),
    ]
  }
  a(sheet(46, 12, lace), [0, 0, 0], 0xe3d2b8, 'linen')
  for (let i = 0; i < 44; i++) {
    const [x, y, z] = lace((i + 0.5) / 44, 1)
    ring(x, y - 0.008, z, 0.018, 0.0034, ivory, 'linen', false, 9)
  }
}

function pendulum(g) {
  const { b, r, ring, sign, e } = g
  b(0, -0.109, 0, 0.479, 0.79, 0.13, 0x755338, 'wood')
  b(0, -0.105, 0.069, 0.438, 0.751, 0.03, 0x342821, 'wood')
  b(0, -0.337, 0.083, 0.368, 0.258, 0.024, 0x252023, 'glass')
  for (const s of sides) {
    b(0, -0.11 + s * 0.392, 0, 0.546, 0.046, 0.192, trim, 'wood')
    b(0, -0.11 + s * 0.417, 0, 0.488, 0.019, 0.171, oak, 'wood')
    b(s * 0.191, -0.336, 0.088, 0.03, 0.297, 0.04, oak, 'wood')
    b(s * 0.116, -0.336, 0.097, 0.006, 0.242, 0.006, brass, 'polish')
    e(s * 0.079, 0.328, 0, 0.084, 0.033, 0.033, trim, 'wood')
  }
  e(0, 0.333, 0, 0.049, 0.052, 0.034, oak, 'wood')
  g.part(
    'pendulum',
    () => {
      r([0, -0.214, 0.109], [0.02, -0.431, 0.109], 0.006, brass, 'polish')
      e(0.016, -0.382, 0.108, 0.057, 0.063, 0.02, brass, 'polish')
    },
    [0, -0.214, 0.109],
  )
  r([0, 0, 0.082], [0, 0, 0.106], 0.205, ivory, 'paper', 0.205, 0.12, 48)
  ring(0, 0, 0.104, 0.209, 0.011, brass, 'polish', false, 48)
  for (let i = 0; i < 60; i++) {
    const t = (i * PI) / 30
    b(0.186 * sin(t), 0.186 * cos(t), 0.107, 0.003, i % 5 ? 0.009 : 0.019, 0.002, iron, 'paint', [0, 0, -t])
    if (i % 5 === 0)
      sign(
        String(i ? i / 5 : 12),
        0.153 * sin(t),
        0.153 * cos(t),
        0.111,
        i === 0 || i >= 50 ? 0.074 : 0.049,
        0.056,
        '#2a1d17',
        'transparent',
      )
  }
  // Set at 11:47. The hour hand is almost at twelve.
  for (const [name, angle, length, gauge] of [
    ['hour', ((11 + 47 / 60) * PI) / 6, 0.116, 0.015],
    ['minute', (47 * PI) / 30, 0.177, 0.008],
  ]) {
    const x = sin(angle),
      y = cos(angle)
    g.part(
      name,
      () =>
        b(x * length * 0.43, y * length * 0.43, 0.12, gauge, length * 1.14, 0.008, 0x201817, 'steel', [
          0,
          0,
          -angle,
        ]),
      [0, 0, 0.12],
    )
  }
  r([0, 0, 0.119], [0, 0, 0.142], 0.015, iron, 'polish')
}

function enamelFlower(g, x, y, z, size = 1) {
  const { e } = g
  for (let j = 0; j < 5; j++) {
    const a = (j * 2 * PI) / 5
    e(
      x + 0.018 * size * sin(a),
      y + 0.018 * size * cos(a),
      z,
      0.015 * size,
      0.02 * size,
      0.004,
      j % 2 ? rose : 0xcb493a,
      'paint',
      [0, 0, -a],
    )
  }
  e(x, y, z + 0.003, 0.011 * size, 0.011 * size, 0.004, brass)
  for (const s of sides)
    e(x + s * 0.027 * size, y - 0.025 * size, z - 0.001, 0.01 * size, 0.021 * size, 0.004, 0x677948, 'paint', [
      0,
      0,
      s * 0.83,
    ])
}

function thermos(g) {
  const { turn, wire } = g
  turn(
    0,
    0,
    0,
    [
      [0.096, 0],
      [0.105, 0.028],
      [0.105, 0.399],
      [0.102, 0.432],
      [0.072, 0.449],
      [0.07, 0.47],
      [0, 0.47],
    ],
    0xa4312c,
    'polish',
  )
  for (const h of [0.014, 0.41])
    turn(
      0,
      h,
      0,
      [
        [0.107, 0],
        [0.108, 0.012],
        [0.103, 0.022],
      ],
      0xc1b99b,
      'polish',
    )
  turn(
    0,
    0.449,
    0,
    [
      [0.082, 0],
      [0.086, 0.017],
      [0.077, 0.019],
      [0.073, 0.095],
      [0.068, 0.103],
      [0, 0.103],
    ],
    0xbeb49c,
    'polish',
    0.85,
  )
  wire(
    [
      [0.091, 0.405, 0],
      [0.154, 0.379, 0],
      [0.155, 0.244, 0],
      [0.113, 0.186, 0],
      [0.091, 0.171, 0],
    ],
    0.012,
    iron,
    'polish',
  )
  enamelFlower(g, 0, 0.241, 0.105, 1.62)
}

function mug(g) {
  const { turn, ring, wire } = g
  turn(
    0,
    0,
    0,
    [
      [0.055, 0],
      [0.062, 0.01],
      [0.063, 0.132],
      [0.06, 0.138],
      [0.057, 0.136],
      [0.056, 0.021],
      [0, 0.021],
    ],
    0xeee1bd,
    'polish',
  )
  turn(
    0,
    0.093,
    0,
    [
      [0.056, 0],
      [0, 0],
    ],
    0x5f3323,
    'glass',
  )
  ring(0, 0.135, 0, 0.061, 0.0045, 0x243457, 'polish', true)
  wire(
    [
      [0.058, 0.112, 0],
      [0.101, 0.115, 0],
      [0.11, 0.08, 0],
      [0.094, 0.043, 0],
      [0.06, 0.038, 0],
    ],
    0.0064,
    ivory,
    'polish',
  )
  enamelFlower(g, 0, 0.074, 0.063, 0.79)
}

function china(g, stack = 1) {
  for (let i = 0; i < stack; i++) {
    const y = 0.026 * i
    g.turn(
      0,
      y,
      0,
      [
        [0.049, 0],
        [0.05, 0.012],
        [0.066, 0.025],
        [0.085, 0.061],
        [0.089, 0.08],
        [0.085, 0.081],
        [0.079, 0.056],
        [0.061, 0.03],
        [0, 0.021],
      ],
      0xe0d2af,
      'polish',
      0.61,
      16,
    )
    g.ring(0, y + 0.076, 0, 0.088, 0.0028, 0x414968, 'polish', true, 16)
  }
}

function lamp(g) {
  const { turn, a, ring, e, r } = g
  turn(
    0,
    0,
    0,
    [
      [0.137, 0],
      [0.138, 0.023],
      [0.115, 0.04],
      [0.065, 0.052],
      [0.041, 0.137],
      [0.026, 0.16],
      [0.022, 0.348],
      [0.063, 0.418],
      [0.034, 0.452],
      [0.055, 0.491],
      [0, 0.491],
    ],
    0xb87939,
    'polish',
  )
  e(0, 0.56, 0, 0.069, 0.096, 0.069, 0xffc376, 'light')
  const shade = (u, v) => {
    const angle = u * 2 * PI
    const rad = 0.221 - 0.112 * v + 0.007 * cos(40 * angle)
    return [sin(angle) * rad, 0.438 + v * 0.29 + 0.021 * v ** 0.1 * cos(angle * 10) * (1 - v), cos(angle) * rad]
  }
  a(sheet(80, 6, shade), [0, 0, 0], 0xed6939, 'silk')
  ring(0, 0.728, 0, 0.11, 0.008, brass, 'polish', true)
  ring(0, 0.439, 0, 0.22, 0.007, brass, 'polish', true)
  for (let i = 0; i < 80; i++) {
    const u = i / 80
    const [x, y, z] = shade(u, 0.001)
    r([x, y, z], [x, 0.391 + 0.014 * cos(20 * PI * u), z], 0.0039, 0xefa562, 'silk', 0.004, 0.15, 4)
    if (i % 8 === 0) r([x, y, z], shade(u, 1), 0.006, 0x70281b, 'polish')
  }
}

function fan(g) {
  const { b, soft, r, e, a, ring, turn } = g
  soft(0, 0.029, 0, 0.318, 0.058, 0.268, 0.021, 0xc9ac7c, 'polish')
  turn(
    0,
    0.052,
    -0.045,
    [
      [0.094, 0],
      [0.072, 0.024],
      [0.038, 0.06],
      [0.024, 0.198],
      [0.042, 0.297],
      [0.02, 0.371],
    ],
    0xc4af87,
    'polish',
  )
  b(0, 0.06, 0.079, 0.172, 0.023, 0.042, black, 'paint')
  for (let i = 0; i < 4; i++) b(-0.064 + i * 0.043, 0.076, 0.081, 0.033, 0.019, 0.038, i === 0 ? rose : ivory)
  r([0, 0.461, -0.142], [0, 0.461, 0], 0.081, 0x927249, 'polish', 0.094, 0.55, 18)
  for (const z of [0.023, 0.044]) ring(0, 0.461, z, 0.253, 0.006, 0xab8653, 'polish', false, 40)
  for (const [size, z] of [
    [0.219, 0.085],
    [0.161, 0.102],
    [0.106, 0.109],
    [0.058, 0.113],
    [0.191, -0.017],
  ])
    ring(0, 0.461, z, size, 0.003, 0xa68967, 'polish', false, 36)
  for (let i = 0; i < 40; i++) {
    const t = (i * PI) / 20
    const p = (d, z) => [sin(t) * d, 0.461 + cos(t) * d, z]
    r(p(0.051, 0.114), p(0.218, 0.086), 0.0024, 0xd1b993, 'polish', 0.0024, 0.6, 5)
    r(p(0.218, 0.086), p(0.253, 0.037), 0.0024, 0xd1b993, 'polish', 0.0024, 0.6, 5)
    if (i % 3 === 0) r(p(0.059, -0.032), p(0.252, 0.026), 0.003, iron, 'steel')
  }
  r([0, 0.461, 0.089], [0, 0.461, 0.12], 0.062, 0xc2a880, 'polish', 0.054, 0.6, 20)
  for (let i = 0; i < 3; i++) {
    const t = 0.46 + (i * PI * 2) / 3
    e(sin(t) * 0.139, 0.461 + 0.139 * cos(t), 0.025, 0.072, 0.114, 0.021, 0x886446, 'polish', [0, 0, 0.4 - t])
  }
  a(new T.CircleGeometry(0.018, 12), [0, 0.461, 0.121], brass, 'polish')
}

function buffet(g) {
  const { b, r, e, nest, stool } = g
  stool(0, 0, 0, 1.451, 0.201, 0.643, trim)
  b(0, 0.538, -0.252, 1.405, 0.786, 0.101, trim, 'wood')
  for (const y of [0.139, 0.399, 0.633, 0.897]) b(0, y, 0, 1.437, 0.033, 0.617, cherry, 'wood')
  b(0, 0.918, 0, 1.489, 0.044, 0.674, oak, 'wood')
  for (const i of [-1, 0, 1]) b(0.693 * i, 0.512, 0, 0.038, 0.748, 0.616, cherry, 'wood')
  for (const s of sides) {
    panel(g, 0.349 * s, 0.266, 0.298, 0.679, 0.23, cherry)
    for (const t of sides) {
      b(0.35 * s + t * 0.315, 0.645, 0.317, 0.045, 0.488, 0.049, oak, 'wood')
      b(0.35 * s, 0.645 + t * 0.224, 0.317, 0.611, 0.039, 0.049, oak, 'wood')
    }
    r([s * 0.071, 0.645, 0.336], [s * 0.071, 0.645, 0.373], 0.018, brass, 'polish')
    e(s * 0.071, 0.645, 0.377, 0.025, 0.025, 0.013, brass, 'polish')
    for (const y of [0.416, 0.65]) {
      china(nest(0.433 * s, y, 0.094), 3)
      china(nest(0.182 * s, y, 0.124), y > 0.6 ? 4 : 1)
    }
  }
  thermos(nest(-0.535, 0.94, 0.053, 0.05))
  lamp(nest(-0.111, 0.94, -0.069))
  mug(nest(-0.084, 0.94, 0.226, -0.37))
  fan(nest(0.379, 0.94, 0.046, -0.21))
}

function sofa(g) {
  const { b, soft, stool, wire, a } = g
  const green = 0x29564d
  stool(0, 0, 0, 2.715, 0.245, 0.942, trim)
  soft(0, 0.263, 0, 2.791, 0.197, 0.968, 0.058, green, 'silk')
  b(0, 0.158, 0.457, 2.713, 0.059, 0.058, cherry, 'wood')
  soft(0, 0.667, -0.361, 2.744, 0.894, 0.277, 0.102, green, 'silk', [-0.107, 0, 0])
  for (const s of sides) {
    soft(s * 1.255, 0.52, 0.046, 0.306, 0.618, 0.891, 0.107, green, 'silk')
    soft(s * 1.255, 0.777, 0.042, 0.332, 0.154, 0.934, 0.074, 0x345c51, 'silk')
    a(
      sheet(23, 7, (u, v) => {
        const x = (u - 0.5) * 0.752,
          d = Math.max(0, Math.abs(x) - 0.119)
        return [
          s * 1.255 + Math.sign(x) * (Math.abs(x) - d * 0.725),
          0.877 - 0.87 * d + 0.01 * sin(v * 17 + u * 8) - 0.014 * v ** 6,
          0.011 + 0.479 * v,
        ]
      }),
      [0, 0, 0],
      0xefe3c9,
      'linen',
    )
  }
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.727
    soft(x, 0.447, 0.127, 0.719, 0.219, 0.777, 0.066, green, 'silk')
    soft(x, 0.825, -0.189, 0.725, 0.593, 0.247, 0.089, green, 'silk', [-0.194, 0, 0])
    wire(
      [
        [x - 0.354, 0.498, 0.309],
        [x - 0.342, 0.498, 0.475],
        [x - 0.273, 0.498, 0.513],
        [x + 0.264, 0.498, 0.513],
        [x + 0.343, 0.498, 0.478],
        [x + 0.354, 0.498, 0.308],
      ],
      0.005,
      0x97795a,
      'silk',
    )
    a(
      sheet(26, 12, (u, v) => [
        x + 0.575 * (u - 0.5),
        1.142 + 0.007 * cos(18 * u) - 0.218 * v ** 4 + 0.014 * sin(39 * u) * v ** 3,
        -0.467 + 0.433 * (1 - (1 - v) ** 3) + 0.031 * v ** 2 + 0.008 * sin(25 * u),
      ]),
      [0, 0, 0],
      0xe5d9bf,
      'linen',
    )
  }
  soft(0.755, 0.78, 0.125, 0.491, 0.448, 0.235, 0.111, 0x882a28, 'silk', [-0.28, -0.43, 0.16])
}

function chair({ b, stool, soft }, back = true) {
  stool(0, 0, 0, 0.471, 0.462, 0.472, cherry)
  soft(0, 0.449, 0, 0.48, 0.057, 0.476, 0.016, oak, 'wood')
  soft(0, 0.49, 0.008, 0.441, 0.056, 0.394, 0.023, 0x926140, 'linen')
  if (!back) return
  for (const s of sides) b(0.175 * s, 0.708, -0.203, 0.044, 0.528, 0.044, cherry, 'wood', [-0.067, 0, 0])
  for (let i = -2; i <= 2; i++) b(0.062 * i, 0.69, -0.203, 0.025, 0.411, 0.017, oak, 'wood', [-0.067, 0, 0])
  soft(0, 0.928, -0.214, 0.449, 0.114, 0.049, 0.018, oak, 'wood')
}

function plant(g, h = 1) {
  const { a, r, turn } = g
  const base = 0.213 * h
  turn(
    0,
    0,
    0,
    [
      [0.74 * base, 0],
      [base, base],
      [base * 1.07, base * 1.03],
      [base * 1.07, base * 1.19],
      [0, base * 1.19],
    ],
    0xae5536,
    'paint',
  )
  r([0, base * 1.19, 0], [0, base * 1.2, 0], base * 0.92, 0x302219, 'paint')
  for (let i = 0; i < 19; i++) {
    const theta = i * 2.398,
      rad = (0.043 + 0.011 * i + 0.028 * sin(9 * i)) * h
    const height = (0.85 - 0.017 * i + 0.05 * cos(i * 3)) * h
    const p = (u, v) => {
      const w = (u - 0.5) * (0.141 + 0.029 * cos(i)) * sin(PI * v ** 0.643) ** 0.86 * h
      const d = rad + v * 0.147 * h
      const y =
        height + (0.074 - 0.003 * i) * sin(v * 3.3) * h - 0.02 * Math.abs(u - 0.5) * h - 0.009 * i * v * h
      return [cos(theta) * d + sin(theta) * w, y, sin(theta) * d - cos(theta) * w]
    }
    r(
      [0.067 * h * sin(i), 0.244 * h, 0.041 * h * cos(i)],
      p(0.5, 0),
      0.005 * h,
      0x667334,
      'paint',
      0.004,
      0.05,
      4,
    )
    a(sheet(2, 6, p), [0, 0, 0], i % 3 === 0 ? 0x6c9538 : 0x457136, 'linen')
  }
}

function coffeeTable(g) {
  const { b, soft, stool, nest, e, r, turn, wire } = g
  stool(0, 0, 0, 1.614, 0.549, 0.797, trim)
  b(0, 0.192, 0, 1.508, 0.054, 0.647, cherry, 'wood')
  b(0, 0.475, 0, 1.588, 0.103, 0.758, cherry, 'wood')
  soft(0, 0.559, 0, 1.75, 0.082, 0.909, 0.038, 0xaf714c, 'wood')
  // A remote put down mid-programme, two glasses of tea and a red biscuit tin.
  const remote = nest(0.628, 0.613, -0.17, -0.22)
  remote.soft(0, 0, 0, 0.081, 0.027, 0.236, 0.012, black)
  for (let i = 0; i < 7; i++)
    for (let j = -1; j <= 1; j++)
      remote.b(
        0.023 * j,
        0.016,
        -0.089 + i * 0.026,
        0.016,
        0.006,
        0.014,
        i === 0 && j === 1 ? rose : i === 4 ? 0xbdba99 : 0x655e59,
      )
  mug(nest(-0.362, 0.6, 0.068, -0.48))
  for (const [x, z] of [
    [-0.118, -0.174],
    [-0.624, 0.289],
  ]) {
    turn(
      x,
      0.6,
      z,
      [
        [0.035, 0],
        [0.045, 0.013],
        [0.059, 0.116],
        [0.054, 0.116],
        [0.045, 0.078],
        [0.041, 0.012],
      ],
      0xa29c91,
      'glass',
      0.82,
      14,
    )
    r([x, 0.651, z], [x, 0.672, z], 0.048, 0x96652e, 'polish', 0.054, 0.86, 16)
  }
  turn(
    -0.608,
    0.6,
    -0.179,
    [
      [0.143, 0],
      [0.143, 0.123],
      [0.15, 0.127],
      [0.15, 0.143],
      [0, 0.143],
    ],
    0xa53127,
    'silk',
  )
  for (const h of [0.61, 0.729]) g.ring(-0.608, h, -0.179, 0.146, 0.004, brass, 'polish', true)
  // A tangle of red thread.
  const thread = []
  for (let i = 0; i <= 19; i++)
    thread.push([
      0.562 + 0.083 * cos(i * 0.555),
      0.608 + 0.005 * cos(i * 0.71),
      0.132 + 0.031 * sin(i) + 0.048 * sin(i * 0.522),
    ])
  wire(thread, 0.004, 0x9f2228)
  e(0.494, 0.613, 0.153, 0.019, 0.011, 0.016, rose)
  for (let i = 0; i < 3; i++)
    b(-0.266, 0.232 + 0.024 * i, 0.064, 0.275, 0.018, 0.344, i % 2 ? 0x9b574e : ivory, 'paper', [
      0,
      i * 0.231,
      0,
    ])
}

function calendar(g, x, y, z) {
  const { b, r, sign } = g
  b(x, y, z, 0.464, 0.717, 0.037, 0x9c3826)
  b(x, y - 0.052, z + 0.027, 0.428, 0.583, 0.033, ivory, 'paper')
  for (const s of sides) r([x, y + 0.491, z - 0.011], [x + s * 0.182, y + 0.356, z], 0.006, iron)
  sign('七  月', x, y + 0.268, z + 0.042, 0.292, 0.082, '#f8d8aa', 'transparent')
  sign('15', x, y + 0.015, z + 0.052, 0.353, 0.308, '#b4251b', 'transparent')
  sign('宜 祭祀     忌 出行', x, y - 0.219, z + 0.05, 0.379, 0.05, '#372019', 'transparent')
  sign('农历 六月', x, y - 0.292, z + 0.05, 0.269, 0.042, '#a22a1b', 'transparent')
}

function dining(g) {
  const { b, stool, soft, r, nest, turn, e } = g
  stool(0, 0, 0, 1.439, 0.758, 0.997, trim)
  b(0, 0.668, 0, 1.414, 0.133, 0.959, cherry, 'wood')
  soft(0, 0.78, 0, 1.523, 0.064, 1.106, 0.024, oak, 'wood')
  b(0, 0.806, -0.198, 1.526, 0.015, 0.685, 0xcfbda7, 'linen')
  for (const s of sides) {
    china(nest(0.529 * s, 0.814, -0.11))
    for (const t of sides)
      r([s * 0.474, 0.82, 0.029 + 0.022 * t], [s * 0.699, 0.82, 0.061 + 0.022 * t], 0.004, brass, 'wood')
  }
  turn(
    0,
    0.814,
    -0.116,
    [
      [0.113, 0],
      [0.198, 0.064],
      [0.193, 0.069],
      [0.102, 0.012],
      [0, 0.012],
    ],
    0xeadabb,
    'polish',
  )
  for (let i = 0; i < 6; i++)
    e(
      0.083 * cos(i * 2),
      0.892 + 0.021 * (i % 2),
      -0.116 + 0.09 * sin(i * 2),
      0.054,
      0.05,
      0.051,
      i % 2 ? 0xde7218 : 0x962c1d,
    )
  thermos(nest(0.338, 0.814, -0.383))
  calendar(g, 0, 1.776, -0.59)
}

// Sunken wood fronts and brass bail handles on the small chests.
function drawers(g, w, h, d, rows) {
  const { stool, b, soft, wire } = g
  stool(0, 0, 0, w, 0.172, d, trim)
  b(0, h * 0.5 + 0.064, -0.011, w - 0.07, h - 0.18, d - 0.066, cherry, 'wood')
  soft(0, h - 0.022, 0, w, 0.044, d, 0.014, oak, 'wood')
  const rh = (h - 0.18) / rows
  for (let i = 0; i < rows; i++) {
    const y = 0.122 + (i + 0.5) * rh
    b(0, y, d / 2 - 0.026, w - 0.111, rh - 0.013, 0.039, oak, 'wood')
    for (const s of sides) {
      const x = s * w * 0.211
      b(x, y, d / 2, 0.108, 0.041, 0.021, iron, 'steel')
      wire(
        [
          [x - 0.047, y, d / 2],
          [x - 0.042, y - 0.046, d / 2 + 0.026],
          [x + 0.046, y - 0.046, d / 2 + 0.026],
          [x + 0.052, y, d / 2],
        ],
        0.005,
        brass,
        'polish',
      )
    }
  }
}

function bedroom(g, kit) {
  const { b, soft, nest, r, wire } = g
  const bed = nest(1.26, 0, -4.71)
  bed.stool(0, 0, 0, 1.937, 0.381, 2.308, trim)
  bed.b(0, 0.299, 0, 1.891, 0.219, 2.261, cherry, 'wood')
  bed.soft(0, 0.502, 0, 1.902, 0.228, 2.264, 0.068, 0xe1d0af, 'linen')
  bed.b(0, 0.667, -1.141, 1.939, 1.149, 0.108, oak, 'wood')
  bed.b(0, 1.24, -1.141, 2.049, 0.069, 0.137, cherry, 'wood')
  for (const s of sides) {
    panel(bed, 0.452 * s, 0.89, -1.076, 0.851, 0.599, cherry)
    bed.soft(0.409 * s, 0.716, -0.769, 0.746, 0.219, 0.429, 0.093, 0xe9d7bd, 'linen', [-0.13, 0.058 * s, 0])
    bed.b(0.92 * s, 0.686, -1.138, 0.099, 1.366, 0.108, trim, 'wood')
    bed.e(0.92 * s, 1.376, -1.138, 0.066, 0.082, 0.066, oak, 'wood')
  }
  const quilt = (u, v) => {
    const dx = (u - 0.5) * 2.36
    const fold = Math.max(0, Math.abs(dx) - 0.89)
    const x = Math.sign(dx) * (Math.abs(dx) - fold * 0.643) + 0.013 * sin(v * 26 + u * 8)
    const y = 0.674 + 0.019 * sin(v * 12 + u * 13) + 0.013 * cos(v * 9 - u * 36) + 0.074 * v ** 6 - fold ** 1.1
    return [x, y, 1.146 - v * 1.71 + 0.039 * cos(10 * u) * v]
  }
  bed.a(sheet(40, 26, quilt), [0, 0, 0], 0x864032, 'silk')
  bed.a(
    sheet(33, 5, (u, v) => quilt(u, 0.855 + 0.145 * v)),
    [0, 0.025, 0],
    0xd5bf9e,
    'linen',
  )
  drawers(nest(2.76, 0, -5.43), 0.773, 0.666, 0.734, 2)
  mug(nest(2.64, 0.666, -5.27, -0.55))
  const nightlight = nest(2.821, 0.666, -5.585)
  nightlight.turn(
    0,
    0,
    0,
    [
      [0.097, 0],
      [0.102, 0.019],
      [0.069, 0.041],
      [0.03, 0.078],
      [0.016, 0.206],
      [0.026, 0.244],
    ],
    0xc0a073,
    'polish',
  )
  nightlight.turn(
    0,
    0.203,
    0,
    [
      [0.141, 0],
      [0.096, 0.193],
      [0.091, 0.209],
      [0.076, 0.217],
    ],
    0xdbb994,
    'linen',
  )
  nightlight.ring(0, 0.203, 0, 0.141, 0.005, brass, 'polish', true)
  wire(
    [
      [2.822, 0.682, -5.619],
      [2.687, 0.716, -5.825],
      [2.598, 0.68, -5.951],
      [2.527, 0.166, -5.957],
      [2.425, 0.115, -5.965],
    ],
    0.007,
    black,
  )
  // The old four-poster rails carry a tucked-up mosquito net, fraying over the footboard.
  for (const s of sides) {
    for (const t of sides) {
      const x = 0.927 * s,
        z = 1.124 * t
      bed.r([x, 0.287, z], [x, 2.395, z], 0.017, 0xb49973, 'polish')
      bed.e(x, 2.392, z, 0.038, 0.052, 0.038, brass, 'polish')
    }
    bed.r([-0.927, 2.339, 1.124 * s], [0.927, 2.339, 1.124 * s], 0.017, 0xac976c, 'polish')
    bed.r([0.927 * s, 2.339, -1.124], [0.927 * s, 2.339, 1.124], 0.017, 0xac976c, 'polish')
    bed.a(
      sheet(27, 20, (u, v) => {
        const t = 1 - v
        const gathered = 1 - 0.73 * sin(t * 2.64)
        return [
          s * (0.971 - u * 0.589 * gathered),
          2.353 - 1.587 * t + 0.036 * sin(16 * u) * t ** 4,
          -1.068 + 0.046 * sin(34 * u + t * 3.4) + 0.099 * t,
        ]
      }),
      [0, 0, 0],
      0xdec6ad,
      'linen',
    )
    bed.a(
      sheet(35, 8, (u, v) => [
        s * (0.959 + 0.023 * cos(47 * u)),
        2.348 - (0.14 + 0.08 * sin(PI * u) + 0.016 * cos(42 * u)) * v,
        1.149 * (u * 2 - 1),
      ]),
      [0, 0, 0],
      0xe0ceb7,
      'linen',
    )
  }
  bed.a(
    sheet(40, 10, (u, v) => [
      1.912 * (u - 0.5),
      2.365 - (0.088 + 0.143 * sin(PI * u) + 0.018 * cos(54 * u)) * v,
      1.155 + 0.021 * sin(51 * u + v * 0.34),
    ]),
    [0, 0, 0],
    0xdcc4a2,
    'linen',
  )
  bed.sign('囍', 0, 1.858, -1.281, 0.649, 0.649, '#b8261b', 'transparent')
  const chest = nest(1.26, 0, -3.11)
  chest.soft(0, 0.267, 0, 1.643, 0.51, 0.679, 0.038, 0x5d6451, 'steel')
  chest.soft(0, 0.499, 0, 1.664, 0.098, 0.699, 0.022, 0x847758, 'steel')
  for (const s of sides) {
    chest.b(0.59 * s, 0.273, 0, 0.091, 0.548, 0.707, iron, 'steel')
    chest.b(0.59 * s, 0.273, 0.357, 0.066, 0.525, 0.017, 0x926b4f, 'wood')
    for (let i = 0; i < 5; i++)
      chest.r(
        [0.59 * s, 0.072 + i * 0.106, 0.365],
        [0.59 * s, 0.072 + i * 0.106, 0.372],
        0.011,
        brass,
        'polish',
      )
    chest.b(s * 0.782, 0.127, 0, 0.087, 0.216, 0.689, iron, 'steel')
  }
  chest.b(0, 0.386, 0.351, 0.187, 0.176, 0.028, brass, 'polish')
  chest.b(0, 0.439, 0.365, 0.092, 0.139, 0.028, iron, 'polish')
  chest.ring(0, 0.365, 0.397, 0.038, 0.008, brass)
  // The wardrobe's dark center gap is aligned with the hide interaction.
  const closet = nest(-1.47, 0, -5.56)
  closet.stool(0, 0, 0, 2.023, 0.188, 0.788, trim)
  closet.b(0, 1.212, -0.015, 1.994, 2.111, 0.758, 0x603d2c, 'wood')
  for (const y of [0.171, 2.279]) {
    closet.b(0, y, 0, 2.109, 0.114, 0.856, oak, 'wood')
    closet.b(0, y + 0.063, 0, 2.081, 0.027, 0.83, trim, 'wood')
  }
  closet.b(0, 1.22, 0.37, 1.889, 1.943, 0.019, 0x120f0e)
  for (const s of sides) {
    panel(closet, 0.476 * s, 1.219, 0.391, 0.926, 1.981, cherry)
    panel(closet, 0.476 * s, 1.329, 0.421, 0.704, 1.402, oak)
    closet.b(0.123 * s, 1.162, 0.443, 0.066, 0.254, 0.023, iron, 'steel')
    closet.wire(
      [
        [0.121 * s, 1.241, 0.449],
        [0.104 * s, 1.225, 0.493],
        [0.104 * s, 1.099, 0.493],
        [0.121 * s, 1.081, 0.449],
      ],
      0.012,
      brass,
      'polish',
    )
  }
  for (let i = 0; i < 2; i++)
    soft(
      -1.66 + 0.058 * i,
      2.448 + 0.224 * i,
      -5.544,
      1.316,
      0.229,
      0.65,
      0.109,
      i ? 0x416d63 : 0x962b22,
      'silk',
      [0, 0.081 + i * 0.054, 0],
    )
  const vanity = nest(-3.12, 0, -3.11, PI / 2)
  drawers(vanity, 1.731, 0.787, 0.707, 3)
  frame(vanity, 0, 1.493, -0.288, 1.211, 0.969, 'glass')
  for (const s of sides) {
    vanity.b(0.689 * s, 1.43, -0.277, 0.071, 1.287, 0.071, trim, 'wood')
    vanity.e(0.689 * s, 2.079, -0.277, 0.049, 0.072, 0.049, oak, 'wood')
  }
  for (let i = 0; i < 4; i++) {
    const x = 0.274 + 0.096 * i
    const y = 0.908 + 0.061 * cos(5 * i)
    vanity.r([x, 0.787, -0.127], [x, y, -0.127], 0.041, i % 2 ? 0x3e7468 : ivory, i % 2 ? 'glass' : 'polish')
    vanity.r([x, y, -0.127], [x, y + 0.038, -0.127], 0.032, brass, 'polish')
  }
  // Small wax shrine at one end of the dresser.
  for (let i = 0; i < 2; i++) {
    const x = 0.576 + i * 0.119,
      y = 1.094 + 0.092 * i
    vanity.turn(
      x,
      0.787,
      0.149,
      [
        [0.058, 0],
        [0.068, 0.039],
        [0.041, 0.049],
        [0, 0.05],
      ],
      0x9f7440,
      'polish',
    )
    vanity.r([x, 0.823, 0.149], [x, y, 0.149], 0.032, 0xa62d24, 'paint')
    vanity.r([x, y, 0.149], [x, y + 0.019, 0.149], 0.003, black)
    kit.flame(...vanity.p(x, y + 0.016, 0.149), 0.11)
  }
  chair(nest(-2.42, 0, -3.45, -1.34), false)
  const chest2 = nest(-1.08, 0, -1.29, PI)
  drawers(chest2, 1.452, 0.856, 0.602, 3)
  plant(chest2.nest(0.462, 0.856, 0), 0.773)
  for (let i = 0; i < 6; i++)
    chest2.b(-0.372, 0.88 + i * 0.047, -0.029, 0.413, 0.046, 0.329, i % 2 ? 0x8a603f : 0xb7a177, 'paper', [
      0,
      0.14 * sin(i),
      0,
    ])
  // Short red pull cord on a ceramic wall switch.
  b(-0.171, 1.592, -5.965, 0.129, 0.135, 0.052, ivory)
  r([-0.171, 1.555, -5.927], [-0.169, 0.956, -5.91], 0.0035, rose)
  g.e(-0.169, 0.956, -5.91, 0.018, 0.032, 0.018, rose, 'polish')
  // Bent coat hooks and empty wooden hangers on the partition.
  b(-1.051, 1.834, -0.979, 1.493, 0.126, 0.043, oak, 'wood')
  for (let i = 0; i < 5; i++) {
    const x = -1.624 + i * 0.286
    r([x, 1.823, -0.985], [x, 1.861, -1.083], 0.01, brass, 'polish')
    if (i === 1 || i === 3)
      wire(
        [
          [x + 0.041, 1.786, -1.06],
          [x, 1.862, -1.06],
          [x - 0.036, 1.821, -1.06],
          [x, 1.746, -1.06],
          [x - 0.196, 1.628, -1.06],
          [x + 0.196, 1.628, -1.06],
          [x, 1.746, -1.06],
        ],
        0.008,
        brass,
        'polish',
      )
  }
}

export function furnish(kit) {
  shell(kit)
  const g = corner(kit, 0, 0, 0)
  const { nest, b, r } = g
  television(nest(-1.617, 0, -0.331))
  buffet(nest(-0.199, 0, -0.35))
  pendulum(nest(-0.64, 2.04, -0.635))
  frame(g, 0.119, 2.092, -0.682, 0.748, 0.663, 'family')
  sofa(nest(2.92, 0, 1.13, -PI / 2))
  coffeeTable(nest(-0.54, 0, 1.64))
  dining(nest(-2.89, 0, 2.01, PI / 2))
  chair(nest(-2.86, 0, 3.14, PI - 0.116))
  chair(nest(-2.89, 0, 1.02, 0.073))
  const plantTable = nest(-3.01, 0, -0.09)
  plantTable.stool(0, 0, 0, 0.634, 0.692, 0.634, trim)
  b(-3.01, 0.679, -0.09, 0.671, 0.062, 0.665, oak, 'wood')
  plant(plantTable.nest(0, 0.71, 0), 1.54)
  plant(nest(3.04, 0, 4.49), 1.631)
  const entry = nest(-2.02, 0, 4.64, PI)
  drawers(entry, 2.23, 0.924, 0.636, 3)
  plant(entry.nest(0.782, 0.924, 0), 0.66)
  b(-2.02, 2.015, 4.958, 1.718, 0.859, 0.071, trim, 'wood')
  b(-2.02, 2.015, 4.913, 1.613, 0.757, 0.023, ivory, 'paper')
  entry.sign('家和万事兴', 0, 2.004, -0.257, 1.514, 0.526, '#32251f', 'transparent')
  entry.sign('如\n意', 0.652, 1.819, -0.256, 0.053, 0.102, '#ece1c3', '#a72b1d')
  const bench = nest(1.56, 0, 4.72, PI)
  bench.stool(0, 0, 0, 1.304, 0.446, 0.448, cherry)
  bench.soft(0, 0.464, 0, 1.312, 0.056, 0.462, 0.019, oak, 'wood')
  bench.b(0, 1.882, -0.247, 1.289, 0.116, 0.052, cherry, 'wood')
  for (let i = -2; i <= 2; i++)
    r([1.56 + i * 0.242, 1.864, 4.946], [1.56 + i * 0.242, 1.924, 4.824], 0.013, brass, 'polish')
  bedroom(g, kit)
}
