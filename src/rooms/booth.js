import * as T from 'three'
import { files, rainWindow, sheet } from './workshop.js'
import {
  brass,
  black,
  iron,
  nickel,
  walnut,
  oak,
  sage,
  cream,
  red,
  sides,
  shell,
  border,
  cloakroom,
  table,
  flatPrint,
  mug,
  pendant,
} from './playhouse-kit.js'

const { PI } = Math
const heads = [-1.62, 1.62]
export const layout = {
  bounds: [-4.7, -5, 4.7, 4.5],
  spawn: [0, 3.25, 0, -0.022],
  blocks: [
    ...heads.map((x) => [x, -2.62, 1.02, 2.17, 2.64]),
    [-4.23, -1.28, 0.94, 2.93, 0.94],
    [-4.23, 1.72, 0.94, 2.36, 2.44],
    [4.19, 0.08, 1.02, 3.3, 1.09],
    [4.39, -2.84, 0.62, 1.61, 2.07],
    [3.48, -4.53, 1.76, 0.94, 2.25],
    [-3.54, -4.53, 1.83, 0.94, 2.36],
    [-1.22, 1.14, 1.37, 0.84, 1.12],
    [2.25, 2.25, 0.73, 0.77, 0.94],
    [-2.96, 4.08, 2.29, 0.84, 0.86],
    [3, 4.08, 1.97, 0.84, 0.86],
    [0, -4.864, 4.72, 0.272, 2.36],
    [0, 4.375, 2.12, 0.25, 2.62],
  ],
  spots: {
    exit: [0, 1.32, 4.34, PI],
    desk: [-3.99, 0.94, -1.16, PI / 2],
    splicer: [3.92, 1.06, 0.08, -PI / 2],
    projector: [-1.24, 1.45, -2.56, PI / 2],
    locker: [3.48, 1.32, -4.03, 0],
    hide: [-3.54, 1.32, -4.03, 0],
    loot1: [-2.83, 0.84, 3.96, PI],
    loot2: [2.8, 0.84, 3.96, PI],
  },
  lights: [
    [-0.7, 2.7, -2.06, 0xffdb9a, 1.87, 5.35],
    [0, 1.83, -4.51, 0x73c2fd, 2.55, 6.4],
    [-3.61, 1.65, -1.16, 0xffae5e, 1.62, 4.2],
    [3.51, 1.66, 0.13, 0xb7ffdd, 1.19, 4.42],
    [3.92, 1.85, -3.55, 0xff5834, 1.57, 4.63],
    [-0.46, 2.62, 3.34, 0x92c9ff, 2.05, 6.88],
  ],
}

const { sin, cos } = Math
const enamel = 0x48796f,
  film = 0x30231b,
  chrome = 0xc7c6b5,
  height = 3.52
const angle = 0.485
const projectorYaw = PI / 2 - angle
const gateHeight = 1.507
export const reelAxis = [cos(angle), 0, sin(angle)]
export const beamPath = [
  [heads[0] + sin(angle) * 1.004, gateHeight, -2.62 - cos(angle) * 1.004],
  [heads[0] + Math.tan(angle) * 2.354, gateHeight, -4.974],
]

function architecture(g) {
  const { b, r, nest, wire, sign } = g
  for (const s of sides) {
    const x = 1.62 * s
    for (const side of sides) {
      b(x + 0.709 * side, 0.002, -2.616, 0.047, 0.002, 2.751, 0xb98936, 'paint')
      b(x, 0.002, -2.616 + 1.354 * side, 1.46, 0.002, 0.047, 0xb98936, 'paint')
      r([1.288 * s, 3.069, 0.972 * side], [1.288 * s, 3.519, 0.972 * side], 0.025, iron, 'steel')
    }
    b(1.286 * s, 3.294, -0.251, 0.243, 0.469, 9.49, 0x997c5c, 'wood')
    r([1.288 * s, 3.025, -4.984], [1.288 * s, 3.025, 4.5], 0.057, iron, 'steel')
    for (let i = -2; i <= 2; i++) {
      const z = i * 1.864 - 0.249
      r([1.288 * s, 3.025, z - 0.059], [1.288 * s, 3.025, z + 0.059], 0.071, nickel, 'steel')
      b(0, 3.432, z, 9.396, 0.176, 0.136, oak, 'wood')
    }
    wire(
      [
        [x, 1.616, -2.213],
        [x, 2.733, -2.448],
        [1.295 * s, 3.025, -2.578],
      ],
      0.068,
      iron,
      'steel',
    )
    for (let i = 0; i < 4; i++) {
      const z = -3.677 + i * 0.47
      wire(
        [
          [1.31 * s, 3.046, z],
          [2.363 * s, 2.69 + i * 0.064, z + 0.42],
          [3.743 * s, 2.87, z + 0.217],
          [4.615 * s, 3.18, z],
        ],
        0.013,
        black,
      )
    }
    // Projection and observation ports. The two cones converge toward
    // the auditorium's centreline through the inner pair of openings.
    for (const [cx, w] of [
      [0.388, 0.603],
      [1.74, 0.823],
    ]) {
      const p = nest(s * cx, gateHeight, -4.952)
      p.b(0, 0, 0, w + 0.111, 0.654, 0.113, black, 'steel')
      p.b(0, 0, 0.064, w, 0.576, 0.034, 0x93b0b4, 'glass')
      p.b(0, 0, 0.086, w - 0.114, 0.438, 0.021, 0x294957, 'light')
      p.b(0, 0, 0.099, w - 0.199, 0.322, 0.013, 0x172534, 'light')
      p.sign('放映孔远景', 0, 0, 0.111, w - 0.205, 0.311)
      border(p, 0, 0, 0.114, w, 0.557, 0.029, nickel, 'steel')
      p.b(0, -0.369, 0.097, w + 0.147, 0.064, 0.317, iron, 'steel')
      for (const a of sides) {
        p.b(a * (w / 2 + 0.021), 0.232, 0.143, 0.057, 0.949, 0.063, iron, 'steel')
        p.b(a * w * 0.357, 0.661, 0.157, 0.042, 0.424, 0.053, brass, 'steel')
      }
      p.b(0, 0.607, 0.048, w, 0.491, 0.117, sage, 'steel')
      p.b(0, 0.384, 0.144, 0.191, 0.052, 0.059, iron, 'steel')
      p.sign(cx < 1 ? '放 映' : '观 察', 0, 0.639, 0.118, 0.296, 0.128, '#e0dbad', '#343733')
    }
    // A soundproof quilt either side of the port shutters.
    b(3.441 * s, 2.729, -4.87, 1.873, 0.804, 0.181, 0x474f43, 'linen')
    for (let j = -3; j <= 3; j++) b(3.441 * s + j * 0.233, 2.729, -4.768, 0.014, 0.801, 0.017, black)
    rainWindow(nest(2.604 * s, 0, 4.496, PI), 1.849, 1.372, 2.75, s < 0)
  }
  b(0, 2.677, -4.912, 3.572, 0.348, 0.144, walnut, 'wood')
  sign('严 禁 烟 火     片 不 离 人', 0, 2.674, -4.83, 3.429, 0.29, '#ffe4b2', '#8f231b')
  pendant(nest(0, 2.794, -2.052), height - 2.794, 0xffcd72)
  pendant(nest(0.121, 2.831, 2.907), height - 2.831, 0xafccda)
  for (const [x, z] of [
    [-1.32, -1.497],
    [1.227, -1.51],
  ]) {
    wire(
      [
        [x, 0.471, z - 0.426],
        [x, 0.042, z],
        [x * 1.387, 0.018, z + 0.309],
        [x * 2, 0.018, z - 0.521],
        [x * 2.297, 0.026, z - 0.133],
        [x * 2.917, 0.109, z - 0.622],
      ],
      0.018,
      black,
    )
  }
}

// Pressed-steel reels. Open holes, a film core and two thin flanges rather
// than black holes painted onto a disc. Only the two running reels turn.
function reel(g, radius, loaded, shade) {
  const { r, a, b } = g
  const rim = new T.RingGeometry(radius * 0.857, radius, 40)
  for (const s of sides) {
    const z = s * 0.034
    a(rim, [0, 0, z], shade, 'steel', 0.39, [s > 0 ? 0 : PI, 0, 0])
    for (let j = 0; j < 6; j++) {
      const t = (j * PI) / 3
      b(
        0.554 * radius * sin(t),
        0.554 * radius * cos(t),
        z,
        radius * 0.185,
        radius * 0.627,
        0.01,
        shade,
        'steel',
        [0, 0, -t],
      )
    }
    r([0, 0, z], [0, 0, z + s * 0.006], radius * 0.309, shade, 'steel', radius * 0.282, 0.5, 18)
  }
  if (loaded) r([0, 0, -0.028], [0, 0, 0.028], loaded * radius, film, 'paint', loaded * radius, 0.51, 32)
  r([0, 0, -0.066], [0, 0, 0.073], 0.043, black, 'steel')
  r([0, 0, 0.069], [0, 0, 0.093], 0.032, brass, 'polish', 0.023)
  b(0.009, 0, 0.099, 0.049, 0.012, 0.014, nickel, 'steel', [0, 0, -0.42])
  // Outer lip gives a highlight even from the doorway.
  a(new T.CylinderGeometry(radius, radius, 0.011, 40, 1, true), [0, 0, 0.032], shade, 'polish', 0.62, [
    PI / 2,
    0,
    0,
  ])
  a(new T.CylinderGeometry(radius, radius, 0.011, 40, 1, true), [0, 0, -0.032], shade, 'polish', 0.62, [
    PI / 2,
    0,
    0,
  ])
}

function can(g, radius, shade, tag = false) {
  const { turn, b, sign, a } = g
  // Thin stamped tin. One lathed body and an uncapped seam avoid rendering
  // a pair of hidden discs at every seam in a stack of sixty film cans.
  turn(
    0,
    0,
    0,
    [
      [0, 0.001],
      [radius, 0.001],
      [radius, 0.062],
      [radius * 0.97, 0.072],
      [0, 0.072],
    ],
    shade,
    'steel',
    0.54,
    16,
  )
  a(new T.CylinderGeometry(radius + 0.004, radius + 0.004, 0.014, 16, 1, true), [0, 0.049, 0], iron, 'steel')
  if (tag) {
    b(0, 0.034, radius - 0.009, 0.113, 0.048, 0.024, cream, 'paper')
    sign('片 库', 0, 0.034, radius + 0.005, 0.107, 0.042, '#3c2a13', '#e6c28d')
  }
}

function pedestal(g) {
  const { b, soft, r, wire, turn } = g
  soft(0, 0.067, 0, 1.049, 0.124, 0.659, 0.021, iron, 'steel')
  b(0, 0.163, 0, 0.958, 0.178, 0.541, 0x383d36, 'steel')
  turn(
    0,
    0.193,
    0,
    [
      [0.363, 0],
      [0.364, 0.041],
      [0.274, 0.091],
      [0.213, 0.153],
      [0.157, 0.622],
      [0.194, 0.733],
      [0.231, 0.76],
      [0.232, 0.811],
    ],
    enamel,
    'steel',
    0.45,
    14,
  )
  b(0, 1.027, 0, 1.314, 0.117, 0.511, iron, 'steel')
  b(0, 1.078, 0, 1.233, 0.038, 0.478, brass, 'polish')
  for (const s of sides) {
    b(0.463 * s, 0.99, 0, 0.279, 0.049, 0.437, enamel, 'steel')
    r([s * 0.478, 0.11, 0], [s * 0.169, 0.827, 0], 0.041, iron, 'steel', 0.023)
    for (const t of sides) r([0.466 * s, 0, 0.288 * t], [0.466 * s, 0.166, 0.288 * t], 0.032, brass, 'polish')
    wire(
      [
        [0.433 * s, 1.044, 0.184],
        [0.303 * s, 0.876, 0.177],
        [0.312 * s, 0.416, 0.175],
        [0.238 * s, 0.313, 0.167],
      ],
      0.017,
      black,
    )
  }
  r([0, 0.568, 0.076], [0, 0.568, 0.272], 0.138, iron, 'steel', 0.104, 0.41, 16)
  g.ring(0, 0.568, 0.284, 0.181, 0.016, black, 'polish')
  for (let j = 0; j < 3; j++) {
    const a = (j * PI * 2) / 3
    r([0, 0.568, 0.282], [0.175 * sin(a), 0.568 + 0.175 * cos(a), 0.285], 0.013, iron, 'steel')
  }
  r([-0.148, 0.471, 0.282], [-0.148, 0.471, 0.377], 0.021, walnut, 'wood')
}

function projector(g, primary) {
  const { r, b, soft, part, nest, sign, wire } = g
  const d = primary ? 1 : -1
  pedestal(g)
  soft(-0.318 * d, 1.451, -0.033, 0.691, 0.679, 0.522, 0.057, enamel, 'steel')
  soft(0.225 * d, 1.463, 0.021, 0.481, 0.742, 0.592, 0.027, 0x345c52, 'steel')
  b(-0.311 * d, 1.437, 0.238, 0.531, 0.499, 0.038, iron, 'steel')
  border(g, -0.311 * d, 1.437, 0.267, 0.551, 0.522, 0.019, nickel, 'steel')
  for (let i = 0; i < 8; i++)
    b(-0.316 * d, 1.387 + i * 0.034, 0.273, 0.418, 0.021, 0.048, sage, 'steel', [0.162, 0, 0])
  sign(primary ? '南 纺  ·  01' : '南 纺  ·  02', -0.311 * d, 1.276, 0.263, 0.369, 0.107, '#e7dbbc', '#343130')
  // Brass focus barrel, lens hood, iris and split focus collar.
  const lens = (a, e, r1, r2, c, k = 'steel') =>
    r([d * a, gateHeight, 0], [d * e, gateHeight, 0], r1, c, k, r2, 0.614, 20)
  lens(0.415, 0.526, 0.155, 0.145, black)
  lens(0.526, 0.834, 0.121, 0.115, brass, 'polish')
  for (let i = 0; i < 5; i++) lens(0.603 + 0.026 * i, 0.616 + 0.026 * i, 0.137, 0.137, iron)
  lens(0.783, 0.811, 0.139, 0.139, chrome)
  lens(0.812, 0.916, 0.14, 0.176, black)
  lens(0.915, 0.952, 0.176, 0.176, iron)
  lens(0.951, 0.957, 0.157, 0.157, brass, 'polish')
  lens(0.957, 0.963, 0.146, 0.134, black)
  lens(0.963, 0.968, 0.117, 0.108, 0x505964, 'glass')
  if (primary) part('arc', () => lens(0.969, 0.974, 0.103, 0.101, 0xffffe0, 'light'))
  r([0.581 * d, 1.076, 0], [0.581 * d, 1.368, 0], 0.043, iron, 'steel')
  r([0.581 * d, 1.245, 0], [0.581 * d, 1.245, 0.136], 0.036, iron, 'steel')
  r([0.581 * d, 1.245, 0.132], [0.581 * d, 1.245, 0.163], 0.062, brass, 'polish')
  // Two rollers beside the sprocket gate, bypass loop beneath the aperture.
  for (const [x, h] of [
    [0.081, 1.748],
    [0.354, 1.701],
    [0.067, 1.271],
    [0.361, 1.195],
  ]) {
    r([x * d, h, 0.305], [x * d, h, 0.393], 0.063, iron, 'steel', 0.067, 0.63, 13)
    r([x * d, h, 0.392], [x * d, h, 0.403], 0.058, nickel, 'polish')
    r([x * d, h, 0.402], [x * d, h, 0.41], 0.014, black, 'steel')
  }
  b(0.221 * d, 1.458, 0.346, 0.081, 0.418, 0.088, brass, 'steel')
  for (let i = 0; i < 11; i++) b(0.285 * d, 1.326 + i * 0.025, 0.331, 0.023, 0.017, 0.027, black)
  b(0.225 * d, 1.478, 0.403, 0.174, 0.088, 0.047, black, 'polish')
  part(primary && 'start', () =>
    r([0.162 * d, 1.478, 0.426], [0.162 * d, 1.478, 0.443], 0.027, 0xda361e, 'light'),
  )
  r([0.267 * d, 1.478, 0.426], [0.267 * d, 1.478, 0.443], 0.025, brass, 'polish')
  for (const s of sides) {
    const x = (s * 0.411 - 0.044) * d
    const y = 2.166 + 0.042 * s
    r([0.02 * d, 1.702, 0.157], [x, y, 0.122], 0.047, iron, 'steel')
    r([x, y, 0.109], [x, y, 0.375], 0.041, brass, 'polish')
    if (primary || s === 1)
      part(
        primary && 'reel' + s,
        () => reel(nest(x, y, 0.358), 0.379, primary ? (s === 1 ? 0.32 : 0.844) : 0, nickel),
        [x, y, 0.358],
      )
    else {
      // The backup head has lost its supply reel and its belt.
      wire(
        [
          [x, y, 0.239],
          [x - 0.188, 1.986, 0.288],
          [x - 0.081, 1.778, 0.246],
          [x + 0.018, 1.512, 0.304],
        ],
        0.008,
        black,
      )
      b(x, 1.883, 0.337, 0.334, 0.187, 0.019, 0xb9ab7c, 'paper', [0, 0, 0.187])
      sign('报 废', x, 1.883, 0.354, 0.312, 0.175, '#951c13', '#c7ae81', 0.187)
    }
  }
  if (primary) {
    part('thread', () => {
      // Strip runs on edge through the actual rollers, including the slack loop.
      const path = [
        [-0.735, 1.984],
        [-0.595, 1.841],
        [0.04, 1.811],
        [0.144, 1.748],
        [0.161, 1.532],
        [0.117, 1.314],
        [0.063, 1.21],
        [0.125, 1.128],
        [0.302, 1.114],
        [0.42, 1.171],
        [0.375, 1.423],
        [0.427, 1.711],
        [0.484, 2.177],
      ]
      const curve = new T.CatmullRomCurve3(path.map(([x, y]) => new T.Vector3(x, y, 0.361)))
      g.a(
        sheet(55, 1, (u, v) =>
          curve
            .getPoint(u)
            .setZ(0.348 + 0.032 * v)
            .toArray(),
        ),
        [0, 0, 0],
        film,
        'linen',
      )
    })
  }
  // Cooling fan, knurled controls and waxed signal cable at the lamp end.
  r([-0.664 * d, 1.458, -0.019], [-0.725 * d, 1.458, -0.019], 0.208, black, 'steel', 0.195, 0.51, 20)
  for (let j = -4; j <= 4; j++) {
    const h = Math.sqrt(0.188 ** 2 - (j * 0.038) ** 2)
    b(-0.733 * d, 1.458 + 0.038 * j, -0.019, 0.022, 0.012, 2 * h, nickel, 'steel')
  }
  for (const s of sides) {
    r([-0.676 * d, 1.229, 0.099 * s], [-0.711 * d, 1.229, 0.099 * s], 0.029, brass, 'steel')
    wire(
      [
        [-0.712 * d, 1.229, 0.099 * s],
        [-0.841 * d, 1.06, 0.112 * s],
        [-0.603 * d, 0.801, 0.126 * s],
        [-0.119 * d, 0.674, 0.113 * s],
      ],
      0.014,
      black,
    )
  }
  b(-0.106 * d, 1.851, -0.097, 0.7, 0.082, 0.117, iron, 'steel')
}

function filmShelf(g) {
  const { b, sign, nest } = g
  b(0, 1.206, -0.338, 2.248, 2.412, 0.104, 0x674632, 'wood')
  for (const x of [-1.092, -0.364, 0.364, 1.092]) b(x, 1.214, 0, 0.054, 2.428, 0.816, walnut, 'wood')
  for (let j = 0; j < 5; j++) {
    const y = 0.085 + j * 0.577
    b(0, y, 0, 2.299, 0.052, 0.854, oak, 'wood')
    b(0, y, 0.433, 2.263, 0.028, 0.012, brass, 'steel')
    if (j === 4) continue
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.727
      const count = 2 + ((j * 7 + i * 4 + 5) % 5)
      if (i === -1 && j === 2) files(nest(x, y + 0.027, 0.023), 0.551, 0.652, 5)
      else
        for (let k = 0; k < count; k++) {
          const shade = [enamel, iron, nickel, oak][(j + 2 * i + k + 2) % 4]
          can(
            nest(
              x + 0.026 * cos(k * 3.1),
              y + 0.026 + 0.073 * k,
              0.047 + 0.026 * sin(k * 4.21),
              0.097 * cos(j + k),
            ),
            0.279,
            shade,
            k === 0,
          )
        }
    }
  }
  b(0, 2.532, 0.38, 1.091, 0.226, 0.082, 0x4e3023, 'wood')
  sign('待 退 片', 0, 2.534, 0.427, 0.992, 0.186, '#ecce97', '#6e2518')
}

function soundRack(g) {
  const { b, r, nest, sign, wire } = g
  b(0, 1.004, 0, 1.436, 2.008, 0.533, 0x464840, 'steel')
  for (let i = 0; i < 3; i++) {
    const y = 0.443 + i * 0.568
    b(0, y, 0.267, 1.324, 0.538, 0.067, iron, 'steel')
    for (let j = 0; j < 12; j++) b(-0.364, y + (j - 5.5) * 0.031, 0.306, 0.487, 0.018, 0.031, black)
    for (let j = 0; j < 5; j++) {
      const x = 0.092 + 0.113 * j
      r([x, y - 0.102, 0.297], [x, y - 0.102, 0.351], 0.043, j % 2 ? black : nickel, 'steel')
      r(
        [x, y + 0.031, 0.299],
        [x, y + 0.031, 0.326],
        0.016,
        j === i ? 0xff7a32 : 0x882a1c,
        j === i ? 'light' : 'polish',
      )
    }
    for (const x of [0.188, 0.454]) {
      b(x, y + 0.146, 0.322, 0.225, 0.131, 0.033, cream, 'paint')
      b(x, y + 0.147, 0.341, 0.005, 0.094, 0.009, red, 'paint', [0, 0, 0.18 + sin(i + x) * 0.931])
    }
  }
  sign('扩 音 机', 0, 1.939, 0.273, 0.545, 0.104, '#e9d2a9', '#482719')
  for (let j = 0; j < 4; j++)
    wire(
      [
        [-0.672, 1.188, 0.172],
        [-0.836, 1.281, 0.334],
        [-0.642, 0.073, 0.288],
        [-0.096, 0.022, 0.316],
        [0.498, 0.052, 0.269],
        [0.747, 1.622 + j * 0.098, 0.116],
      ],
      0.012,
      black,
    )
  const dial = nest(0.58, 2.144, -0.048)
  dial.b(0, 0, 0, 0.147, 0.376, 0.126, iron, 'steel')
  dial.r([0, 0.172, 0], [0, 0.237, 0], 0.078, 0xff753a, 'light')
}

function evidenceLocker(g) {
  const { b, r, sign, nest, part } = g
  b(0, 1.109, -0.37, 1.692, 2.218, 0.087, sage, 'steel')
  for (const s of sides) b(0.818 * s, 1.109, 0, 0.068, 2.218, 0.832, enamel, 'steel')
  for (const y of [0.082, 0.644, 1.018, 1.791, 2.171]) b(0, y, 0, 1.657, 0.068, 0.793, nickel, 'steel')
  for (let i = 0; i < 3; i++) can(nest(0.34, 0.678 + 0.076 * i, 0.017), 0.285, iron)
  for (const s of sides) {
    files(nest(s * 0.336, 1.828, 0.026), 0.489, 0.432, s === -1 ? 4 : 6)
    b(0.633 * s, 1.25, 0, 0.186, 0.372, 0.476, walnut, 'wood')
  }
  // Film sound and picture were filed separately.
  const sound = nest(-0.136, 1.35, 0.207)
  sound.r([0, 0, -0.11], [0, 0, 0.005], 0.304, iron, 'steel', 0.307, 0.48, 26)
  reel(sound, 0.293, 0.78, nickel)
  sign('渡口来信\n原声带', 0.281, 1.385, 0.223, 0.331, 0.263, '#8d291c', '#d9c58f', -0.092)
  for (const s of sides) {
    b(0.668 * s, 1.124, 0.391, 0.334, 2.126, 0.065, enamel, 'steel')
    for (let j = 0; j < 7; j++) b(s * 0.665, 0.314 + j * 0.058, 0.433, 0.243, 0.021, 0.027, iron, 'steel')
    for (const y of [0.161, 1.958]) b(0.693 * s, y, 0.43, 0.065, 0.119, 0.03, nickel, 'steel')
    part('shutter' + s, () => {
      b(0.252 * s, 1.123, 0.432, 0.493, 2.106, 0.065, sage, 'steel')
      border(g, 0.252 * s, 1.138, 0.472, 0.416, 1.994, 0.012, iron, 'steel')
      for (let i = 0; i < 5; i++) b(0.252 * s, 1.938 + i * 0.042, 0.487, 0.29, 0.018, 0.031, iron, 'steel')
      b(s * 0.286, 1.294, 0.488, 0.047, 0.302, 0.047, brass, 'polish')
      b(s * 0.286, 1.287, 0.516, 0.027, 0.199, 0.026, black)
      if (s === -1) {
        b(0, 1.332, 0.496, 0.433, 0.322, 0.083, 0x735139, 'steel')
        for (let j = 0; j < 15; j++) {
          const x = ((j % 5) - 2) * 0.078,
            y = 1.33 + 0.084 * (Math.floor(j / 5) - 1)
          r([x, y, 0.537], [x, y, 0.549], 0.027, brass, 'polish', 0.024, 0.51, 7)
          r([x, y, 0.549], [x, y, 0.558], 0.016, black, 'paint', 0.016, 0.11, 7)
        }
        sign('双 票 打 孔 锁', 0, 1.603, 0.489, 0.457, 0.132, '#f4d69d', '#69291b')
      }
    })
  }
  b(0, 2.301, 0.35, 0.831, 0.204, 0.127, walnut, 'wood')
  sign('声 带 柜', 0, 2.309, 0.419, 0.739, 0.182, '#d9c69a', '#8f3121')
}

// A perforated leader with a pale soundtrack on one edge. Keep the same
// width, sprocket spacing and optical stripe on the desk and the splicer.
function leader(g, len) {
  const { a, b } = g
  b(0, 0.001, 0, len, 0.002, 0.079, film, 'polish')
  b(0, 0.003, 0.024, len, 0.001, 0.006, cream, 'paper')
  const n = Math.floor(len / 0.018)
  const sprocket = new T.PlaneGeometry(0.008, 0.006)
  for (let j = 0; j < n; j++)
    for (const s of sides)
      a(sprocket, [(j - (n - 1) * 0.5) * 0.018, 0.003, 0.034 * s], nickel, 'paper', 0, [-PI / 2, 0, 0])
  for (let i = 0; i < Math.floor(len / 0.052); i++)
    b(0.028 + i * 0.052 - len * 0.5, 0.003, -0.002, 0.047, 0.002, 0.044, 0x5e4331, 'glass')
}

function editor(kit, g) {
  const { b, soft, r, wire, sign, part, nest } = g
  table(g, 3.219, 0.906, 0.941)
  b(0, 0.914, 0.014, 2.529, 0.014, 0.758, 0x3e523f, 'paint')
  b(0, 1.589, -0.438, 1.528, 0.931, 0.067, walnut, 'wood')
  b(0, 1.589, -0.391, 1.412, 0.821, 0.044, 0x425649, 'paint')
  sign('接 片 台', 0, 1.859, 0.034, 1.034, 0.126, '#ffe7af', '#6c281a')
  sign('白 色 声 轨 向 下', 0, 1.358, -0.344, 0.97, 0.118, '#d6c98f', '#3c4237')
  for (const s of sides) {
    b(0.712 * s, 1.385, -0.354, 0.072, 0.966, 0.072, iron, 'steel')
    b(0.712 * s, 1.857, -0.213, 0.067, 0.068, 0.328, iron, 'steel')
  }
  b(0, 1.883, -0.071, 1.577, 0.152, 0.193, 0x7b8d7d, 'steel')
  r([-0.735, 1.804, -0.063], [0.735, 1.804, -0.063], 0.026, 0xd7ffdf, 'light')
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.432
    sign(['壹   伞', '贰   门', '叁   手'][i], x, 1.647, -0.345, 0.356, 0.123, '#e8d9bc', '#2f3429')
    b(x, 1.46, -0.348, 0.294, 0.191, 0.017, iron, 'steel')
    b(x, 1.46, -0.333, 0.268, 0.161, 0.017, 0x968d6f, 'paper')
    sign(['帧 · 伞', '帧 · 门', '帧 · 手'][i], x, 1.46, -0.32, 0.256, 0.155)
  }
  // A hinged guillotine over a backlit inspection window.
  soft(0, 0.989, 0.087, 1.059, 0.113, 0.559, 0.022, sage, 'steel')
  b(0, 1.049, 0.099, 0.651, 0.026, 0.448, black, 'steel')
  b(0, 1.068, 0.092, 0.573, 0.017, 0.267, 0xffebbe, 'light')
  for (const s of sides) {
    b(s * 0.412, 1.049, 0.111, 0.106, 0.039, 0.432, brass, 'steel')
    r([s * 0.414, 1.056, 0.261], [s * 0.414, 1.137, 0.261], 0.037, black, 'polish')
    r([s * 0.418, 1.056, -0.024], [s * 0.418, 1.128, -0.024], 0.032, iron, 'steel')
    b(s * 0.225, 1.082, -0.083, 0.113, 0.063, 0.113, 0x40617a, 'steel')
  }
  part(
    'splice',
    () => {
      b(0, 1.089, 0.118, 0.063, 0.052, 0.501, iron, 'steel')
      b(0.024, 1.073, 0.087, 0.011, 0.051, 0.316, nickel, 'polish')
      r([0, 1.098, 0.275], [0, 1.098, 0.496], 0.042, red, 'polish')
    },
    [0, 1.101, -0.093],
  )
  leader(nest(-0.017, 1.077, 0.123), 0.903)
  for (const s of sides) {
    const x = s * 0.881
    const k = nest(x, 0.921, 0.034)
    k.b(0, 0.041, 0, 0.493, 0.082, 0.443, iron, 'steel')
    can(k.nest(0, 0.083, 0), 0.279, sage, true)
    k.r([0, 0.138, 0], [0, 0.184, 0], 0.242, film, 'polish', 0.239, 0.558, 28)
    for (let i = 0; i < 6; i++) {
      const t = (i * PI) / 3
      k.b(0.161 * sin(t), 0.19, 0.161 * cos(t), 0.041, 0.011, 0.187, nickel, 'steel', [0, t, 0])
    }
    k.ring(0, 0.193, 0, 0.251, 0.011, nickel, 'polish', true, 24)
    k.r([0, 0.178, 0], [0, 0.217, 0], 0.088, nickel, 'steel')
    k.r([0, 0.219, 0], [0, 0.248, 0], 0.033, black, 'steel')
    wire(
      [
        [x, 0.94, 0.122],
        [x, 0.988, 0.254],
        [x * 0.847, 1.015, 0.296],
        [s * 0.459, 1.041, 0.113],
      ],
      0.008,
      black,
    )
    r([1.39 * s, 0.906, -0.094], [1.39 * s, 1.117, -0.094], 0.073, 0x987b3b, 'polish')
    r([1.39 * s, 1.11, -0.094], [1.39 * s, 1.169, -0.094], 0.044, black, 'polish')
    sign(s < 0 ? '清洗剂' : '胶 水', 1.39 * s, 1.037, -0.018, 0.129, 0.061, '#402e21', '#d9cea6')
  }
  flatPrint(kit, nest(1.359, 0.911, 0.19, -0.036), '领 料 单', 0.231, 0.18)
}

function repair(kit, g) {
  const { b, r, wire, sign, soft, nest } = g
  table(g, 2.853, 0.924, 0.904)
  b(0, 1.646, -0.432, 2.678, 1.219, 0.067, 0x5a6c5b, 'steel')
  b(0, 1.069, -0.35, 2.747, 0.086, 0.152, walnut, 'wood')
  b(0, 2.242, -0.35, 2.752, 0.087, 0.183, walnut, 'wood')
  // Silhouette of every tool, with one wrench missing.
  for (let j = 0; j < 5; j++) {
    const x = 0.312 + j * 0.19,
      h = 0.366 + j * 0.028
    r([x, 1.967, -0.412], [x, 1.967, -0.304], 0.013, brass, 'steel')
    const c = j === 2 ? black : nickel
    const z = j === 2 ? -0.394 : -0.334
    g.ring(x, 1.929, z, 0.047, 0.013, c, 'steel', false, 11)
    b(x, 1.906 - h / 2, z, 0.036, h, 0.011, c, 'steel')
    for (const s of sides) b(x + 0.034 * s, 1.906 - h, z, 0.024, 0.108, 0.012, c, 'steel', [0, 0, 0.467 * s])
  }
  sign('放 映 员 值 班 守 则', -0.551, 2.064, -0.389, 1.239, 0.181, '#f3d3ac', '#86251c')
  for (let j = 0; j < 3; j++) {
    const x = -0.976 + j * 0.406
    b(x, 1.623, -0.378, 0.376, 0.541, 0.017, cream, 'paper', [0, 0, 0.032 * (j - 1)])
    for (let i = 0; i < 14; i++)
      b(x, 1.818 - 0.031 * i, -0.366, 0.233 + 0.054 * cos(j + i * 3.18), 0.007, 0.002, 0x553b19)
    r([x, 1.868, -0.374], [x, 1.868, -0.356], 0.013, red, 'paint')
  }
  const y = 0.924
  files(nest(-1.022, y, -0.079, 0.081), 0.449, 0.424, 5)
  mug(nest(0.882, y, 0.163, -0.346))
  b(0.117, y + 0.008, 0.067, 0.784, 0.016, 0.551, walnut, 'wood', [0, 0.106, 0])
  b(0.117, y + 0.023, 0.067, 0.756, 0.024, 0.529, cream, 'paper', [0, 0.106, 0])
  flatPrint(kit, nest(0.117, y + 0.036, 0.067, 0.106), '修片簿内页', 0.737, 0.517)
  leader(nest(0.197, y + 0.038, 0.164, 0.391), 0.468)
  r([0.447, y + 0.047, 0.245], [0.4, y + 0.047, -0.146], 0.009, 0x392a21, 'polish')
  r([0.403, y + 0.047, -0.127], [0.396, y + 0.047, -0.183], 0.011, brass, 'steel', 0.002)
  g.ring(-0.417, y + 0.023, 0.199, 0.076, 0.01, black, 'polish', true)
  r([-0.483, y + 0.024, 0.181], [-0.703, y + 0.024, 0.122], 0.019, walnut, 'wood')
  r([-0.417, y + 0.018, 0.199], [-0.417, y + 0.023, 0.199], 0.071, 0xa3a7af, 'glass')
  // Adjustable desk lamp and spring.
  const lamp = nest(-0.477, y, -0.202)
  lamp.r([0, 0, 0], [0, 0.045, 0], 0.138, enamel, 'steel', 0.118)
  for (const s of sides) lamp.r([0, 0.034, 0.031 * s], [-0.057, 0.432, 0.031 * s], 0.012, iron, 'steel')
  lamp.r([-0.057, 0.429, 0], [0.283, 0.703, 0.16], 0.014, nickel, 'steel')
  lamp.r([-0.057, 0.429, -0.065], [-0.057, 0.429, 0.065], 0.036, brass, 'steel')
  lamp.r([0.283, 0.749, 0.168], [0.338, 0.577, 0.194], 0.072, enamel, 'steel', 0.182, 0.625, 16)
  lamp.r([0.32, 0.643, 0.185], [0.341, 0.572, 0.195], 0.067, 0xffb750, 'light', 0.165, 0.485, 16)
  wire(
    [
      [-0.513, y, -0.166],
      [-0.742, 0.862, -0.214],
      [-1.15, 0.197, -0.275],
      [-1.143, 0.047, -0.411],
    ],
    0.009,
    black,
  )
  // Blue iron tool case and the worn hammer beside it.
  soft(1.002, y + 0.114, -0.109, 0.528, 0.222, 0.315, 0.017, 0x40617a, 'steel')
  b(1.002, y + 0.177, -0.109, 0.541, 0.019, 0.328, iron, 'steel')
  for (const s of sides) b(1.004 + s * 0.166, y + 0.147, 0.062, 0.051, 0.095, 0.022, brass, 'steel')
  wire(
    [
      [0.913, y + 0.216, -0.116],
      [0.924, y + 0.273, -0.116],
      [1.085, y + 0.273, -0.116],
      [1.098, y + 0.216, -0.116],
    ],
    0.009,
    nickel,
    'steel',
  )
  r([1.234, y + 0.021, 0.289], [0.882, y + 0.021, 0.324], 0.016, oak, 'wood')
  b(1.219, y + 0.023, 0.282, 0.06, 0.046, 0.184, iron, 'steel')
}

function cart(g) {
  const { b, r, nest, wire } = g
  for (const s of sides)
    for (const t of sides) {
      const x = 0.539 * s,
        z = 0.307 * t
      r([x, 0.079, z - 0.028], [x, 0.079, z + 0.028], 0.078, black, 'polish')
      r([x, 0.095, z], [x, 0.829, z], 0.022, nickel, 'steel')
    }
  for (const y of [0.191, 0.715]) {
    b(0, y, 0, 1.273, 0.047, 0.761, iron, 'steel')
    for (const s of sides) b(0, y + 0.033, 0.367 * s, 1.252, 0.083, 0.023, sage, 'steel')
  }
  wire(
    [
      [-0.54, 0.724, 0.31],
      [-0.587, 0.944, 0.311],
      [-0.619, 1.027, 0],
      [-0.587, 0.944, -0.312],
      [-0.54, 0.724, -0.312],
    ],
    0.018,
    nickel,
    'steel',
  )
  for (let j = 0; j < 4; j++) can(nest(-0.281, 0.739 + j * 0.073, 0.012), 0.249, sage, j === 2)
  for (let j = 0; j < 4; j++) can(nest(0.327, 0.216 + j * 0.073, 0.016), 0.27, nickel)
  can(nest(0.273, 0.739, -0.081), 0.255, iron, true)
  g.sign('退 片', 0.064, 0.739, 0.386, 0.276, 0.074, '#f3d7a5', '#762918')
}

function stool(g) {
  const { soft, r, b } = g
  g.stool(0, 0, 0, 0.51, 0.458, 0.507, oak)
  soft(0, 0.453, 0, 0.541, 0.103, 0.542, 0.027, 0x6d3726, 'wood')
  b(0, 0.758, -0.2, 0.566, 0.198, 0.057, walnut, 'wood', [-0.071, 0, 0])
  for (const s of sides) r([s * 0.22, 0.493, -0.17], [s * 0.22, 0.831, -0.213], 0.031, oak, 'wood')
}

export function furnish(kit) {
  const g = shell(kit, layout, height)
  architecture(g)
  for (const [i, x] of heads.entries())
    projector(g.nest(x, 0, -2.62, i ? -projectorYaw : projectorYaw), i === 0)
  filmShelf(g.nest(-4.223, 0, 1.72, PI / 2))
  soundRack(g.nest(4.382, 0, -2.84, -PI / 2))
  cloakroom(g.nest(-3.54, 0, -4.53), 1.694, 0.842, '更 衣 柜')
  evidenceLocker(g.nest(3.48, 0, -4.56))
  editor(kit, g.nest(4.19, 0, 0.08, -PI / 2))
  repair(kit, g.nest(-4.227, 0, -1.28, PI / 2))
  cart(g.nest(-1.22, 0, 1.14, 0.041))
  stool(g.nest(2.25, 0, 2.25, -0.37))
  for (const s of sides) {
    const g1 = g.nest(3 * s, 0, 4.08, PI)
    table(g1, s === 1 ? 1.887 : 2.168, 0.84, 0.783)
    for (let j = 0; j < 3; j++)
      can(g1.nest(-0.55 * s, 0.84 + 0.074 * j, -0.059), 0.268, j === 2 ? sage : iron, true)
    files(g1.nest(0.649 * s, 0.84, -0.109, 0.13), 0.393, 0.276, 3)
  }
}
