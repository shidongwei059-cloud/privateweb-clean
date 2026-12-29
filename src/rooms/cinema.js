import { platform } from './cinema-stage.js'
import { auditorium } from './cinema-seats.js'
import { corner, sheet } from './workshop.js'
import { door, cloakroom, table, mug, flatPrint } from './playhouse-kit.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const rows = Array.from({ length: 7 }, (_, i) => -2.04 + 1.28 * i)
const half = PI / 2
const wood = 0x874835,
  brass = 0xd49b55,
  iron = 0x413a31,
  black = 0x1d1d1c,
  green = 0x427365

// The even numbers are on the right, counting outwards from the aisle.
// The last row is reached directly from the entrance and the rear cross-aisle.
export const layout = {
  bounds: [-6.8, -9.5, 6.8, 9.5],
  spawn: [0, 8.12, 0, 0.055],
  blocks: [
    ...rows.flatMap((z) => sides.map((s) => [2.85 * s, z, 3.7, 0.66, 1.07])),
    [0, -8.58, 13.6, 1.84, 0.58],
    ...sides.map((s) => [6.68 * s, 0, 0.24, 19, 7.3]),
    [0, 9.4, 13.6, 0.2, 7.3],
    [5.03, 8.96, 1.48, 0.8, 2.22],
    [-6.124, 4.1, 0.79, 1.55, 0.88],
    [6.29, -2.1, 0.79, 1.55, 0.88],
  ],
  spots: {
    exit: [0, 1.24, 9.32, PI],
    booth: [-4.75, 1.24, 9.32, PI],
    wings: [6.62, 1.24, -5.61, -half],
    seat: [1.95, 0.95, 5.94, 0],
    screen: [0, 1.46, -7.87, 0],
    hide: [5.03, 1.17, 8.55, PI],
    loot1: [-6.22, 0.88, 4.1, half],
    loot2: [6.22, 0.88, -2.1, -half],
  },
  lights: [
    [0, 3.32, -6.51, 0xb1dff6, 4.81, 10.6],
    [-4.64, 3.35, -6.12, 0xff7341, 5.31, 6.4],
    [4.94, 3.12, -5.73, 0xff8e4c, 5.51, 6.75],
    [-4.1, 3.67, 3.64, 0x7abaf3, 5.7, 10.13],
    [1.98, 2.71, 6.84, 0xffc482, 2.79, 7.54],
    [2.54, 3.44, -0.43, 0xa7d2e1, 4.42, 9.69],
  ],
}

function wall(g, w) {
  const { b, r, a } = g
  b(0, 1.65, -0.08, w, 3.3, 0.16, 0xd3c6a4, 'wall')
  b(0, 5.3, -0.08, w, 4, 0.16, 0xbaad94, 'plaster')
  b(0, 0.65, 0.013, w, 1.3, 0.035, 0x688d77, 'plaster')
  b(0, 1.3, 0.033, w, 0.047, 0.05, 0x263931, 'paint')
  b(0, 1.346, 0.033, w, 0.014, 0.022, 0x344236, 'paint')
  b(0, 0.083, 0.047, w, 0.166, 0.058, 0x473f32, 'steel')
  for (const y of [3.35, 6.79]) {
    b(0, y, 0.061, w, 0.208, 0.132, wood, 'wood')
    b(0, y - 0.073, 0.129, w, 0.023, 0.02, brass, 'steel')
  }
  // Discoloured waterline left by the 1997 flood.
  for (const [dy, c] of [
    [0, 0x496956],
    [-0.033, 0x628878],
  ]) {
    a(
      sheet(155, 1, (u, v) => [
        (u - 0.5) * w,
        v * (dy + 0.727 + 0.017 * sin(137 * u) + 0.008 * sin(274 * u) + 0.009 * cos(331 * u)),
        0.037 - dy * 0.1,
      ]),
      [0, 0, 0],
      c,
      'wet',
    )
  }
  r([-w / 2, 3.07, 0.079], [w / 2, 3.07, 0.079], 0.018, iron, 'steel')
  for (let i = -4; i <= 4; i++) b(i * w * 0.113, 3.07, 0.073, 0.071, 0.078, 0.088, iron, 'steel')
}

function clerestory(g, boarded) {
  const { b, r } = g
  b(0, 0, 0.026, 2.52, 2.285, 0.071, 0x3f3226, 'wood')
  b(0, 0, 0.076, 2.29, 2.071, 0.031, boarded ? 0x536f7e : 0x8acbfe, 'window')
  for (let i = -2; i <= 2; i++) {
    b(i * 0.577, 0, 0.119, i ? 0.044 : 0.111, 2.155, 0.056, iron, 'steel')
    b(0, i * 0.522, 0.118, 2.328, 0.043, 0.059, iron, 'steel')
  }
  for (const s of sides) {
    b(1.207 * s, 0, 0.113, 0.117, 2.262, 0.103, wood, 'wood')
    b(0, 1.094 * s, 0.129, 2.41, 0.117, 0.118, wood, 'wood')
  }
  b(0, -1.19, 0.129, 2.751, 0.117, 0.286, 0xa18a6c, 'plaster')
  if (boarded) {
    for (let j = -1; j <= 1; j++)
      b(0, j * 0.671, 0.218, 2.784, 0.527, 0.063, j === 0 ? 0x594133 : wood, 'wood', [
        0,
        0,
        0.12 * sin(j * 4 + 1),
      ])
    b(0.51, 0.043, 0.283, 0.171, 2.297, 0.069, 0x795135, 'wood', [0, 0, -0.16])
  } else {
    r([-1.43, 1.264, 0.21], [1.43, 1.264, 0.21], 0.023, brass, 'steel')
  }
}

function sconce(g, lit) {
  const { b, r } = g
  b(0, 0, 0.012, 0.279, 0.53, 0.086, iron, 'steel')
  b(0, 0, 0.078, 0.198, 0.411, 0.084, lit ? 0xffbd74 : 0x3a473f, lit ? 'light' : 'glass')
  for (const s of sides) {
    b(0, s * 0.227, 0.08, 0.263, 0.053, 0.161, brass, 'steel')
    b(0.076 * s, 0, 0.128, 0.017, 0.421, 0.018, iron, 'steel')
  }
  b(0, 0, 0.128, 0.209, 0.025, 0.03, iron, 'steel')
  r([0, 0.21, 0.02], [0, 0.86, 0.02], 0.019, iron, 'steel')
}

function ceiling(kit) {
  const { box: b, rod: r, wire } = kit
  b(0, 7.39, 0, 13.9, 0.18, 19.3, 0x8a897b, 'plaster')
  for (let j = -4; j <= 4; j++) b(j * 1.48, 7.244, 0, 0.11, 0.173, 19, 0x5b5344, 'steel')
  for (const z of [-7.34, -3.65, 0, 3.65, 7.34]) {
    b(0, 7.092, z, 13.56, 0.42, 0.331, 0x7e8478, 'plaster')
    b(0, 6.79, z, 13.56, 0.151, 0.331, 0x614634, 'wood')
    for (const s of sides) {
      b(s * 6.69, 3.51, z, 0.25, 7.02, 0.35, 0xb8b398, 'plaster')
      b(s * 6.69, 0.65, z, 0.28, 1.31, 0.402, 0x6d8574, 'plaster')
      b(s * 6.656, 1.31, z, 0.322, 0.073, 0.463, green, 'steel')
      b(s * 6.634, 3.35, z, 0.36, 0.19, 0.503, wood, 'wood')
      b(s * 6.566, 6.33, z, 0.522, 0.753, 0.551, 0x927554, 'wood')
      b(s * 5.531, 6.254, z, 2.325, 0.196, 0.243, wood, 'wood', [0, 0, -s * 0.478])
      if (Math.abs(z) < 7) {
        sconce(corner(kit, s * 6.555, 2.344, z, -s * half), z !== 0 || s > 0)
        // Ceiling-hung steel shades with caged opal lamps.
        const x = 3.237 * s,
          h = 4.37 + (z === 0 ? 0.24 : 0)
        r([x, h + 0.17, z], [x, 6.73, z], 0.019, black, 'steel')
        r([x, 6.573, z], [x, 6.729, z], 0.113, iron, 'steel', 0.161)
        r([x, h + 0.196, z], [x, h + 0.269, z], 0.084, brass, 'steel')
        r([x, h + 0.064, z], [x, h + 0.21, z], 0.284, green, 'steel', 0.084, 0.33, 12)
        r([x, h + 0.041, z], [x, h + 0.069, z], 0.293, iron, 'steel', 0.294, 0.33, 12)
        r([x, h + 0.032, z], [x, h + 0.044, z], 0.261, 0xecd2a8, 'paint')
        const on = z !== 0 && s < 0 === z > 0
        r([x, h - 0.217, z], [x, h + 0.04, z], 0.083, on ? 0xffdf9a : 0x928065, on ? 'light' : 'paint', 0.122)
        for (const d of sides)
          b(x + 0.091 * d, h - 0.096, z, 0.022, 0.307, 0.034, iron, 'steel', [0, 0, -0.219 * d])
        r([x, h - 0.247, z], [x, h - 0.217, z], 0.105, iron, 'steel', 0.112)
      }
    }
  }
  for (const s of sides) {
    const x = 4.99 * s
    wire(
      [
        [x, 6.76, -7.23],
        [x - 0.183, 6.413, -5.48],
        [x, 6.688, -3.65],
        [x + 0.07, 5.546, -2.62],
        [x + 0.239, 6.495, 0],
        [x, 6.348, 1.894],
        [x, 6.574, 3.659],
        [x + 0.151, 6.079, 5.67],
        [x, 6.704, 7.374],
      ],
      0.018,
      black,
      'steel',
    )
    // Stationary three-blade industrial fans, each stopped at a different angle.
    for (const z of [-1.86, 5.46]) {
      r([x, 5.323, z], [x, 7.277, z], 0.029, iron, 'steel')
      r([x, 5.224, z], [x, 5.426, z], 0.18, 0x4e5d50, 'steel', 0.133)
      r([x, 5.199, z], [x, 5.233, z], 0.099, brass, 'steel', 0.154)
      for (let j = 0; j < 3; j++) {
        const rot = (2 * PI * j) / 3 + s * z
        b(x + 0.579 * cos(rot), 5.323, z - 0.579 * sin(rot), 1.049, 0.023, 0.192, 0x768072, 'steel', [
          0.181,
          rot,
          0,
          'YXZ',
        ])
      }
    }
  }
}

function house(kit) {
  const { box: b, shadow } = kit
  b(0, -0.071, 0, 13.62, 0.142, 19.02, 0xb5b5aa, 'floor')
  for (const s of sides) {
    wall(corner(kit, 0, 0, s * 9.5, s > 0 ? PI : 0), 13.6)
    wall(corner(kit, s * 6.8, 0, 0, -s * half), 19)
    for (const z of [-5.49, -1.83, 1.83, 5.49]) {
      const g = corner(kit, s * 6.8, 0, z, -s * half)
      clerestory(g.nest(0, 4.967, 0), s > 0 ? z < 4 : z < 0)
    }
    // Painted borders of the long aisle are rubbed away near the stage.
    for (const x of [0.836, 0.899, 4.889]) {
      b(s * x, 0.002, 2.581, x < 0.86 ? 0.016 : 0.036, 0.003, 10.114, 0xa68a59, 'wet')
    }
    for (let j = -3; j <= 3; j++)
      b(s * (0.902 + 0.984 * (j + 3)), 0.001, 0, 0.008, 0.0019, 18.917, 0x453f32, 'wet')
  }
  for (let j = -7; j <= 9; j++) b(0, 0.001, j * 0.978 - 0.068, 13.575, 0.0017, 0.009, 0x383129, 'wet')
  ceiling(kit)
  for (const [x, z, w, d] of layout.blocks) shadow(x, z, w * 1.61, d * 1.84, 0.74)
}

function projectionPort(g) {
  const { b, r, ring, sign } = g
  b(0, 4.709, 0.021, 5.761, 1.771, 0.108, 0x3b342a, 'wood')
  b(0, 4.711, 0.089, 5.533, 1.527, 0.057, 0x292925, 'linen')
  for (const s of [-2, -1, 0, 1, 2]) {
    const x = 1.064 * s
    b(x, 4.557, 0.129, 0.894, 0.697, 0.096, iron, 'steel')
    b(x, 4.557, 0.183, 0.749, 0.537, 0.031, s === 0 ? black : 0x554c3e, s === 0 ? 'paint' : 'glass')
    b(x, 5.069, 0.181, 0.971, 0.249, 0.084, 0x7a623b, 'wood')
    for (let j = 0; j < 3; j++) b(x, 5.014 + j * 0.056, 0.229, 0.788, 0.023, 0.027, black)
    if (s !== 0) b(x, 4.553, 0.19, 0.034, 0.538, 0.039, iron, 'steel')
  }
  b(0, 4.129, 0.181, 5.798, 0.118, 0.351, wood, 'wood')
  b(0, 5.62, 0.087, 5.973, 0.108, 0.23, wood, 'wood')
  r([0, 4.551, 0.164], [0, 4.551, 0.345], 0.202, black, 'steel', 0.168, 0.3, 18)
  ring(0, 4.551, 0.342, 0.164, 0.021, brass, 'polish', false, 20)
  r([0, 4.551, 0.345], [0, 4.551, 0.365], 0.149, 0x384a4c, 'glass', 0.149, 0.45, 18)
  r([0.524, 4.591, 0.125], [0.524, 4.591, 0.215], 0.047, 0xeb3922, 'light')
  for (const [i, ch] of Array.from('南纺工人礼堂').entries()) {
    const x = (i - 2.5) * 1.024
    b(x, 6.115, 0.108, 0.832, 0.832, 0.115, 0x9b281c, 'paint')
    sign(ch, x, 6.115, 0.174, 0.798, 0.798, '#efd383', '#77251c')
  }
}

function serviceDesk(kit, side, z) {
  const g = corner(kit, side > 0 ? 6.29 : -6.124, 0, z, -side * half)
  const { b, sign, nest } = g
  table(g, 1.55, 0.88, 0.78)
  const label = side > 0 ? '供 应 处' : '登 记 处'
  for (const x of [-0.343, 0.343]) b(x, 1.808, -0.521, 0.036, 0.084, 0.344, iron, 'steel')
  b(0, 1.818, -0.372, 1.239, 0.353, 0.056, iron, 'steel')
  sign(label, 0, 1.818, -0.338, 1.184, 0.291, '#7a160e', '#c19b6c')
  b(0, 2.458, -0.417, 0.902, 0.106, 0.365, green, 'steel')
  b(0, 2.393, -0.289, 0.769, 0.043, 0.069, 0xffcf8a, 'light')
  mug(nest(0.563, 0.881, -0.071, 0.151))
  for (let i = 0; i < 3; i++) {
    const book = nest(-0.485, 0.906 + i * 0.053, -0.022, i * 0.155 - 0.117)
    book.b(0, 0, 0, 0.254, 0.047, 0.318, i % 2 ? 0x754735 : 0x9d8149, 'wood')
    book.b(0.009, 0, 0.005, 0.243, 0.038, 0.312, 0xd1c397, 'paper')
  }
  flatPrint(kit, nest(-0.493, 1.037, -0.022, 0.199), '南纺\n名册', 0.105, 0.135, '#28170d', '#d7bd83')
}

function blockedExit(g) {
  const { b, sign } = g
  b(0, 1.2, 0.091, 1.919, 2.41, 0.187, 0x3c3730, 'steel')
  for (const s of sides) {
    b(0.432 * s, 1.157, 0.173, 0.846, 2.297, 0.051, green, 'steel')
    b(0.432 * s, 1.821, 0.211, 0.503, 0.614, 0.03, 0x203138, 'glass')
    b(0.432 * s, 0.987, 0.236, 0.788, 0.063, 0.068, brass, 'steel')
    b(0.068 * s, 1.33 + s * 0.13, 0.293, 2.33, 0.237, 0.056, wood, 'wood', [0, 0, s * 0.44])
  }
  b(0, 2.713, 0.069, 1.371, 0.401, 0.13, iron, 'steel')
  sign('安 全 出 口', 0, 2.713, 0.141, 1.274, 0.321, '#cccda3', '#2f5938')
  sign('水深　封闭', 0.17, 1.298, 0.337, 0.76, 0.221, '#98231b', '#dcc693', -0.122)
}

// Rain's registration sheets, a half-empty fire cabinet and a flask left
// under the seats. The curled notices use the same printed atlas as the ticket.
function remnants(kit) {
  for (const [x, z, yaw] of [
    [-2.453, 9.5, PI],
    [2.596, 9.5, PI],
    [-6.8, -1.81, half],
    [6.8, 1.81, -half],
  ]) {
    const { b } = corner(kit, x, 1.964, z, yaw)
    b(0, 0, 0.109, 1.108, 1.474, 0.086, 0x614532, 'wood')
    b(0, 0, 0.157, 1.038, 1.396, 0.022, brass, 'steel')
    b(0, 0, 0.172, 0.977, 1.337, 0.021, 0x2a2119, 'paint')
  }
  const g = corner(kit, -6.8, 0, 6.191, half)
  const { b, r, sign } = g
  b(0, 0.969, 0.122, 0.684, 1.366, 0.164, 0x89291e, 'steel')
  b(0, 0.941, 0.197, 0.576, 0.884, 0.028, black, 'paint')
  b(0, 0.952, 0.217, 0.525, 0.831, 0.02, 0x73544d, 'glass')
  b(-0.24, 0.879, 0.236, 0.028, 0.23, 0.049, brass, 'polish')
  sign('消 火 栓', 0, 1.499, 0.213, 0.504, 0.157, '#eac9a9', '#822418')
  for (const h of [0.424, 1.467]) b(0.335, h, 0.192, 0.031, 0.136, 0.059, iron, 'steel')
  r([0, 1.624, 0.079], [0, 3.086, 0.079], 0.058, 0xa82d1e, 'steel')
  const flask = corner(kit, -1.441, 0, 5.637, 0.451)
  flask.turn(
    0,
    0,
    0,
    [
      [0.083, 0],
      [0.09, 0.036],
      [0.087, 0.266],
      [0.081, 0.279],
      [0.048, 0.311],
      [0.041, 0.328],
      [0.038, 0.331],
    ],
    0x89a38b,
    'steel',
    0.42,
    12,
  )
  flask.r([0, 0.318, 0], [0, 0.354, 0], 0.041, 0x886039, 'wood')
  flask.wire(
    [
      [0.075, 0.251, 0],
      [0.141, 0.237, 0],
      [0.139, 0.095, 0],
      [0.071, 0.104, 0],
    ],
    0.012,
    iron,
    'steel',
  )
  flask.sign('★', 0, 0.179, 0.09, 0.076, 0.074, '#971e0f', 'transparent')
  for (const [x, z, yaw] of [
    [1.34, 9.5, PI],
    [-6.8, -4.234, half],
    [6.8, -4.211, -half],
  ]) {
    const panel = corner(kit, x, 1.472, z, yaw)
    panel.b(0, 0, 0.06, 0.291, 0.262, 0.106, 0xc9b68a, 'steel')
    for (const s of sides)
      panel.b(0.067 * s, 0, 0.123, 0.081, 0.114, 0.053, 0x897255, 'paint', [0.191 * s, 0, 0])
    panel.r([0, 0.128, 0.061], [0, 1.59, 0.061], 0.019, iron, 'steel')
  }
}

function furniture(kit) {
  door(corner(kit, 0, 0, 9.445, PI), false, false, '前 厅')
  door(corner(kit, -4.75, 0, 9.445, PI), false, false, '放 映 间')
  door(corner(kit, 6.745, 0, -5.61, -half), false, false, '后 台')
  blockedExit(corner(kit, -6.8, 0, -5.61, half))
  projectionPort(corner(kit, 0, 0, 9.5, PI))
  cloakroom(corner(kit, 5.03, 0, 8.96, PI), 1.48, 0.8, '更 衣 柜')
  serviceDesk(kit, -1, 4.1)
  serviceDesk(kit, 1, -2.1)
  for (const s of sides) {
    const g = corner(kit, 6.8 * s, 0, -6.991, -s * half)
    g.b(0, 3.311, 0.164, 0.546, 5.283, 0.054, 0x8e211a, 'linen')
    g.b(0, 5.93, 0.18, 0.645, 0.054, 0.088, brass, 'steel')
    g.sign(s > 0 ? '振\n兴\n南\n纺' : '团\n结\n奋\n斗', 0, 3.561, 0.199, 0.462, 4.064, '#fdcf77', '#791d14')
  }
}

export function furnish(kit) {
  house(kit)
  platform(kit)
  furniture(kit)
  remnants(kit)
  auditorium(kit, rows)
}
