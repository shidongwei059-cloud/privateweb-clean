import * as T from 'three'
import { institution, rainWindow, locker, files, filing, radio, fluorescent, sheet } from './workshop.js'

const { PI, sin, cos } = Math
const shelving = [-1, 1].flatMap((s) => [1.14, -1.14, -3.42].map((z) => [s * 2.458, z, 2.739, 0.708]))

export const layout = {
  bounds: [-4.48, -7, 4.48, 5],
  spawn: [0, 3.7, 0, -0.12],
  blocks: [
    ...shelving,
    [-2.93, 4.56, 2.45, 0.85],
    [2.97, 4.59, 2.62, 0.79],
    [-1.78, 1.936, 2.074, 0.807],
    [1.74, 1.84, 1.04, 0.634],
    [0.133, -6.432, 2.898, 0.962],
    [1.049, -5.533, 0.532, 0.552],
    [-3.198, -6.464, 2.047, 0.982],
    [3.261, -6.477, 1.791, 0.899],
    [-2.95, -1.771, 1.168, 0.551],
    [1.59, -2.733, 0.729, 0.55],
    [3.2, -0.441, 1.242, 0.603],
  ],
  spots: {
    exit: [0, 1.26, 4.91, PI],
    hide: [-2.93, 1.23, 4.093, PI],
    clue: [-1.339, 0.897, 2.055, 0.083],
    puzzle: [0.05, 1.217, -5.964, 0],
    omen: [-3.17, 1.74, -6.829, 0],
    loot1: [-2.936, 0.766, -1.776, PI],
    loot2: [3.289, 0.878, -6.296, 0],
  },
  lights: [
    [-0.826, 2.39, 3.026, 0xffbc5d, 1.66, 5.2],
    [0, 2.424, -1.17, 0x8de6d8, 1.04, 4.7],
    [1.79, 1.764, -6.61, 0x7bbcfb, 1.7, 5.28],
    [-3.05, 1.361, -6.124, 0xff5239, 1.1, 2.67],
    [-0.75, 1.366, -6.244, 0xffb256, 1.22, 3.2],
    [4.13, 1.83, -0.091, 0x89b1dd, 1.23, 3.1],
  ],
}

const sides = [-1, 1]
const ink = 0x302720,
  copper = 0xb9804c,
  brass = 0xcbac65,
  black = 0x1d1d1b
const timber = 0xa56c44,
  olive = 0x535d4c,
  steel = 0x93917b,
  paper = 0xd5bd8e
const colors = [0xaf8050, 0x92603b, 0x4c6368, 0x857752, 0x82745b, 0xcba674, 0x863c31, 0x514e37]
const names = ['人事', '后勤', '病历', '财务', '设备', '病历']

function rack(g, index) {
  const { b, r, sign, nest } = g
  const side = index < 3 ? -1 : 1
  const beam = index % 2 ? 0x757963 : 0x646f63
  for (const s of sides) {
    for (const t of sides) {
      const x = s * 1.332,
        z = t * 0.332
      b(x, 1.246, z, 0.078, 2.492, 0.037, beam, 'steel')
      b(x + s * 0.022, 1.246, z - t * 0.039, 0.032, 2.487, 0.078, beam, 'steel')
      b(x, 0.063, z, 0.095, 0.117, 0.085, ink, 'steel')
      for (let i = 0; i <= 5; i++)
        r(
          [x, 0.154 + 0.454 * i, z],
          [x, 0.154 + 0.454 * i, z + t * 0.033],
          0.011,
          brass,
          'steel',
          0.01,
          0.52,
          5,
        )
    }
    b(0.103, 1.267, 0.328 * s, 0.057, 2.394, 0.036, beam, 'steel')
    b(-1.321 * s, 1.215, 0, 0.037, 2.327, 0.636, 0x37443f, 'steel')
    for (const t of sides) b(s * 1.354, 1.25, 0, 0.022, 2.352, 0.047, beam, 'steel', [0.256 * t, 0, 0])
    b(0, 2.433, 0.333 * s, 2.713, 0.086, 0.041, beam, 'steel')
    b(0, 0.162, 0.333 * s, 2.713, 0.059, 0.041, beam, 'steel')
  }
  const end = nest(-side * 1.391, 0, 0, (-side * PI) / 2)
  end.b(0, 1.825, 0, 0.461, 0.517, 0.043, 0x3c4538, 'steel')
  end.sign('0' + (index + 1), 0, 1.908, 0.027, 0.402, 0.251, '#312410', '#d6c8a0')
  end.sign(names[index] + '卷', 0, 1.681, 0.029, 0.405, 0.164, '#d7cca1', '#742819')
  b(0.914 * side, 2.196, 0.355, 0.471, 0.214, 0.038, olive, 'steel')
  sign(names[index] + '卷', 0.914 * side, 2.196, 0.377, 0.419, 0.161, '#29231d', '#c7b68e')
  sign('档案  0' + (index + 1), -0.619 * side, 2.433, 0.362, 0.407, 0.079, '#d7c5a6', '#7d291e')
  for (let level = 0; level < 6; level++) {
    const y = 0.154 + 0.454 * level
    b(0, y, 0, 2.639, 0.042, 0.659, beam, 'steel')
    if (level === 5) break
    for (let j = 0; j < 4; j++) {
      const choices = index * 5 + level * 2 + j * 3
      const x = -0.947 + j * 0.644
      const yy = y + 0.022
      const z = 0.023 * sin(choices)
      if (choices % 17 === 4) continue
      if (choices % 8 === 0) {
        files(nest(x, yy, z, (choices % 3) * 0.081), 0.497, 0.432, (choices % 3) + 5)
      } else if (choices % 5 === 1 || level === 0) {
        carton(nest(x, yy, z, sin(choices) * 0.026), 0.561, 0.323, 0.561, choices)
      } else {
        const count = choices % 3 === 0 ? 6 : 5
        const dx = 0.617 / count
        for (let k = 0; k < count; k++) {
          const height = 0.349 + 0.028 * cos(k * 7 + choices) - 0.013 * (k % 2)
          const tint = colors[(choices + Math.floor(k * 0.4)) % colors.length]
          const xx = x + dx * (k - (count - 1) / 2)
          const zz = z + 0.029 * sin(7 * k)
          // A ledger's faded spine and accession stripe read from both aisles.
          const lean = choices % 5 === 4 && k === count - 1 ? -0.116 : 0
          b(xx, yy + height / 2, zz, dx - 0.006, height, 0.531, tint, 'paper', [0, 0, lean])
          b(xx, yy + 0.222, zz, dx * 0.657, 0.136, 0.534, 0xdccfa6, 'paper', [0, 0, lean])
          b(xx, yy + 0.258, zz, dx * 0.473, 0.012, 0.541, choices % 2 ? ink : 0x8e3527, 'paint')
          b(xx, yy + 0.088, zz, dx * 0.383, 0.016, 0.539, ink, 'paint')
        }
      }
    }
  }
  // Binder string and a drooping paper seal on the newest sheaf.
  if (index % 3 !== 1) {
    b(0.022, 1.517, 0.369, 0.094, 0.71, 0.008, paper, 'paper', [0.019, 0, -0.279])
    b(0.022, 1.517, 0.371, 0.094, 0.71, 0.008, paper, 'paper', [-0.016, 0, 0.279])
    sign('封\n存', 0.008, 1.522, 0.385, 0.092, 0.168, '#b42e25', 'transparent')
  }
  for (let i = 0; i < 2; i++)
    if (index % 2 === 0 || i)
      carton(nest(-0.869 + i * 0.973, 2.459, 0.023, 0.119 * cos(index + i)), 0.709, 0.393, 0.542, index + i)
}

function carton({ b, sign }, w, h, d, num) {
  const color = num % 3 === 1 ? 0x987346 : 0xb58e5d
  b(0, h * 0.451, 0, w - 0.021, h * 0.899, d - 0.021, color, 'paper')
  b(0, h - 0.039, 0, w, 0.078, d, 0xb69261, 'paper')
  for (const s of sides) {
    b(s * w * 0.31, h / 2, 0, 0.021, h + 0.002, d + 0.006, 0x71603e, 'linen')
    b(0, h * 0.481, s * d * 0.5, 0.224, 0.102, 0.008, 0xd4c39d, 'paper')
  }
  sign('南纺卫生所', 0, h * 0.481, d / 2 + 0.009, 0.222, 0.073, '#463321', 'transparent')
}

function pendant({ r, turn, e, ring }, glow, drop) {
  r([0, drop, 0], [0, 0.029, 0], 0.009, black)
  turn(
    0,
    0.042,
    0,
    [
      [0.251, 0],
      [0.255, 0.016],
      [0.234, 0.025],
      [0.103, 0.094],
      [0.071, 0.144],
      [0.038, 0.149],
      [0.031, 0.229],
      [0, 0.229],
    ],
    olive,
    'steel',
  )
  turn(
    0,
    0.041,
    0,
    [
      [0, 0.102],
      [0.171, 0.047],
      [0.251, 0],
    ],
    0xc99246,
    'paint',
  )
  e(0, 0, 0, 0.058, 0.083, 0.058, glow, 'light')
  ring(0, 0.047, 0, 0.252, 0.006, copper, 'polish', true)
}

function indexDesk(g) {
  const { b, stool, soft, r, nest, turn } = g
  stool(0, 0, 0, 1.934, 0.846, 0.727, timber)
  b(0, 0.537, 0, 1.884, 0.549, 0.712, 0x724730, 'wood')
  soft(0, 0.86, 0, 2.061, 0.07, 0.804, 0.021, 0xb68151, 'wood')
  // Shallow wooden boxes for the card index.
  for (let i = -3; i <= 3; i++)
    for (let j = 0; j < 3; j++) {
      const x = i * 0.247,
        y = 0.358 + j * 0.179
      b(x, y, 0.367, 0.238, 0.173, 0.071, timber, 'wood')
      b(x, y + 0.017, 0.408, 0.118, 0.072, 0.015, brass, 'steel')
      b(x, y + 0.017, 0.415, 0.09, 0.043, 0.006, paper, 'paper')
      r([x, y - 0.036, 0.392], [x, y - 0.037, 0.439], 0.017, brass, 'polish')
    }
  files(nest(-0.714, 0.895, 0.061, 0.042), 0.376, 0.437, 6)
  files(nest(-0.418, 0.895, -0.089, -0.15), 0.294, 0.334, 4)
  const pen = nest(-0.059, 0.895, -0.131)
  pen.r([0, 0, 0], [0, 0.149, 0], 0.061, olive, 'steel')
  for (let j = 0; j < 7; j++)
    pen.r(
      [0, 0.038, 0],
      [0.074 * cos(j), 0.211 + 0.041 * sin(j), 0.065 * sin(j)],
      0.006,
      j % 3 ? 0x876c2e : black,
    )
  for (let i = 0; i < 2; i++) {
    const x = 0.19 - i * 0.139
    turn(
      x,
      0.895,
      0.249,
      [
        [0.048, 0],
        [0.048, 0.031],
        [0.018, 0.053],
        [0.013, 0.089],
        [0.028, 0.131],
        [0, 0.145],
      ],
      i === 0 ? 0x7b2419 : ink,
      'polish',
    )
  }
  b(0.71, 0.897, -0.208, 0.086, 0.005, 0.124, 0x5c4434, 'paper', [0, 0.18, 0])
  r([0.79, 0.902, 0.029], [0.743, 0.903, 0.286], 0.006, black, 'polish')
}

function ash(kit, g) {
  const { a, b, p, turn, nest } = g
  const [x, , z] = p(0, 0, 0)
  kit.shadow(x, z, 1.663, 1.352, 0.978)
  turn(
    0,
    0.008,
    0,
    [
      [0.223, 0],
      [0.271, 0.036],
      [0.317, 0.208],
      [0.332, 0.223],
      [0.299, 0.224],
      [0.244, 0.072],
      [0, 0.068],
    ],
    0x5d5143,
    'steel',
    0.64,
    25,
  )
  turn(
    0,
    0.104,
    0,
    [
      [0.253, 0],
      [0.216, 0.043],
      [0.189, 0.061],
      [0, 0.089],
    ],
    0x292625,
    'paint',
    0.01,
    15,
  )
  for (let i = 0; i < 24; i++) {
    const q = 2.399 * i,
      d = i < 12 ? 0.15 : 0.412 + 0.319 * Math.abs(sin(i))
    const yy = i < 12 ? 0.172 : 0.007 + 0.0003 * i
    const card = nest(d * sin(q), yy, d * cos(q), q * 1.32)
    const crumple = (u, v) => [
      0.183 * (u - 0.5),
      0.018 * sin(u * 7) * v * v + 0.014 + 0.041 * u ** 6 + v * v * (i < 12 ? 0.113 : 0.026),
      0.186 * (v - 0.5) + 0.025 * sin(9 * u) * v ** 5,
    ]
    card.a(sheet(6, 4, crumple), [0, 0, 0], i % 3 ? 0x87674a : 0xc9b182, 'paper')
    card.a(
      sheet(6, 1, (u, v) => crumple(u, 0.8 + 0.2 * v)),
      [0, 0.001, 0],
      0x2b211c,
      'paper',
    )
  }
  for (let i = 0; i < 79; i++) {
    const d = 0.301 + 0.481 * Math.abs(sin(i * 4))
    b(
      d * sin(i * 2.4),
      0.008,
      d * cos(i * 2.4),
      0.019,
      0.006,
      0.027 + 0.018 * cos(i),
      i % 3 ? black : 0x695649,
      'paper',
      [0, i * 0.653, 0],
    )
  }
  for (let i = 0; i < 14; i++) {
    const angle = (i * PI) / 7
    a(
      new T.OctahedronGeometry(0.018),
      [0.18 * sin(angle), 0.176, 0.194 * cos(angle)],
      i % 2 ? 0xdd481a : 0x862314,
      'light',
    )
  }
}

function playback(g) {
  const { b, stool, soft, wire, r, turn, sign, nest } = g
  stool(0, 0, 0, 2.779, 0.796, 0.892, olive, 'steel')
  b(0, 0.297, -0.196, 2.667, 0.088, 0.471, olive, 'steel')
  b(0, 0.42, -0.33, 2.681, 0.584, 0.109, olive, 'steel')
  b(0, 0.713, 0, 2.779, 0.179, 0.87, 0x775139, 'wood')
  soft(0, 0.829, 0, 2.865, 0.068, 0.961, 0.017, timber, 'wood')
  // A cassette stashed in the tabletop receiver, patched to the underground PA.
  radio(nest(-0.083, 0.863, 0.221), 1.064, true)
  const tx = nest(0.881, 0.863, 0.104)
  tx.soft(0, 0.152, 0, 0.644, 0.302, 0.417, 0.014, 0x646960, 'steel')
  tx.b(0, 0.154, 0.216, 0.614, 0.273, 0.024, 0x505049, 'steel')
  tx.b(-0.139, 0.181, 0.236, 0.244, 0.145, 0.021, 0xccb880, 'paper')
  for (let i = 0; i < 7; i++) tx.b(-0.227 + 0.029 * i, 0.209, 0.25, 0.005, 0.039, 0.007, black)
  tx.part(
    'meter',
    () => tx.b(-0.138, 0.176, 0.256, 0.006, 0.134, 0.009, ink, 'paint', [0, 0, 0.356]),
    [-0.1147, 0.114, 0.256],
  )
  for (const s of sides) {
    tx.r([0.148 + s * 0.059, 0.169, 0.216], [0.148 + s * 0.059, 0.169, 0.277], 0.048, black, 'polish')
    tx.b(0.148 + s * 0.059, 0.189, 0.279, 0.007, 0.037, 0.007, paper)
  }
  tx.sign('扩音机', 0.104, 0.061, 0.238, 0.186, 0.073, '#efe0bb', 'transparent')
  turn(
    -0.972,
    0.863,
    0.137,
    [
      [0.135, 0],
      [0.135, 0.021],
      [0.096, 0.043],
      [0.02, 0.052],
      [0, 0.053],
    ],
    olive,
    'steel',
  )
  wire(
    [
      [-0.971, 0.9, 0.137],
      [-1.081, 1.284, 0.083],
      [-1.03, 1.477, 0.132],
      [-0.914, 1.42, 0.201],
    ],
    0.023,
    steel,
    'steel',
  )
  r([-0.959, 1.445, 0.18], [-0.851, 1.379, 0.253], 0.061, black, 'steel', 0.063)
  for (let i = 0; i < 4; i++) {
    const x = 0.646 + 0.065 * i
    wire(
      [
        [x, 1.037, -0.049],
        [x, 1.256, -0.322],
        [x - 0.412, 1.364, -0.499],
        [x - 0.638, 1.817, -0.494],
        [x - 0.691, 2.893, -0.495],
      ],
      0.009,
      i % 2 ? black : 0x6b4531,
    )
  }
  b(-0.17, 1.969, -0.479, 1.241, 0.353, 0.073, 0x783d25, 'wood')
  sign('广播站', -0.17, 1.969, -0.438, 1.169, 0.304, '#f6dfaa', '#8e281a')
  for (const x of [-0.918, 0.775]) carton(nest(x, 0.341, -0.146), 0.541, 0.272, 0.342, 1)
}

function report(kit, g) {
  const { b, r, nest, sign, wire, turn } = g
  filing(g, 2.001, 0.893, 0.889, 4, 2)
  b(0, 1.738, -0.416, 0.933, 1.197, 0.065, 0x6b4936, 'wood')
  b(0, 1.741, -0.363, 0.859, 1.136, 0.044, 0x5a3925, 'wood')
  b(0, 1.741, -0.331, 0.761, 1.033, 0.026, 0xa99069, 'paper')
  sign('事故简报', 0, 2.128, -0.312, 0.642, 0.164, '#7a2119', 'transparent')
  b(0, 2.041, -0.306, 0.693, 0.007, 0.006, 0x8e231b)
  sign('南纺卫生所', 0, 1.965, -0.304, 0.621, 0.107, '#412113', 'transparent')
  sign('空置防空洞进水\n无人员伤亡', 0, 1.842, -0.304, 0.654, 0.151, '#302116', 'transparent')
  for (let i = 0; i < 5; i++) {
    b(-0.061 + 0.031 * sin(i), 1.729 - 0.074 * i, -0.303, 0.511 + 0.065 * sin(i), 0.046, 0.011, black, 'paper')
    b(0.254, 1.729 - 0.074 * i, -0.304, 0.098, 0.011, 0.004, ink)
  }
  sign('七月十五日', 0.129, 1.323, -0.301, 0.371, 0.091, '#492818', 'transparent')
  g.ring(0.198, 1.419, -0.29, 0.103, 0.006, 0xb12116, 'paint')
  for (const s of sides) {
    files(nest(0.724 * s, 0.893, -0.063, s * 0.175), 0.396, 0.482, s > 0 ? 7 : 4)
    const x = s * 0.374
    const top = s > 0 ? 1.156 : 1.219
    turn(
      x,
      0.893,
      0.236,
      [
        [0.082, 0],
        [0.091, 0.011],
        [0.056, 0.053],
        [0, 0.053],
      ],
      brass,
      'polish',
    )
    r([x, 0.929, 0.236], [x, top, 0.236], 0.046, 0xaa3123, 'paint')
    r([x, top, 0.236], [x, top + 0.014, 0.236], 0.004, ink)
    kit.flame(...g.p(x, top + 0.013, 0.236), 0.184)
  }
  wire(
    [
      [-0.51, 2.289, -0.452],
      [0, 2.61, -0.448],
      [0.51, 2.289, -0.452],
    ],
    0.007,
    ink,
  )
  turn(
    0,
    0.893,
    0.184,
    [
      [0.084, 0],
      [0.121, 0.138],
      [0.126, 0.145],
      [0.089, 0.112],
      [0, 0.113],
    ],
    0x735025,
    'polish',
  )
  for (let i = -2; i <= 2; i++) r([0, 0.993, 0.184], [i * 0.042, 1.32, 0.162 + i * 0.036], 0.003, 0xab3522)
}

export function furnish(kit) {
  const g = institution(kit, layout, 'archive', 3.267)
  const { b, nest, wire, r } = g
  for (let i = 0; i < shelving.length; i++) {
    const [x, z] = shelving[i]
    rack(nest(x, 0, z), i)
  }
  rainWindow(nest(2.594, 0, -7), 2.729, 1.036, 2.739, true)
  rainWindow(nest(4.48, 0, -0.041, -PI / 2), 1.497, 1.304, 2.588, true)
  for (const z of [1.139, -1.138, -3.42]) {
    b(0, 3.151, z, 8.961, 0.264, 0.296, 0xab967b, 'plaster')
    for (const s of sides) b(s * 4.378, 1.585, z, 0.203, 3.17, 0.223, 0xb3a28b, 'wall')
  }
  locker(nest(-2.93, 0, 4.56, PI), 2.413, 4, 0.799)
  filing(nest(2.97, 0, 4.59, PI), 2.562, 2.0, 0.738, 4, 5)
  for (let i = -1; i <= 1; i++)
    carton(nest(2.956 + 0.702 * i, 2.001, 4.575, PI + 0.13 * sin(i)), 0.62, 0.421, 0.57, i + 1)
  filing(nest(3.261, 0, -6.477), 1.756, 0.876, 0.819, 3, 2)
  files(nest(2.68, 0.876, -6.418, -0.126), 0.354, 0.456, 5)
  files(nest(3.841, 0.876, -6.602, 0.083), 0.372, 0.417, 3)
  filing(nest(-2.95, 0, -1.771, PI), 1.167, 0.764, 0.535, 2, 2)
  indexDesk(nest(-1.78, 0, 1.936))
  report(kit, nest(-3.17, 0, -6.464))
  playback(nest(0.133, 0, -6.432))
  ash(kit, nest(1.738, 0, 1.974))
  g.stool(1.049, 0, -5.533, 0.489, 0.486, 0.489, timber)
  g.soft(1.049, 0.479, -5.533, 0.51, 0.079, 0.522, 0.026, timber, 'wood')
  carton(nest(1.59, 0, -2.733), 0.714, 0.44, 0.531, 0)
  carton(nest(1.616, 0.44, -2.733, 0.114), 0.62, 0.351, 0.463, 2)
  carton(nest(2.869, 0, -0.441, -0.073), 0.548, 0.433, 0.563, 4)
  carton(nest(3.503, 0, -0.441), 0.641, 0.414, 0.581, 1)
  files(nest(3.393, 0.414, -0.441, 0.189), 0.392, 0.403, 7)
  pendant(nest(-0.826, 2.39, 3.026), 0xffce70, 0.877)
  pendant(nest(-0.749, 2.129, -6.024), 0xffae5a, 1.138)
  fluorescent(nest(0, 2.523, -1.169, PI / 2), 0.537, 0xc9ebce)
  for (let i = 0; i < 3; i++) {
    const x = -0.223 + i * 0.11
    r([x, 3.018, -6.71], [x, 3.018, 4.924], 0.028, olive, 'steel')
    wire(
      [
        [-4.381, 2.898, 2.288 + i * 0.053],
        [-2.292, 2.69 - i * 0.085, 2.33],
        [x, 3.012, 2.156],
        [2.225, 2.697 - i * 0.072, 2.443],
        [4.379, 2.941, 2.319],
      ],
      0.011,
      ink,
    )
  }
  for (let i = 0; i < 14; i++) {
    const x = 0.188 + 0.567 * sin(i * 5.8)
    const z = -2.42 + 1.264 * cos(i * 2.49)
    b(x, 0.006 + i * 0.0004, z, 0.207, 0.003, 0.285, i % 3 ? 0xb19b7a : 0x8d6f48, 'paper', [0, i * 0.756, 0])
    kit.shadow(x, z, 0.512, 0.483, 0.387)
  }
}
