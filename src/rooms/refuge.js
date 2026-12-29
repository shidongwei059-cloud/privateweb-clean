import { corner, fluorescent, sheet, radio } from './workshop.js'

const { PI, sin, cos } = Math
const beds = [
  [-2.21, 2.05, 0.045, '赵桂芬'],
  [2.22, 1.24, -0.056, '何素云'],
  [-1.93, -2.11, -0.088, '王兴发'],
  [2.23, -2.29, 0.05, '顾平'],
]

export const layout = {
  bounds: [-4, -5.5, 4, 5.5],
  spawn: [0.46, 4.36, 0.23, -0.1],
  blocks: [
    ...beds.map(([x, z]) => [x, z, 2.19, 1.16]),
    [-0.67, 2.86, 0.7, 0.57],
    [-1.43, 0.69, 0.82, 0.53],
    [1.36, -1.47, 0.67, 0.52],
    [0.5, -4.92, 0.85, 0.67],
    [-3.86, 0, 0.28, 11, 3.4],
    [3.86, 0, 0.28, 11, 3.4],
    [0, -5.4, 8, 0.2],
    [0, 5.4, 8, 0.2],
    [-1.58, -5.26, 2.57, 0.48],
    [0.46, 5.304, 1.82, 0.392],
    [-3.74, 0, 0.52, 0.56],
    [-2.75, 4.93, 1.58, 0.75, 2.11],
    [2.95, 4.92, 1.43, 0.76, 1.82],
    [-3.36, -4.45, 0.7, 1.3, 2.73],
    [3.4, -0.28, 0.66, 1.51, 1.99],
    [3.39, -4.64, 0.79, 1.19, 2.24],
  ],
  spots: {
    exit: [0.46, 1.18, 5.35, PI],
    bottle: [-0.67, 0.86, 2.86, -0.3],
    flower: [-1.43, 0.74, 0.69, -0.7],
    petal: [1.36, 1.04, -1.47, 0.52],
    window: [0.5, 1.49, -5.25, 0],
  },
  lights: [
    [-0.86, 1.36, 2.87, 0xffbd75, 0.96, 4.6],
    [0.16, 2.75, 1.16, 0x8ed4ec, 1.86, 7.12],
    [-2.77, 1.89, -0.05, 0x91c5d5, 1.54, 4.8],
    [1.36, 2.74, -1.93, 0xb5ddcc, 1.74, 5.44],
    [-1.58, 2.42, -4.99, 0xff4330, 1.43, 4],
    [0.5, 1.66, -5.09, 0xffbe73, 2.35, 4.3],
  ],
}

const sides = [-1, 1]
const metal = 0x515952,
  green = 0x426359,
  pale = 0xbdbda9,
  brass = 0xc8944c,
  red = 0x952a1c
const steel = 'steel',
  paint = 'paint'

// Build around a real opening. No wall, trim or decal crosses the 72 x 65 cm
// pass-through between the flooded ward and the warm dispensing room.
function windowWall(kit) {
  const { b, r, sign, nest } = corner(kit, 0.5, 0, -5.5)
  for (const [x, y, w, h] of [
    [-2.465, 1.7, 4.07, 3.4],
    [1.965, 1.7, 3.07, 3.4],
    [0, 0.56, 0.86, 1.12],
    [0, 2.645, 0.86, 1.51],
  ]) {
    b(x, y, -0.13, w, h, 0.26, 0xd7ceb0, 'wall')
    const bottom = y - h / 2
    if (bottom < 0.01) b(x, 0.55, 0.012, w, 1.1, 0.025, green, 'tile')
  }
  for (const s of sides) {
    b(0.395 * s, 1.505, -0.114, 0.07, 0.701, 0.364, 0x975b34, 'wood')
    b(0.445 * s, 1.513, 0.037, 0.065, 0.893, 0.067, 0x8b3b22, 'wood')
    b(0.39 * s, 1.498, 0.067, 0.024, 0.727, 0.019, brass, steel)
    for (const y of [1.205, 1.787]) r([0.442 * s, y, 0.068], [0.442 * s, y, 0.082], 0.018, brass, steel)
  }
  b(0, 1.15, -0.073, 1.026, 0.06, 0.59, 0xbb874b, 'wood')
  b(0, 1.86, -0.106, 0.87, 0.06, 0.34, 0x99603e, 'wood')
  b(0, 1.1, 0.09, 1.023, 0.057, 0.088, 0x583b21, 'wood')
  b(0, 1.148, 0.219, 1.041, 0.044, 0.014, 0xb28859, steel)
  b(0, 1.89, 0.071, 1.04, 0.063, 0.089, 0x683920, 'wood')
  b(0, 2.115, 0.029, 0.992, 0.249, 0.036, 0x445044, steel)
  sign('送 药 窗', 0, 2.115, 0.052, 0.94, 0.206, '#6c2013', '#f0d7a5')
  // Hinged shutter has been pulled completely off its catches.
  const flap = nest(0.438, 1.507, 0.09, PI - 0.19)
  flap.b(-0.38, 0, 0, 0.76, 0.7, 0.045, 0x784123, 'wood')
  for (const s of sides) {
    flap.b(-0.38, s * 0.303, -0.034, 0.76, 0.058, 0.03, 0x945433, 'wood')
    flap.b(-0.04, s * 0.237, -0.042, 0.18, 0.042, 0.013, metal, steel)
    r([0.44, 1.236 + s * 0.23 + 0.27, 0.081], [0.44, 1.32 + s * 0.23 + 0.27, 0.081], 0.021, metal, steel)
  }
  for (let i = 0; i < 4; i++) flap.b(-0.11 - 0.18 * i, 0, -0.025, 0.171, 0.562, 0.009, 0xb87a44, 'wood')
  flap.b(-0.39, 0, -0.047, 0.8, 0.079, 0.021, 0x935d30, 'wood', [0, 0, 0.64])
  // Timber crate, usable as a step even as the water rises. Top y=.67.
  const chest = nest(0, 0, 0.58)
  chest.b(0, 0.315, 0, 0.793, 0.595, 0.618, 0x81542d, 'wood')
  for (let i = -2; i <= 2; i++) chest.b(i * 0.16, 0.65, 0, 0.155, 0.04, 0.65, 0xb98451, 'wood')
  for (const s of sides) {
    chest.b(s * 0.386, 0.348, 0, 0.056, 0.604, 0.663, 0x945e35, 'wood')
    chest.b(0, 0.323 + s * 0.268, 0.313, 0.809, 0.093, 0.036, 0xb67b46, 'wood')
    chest.b(s * 0.247, 0.367, 0.319, 0.054, 0.57, 0.025, 0x645939, steel)
    chest.b(s * 0.247, 0.663, 0, 0.052, 0.012, 0.665, 0x615a41, steel)
    for (const y of [0.091, 0.59]) chest.r([s * 0.247, y, 0.324], [s * 0.247, y, 0.344], 0.014, metal, steel)
  }
  chest.sign('医用纱布', 0, 0.438, 0.317, 0.398, 0.142, '#261807', 'transparent')
  kit.shadow(0.5, -4.92, 1.7, 1.36)
  // A second, shallow room behind the hatch gives the rescuer clear
  // standing space. The strips of light remain visible around his shoulders.
  const back = nest(0, 0, -3.7)
  back.b(0, 1.7, -0.065, 5, 3.4, 0.13, 0xa79673, 'wall')
  back.b(0, 3.44, 1.69, 5, 0.08, 3.42, metal, 'plaster')
  back.b(0, -0.04, 1.69, 5, 0.08, 3.42, metal, 'wet')
  for (const s of sides) back.b(2.45 * s, 1.7, 1.69, 0.1, 3.4, 3.42, 0x967653, 'wall')
  back.b(0.44, 1.99, 0.03, 2.85, 1.98, 0.051, 0x9b562b, steel)
  back.b(0.44, 1.99, 0.073, 2.66, 1.83, 0.044, 0xf8b762, 'light')
  for (let i = -3; i <= 3; i++) back.b(0.44 + i * 0.338, 1.99, 0.11, 0.024, 1.82, 0.027, 0x56361e, steel)
  for (const y of [1.32, 2.49]) back.b(0.44, y, 0.13, 2.65, 0.036, 0.032, 0x603b20, steel)
  back.b(-1.31, 1.22, 0.26, 0.72, 2.44, 0.492, 0x825a3c, 'wood')
  for (let j = 0; j < 6; j++) {
    back.b(-1.31, 0.81 + j * 0.263, 0.521, 0.674, 0.216, 0.031, pale, 'wood')
    back.b(-1.31, 0.82 + j * 0.263, 0.548, 0.149, 0.039, 0.026, brass, steel)
  }
  back.r([-0.96, 3.39, 1.43], [-0.96, 2.16, 1.43], 0.012, metal)
  back.r([-0.96, 2.26, 1.43], [-0.96, 2.11, 1.43], 0.07, green, steel, 0.247)
  back.e(-0.96, 2.075, 1.43, 0.066, 0.089, 0.066, 0xffdda1, 'light')
  back.r([0.4, 2.88, 0.67], [2.32, 2.88, 0.67], 0.034, 0x96bac4, 'light')
}

function enclosure(kit) {
  const { box: b, shadow } = kit
  b(0, -0.071, 0, 8.06, 0.142, 11.06, 0x9fb1ad, 'floor')
  b(0, 3.48, 0, 8.06, 0.16, 11.13, 0x969d8d, 'plaster')
  for (const [x, z, yaw, w] of [
    [-4, 0, PI / 2, 11],
    [4, 0, -PI / 2, 11],
    [0, 5.5, PI, 8],
  ]) {
    const wall = corner(kit, x, 0, z, yaw)
    wall.b(0, 1.7, -0.065, w, 3.4, 0.13, 0xd3d4ba, 'wall')
    wall.b(0, 0.56, 0, w, 1.12, 0.057, 0x50786e, 'tile')
    wall.b(0, 1.13, 0.02, w, 0.064, 0.064, 0x21483e, steel)
    wall.b(0, 1.181, 0.02, w, 0.039, 0.057, 0x88a28c, steel)
    wall.b(0, 3.278, 0.045, w, 0.216, 0.102, 0x827c68, 'plaster')
    // A scalloped high-water mark left from an earlier surge.
    for (const [y, c] of [
      [0.863, 0x446359],
      [0.824, 0x638477],
    ]) {
      wall.a(
        sheet(76, 1, (u, v) => [
          (u - 0.5) * w,
          v * (y + 0.016 * sin(44 * u) + 0.012 * cos(114 * u) + 0.006 * sin(72 * u)),
          y > 0.84 ? 0.031 : 0.033,
        ]),
        [0, 0, 0],
        c,
        'wet',
      )
    }
  }
  for (const s of sides) {
    shadow(s * 3.87, 0, 1.07, 18, 0.74)
    shadow(0, s * 5.33, 13, 1.1, 0.72)
    for (const z of [-5.31, -2.74, 0.04, 2.96, 5.31]) {
      b(3.92 * s, 1.69, z, 0.29, 3.38, 0.245, 0xa6ad99, 'wall')
      b(3.914 * s, 0.559, z, 0.303, 1.118, 0.26, 0x507263, 'tile')
      b(3.906 * s, 1.15, z, 0.322, 0.08, 0.284, 0x364f42, steel)
      b(3.85 * s, 3.12, z, 0.48, 0.264, 0.361, 0x647269, 'plaster')
      if (s > 0) b(0, 3.27, z, 7.87, 0.261, 0.313, 0x899183, 'plaster')
    }
  }
  windowWall(kit)
}

// Each corsage has the same folded silk petals and dangling ribbon as the
// loose flower. Orient the petals towards the central aisle, clear of the tags.
export function corsage({ a, r, b }, x, y, z) {
  for (let layer = 0; layer < 2; layer++) {
    const count = layer ? 5 : 7
    for (let i = 0; i < count; i++) {
      const angle = (2 * PI * i) / count + 0.53 * layer
      a(
        sheet(4, 3, (u, v) => {
          const t = (u - 0.5) * 2
          const w = (0.009 + 0.016 * v + 0.01 * sin(PI * v)) * t
          const d = (0.009 + 0.059 * v - 0.01 * t * t) * (layer ? 0.63 : 1)
          return [
            w * cos(angle) + d * sin(angle),
            d * cos(angle) - w * sin(angle),
            0.003 + 0.016 * sin(4 * v) - 0.007 * t * t + 0.014 * layer + 0.009 * u,
          ]
        }),
        [x, y, z],
        layer ? 0xff5032 : i % 2 ? 0xca170e : 0xed2819,
        'linen',
      )
    }
  }
  for (const s of sides)
    b(x + s * 0.022, y - 0.072, z - 0.01, 0.019, 0.124, 0.003, 0xc72210, 'linen', [0.11, s * 0.13, 0.32 * s])
  r([x, y, z + 0.018], [x, y, z + 0.036], 0.011, brass, 'polish', 0.006)
}

// A continuous sheet falls past the rails. Distinct shoulders, bent legs and
// pillow raise the fabric without exposing any part of the person underneath.
function blanket(g, index, cloth) {
  const gaussian = (x, z) => Math.exp(-(x * x + z * z))
  const drape = (u, v, lift = 0) => {
    const t = 2 * u - 1
    const z = (0.5 - v) * 1.972
    const x = 0.526 * sin(1.511 * t)
    const side = t ** 8
    const p = index * 2.17
    const head = x + 0.064 * cos(p)
    const torso = x - 0.042 * sin(3 * z + p)
    const leg = x + 0.08 * sin(p) * sin(4 * z)
    const wrinkle = 0.008 * sin(39 * x - 5 * z + p) + 0.004 * cos(77 * x + 7 * z)
    const height =
      0.099 * gaussian(head / 0.317, (z - 0.716) / 0.198) +
      0.204 * gaussian(head / 0.139, (z - 0.713) / 0.169) +
      0.216 * gaussian(torso / 0.252, (z - 0.293) / 0.382) +
      0.117 * gaussian(torso / 0.242, (z + 0.125) / 0.262) +
      0.126 * gaussian((leg - 0.105) / 0.095, (z + 0.394) / 0.368) +
      0.115 * gaussian((leg + 0.1) / 0.101, (z + 0.362) / 0.393) +
      0.135 * gaussian((Math.abs(leg) - 0.092) / 0.089, (z + 0.789) / 0.115)
    const wave = 0.013 * sin(15 * z + 7 * x + p) + 0.011 * sin(25 * z - 14 * x)
    return [
      x + (lift + side * (0.008 + wave)) * t,
      0.728 + lift + height + wrinkle + wave - side * (0.28 + 0.061 * cos(5 * z + p) + 0.043 * cos(11 * z)),
      z + side * 0.011 * sin(9 * z + p),
    ]
  }
  g.a(sheet(26, 40, drape), [0, 0, 0], cloth, 'linen')
  // Woven bands at the foot run over the same folds and down both sides.
  for (const [v, w] of [
    [0.853, 0.021],
    [0.883, 0.009],
  ]) {
    g.a(
      sheet(26, 2, (u, t) => drape(u, v + t * w, 0.008)),
      [0, 0, 0],
      0x598281,
      'linen',
    )
  }
}

function dripStand(g, side, frame) {
  const { r, wire, turn, b } = g.nest(side * 0.431, 0, 0.57)
  r([0, 0.581, 0], [0, 2.043, 0], 0.014, frame, 'polish')
  r([0, 0.94, 0], [0, 1.241, 0], 0.021, metal, steel)
  r([0, 2.038, 0], [-0.188 * side, 2.038, 0], 0.01, frame, steel)
  const x = side * -0.157
  wire(
    [
      [x - 0.053, 1.943, 0],
      [x, 2.052, 0],
      [x + 0.053, 1.943, 0],
    ],
    0.004,
    metal,
    steel,
  )
  turn(
    x,
    1.689,
    0,
    [
      [0.014, 0],
      [0.016, 0.039],
      [0.052, 0.073],
      [0.052, 0.252],
      [0, 0.256],
    ],
    0x8fafac,
    'polish',
    0.5,
    12,
  )
  for (const [y, h, w, c] of [
    [1.821, 0.082, 0.054, 0xd1d4b7],
    [1.933, 0.014, 0.057, metal],
    [1.704, 0.031, 0.022, 0x6d4030],
  ]) {
    r([x, y - h / 2, 0], [x, y + h / 2, 0], w, c, steel)
  }
  b(x, 1.819, 0.055, 0.05, 0.009, 0.002, 0x865133)
  wire(
    [
      [x, 1.69, 0],
      [x, 1.562, 0],
      [0.087 * side, 1.223, 0.016],
      [0.095 * side, 0.759, -0.21],
      [0.04 * side, 0.629, -0.44],
      [-0.111 * side, 0.794, -0.512],
    ],
    0.004,
    0xc2c0a4,
    'polish',
  )
  r([x, 1.564, 0], [x, 1.627, 0], 0.01, 0xb4cebe, 'polish')
}

function wardBeds(kit) {
  beds.forEach(([x, z, turn, name], i) => {
    const g = corner(kit, x, 0, z, turn - (Math.sign(x) * PI) / 2)
    const { b, r, wire, soft, sign } = g
    const frame = i % 3 ? 0x9da790 : 0xe1d2b1
    b(0, 0.548, 0, 0.99, 0.068, 2, 0x4a584c, steel)
    soft(0, 0.632, 0, 0.972, 0.137, 1.938, 0.048, 0xada891, 'linen')
    soft(0.032 * cos(i), 0.71, 0.71, 0.63, 0.14, 0.392, 0.065, pale, 'linen', [0, 0.103 * sin(i), 0])
    blanket(g, i, [0xd7d7bf, 0x99b2aa, 0xc1c9af, 0xd9d4bc][i])
    for (const s of sides) {
      const y = s > 0 ? 1.085 : 0.915
      const end = s * 0.995
      wire(
        [
          [-0.478, 0.494, end],
          [-0.478, y - 0.081, end],
          [-0.462, y - 0.012, end],
          [-0.372, y, end],
          [0.372, y, end],
          [0.462, y - 0.012, end],
          [0.478, y - 0.081, end],
          [0.478, 0.494, end],
        ],
        0.024,
        frame,
        steel,
      )
      for (const n of [-2, -1, 0, 1, 2])
        r([n * 0.148, 0.565, end], [n * 0.148, y, end], 0.013, frame, steel, 0.013, 0.29, 7)
      for (const t of sides) {
        r([t * 0.478, 0.132, end], [t * 0.478, 0.553, end], 0.026, frame, steel)
        r([t * 0.478, 0.495, end], [t * 0.478, 0.596, end], 0.033, metal, steel)
        r([t * 0.478 - 0.026, 0.079, end], [t * 0.478 + 0.026, 0.079, end], 0.079, 0x1a2624, paint)
      }
      r([-0.473, 0.729, end], [0.473, 0.729, end], 0.016, frame, steel)
      b(s * 0.495, 0.532, 0, 0.025, 0.083, 1.967, frame, steel)
    }
    // Paper patient card held under a spring clip, no permanent bed number.
    const px = i === 3 ? -0.118 : 0.03
    b(px, 0.931, 1.027, 0.369, 0.176, 0.019, 0x47584b, steel)
    sign(name, px + 0.04, 0.932, 1.039, 0.232, 0.107, '#35221b', '#e5d9b0')
    b(px - 0.122, 0.93, 1.038, 0.075, 0.107, 0.003, 0xded8af, 'paper')
    b(px - 0.123, 0.93, 1.041, 0.058, 0.019, 0.003, red)
    b(px - 0.123, 0.93, 1.041, 0.019, 0.058, 0.003, red)
    for (const s of sides) b(px + s * 0.132, 1.044, 1.017, 0.026, 0.119, 0.027, 0xb19362, steel)
    if (i !== 3) corsage(g, i === 0 ? 0.305 : -0.267, 1.064, 1.04)
    if (i !== 1) dripStand(g, i === 0 ? -1 : 1, frame)
    kit.shadow(x, z, 3.71, 2.05, 0.68)
  })
}

function bedside(g) {
  const { b, soft, r, wire } = g
  g.stool(0, 0, 0, 0.582, 0.309, 0.482, green, steel)
  soft(0, 0.532, 0, 0.618, 0.593, 0.501, 0.03, 0x849787, steel)
  for (let j = 0; j < 2; j++) {
    const y = 0.396 + 0.274 * j
    b(0, y, 0.258, 0.562, 0.256, 0.027, j ? 0xc4c7ad : 0xb3bcab, steel)
    b(0, y + 0.02, 0.273, 0.146, 0.05, 0.011, green, steel)
    wire(
      [
        [-0.058, y + 0.021, 0.27],
        [-0.054, y + 0.021, 0.299],
        [0.054, y + 0.021, 0.299],
        [0.058, y + 0.021, 0.27],
      ],
      0.008,
      brass,
      'polish',
    )
  }
  soft(0, 0.834, 0, 0.673, 0.052, 0.538, 0.018, 0xf3ead0, steel)
  r([-0.297, 0.83, -0.235], [-0.297, 0.897, -0.235], 0.011, pale, steel)
  r([0.297, 0.83, -0.235], [0.297, 0.897, -0.235], 0.011, pale, steel)
  r([-0.308, 0.897, -0.235], [0.308, 0.897, -0.235], 0.012, pale, steel)
}

function lamp(g) {
  const { turn, wire, r, e, ring } = g.nest(-0.218, 0.86, -0.099)
  turn(
    0,
    0,
    0,
    [
      [0.087, 0],
      [0.087, 0.016],
      [0.078, 0.021],
      [0.075, 0.031],
      [0.036, 0.039],
      [0.026, 0.073],
      [0, 0.073],
    ],
    0x2a5547,
    steel,
  )
  wire(
    [
      [0, 0.036, 0],
      [-0.079, 0.268, -0.041],
      [-0.102, 0.507, -0.051],
      [-0.06, 0.627, 0.069],
      [0.018, 0.609, 0.094],
    ],
    0.017,
    metal,
    steel,
  )
  r([0.018, 0.562, 0.094], [0.018, 0.623, 0.094], 0.039, brass, steel)
  turn(
    0.018,
    0.549,
    0.094,
    [
      [0.145, -0.036],
      [0.139, -0.009],
      [0.086, 0.041],
      [0.046, 0.057],
      [0, 0.057],
    ],
    0x265844,
    steel,
  )
  ring(0.018, 0.512, 0.094, 0.144, 0.005, brass, 'polish', true)
  r([0.018, 0.511, 0.094], [0.018, 0.521, 0.094], 0.138, 0xffd78c, 'light')
  e(0.018, 0.501, 0.094, 0.038, 0.049, 0.038, 0xffe8af, 'light')
  r([0.037, 0.032, 0.035], [0.037, 0.046, 0.035], 0.012, 0x912c0f, paint)
  wire(
    [
      [0, 0.023, 0],
      [-0.106, 0.022, -0.055],
      [-0.154, -0.082, -0.126],
      [-0.19, -0.29, -0.102],
      [-0.366, -0.36, 0.023],
    ],
    0.006,
    0x151b19,
  )
}

function enamel(g, x, y, z) {
  const { turn, ring, wire, b } = g.nest(x, y, z, 0.44)
  turn(
    0,
    0,
    0,
    [
      [0.041, 0.001],
      [0.047, 0.006],
      [0.05, 0.1],
      [0.046, 0.096],
      [0.042, 0.015],
      [0, 0.012],
    ],
    0xeae4c5,
    'polish',
    0.42,
    16,
  )
  ring(0, 0.099, 0, 0.049, 0.003, 0x2d5165, 'polish', true, 16)
  wire(
    [
      [0.045, 0.079, 0],
      [0.084, 0.073, 0],
      [0.081, 0.036, 0],
      [0.044, 0.028, 0],
    ],
    0.005,
    pale,
    'polish',
  )
  b(0, 0.052, 0.049, 0.031, 0.009, 0.002, red)
  b(0, 0.052, 0.049, 0.009, 0.031, 0.002, red)
}

function furniture(kit) {
  const desk = corner(kit, -0.67, 0, 2.86, -0.052)
  bedside(desk)
  lamp(desk)
  const book = desk.nest(0.205, 0.86, -0.018, 0.11)
  book.b(0, 0.014, 0, 0.15, 0.028, 0.231, 0xeae3c9, 'paper')
  book.b(0, 0.029, 0, 0.154, 0.003, 0.232, 0x9f603b, 'paper')
  book.b(-0.063, 0.03, 0, 0.007, 0.003, 0.231, 0xebc572, 'paper')
  book.r([-0.016, 0.039, -0.09], [0.054, 0.039, 0.068], 0.007, brass, 'polish')
  const end = corner(kit, 1.36, 0, -1.47)
  bedside(end)
  enamel(end, 0.208, 0.86, 0.105)
  // The little return of the head rail is bent towards the cabinet. The
  // fourth flower is fastened at its end only when the player brings it back.
  end.wire(
    [
      [-0.1, 0.909, -0.38],
      [-0.102, 1.04, -0.351],
      [-0.098, 1.043, -0.153],
      [-0.012, 1.038, -0.02],
      [0.029, 1.039, -0.01],
    ],
    0.014,
    pale,
    steel,
  )
  end.r([0.023, 1.039, -0.009], [0.044, 1.039, -0.008], 0.018, brass, steel)
  end.b(-0.021, 0.863, 0.014, 0.254, 0.006, 0.174, 0xc7d3bc, 'linen', [0, 0.08, 0])
  end.b(-0.019, 0.869, 0.024, 0.247, 0.005, 0.171, 0xa7bdac, 'linen', [0, -0.067, 0])
  end.sign('顾平', 0, 0.765, 0.275, 0.207, 0.063, '#422d21', '#ece0b4')
  // Instrument trolley and a hand-rolled bandage. The loose flower has the
  // centre of the tray to itself and can be seen approaching from either side.
  const cart = corner(kit, -1.43, 0, 0.69, -0.053)
  for (const s of sides) {
    for (const t of sides) {
      const x = s * 0.358,
        z = t * 0.221
      cart.r([x, 0.12, z], [x, 0.767, z], 0.017, metal, 'polish')
      cart.r([x - 0.023, 0.086, z], [x + 0.023, 0.086, z], 0.086, 0x182320, paint)
    }
    cart.wire(
      [
        [s * 0.357, 0.68, -0.222],
        [s * 0.357, 0.735, -0.22],
        [s * 0.357, 0.78, -0.149],
        [s * 0.357, 0.78, 0.149],
        [s * 0.357, 0.735, 0.22],
        [s * 0.357, 0.68, 0.222],
      ],
      0.014,
      pale,
      'polish',
    )
    for (const y of [0.271, 0.707]) cart.b(0, y + 0.017, s * 0.236, 0.733, 0.057, 0.012, green, steel)
  }
  for (const y of [0.27, 0.712])
    cart.soft(0, y, 0, 0.765, 0.056, 0.465, 0.019, y > 0.5 ? 0xb5bba1 : green, steel)
  cart.b(-0.206, 0.748, 0.047, 0.252, 0.015, 0.296, 0xa2baa4, 'linen', [0, 0.072, 0])
  cart.soft(0.022, 0.755, 0, 0.244, 0.03, 0.216, 0.012, 0xb6c9b5, 'linen', [0, 0.023, 0])
  cart.soft(0.03, 0.779, 0.016, 0.238, 0.018, 0.184, 0.008, 0xcad0b8, 'linen', [0, -0.1, 0])
  for (let j = 0; j < 2; j++) {
    const x = -0.268 + j * 0.092
    cart.r([x, 0.797, -0.042], [x, 0.797, 0.108], 0.04, pale, 'linen', 0.04, 0.31, 12)
    cart.r([x, 0.797, 0.107], [x, 0.797, 0.109], 0.017, 0x725740, 'paper')
  }
  cart.turn(
    0.245,
    0.74,
    -0.094,
    [
      [0.028, 0],
      [0.04, 0.003],
      [0.04, 0.096],
      [0.023, 0.112],
      [0.023, 0.122],
      [0, 0.122],
    ],
    0x60331b,
    'polish',
    0.6,
    12,
  )
  cart.r([0.245, 0.862, -0.094], [0.245, 0.882, -0.094], 0.025, pale, steel)
  cart.r([0.245, 0.773, -0.094], [0.245, 0.811, -0.094], 0.041, 0xc4c3a0, 'paper')
  for (const [x, z] of [
    [-0.67, 2.86],
    [1.36, -1.47],
    [-1.43, 0.69],
  ])
    kit.shadow(x, z, 1.32, 1.03, 0.66)
}

function wheel({ ring, r }, x, y, z, rad, tint) {
  ring(x, y, z, rad, 0.017, tint, steel)
  for (let i = 0; i < 5; i++) {
    const a = i * PI * 0.4
    r([x, y, z - 0.044], [x + rad * sin(a), y + rad * cos(a), z], 0.013, tint, steel, 0.01)
  }
  r([x, y, z - 0.171], [x, y, z + 0.013], 0.04, tint, steel)
  r([x, y, z + 0.013], [x, y, z + 0.034], 0.028, brass, steel, 0.028, 0.46, 6)
}

function floodgate(kit) {
  const g = corner(kit, -1.58, 0, -5.5)
  const { b, r, wire, nest, sign } = g
  const iron = 0x364440
  b(0, 1.293, 0.073, 2.513, 2.579, 0.154, 0x151d1c, steel)
  b(0, 1.208, 0.152, 2.138, 2.416, 0.059, 0x53655d, steel)
  for (const s of sides) {
    b(s * 1.157, 1.273, 0.202, 0.157, 2.546, 0.194, metal, steel)
    b(s * 1.165, 1.273, 0.302, 0.211, 2.546, 0.022, 0x696454, steel)
    b(s * 1.266, 1.253, 0.161, 0.05, 2.506, 0.279, iron, steel)
    for (let i = 0; i < 11; i++)
      r(
        [s * 1.156, 0.167 + i * 0.213, 0.312],
        [s * 1.156, 0.167 + i * 0.213, 0.339],
        0.024,
        0x8d795b,
        steel,
        0.024,
        0.4,
        6,
      )
    for (const y of [0.643, 1.748]) {
      b(s * 0.515, y, 0.204, 1.379, 0.081, 0.063, iron, steel, [0, 0, 0.735 * s * (y < 1 ? -1 : 1)])
    }
    b(s * 0.067, 1.202, 0.219, 0.101, 2.391, 0.063, 0x6b6e5d, steel)
  }
  for (const y of [0.111, 1.214, 2.317]) {
    b(0, y, 0.209, 2.15, 0.131, 0.105, iron, steel)
    b(0, y + 0.036, 0.264, 2.15, 0.017, 0.028, 0x675f4e, steel)
    for (let i = -3; i <= 3; i++)
      r([i * 0.303, y - 0.017, 0.26], [i * 0.303, y - 0.017, 0.277], 0.021, metal, steel, 0.021, 0.42, 6)
  }
  b(0, 0.106, 0.274, 2.14, 0.195, 0.048, 0x171b19, steel)
  for (let i = -4; i <= 4; i++) b(i * 0.227, 0.106, 0.3, 0.115, 0.217, 0.006, 0xc3913b, steel, [0, 0, -0.58])
  b(0, 2.519, 0.179, 2.658, 0.368, 0.342, iron, steel)
  b(0, 2.579, 0.352, 2.697, 0.063, 0.041, metal, steel)
  b(0, 2.409, 0.352, 2.697, 0.041, 0.052, metal, steel)
  r([-1.261, 2.81, 0.199], [1.21, 2.81, 0.199], 0.115, metal, steel)
  for (const s of sides) {
    r([0.521 * s, 2.811, 0.199], [0.763 * s, 2.811, 0.199], 0.159, 0x84613d, steel)
    r([0.643 * s, 2.72, 0.133], [0.643 * s, 3.25, 0.133], 0.046, metal, steel)
  }
  wheel(g, 0, 1.201, 0.418, 0.286, 0xb14025)
  b(0, 1.891, 0.27, 1.151, 0.283, 0.043, 0x664a30, steel)
  sign('防 水 闸 门', 0, 1.891, 0.298, 1.081, 0.228, '#8b2419', '#cbbb88')
  // Wire guard enclosing the red warning beacon.
  const alarm = nest(0, 2.449, 0.416)
  alarm.b(0, 0, -0.029, 0.322, 0.107, 0.174, iron, steel)
  alarm.r([0, -0.071, 0], [0, -0.033, 0], 0.137, metal, steel)
  alarm.turn(
    0,
    0,
    0,
    [
      [0.097, -0.039],
      [0.097, 0.1],
      [0.079, 0.144],
      [0.053, 0.159],
      [0, 0.171],
    ],
    0xff3220,
    'light',
    0.7,
    16,
  )
  alarm.ring(0, 0.043, 0, 0.12, 0.008, metal, steel, true)
  for (let i = 0; i < 8; i++) {
    const x = 0.118 * sin((i * PI) / 4),
      z = 0.118 * cos((i * PI) / 4)
    alarm.r([x, -0.037, z], [x, 0.147, z], 0.006, metal, steel, 0.006, 0.3, 6)
    alarm.r([x, 0.147, z], [0, 0.19, 0], 0.006, metal, steel, 0.006, 0.3, 6)
  }
  // The cable, stop box and unpowered hoist share the same guide.
  wire(
    [
      [0.56, 2.443, 0.35],
      [0.919, 2.444, 0.347],
      [1.299, 2.407, 0.29],
      [1.429, 2.17, 0.119],
      [1.429, 1.694, 0.089],
    ],
    0.017,
    0x201e18,
  )
  b(1.441, 1.524, 0.087, 0.21, 0.366, 0.181, 0x515849, steel)
  b(1.441, 1.524, 0.181, 0.192, 0.346, 0.023, 0x877650, steel)
  for (const s of sides) {
    r([1.441, 1.514 + s * 0.083, 0.186], [1.441, 1.514 + s * 0.083, 0.208], 0.059, iron, steel)
    r([1.441, 1.514 + s * 0.083, 0.207], [1.441, 1.514 + s * 0.083, 0.224], 0.036, s < 0 ? green : red, paint)
  }
}

function ironDoor(kit) {
  const g = corner(kit, 0.46, 0, 5.5, PI)
  const { b, r, sign, wire } = g
  b(0, 1.132, 0.064, 1.786, 2.263, 0.123, 0x19241e, steel)
  b(0, 1.064, 0.112, 1.511, 2.127, 0.091, 0x546e63, steel)
  for (const s of sides) {
    b(0.841 * s, 1.112, 0.143, 0.121, 2.223, 0.172, metal, steel)
    b(0.714 * s, 1.039, 0.171, 0.062, 2.078, 0.069, 0x3a493e, steel)
    for (let i = 0; i < 9; i++)
      r(
        [s * 0.846, 0.155 + i * 0.219, 0.219],
        [s * 0.846, 0.155 + i * 0.219, 0.247],
        0.021,
        0x938365,
        steel,
        0.021,
        0.4,
        6,
      )
    for (const y of [0.397, 1.143, 1.91]) {
      b(s * 0.722, y, 0.209, 0.236, 0.062, 0.044, 0x604c32, steel)
      r([s * 0.794, y - 0.084, 0.227], [s * 0.794, y + 0.084, 0.227], 0.041, metal, steel)
    }
    b(s * 0.475, 1.284, 0.181, 0.057, 1.251, 0.044, green, steel)
    // A thin sheet escapes from each side of the seal and spreads as it
    // meets the moving water surface. The bottom edge is always submerged.
    for (let j = 0; j < 3; j++) {
      const top = 0.854 - 0.093 * j + 0.049 * s
      const spill = (u, v) => {
        const x = 0.77 + 0.005 * j - (1 - v) * (0.058 * j - 0.013)
        return [
          s * (x + (u - 0.5) * (0.017 + 0.11 * (1 - v)) + 0.009 * sin(v * 19 + 4 * u + j)),
          0.213 + v * (top - 0.213),
          0.173 + (0.189 + 0.129 * j) * Math.sqrt(1 - v) + 0.015 * cos(v * 23 + 2 * u + j),
        ]
      }
      g.a(
        sheet(5, 18, (u, v) => spill(s < 0 ? 1 - u : u, v)),
        [0, 0, 0],
        0xc7dbe1,
        j === 0 ? 'water' : 'glass',
      )
      g.a(
        sheet(2, 18, (u, v) => {
          const [x, y, z] = spill(0.47 + 0.137 * Math.sin(17 * v + j) + 0.09 * (s < 0 ? 1 - u : u), v)
          return [x, y, z + 0.003]
        }),
        [0, 0, 0],
        0x55737b,
        'light',
      )
    }
    b(s * 0.769, 0.437, 0.159, 0.009, 0.572, 0.011, 0x48626c, 'glass')
  }
  b(0, 2.198, 0.165, 1.848, 0.139, 0.129, 0x42514b, steel)
  for (let j = 0; j < 4; j++) b(0, 0.186 + j * 0.402, 0.176, 1.43, 0.081, 0.051, 0x3a473e, steel)
  b(0, 1.742, 0.172, 0.841, 0.39, 0.05, 0x283630, steel)
  b(0, 1.742, 0.205, 0.764, 0.319, 0.031, 0x6f8e99, 'window')
  for (let j = -2; j <= 2; j++) b(j * 0.144, 1.742, 0.227, 0.021, 0.397, 0.025, metal, steel)
  b(0, 1.073, 0.19, 0.542, 0.389, 0.049, 0x394340, steel)
  wheel(g, 0, 1.074, 0.346, 0.204, 0x936440)
  b(0, 2.475, 0.092, 1.167, 0.307, 0.057, metal, steel)
  b(0, 2.475, 0.107, 1.121, 0.266, 0.034, 0x98c4b4, 'light')
  sign('临 时 病 房', 0, 2.475, 0.129, 1.121, 0.266, '#8a281a', 'transparent')
  sign('保持通道畅通', 0, 0.461, 0.168, 0.968, 0.194, '#b9b795', 'transparent')
  b(-1.318, 1.603, 0.103, 0.467, 0.649, 0.215, 0x788075, steel)
  b(-1.318, 1.603, 0.211, 0.421, 0.603, 0.044, 0xa6a487, steel)
  sign('当心触电', -1.318, 1.739, 0.237, 0.382, 0.112, '#5a2517', '#be944a')
  for (let i = 0; i < 4; i++) b(-1.318, 1.387 + 0.041 * i, 0.243, 0.304, 0.018, 0.025, 0x2f3e32, steel)
  wire(
    [
      [-1.461, 1.875, 0.104],
      [-1.461, 2.42, 0.105],
      [-1.245, 2.731, 0.137],
      [-0.496, 2.843, 0.137],
      [0.289, 2.829, 0.119],
    ],
    0.018,
    0x272c28,
  )
  b(0, 2.839, 0.119, 0.714, 0.097, 0.09, metal, steel)
  r([-0.301, 2.818, 0.176], [0.301, 2.818, 0.176], 0.026, 0x99c8bc, 'light')
}

// The wet couplings sit immediately above the ripple emitters in the flood.
function serviceRuns(kit) {
  const g = corner(kit, 0, 0, 0)
  const { b, r, wire } = g
  const mains = [
    [-0.36, 3.002, 1.08, 0.09, 0x8f5831],
    [1.13, 3.047, -3.48, 0.078, 0x416459],
    [-2.83, 2.87, -0.75, 0.104, 0x667768],
  ]
  for (const [x, y, z, rad, c] of mains) {
    r([x, y, -5.5], [x, y, 5.5], rad, c, steel, rad, 0.6, 14)
    for (const s of sides) {
      const t = z + s * 0.036
      r([x, y, t - 0.032], [x, y, t + 0.032], rad + 0.039, metal, steel, rad + 0.039, 0.38, 14)
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) * PI) / 4
        r(
          [x + (rad + 0.015) * sin(a), y + (rad + 0.015) * cos(a), t],
          [x + (rad + 0.015) * sin(a), y + (rad + 0.015) * cos(a), t + 0.049 * s],
          0.009,
          brass,
          steel,
          0.009,
          0.38,
          6,
        )
      }
    }
    r([x, y - 0.077, z], [x, y - 2 * rad, z], 0.031, 0x795c36, steel, 0.024, 0.45, 6)
    r([x, y - 2 * rad + 0.006, z], [x, y - 2 * rad - 0.003, z], 0.021, 0x28201a, paint)
    for (const t of [-4.88, -2.74, 0.04, 2.96, 5.13]) {
      r([x, y, t - 0.056], [x, y, t + 0.056], rad + 0.019, metal, steel)
      b(x, 3.189, t, 0.046, (3.21 - y) * 2, 0.071, metal, steel)
      b(x, y - rad - 0.032, t, 0.325, 0.04, 0.092, metal, steel)
      for (const s of sides) b(x + s * (rad + 0.031), y, t, 0.024, 0.315, 0.079, metal, steel)
    }
  }
  r([-0.563, 2.962, -5.5], [-0.563, 2.962, 5.5], 0.037, green, steel)
  for (let j = 0; j < 3; j++) {
    const x = 2.5 + 0.142 * j
    r([x, 2.949, -5.5], [x, 2.949, 5.5], 0.057, j === 2 ? 0x87513a : green, steel)
    for (const t of [-4.18, -0.81, 4.03]) r([x, 2.949, t - 0.047], [x, 2.949, t + 0.047], 0.079, brass, steel)
  }
  for (const z of [-4.19, -1.28, 2.637, 4.972]) {
    b(2.635, 2.821, z, 0.813, 0.048, 0.119, metal, steel)
    for (const s of sides) b(2.636 + 0.342 * s, 3.056, z, 0.043, 0.631, 0.061, metal, steel)
  }
  for (const s of sides) {
    const x = 3.658 * s
    r([x, 2.854, -5.5], [x, 2.854, 5.5], 0.046, metal, steel)
    for (const t of [-3.91, -1.36, 1.48, 4.11]) {
      wire(
        [
          [x, 2.907, t - 1.44],
          [x + 0.05 * s, 2.653, t - 0.492],
          [x - 0.04 * s, 2.621, t + 0.309],
          [x, 2.907, t + 1.452],
        ],
        0.014,
        0x182022,
        paint,
      )
    }
  }
  for (const [x, y, z, c] of [
    [0.16, 2.766, 1.398, 0xb7e6ed],
    [1.36, 2.746, -1.93, 0xbadcca],
  ]) {
    fluorescent(g.nest(x, y, z), 3.4 - y, c)
  }
  wire(
    [
      [-1.26, 3.182, 3.08],
      [-1.297, 2.799, 1.95],
      [-1.461, 2.473, 0.431],
      [-1.083, 2.511, -0.789],
      [-0.635, 2.843, -2.767],
      [-0.317, 2.964, -3.26],
    ],
    0.017,
    0x232927,
  )
  wire(
    [
      [-1.26, 3.18, 3.08],
      [-1.211, 2.884, 1.95],
      [-1.373, 2.591, 0.431],
      [-1.305, 2.497, -0.789],
      [-0.739, 2.785, -2.766],
      [-0.325, 2.979, -3.26],
    ],
    0.009,
    0x55513b,
  )
}

function pumpWall(kit) {
  const g = corner(kit, -4, 0, 0, PI / 2)
  const { b, r, wire, sign } = g
  for (const s of sides) {
    const x = s * 1.339
    b(x, 2.039, 0.053, 2.029, 1.145, 0.117, 0x243a38, steel)
    b(x, 2.039, 0.118, 1.932, 1.027, 0.023, 0x76aabb, 'window')
    b(x, 1.472, 0.141, 2.197, 0.085, 0.29, 0x56675d, 'plaster')
    for (let i = -4; i <= 4; i++) {
      b(x + i * 0.203, 2.048, 0.151, 0.023, 1.094, 0.047, metal, steel)
    }
    b(x, 2.239, 0.152, 2.013, 0.039, 0.051, 0x32413b, steel)
    for (let i = 0; i < 5; i++)
      b(x, 2.56 - i * 0.169, 0.194, 1.993, 0.087, 0.107, 0x344b43, steel, [0.48, 0, 0])
  }
  for (const s of sides) {
    const x = s * 0.185
    r([x, 0, 0.243], [x, 2.913, 0.243], 0.064, 0x355e55, steel)
    for (const y of [0.513, 1.711, 2.657]) {
      r([x, y - 0.049, 0.243], [x, y + 0.049, 0.243], 0.094, 0x78614a, steel)
      b(x, y, 0.164, 0.152, 0.062, 0.152, metal, steel)
    }
    r([x, 1.316, 0.261], [x, 1.316, 0.365], 0.041, brass, steel)
  }
  b(0, 1.253, 0.357, 0.548, 0.439, 0.12, 0x58705f, steel)
  b(0, 1.253, 0.421, 0.494, 0.382, 0.019, 0x9ca696, steel)
  for (const s of sides) {
    const x = 0.124 * s
    r([x, 1.281, 0.427], [x, 1.281, 0.472], 0.101, metal, steel, 0.101, 0.61, 16)
    r([x, 1.281, 0.471], [x, 1.281, 0.478], 0.086, 0xeae0bd, 'paper', 0.086, 0.3, 16)
    b(x + 0.017 * s, 1.306, 0.483, 0.009, 0.084, 0.006, red, paint, [0, 0, -s * 0.612])
    b(x, 1.143, 0.436, 0.112, 0.033, 0.027, metal, steel)
  }
  sign('水 压', 0, 1.411, 0.437, 0.214, 0.044, '#222318', 'transparent')
  // A single caged service lamp between the two steel louvers.
  wire(
    [
      [0, 3.368, 0.213],
      [0, 2.713, 0.287],
      [0, 2.383, 0.413],
      [0, 2.156, 0.43],
    ],
    0.017,
    metal,
    steel,
  )
  r([0, 2.181, 0.438], [0, 2.064, 0.438], 0.051, metal, steel, 0.14)
  r([0, 2.073, 0.438], [0, 1.856, 0.438], 0.063, 0xa4d8e3, 'light')
  for (const y of [1.86, 2.03]) g.ring(0, y, 0.438, 0.097, 0.009, metal, steel, true, 12)
  for (let j = 0; j < 6; j++) {
    const x = 0.092 * sin((j * PI) / 3),
      z = 0.092 * cos((j * PI) / 3) + 0.438
    r([x, 1.851, z], [x, 2.074, z], 0.007, metal, steel, 0.007, 0.32, 6)
  }
}

// A mechanical clock, stopped with its minute hand just below the nine.
// The slate under it records the same moment in the night shift.
function nursingBoard(kit) {
  const g = corner(kit, 2.28, 2.418, -5.5)
  const { r, b, ring, sign } = g
  r([0, 0, 0.001], [0, 0, 0.133], 0.36, 0x49281b, 'wood', 0.359, 0.35, 40)
  ring(0, 0, 0.136, 0.332, 0.018, brass, 'polish', false, 40)
  r([0, 0, 0.131], [0, 0, 0.14], 0.324, 0xf4eac5, 'paper', 0.324, 0.29, 40)
  for (let j = 0; j < 60; j++) {
    const a = (j * PI) / 30
    const major = j % 5 === 0
    b(
      0.294 * sin(a),
      0.294 * cos(a),
      0.144,
      major ? 0.013 : 0.004,
      major ? 0.035 : 0.016,
      0.006,
      0x362918,
      paint,
      [0, 0, -a],
    )
  }
  for (const [x, y, text] of [
    [0, 0.219, '12'],
    [0.219, 0, '3'],
    [0, -0.219, '6'],
    [-0.219, 0, '9'],
  ])
    sign(text, x, y, 0.145, 0.131, 0.106, '#312714', 'transparent')
  for (const [a, length, w, c] of [
    [(44 * PI) / 30, 0.262, 0.016, 0x29211a],
    [((11 + 44 / 60) * PI) / 6, 0.168, 0.027, 0x29211a],
    [0.79 * PI, 0.232, 0.006, red],
  ]) {
    b(0.5 * length * sin(a), 0.5 * length * cos(a), 0.155, w, length, 0.008, c, paint, [0, 0, -a])
  }
  r([0, 0, 0.146], [0, 0, 0.168], 0.023, brass, 'polish')
  b(0, -0.813, 0.048, 1.141, 0.741, 0.083, 0x724927, 'wood')
  b(0, -0.813, 0.094, 1.092, 0.692, 0.026, 0x193d37, paint)
  b(0, -1.172, 0.106, 1.143, 0.038, 0.129, 0x935534, 'wood')
  sign('一九九七年 七月十五日', 0, -0.595, 0.114, 1.031, 0.148, '#f6eacb', '#193d37')
  sign('夜班护士　林晚', 0, -0.81, 0.114, 0.965, 0.185, '#e4e0b6', '#193d37')
  sign('巡房　23:44', 0, -1.032, 0.114, 0.96, 0.19, '#e6e1cc', '#193d37')
  for (const y of [-0.691, -0.923]) b(0, y, 0.11, 1.034, 0.007, 0.004, pale)
  r([-0.376, -1.145, 0.138], [-0.303, -1.145, 0.138], 0.007, pale)
  b(0.264, -1.12, 0.141, 0.156, 0.056, 0.055, 0x744d2d, 'wood')
}

function curtain(g, width, left, tint) {
  const { a, r, b } = g
  const drape = (u, v) => {
    const pull = Math.exp(-21 * (v - 0.431) ** 2)
    const ripples = cos(u * 39.75 + 0.87 * sin(v * 8) + 1.38 * v)
    const y = 0.482 + 1.914 * v + 0.016 * (1 - v) * sin(u * 36)
    const x = left * (0.43 * width * pull) + (u - 0.5) * width * (1 - 0.755 * pull)
    return [x, y, 0.221 + 0.056 * ripples + 0.031 * cos(11 * u + v * 8) + 0.017 * sin(v * 9)]
  }
  a(sheet(48, 17, drape), [0, 0, 0], tint, 'linen')
  for (const v of [0.052, 0.919])
    a(
      sheet(48, 1, (u, t) => {
        const [x, y, z] = drape(u, v + 0.015 * t)
        return [x, y, z + 0.012]
      }),
      [0, 0, 0],
      green,
      'linen',
    )
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = drape(i / 7, 1)
    r([x, y - 0.024, z], [x, 2.486, 0.222], 0.011, brass, steel, 0.011, 0.31, 6)
  }
  r([-0.721, 2.486, 0.222], [0.721, 2.486, 0.222], 0.023, metal, steel)
  for (const s of sides) r([s * 0.687, 2.486, 0.008], [s * 0.687, 2.486, 0.222], 0.019, metal, steel)
  b(left * 0.437 * width, 1.304, 0.303, width * 0.314, 0.054, 0.053, 0x44665c, 'linen', [0, 0, left * 0.083])
}

function drapery(kit) {
  const right = corner(kit, 4, 0, 0, -PI / 2)
  for (const [x, s] of [
    [-1.824, -1],
    [1.885, 1],
  ]) {
    const bay = right.nest(x, 0, 0)
    bay.b(0, 1.961, 0.063, 1.413, 0.934, 0.106, 0x534936, 'wood')
    bay.b(0, 1.961, 0.119, 1.328, 0.868, 0.026, 0x345453, 'glass')
    for (let i = -2; i <= 2; i++) bay.b(i * 0.241, 1.963, 0.147, 0.018, 0.893, 0.021, metal, steel)
    curtain(bay, 1.146, s, 0xaac9b5)
  }
  right.sign('严 禁 烟 火', 3.987, 2.168, 0.012, 1.595, 0.35, '#9f2e1c', 'transparent')
  for (const s of sides) right.b(3.988, 2.168 + s * 0.222, 0.014, 1.617, 0.023, 0.008, red)
  const left = corner(kit, -4, 0, 3.85, PI / 2)
  left.sign('泵 房 西 侧', 0, 2.153, 0.011, 1.248, 0.284, '#9b3022', 'transparent')
  left.b(0, 1.662, 0.066, 0.986, 0.396, 0.126, 0x84917c, steel)
  for (let i = -2; i <= 2; i++) left.b(i * 0.161, 1.662, 0.14, 0.099, 0.231, 0.033, 0x303931, steel)
  for (const x of [-0.331, 0.333]) left.r([x, 1.829, 0.11], [x, 2.917, 0.11], 0.016, metal, steel)
  for (let j = 0; j < 7; j++)
    left.r(
      [-0.742, 1.034 + 0.032 * j, 0.047],
      [0.715, 1.034 + 0.032 * j, 0.047],
      0.01,
      green,
      steel,
      0.01,
      0.39,
      6,
    )
}

function medicine(g, x, y, z, i) {
  const c = [0x673319, 0x718478, 0x453120, 0x294942][i % 4]
  const h = 0.161 + 0.011 * (i % 3)
  g.turn(
    x,
    y,
    z,
    [
      [0.042, 0],
      [0.042, h - 0.046],
      [0.022, h - 0.022],
      [0.022, h],
      [0, h],
    ],
    c,
    'polish',
    0.6,
    10,
  )
  g.r([x, y + h - 0.015, z], [x, y + h + 0.01, z], 0.025, i % 3 === 1 ? red : 0x94815e, steel, 0.025, 0.4, 8)
  g.r([x, y + 0.034, z], [x, y + 0.094, z], 0.043, 0xe9e1bd, 'paper', 0.043, 0.3, 10)
  g.b(x, y + 0.079, z + 0.044, 0.038, 0.009, 0.002, i % 2 ? green : red)
  g.b(x, y + 0.06, z + 0.044, 0.029, 0.003, 0.002, metal)
}

function supplies(kit) {
  // Salvaged dispensary shelf on the east wall. The paired glass doors
  // are missing, leaving a row of bottles and the latch on each stile.
  const g = corner(kit, 3.4, 0, -0.28, -PI / 2)
  const { b, r, soft, sign, wire } = g
  b(0, 0.483, 0, 1.46, 0.952, 0.626, green, steel)
  b(0, 1.432, -0.267, 1.422, 1.034, 0.084, 0x345345, steel)
  for (const s of sides) {
    b(0.702 * s, 1.41, 0, 0.065, 1.083, 0.569, 0xa7b6a0, steel)
    b(0.336 * s, 0.546, 0.32, 0.646, 0.744, 0.029, 0x98ac97, steel)
    b(0.336 * s, 0.532, 0.336, 0.581, 0.619, 0.012, 0x7c9281, steel)
    wire(
      [
        [0.082 * s, 0.772, 0.321],
        [0.082 * s, 0.763, 0.379],
        [0.082 * s, 0.628, 0.379],
        [0.082 * s, 0.622, 0.322],
      ],
      0.012,
      metal,
      'polish',
    )
    r([s * 0.62, 0.815, 0.331], [s * 0.62, 0.815, 0.354], 0.017, brass, steel)
    for (const y of [1.026, 1.74]) b(s * 0.696, y, 0.296, 0.047, 0.102, 0.037, metal, steel)
  }
  soft(0, 0.954, 0.017, 1.5, 0.051, 0.674, 0.015, pale, steel)
  for (const y of [1.277, 1.552, 1.826]) {
    b(0, y, 0.012, 1.369, 0.037, 0.551, 0xc0c3ac, steel)
    r([-0.694, y + 0.037, 0.241], [0.694, y + 0.037, 0.241], 0.008, metal, steel, 0.008, 0.4, 8)
  }
  b(0, 1.935, 0, 1.499, 0.16, 0.646, green, steel)
  b(0, 1.945, 0.321, 1.375, 0.144, 0.011, pale, steel)
  sign('外 用 药 品', 0, 1.945, 0.334, 0.722, 0.121, '#832617', '#dfdcb8')
  for (const [i, s] of sides.entries()) {
    b(0.508 * s, 1.946, 0.331, 0.102, 0.034, 0.006, red)
    b(0.508 * s, 1.946, 0.331, 0.034, 0.102, 0.006, red)
    for (let j = 0; j < 5; j++) medicine(g, (j * 0.109 + 0.136) * s, i ? 1.296 : 1.571, 0.168, 3 + j + i * 4)
    for (let j = 0; j < 4; j++)
      b(
        (j * 0.116 + 0.14) * s,
        i ? 1.644 : 1.369,
        0.108,
        0.105,
        0.146,
        0.275,
        j % 2 ? 0x9fa988 : 0xd5c7a0,
        'paper',
        [0, 0, j === 3 ? 0.094 : 0],
      )
    b(s * 0.322, i ? 1.646 : 1.37, 0.247, 0.445, 0.029, 0.003, i ? green : 0x853c26, 'paper')
  }
  g.turn(
    -0.228,
    0.982,
    0.044,
    [
      [0.146, 0],
      [0.201, 0.082],
      [0.202, 0.095],
      [0.196, 0.095],
      [0.146, 0.009],
      [0, 0.009],
    ],
    pale,
    'polish',
    0.56,
    20,
  )
  g.ring(-0.228, 1.074, 0.044, 0.2, 0.008, 0x234961, 'polish', true, 20)
  enamel(g, 0.218, 0.981, 0.13)
  for (let j = 0; j < 3; j++) {
    g.r(
      [0.211 + 0.026 * j, 1, 0.122],
      [0.177 + 0.047 * j, 1.193 + 0.017 * j, 0.077 + 0.035 * j],
      0.004,
      0xbc9c70,
    )
  }
  medicine(g, 0.451, 0.981, 0.149, 3)
  medicine(g, 0.592, 0.981, 0.037, 1)
}

function thermos(g, x, z, tint) {
  const h = g.nest(x, 0, z, 0.5)
  h.turn(
    0,
    0,
    0,
    [
      [0.066, 0],
      [0.077, 0.019],
      [0.077, 0.263],
      [0.066, 0.291],
      [0.036, 0.324],
      [0, 0.324],
    ],
    tint,
    steel,
    0.53,
    16,
  )
  for (const y of [0.024, 0.039, 0.254, 0.267]) h.ring(0, y, 0, 0.077, 0.004, 0xdbc286, 'polish', true, 16)
  h.r([0, 0.306, 0], [0, 0.343, 0], 0.046, metal, 'polish')
  h.r([0, 0.336, 0], [0, 0.369, 0], 0.024, 0xae7d3f, 'wood')
  h.wire(
    [
      [0.066, 0.26, 0],
      [0.124, 0.247, 0],
      [0.13, 0.126, 0],
      [0.068, 0.101, 0],
    ],
    0.012,
    0x552c18,
    paint,
  )
  h.b(0, 0.158, 0.078, 0.078, 0.144, 0.009, 0xddc393, 'paper')
  h.sign('保\n温', 0, 0.159, 0.085, 0.062, 0.137, '#772516', 'transparent')
}

function patientEffects(kit) {
  const desk = corner(kit, 2.95, 0, 4.92, PI)
  desk.b(0, 0.464, 0, 1.366, 0.86, 0.675, 0x785435, 'wood')
  desk.soft(0, 0.911, 0, 1.431, 0.065, 0.733, 0.018, 0x9a6843, 'wood')
  for (const s of sides) {
    desk.b(s * 0.322, 0.512, 0.344, 0.613, 0.672, 0.051, 0x9d6c41, 'wood')
    desk.b(s * 0.322, 0.525, 0.373, 0.521, 0.587, 0.038, 0x755233, 'wood')
    desk.b(s * 0.067, 0.727, 0.395, 0.057, 0.106, 0.033, brass, steel)
    desk.r([s * 0.067, 0.727, 0.399], [s * 0.067, 0.727, 0.451], 0.021, brass, 'polish')
  }
  radio(desk.nest(-0.211, 0.947, -0.064, 0.07), 0.884)
  thermos(desk.nest(0, 0.946, 0), 0.451, -0.124, 0x923a28)
  enamel(desk, 0.376, 0.946, 0.142)
  // Folded umbrella from the banquet and cotton coats left on the hooks.
  const coats = corner(kit, -2.75, 0, 4.93, PI)
  coats.b(0, 1.036, -0.231, 1.482, 1.992, 0.146, 0x496254, 'wood')
  for (const s of sides) coats.b(0.727 * s, 1.041, -0.049, 0.063, 2.069, 0.529, green, 'wood')
  for (const y of [0.208, 0.762, 2.036]) coats.b(0, y, -0.049, 1.512, 0.052, 0.54, green, 'wood')
  coats.r([-0.71, 1.889, 0.064], [0.71, 1.889, 0.064], 0.021, brass, steel)
  for (const [i, x] of [-0.38, 0.019, 0.338].entries()) {
    const { wire, b, a } = coats.nest(x, 0, 0)
    wire(
      [
        [-0.029, 1.854, 0.083],
        [-0.014, 1.907, 0.073],
        [0.037, 1.899, 0.067],
        [0.025, 1.825, 0.062],
        [0, 1.767, 0.06],
      ],
      0.009,
      metal,
      steel,
    )
    for (const s of sides) b(0.085 * s, 1.721, 0.074, 0.198, 0.025, 0.076, 0x81562f, 'wood', [0, 0, -0.43 * s])
    a(
      sheet(16, 9, (u, v) => [
        (u - 0.5) * (0.377 - 0.062 * v) + 0.039 * sin(v * 5 + i),
        0.86 + 0.858 * v - 0.086 * v * Math.abs(2 * u - 1),
        0.182 + 0.048 * sin(27 * u + 3 * v) + 0.022 * cos(6 * v + i),
      ]),
      [0, 0, 0],
      [0x537668, 0xb19862, 0xc1cbb6][i],
      'linen',
    )
  }
  coats.sign('衣 物', 0, 2.029, 0.22, 0.37, 0.067, '#281d19', '#b39e78')
  const umbrella = coats.nest(-0.573, 0, 0.239, 0.07)
  umbrella.wire(
    [
      [0, 0.972, 0],
      [0, 1.091, 0],
      [0.018, 1.152, 0],
      [0.081, 1.144, 0],
      [0.095, 1.092, 0],
    ],
    0.016,
    0x623e22,
    'wood',
  )
  umbrella.r([0, 0.297, 0], [0, 1.012, 0], 0.021, 0x932e1b, 'linen', 0.068)
  umbrella.r([0, 0.818, 0], [0, 0.844, 0], 0.061, 0x59382d, 'linen')
  umbrella.r([0, 0.083, 0], [0, 0.299, 0], 0.013, metal, steel)
  coats.soft(0.243, 0.561, 0.156, 0.697, 0.293, 0.286, 0.02, 0x814732, 'wood')
  coats.b(0.243, 0.656, 0.298, 0.673, 0.019, 0.008, brass, steel)
}

function oxygen(kit) {
  const g = corner(kit, 3.39, 0, -4.64, -PI / 2)
  const { b, r, wire, turn, sign } = g
  b(0, 1.024, -0.313, 1.091, 2.037, 0.099, green, steel)
  b(0, 0.116, -0.016, 1.102, 0.113, 0.69, metal, steel)
  for (const s of sides) {
    const x = 0.256 * s
    turn(
      x,
      0.175,
      0,
      [
        [0.162, 0],
        [0.191, 0.047],
        [0.191, 1.364],
        [0.176, 1.438],
        [0.111, 1.517],
        [0.062, 1.534],
        [0.062, 1.624],
        [0, 1.637],
      ],
      s === 1 ? 0x51909a : 0x52888b,
      steel,
      0.4,
      14,
    )
    r([x, 1.79, 0], [x, 1.964, 0], 0.039, brass, 'polish')
    r([x, 1.827, 0], [x, 1.827, 0.121], 0.021, brass, steel)
    r([x, 1.831, 0.089], [x, 1.831, 0.147], 0.076, metal, steel, 0.076, 0.41, 14)
    r([x, 1.831, 0.145], [x, 1.831, 0.15], 0.061, pale, paint, 0.061, 0.38, 14)
    b(x + 0.01, 1.846, 0.153, 0.006, 0.055, 0.004, red, paint, [0, 0, -0.45])
    g.ring(x, 1.96, 0, 0.079, 0.013, red, steel, true, 14)
    sign('医用氧', x, 1.416, 0.196, 0.204, 0.086, '#192521', 'transparent')
    wire(
      [
        [x, 1.911, 0],
        [x + s * 0.182, 1.828, 0.086],
        [x + s * 0.244, 1.284, 0.184],
        [x + s * 0.173, 0.702, 0.234],
        [x, 0.81, 0.249],
        [x, 1.279, 0.206],
      ],
      0.01,
      0x302f22,
    )
  }
  for (const h of [0.451, 1.215]) {
    b(0, h, 0.26, 1.018, 0.082, 0.051, green, steel)
    for (const s of sides) b(0.491 * s, h, 0, 0.039, 0.082, 0.556, metal, steel)
  }
}

function motors(kit) {
  const g = corner(kit, -3.36, 0, -4.45, PI / 2)
  const { b, r, sign, wire } = g
  b(0, 1.154, 0, 1.248, 2.308, 0.619, green, steel)
  b(0, 1.238, 0.312, 1.196, 2.118, 0.043, 0x7e8167, steel)
  b(0, 1.823, 0.346, 1.016, 0.67, 0.04, 0x46594e, steel)
  for (let j = -2; j <= 2; j++) r([j * 0.217, 2.074, -0.133], [j * 0.217, 3.41, -0.133], 0.047, metal, steel)
  for (const s of sides) {
    b(0.234 * s, 1.912, 0.377, 0.346, 0.202, 0.056, 0x988d60, steel)
    b(0.234 * s, 1.912, 0.412, 0.293, 0.156, 0.021, 0xcab778, paint)
    b(0.234 * s, 1.898, 0.424, 0.017, 0.121, 0.017, 0x352416, paint, [0, 0, -s * 0.459])
    for (let i = -1; i <= 1; i++) {
      const x = 0.236 * s + i * 0.123
      r([x, 1.662, 0.36], [x, 1.662, 0.413], 0.05, metal, steel)
      r(
        [x, 1.662, 0.407],
        [x, 1.662, 0.431],
        0.035,
        i === 1 && s < 0 ? 0xe24020 : i ? 0x3b3025 : 0x245243,
        i === 1 && s < 0 ? 'light' : paint,
      )
    }
  }
  b(0, 1.186, 0.362, 0.892, 0.248, 0.056, 0x4c4635, steel)
  sign('西泵 电源', 0, 1.186, 0.396, 0.866, 0.214, '#67251b', '#d2b575')
  for (let i = 0; i < 7; i++) b(0, 0.559 + i * 0.053, 0.36, 0.695, 0.027, 0.051, metal, steel, [0.22, 0, 0])
  wire(
    [
      [0.434, 2.271, 0.019],
      [0.588, 2.682, 0.111],
      [0.061, 2.737, 0.033],
      [-0.532, 2.731, -0.013],
      [-0.473, 2.206, -0.018],
    ],
    0.025,
    0x2c3129,
  )
}

export function furnish(kit) {
  enclosure(kit)
  wardBeds(kit)
  furniture(kit)
  floodgate(kit)
  ironDoor(kit)
  serviceRuns(kit)
  pumpWall(kit)
  nursingBoard(kit)
  drapery(kit)
  supplies(kit)
  patientEffects(kit)
  oxygen(kit)
  motors(kit)
}
