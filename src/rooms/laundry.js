import * as T from 'three'
import { institution, rainWindow, locker, filing, sheet } from './workshop.js'

const { PI, sin, cos } = Math

export const layout = {
  bounds: [-4.84, -4.66, 4.84, 5],
  spawn: [0, 3.7, 0, -0.12],
  blocks: [
    [-3.39, -3.194, 2.221, 2.228],
    [-4.133, 1.274, 1.331, 4.082],
    [-2.646, 4.461, 2.257, 0.941],
    [3.372, 4.53, 2.484, 0.824],
    [-1.115, -3.937, 1.428, 1.257],
    [0.258, -4.433, 1.107, 0.429],
    [2.594, -3.968, 3.214, 1.254],
    [4.266, -0.021, 0.903, 3.213],
    [4.269, 2.768, 0.953, 1.121],
    [-1.401, 1.072, 1.534, 0.883],
    [1.604, -0.717, 0.782, 2.222],
    [-0.797, -1.372, 1.581, 0.697],
  ],
  spots: {
    exit: [0, 1.26, 4.91, PI],
    hide: [-2.646, 1.24, 3.949, PI],
    clue: [1.425, 0.867, -0.393, -0.095],
    puzzle: [0.258, 1.445, -4.243, 0],
    omen: [-0.768, 1.724, -1.265, 0],
    loot1: [4.064, 0.932, 2.768, -PI / 2],
    loot2: [3.104, 0.856, 4.403, PI],
  },
  lights: [
    [-3.8, 2.231, 0.881, 0x78cbff, 1.84, 5.68],
    [-3.18, 0.75, -1.978, 0xff5b22, 1.94, 3.75],
    [-0.124, 2.382, -2.928, 0x86eace, 1.48, 5.21],
    [1.164, 2.39, 1.579, 0xffd79d, 1.58, 5.273],
    [4.352, 2.042, -0.057, 0x81beee, 1.69, 4.84],
    [-2.123, 2.305, 3.763, 0x7cb6b2, 0.66, 3.34],
  ],
}

const sides = [-1, 1]
const black = 0x202523,
  iron = 0x525c55,
  chrome = 0xb8b9a7,
  brass = 0xb68b4c,
  green = 0x427367
const ivory = 0xd7d5ba,
  rust = 0x8c4d2e,
  blue = 0x447284,
  red = 0xa42819
const roof = 3.57

function pendant({ r, turn, e, ring }, drop, glow) {
  r([0, drop, 0], [0, 0.054, 0], 0.013, black)
  turn(
    0,
    0.049,
    0,
    [
      [0.224, 0],
      [0.221, 0.031],
      [0.112, 0.084],
      [0.063, 0.146],
      [0.053, 0.176],
      [0.031, 0.192],
      [0, 0.192],
    ],
    green,
    'steel',
  )
  turn(
    0,
    0.048,
    0,
    [
      [0.01, 0.119],
      [0.122, 0.057],
      [0.221, 0.001],
    ],
    ivory,
    'paint',
  )
  e(0, 0, 0, 0.065, 0.095, 0.065, glow, 'light')
  // Caged enamel lights over the wet benches.
  for (const [y, d] of [
    [0.058, 0.223],
    [-0.067, 0.123],
    [-0.118, 0.077],
  ])
    ring(0, y, 0, d, 0.0065, iron, 'steel', true)
  for (let i = 0; i < 10; i++) {
    const t = (PI * i) / 5
    r(
      [0.186 * sin(t), 0.076, 0.186 * cos(t)],
      [0.076 * sin(t), -0.122, 0.076 * cos(t)],
      0.004,
      iron,
      'steel',
      0.004,
      0.45,
      5,
    )
  }
}

function gauge({ b, r, ring, sign }, x, y, z, size = 0.134, ang = -0.48) {
  r([x, y, z], [x, y, z + 0.071], size, iron, 'steel', size, 0.53, 24)
  r([x, y, z + 0.069], [x, y, z + 0.076], size * 0.92, ivory, 'paper', size * 0.92, 0.37, 24)
  ring(x, y, z + 0.073, size * 0.98, 0.009, brass, 'polish')
  for (let i = -8; i <= 8; i++) {
    const a = i * 0.284
    b(
      x + size * 0.759 * sin(a),
      y + size * 0.759 * cos(a),
      z + 0.079,
      0.003,
      i % 4 ? 0.014 : 0.025,
      0.004,
      i > 5 ? red : black,
      'paint',
      [0, 0, -a],
    )
  }
  sign('MPa', x, y - 0.032, z + 0.08, size * 1.047, size * 0.377, '#291f17', 'transparent')
  b(
    x + sin(ang) * size * 0.292,
    y + cos(ang) * size * 0.292,
    z + 0.085,
    0.007,
    0.886 * size,
    0.008,
    0x801d13,
    'paint',
    [0, 0, -ang],
  )
  r([x, y, z + 0.082], [x, y, z + 0.096], 0.014, black)
}

function wheel({ r, ring }, x, y, z, d = 0.16) {
  r([x, y, z - 0.129], [x, y, z + 0.007], d * 0.219, brass, 'steel')
  r([x, y, z], [x, y, z + 0.034], d * 0.263, red, 'steel', d * 0.222, 0.57, 6)
  ring(x, y, z, d, 0.018, red, 'polish', false, 32)
  for (let i = 0; i < 5; i++) {
    const t = i * PI * 0.4 + 0.123
    r([x, y, z], [x + d * sin(t), y + d * cos(t), z], 0.012, red, 'polish', 0.009, 0.5, 6)
  }
}

function boiler(g) {
  const { b, e, r, ring, turn, wire, sign } = g
  b(0, 0.119, 0, 2.197, 0.237, 2.201, 0x66685d, 'wet')
  turn(
    0,
    0.178,
    0,
    [
      [0.884, 0],
      [0.948, 0.096],
      [0.945, 0.249],
      [0.902, 0.288],
      [0.896, 2.101],
      [0.881, 2.213],
      [0.796, 2.337],
      [0.674, 2.431],
      [0.492, 2.482],
      [0.288, 2.517],
      [0, 2.528],
    ],
    0x634d3f,
    'steel',
    0.48,
    42,
  )
  for (const y of [0.402, 1.212, 2.182, 2.282]) {
    r([0, y - 0.039, 0], [0, y + 0.039, 0], 0.934, iron, 'steel', 0.936, 0.63, 42)
    if (y > 2.26) continue
    for (let i = -8; i <= 8; i++) {
      const t = i * 0.264
      r(
        [0.93 * sin(t), y, 0.93 * cos(t)],
        [0.956 * sin(t), y, 0.956 * cos(t)],
        0.021,
        0x997e5b,
        'steel',
        0.019,
        0.61,
        6,
      )
    }
  }
  r([0, 2.494, 0], [0, roof, 0], 0.316, 0x4c4b46, 'steel', 0.314, 0.48, 22)
  for (const y of [2.712, 2.828, 3.378])
    r([0, y - 0.04, 0], [0, y + 0.04, 0], 0.371, iron, 'steel', 0.371, 0.58, 24)
  // Ember bed behind the furnace's cast iron grate.
  b(0, 0.724, 0.881, 0.953, 0.788, 0.208, 0x434843, 'steel')
  b(0, 0.753, 0.993, 0.818, 0.642, 0.048, black, 'steel')
  b(0, 0.681, 1.035, 0.698, 0.331, 0.017, 0xe24211, 'light')
  for (let i = 0; i < 19; i++)
    e(
      0.294 * sin(i * 2),
      0.608 + 0.056 * cos(i * 1.8),
      1.038,
      0.083,
      0.077 + 0.047 * sin(i * 1.661),
      0.029,
      i % 3 ? 0xcd4313 : 0xffba51,
      'light',
    )
  for (let i = -4; i <= 4; i++) b(i * 0.076, 0.686, 1.079, 0.042, 0.388, 0.069, 0x322d29, 'steel')
  b(0, 0.699, 1.117, 0.826, 0.041, 0.047, iron, 'steel')
  b(0, 0.913, 1.021, 0.891, 0.087, 0.168, iron, 'steel')
  for (const s of sides) b(s * 0.421, 0.76, 1.021, 0.058, 0.651, 0.139, black, 'steel')
  for (let i = 0; i < 3; i++) {
    const x = -0.443 + 0.443 * i
    const z = i === 1 ? 0.942 : 0.844,
      y = i === 1 ? 1.792 : 1.621
    r([x, y, z - 0.201], [x, y, z + 0.013], 0.084, iron, 'steel')
    gauge(g, x, y, z, i === 1 ? 0.196 : 0.122, i === 2 ? 0.739 : -0.441)
  }
  b(0, 1.403, 0.923, 0.628, 0.156, 0.073, brass, 'steel')
  sign('蒸 汽 锅 炉', 0, 1.401, 0.966, 0.584, 0.132, '#211c14', '#be974f')
  for (const s of sides) {
    const x = s * 0.719
    wire(
      [
        [x, 0.33, 0.704],
        [x, 0.458, 0.716],
        [x, 0.942, 0.741],
        [x, 2.031, 0.744],
        [x, 2.266, 0.664],
        [x, 2.358, 0.283],
      ],
      0.046,
      0x9a5b39,
      'steel',
    )
    for (const y of [0.631, 1.141, 1.824, 2.024])
      r([x, y - 0.028, 0.738], [x, y + 0.026, 0.738], 0.071, brass, 'steel', 0.073, 0.7, 8)
    wheel(g, x, 1.277, 0.884, 0.141)
    wire(
      [
        [0.689 * s, 2.441, 0],
        [0.992 * s, 2.563, 0.002],
        [1.03 * s, 2.872, 0.056],
        [1.047 * s, roof, 0.059],
      ],
      0.089,
      iron,
      'steel',
    )
  }
  // A pair of safety valves with a high copper manifold.
  for (let i = 0; i < 2; i++) {
    const y = 2.561 + i * 0.199
    wire(
      [
        [0.088, 2.452, 0.527],
        [0.171, y, 0.579],
        [0.749, y, 0.568],
        [1.103, y, 0.553],
        [1.248, y, 0.231],
        [1.279, y, -0.923],
      ],
      0.041,
      0xa96e3a,
      'steel',
    )
  }
}

function washer(g, w, h, id, dryer = false) {
  const { b, r, e, ring, soft, wire, sign } = g
  const greenMachine = !!(id % 2)
  const body = dryer ? (id === 4 ? 0x699582 : 0x94a090) : greenMachine ? 0xa7ac91 : 0x838a7f
  b(0, 0.133, 0, w - 0.146, 0.243, 0.911, iron, 'steel')
  soft(0, h * 0.5 + 0.077, 0, w, h - 0.154, 1.018, 0.052, body, 'steel')
  soft(0, h - 0.045, 0, w + 0.018, 0.089, 1.055, 0.019, 0xb9bda6, 'steel')
  b(0, h - 0.237, 0.523, w - 0.104, 0.239, 0.039, 0x42514a, 'steel')
  b(0, h - 0.238, 0.549, w - 0.146, 0.207, 0.019, 0x766e5d, 'steel')
  const y = (h - 0.241) * 0.478 + 0.031,
    D = w * 0.329
  r([0, y, 0.488], [0, y, 0.571], D + 0.091, 0x454b45, 'steel', D + 0.083, 0.71, 38)
  g.part(
    id === 4 && 'hatch',
    () => {
      r([0, y, 0.571], [0, y, 0.589], D + 0.011, 0x292e31, 'steel', D - 0.022, 0.72, 36)
      ring(0, y, 0.573, D + 0.045, 0.043, chrome, 'polish', false, 42)
      ring(0, y, 0.615, D - 0.021, 0.032, iron, 'steel', false, 42)
      ring(0, y, 0.612, D - 0.068, 0.019, chrome, 'polish', false, 42)
      e(0, y, 0.603, D - 0.062, D - 0.062, 0.066, dryer ? 0x736d64 : 0x899895, 'glass')
      for (let j = 0; j < 12; j++) {
        const t = (j * PI) / 6
        const x = (D + 0.044) * sin(t),
          yy = y + (D + 0.044) * cos(t)
        r([x, yy, 0.609], [x, yy, 0.628], 0.013, 0x634832, 'steel', 0.012, 0.56, 6)
      }
      b(-D - 0.053, y, 0.571, 0.144, 0.347, 0.146, iron, 'steel')
      b(D + 0.072, y, 0.552, 0.171, 0.138, 0.124, chrome, 'steel')
      wire(
        [
          [D + 0.097, y + 0.049, 0.584],
          [D + 0.177, y + 0.11, 0.671],
          [D + 0.178, y - 0.13, 0.691],
          [D + 0.077, y - 0.041, 0.584],
        ],
        0.018,
        chrome,
        'polish',
      )
    },
    [-D - 0.053, y, 0.571],
  )
  sign(
    (dryer ? '烘 干' : '洗 涤') + '  0' + id,
    -w * 0.27,
    h - 0.236,
    0.562,
    w * 0.302,
    0.126,
    '#ece6c5',
    '#1f4239',
  )
  for (let i = 0; i < 3; i++) {
    const x = 0.037 + i * 0.074
    r([x, h - 0.229, 0.559], [x, h - 0.229, 0.602], 0.029, black, 'steel')
    e(
      x,
      h - 0.229,
      0.603,
      0.022,
      0.022,
      0.012,
      i === 1 ? (id === 4 ? 0x6debad : 0x9b271f) : 0xc1b491,
      i === 1 && id === 4 ? 'light' : 'polish',
    )
  }
  for (const x of [0.257 * w, 0.368 * w]) {
    r([x, h - 0.227, 0.561], [x, h - 0.227, 0.616], 0.067, black, 'polish', 0.053)
    b(x, h - 0.227, 0.621, 0.009, 0.074, 0.011, ivory, 'paint', [0, 0, x > w * 0.31 ? 0.735 : -0.736])
  }
  for (let i = 0; i < 6; i++) b(-w * 0.344 + i * 0.051, 0.261, 0.516, 0.026, 0.117, 0.018, black)
  // Ribbed exhaust hose curves away from each dryer.
  if (dryer) {
    wire(
      [
        [0.179, h - 0.088, -0.119],
        [0.179, h + 0.276, -0.129],
        [0.196, h + 0.639, -0.16],
        [0.213, h + 0.764, -0.264],
        [0.211, h + 0.793, -0.672],
      ],
      0.139,
      0x8a928a,
      'steel',
    )
    for (let i = 0; i < 8; i++)
      ring(
        0.181 + 0.003 * i,
        h + 0.041 + 0.068 * i,
        -0.119 - 0.004 * i,
        0.141,
        0.008,
        chrome,
        'steel',
        true,
        18,
      )
  } else {
    for (const s of sides)
      wire(
        [
          [0.238 * s, h - 0.041, -0.361],
          [0.238 * s, h + 0.17, -0.383],
          [0.23 * s, h + 0.184, -0.484],
          [0.231 * s, h + 0.138, -0.722],
        ],
        0.022,
        iron,
        'steel',
      )
  }
}

function switchboard(g) {
  const { b, e, r, ring, sign, wire } = g
  b(0, 1.434, 0.174, 1.017, 1.147, 0.291, 0x426855, 'steel')
  b(0, 1.434, 0.323, 0.943, 1.081, 0.056, 0x76a587, 'steel')
  b(0, 1.46, 0.353, 0.807, 0.897, 0.027, 0x355746, 'steel')
  b(0, 1.369, 0.377, 0.71, 0.624, 0.022, 0x587765, 'steel')
  sign('烘干机控制箱', 0, 1.833, 0.372, 0.761, 0.124, '#e8dec0', '#244736')
  sign('左 转', -0.172, 1.203, 0.399, 0.207, 0.107, '#292210', '#c5b38c')
  sign('右 转', 0.172, 1.203, 0.399, 0.207, 0.107, '#292210', '#c5b38c')
  for (const s of sides) {
    const x = 0.175 * s
    b(x, 1.421, 0.402, 0.236, 0.236, 0.049, 0x242d22, 'steel')
    ring(x, 1.421, 0.441, 0.091, 0.013, brass, 'polish')
    g.part('button' + s, () => {
      r([x, 1.421, 0.427], [x, 1.421, 0.497], 0.077, s < 0 ? red : green, 'polish', 0.067, 0.68, 22)
      sign(s < 0 ? '←' : '→', x, 1.42, 0.499, 0.101, 0.109, '#efe1bd', 'transparent')
    })
    r([x, 1.613, 0.389], [x, 1.613, 0.423], 0.033, black, 'steel')
    g.part('lamp' + s, () =>
      e(x, 1.613, 0.427, 0.024, 0.024, 0.013, s < 0 ? 0x66312a : 0x65e2ab, s < 0 ? 'polish' : 'light'),
    )
    for (const t of sides)
      r(
        [0.422 * s, 1.43 + t * 0.501, 0.336],
        [0.422 * s, 1.43 + t * 0.501, 0.367],
        0.017,
        chrome,
        'polish',
        0.016,
        0.4,
        6,
      )
    wire(
      [
        [x, 0.947, 0.187],
        [x, 0.475, 0.234],
        [x - 0.182, 0.22, 0.249],
        [-0.819, 0.177, 0.291],
        [-1.079, 0.423, 0.441],
      ],
      0.029,
      iron,
      'steel',
    )
    wire(
      [
        [x, 1.983, 0.173],
        [x, 2.279, 0.163],
        [x, 2.497, 0.122],
        [x, roof, 0.131],
      ],
      0.032,
      iron,
      'steel',
    )
    for (const y of [0.857, 2.026, 2.782]) r([x, y - 0.046, 0.16], [x, y + 0.044, 0.16], 0.059, brass, 'steel')
  }
}

// A work coat on a wire hanger. Panel, cuffs and stains follow the same
// parametric folds so the outline holds up from either side of the rack.
function coat(g) {
  const { a, b, r, e, wire, sign } = g
  const body = (u, v, d = 0) => {
    const t = u * 2 * PI,
      q = 1 - v
    const shoulder = 0.184 * Math.min(1, q * 7)
    const waist = 0.031 * cos(7 * v)
    const width = 0.096 + shoulder + waist + 0.039 * q
    const pleat = 0.017 * cos(11 * t + 1.756 * q) + 0.006 * cos(t * 17 - 3 * q)
    return [
      (0.017 + width + pleat + d) * sin(t),
      2.211 - 1.214 * q - 0.029 * q ** 3 * cos(5 * t),
      (0.08 + 0.046 * q + pleat + d) * cos(t),
    ]
  }
  g.part('coat', () => a(sheet(52, 18, body), [0, 0, 0], 0xe6dfcc, 'linen'))
  a(
    sheet(4, 19, (u, v) => body((u - 0.5) * 0.021, v, 0.008)),
    [0, 0, 0],
    0xc2b89f,
    'linen',
  )
  a(
    sheet(38, 3, (u, v) => body(u, v * 0.054, 0.008)),
    [0, 0, 0],
    0xb3ada1,
    'linen',
  )
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = body(0, 0.164 + 0.127 * i, 0.014)
    r([x, y, z], [x, y, z + 0.009], 0.011, 0xbbab93, 'polish')
  }
  // Top-stitched pocket and the hospital's stamped service number.
  a(
    sheet(8, 7, (u, v) => body(0.061 + 0.081 * u, 0.594 + 0.114 * v, 0.011)),
    [0, 0, 0],
    0xdad3bb,
    'linen',
  )
  a(
    sheet(7, 1, (u, v) => body(0.061 + 0.081 * u, 0.685 + 0.019 * v, 0.014)),
    [0, 0, 0],
    0x4a6a74,
    'linen',
  )
  sign('南纺', 0.163, 1.759, 0.123, 0.087, 0.038, '#7b2322', 'transparent')
  for (const s of sides) {
    b(s * 0.074, 2.15, 0.091, 0.109, 0.186, 0.024, 0xc5bea5, 'linen', [0.026, s * 0.129, s * -0.512])
    const arm = (u, v, d = 0) => {
      const t = u * 2 * PI,
        q = 1 - v
      const rad = 0.108 - 0.037 * q + 0.007 * cos(9 * t + q * 3.9) + d
      const x = 0.252 + 0.167 * q ** 0.47 + 0.056 * sin(4 * q)
      return [s * (x + rad * sin(t)), 2.085 - 0.708 * q - 0.053 * sin(t) * v, 0.059 * q + rad * cos(t)]
    }
    a(sheet(28, 14, arm), [0, 0, 0], 0xe5d8c3, 'linen')
    a(
      sheet(26, 2, (u, v) => arm(u, 0.123 * v, 0.006)),
      [0, 0, 0],
      0xd1c6b5,
      'linen',
    )
    a(
      sheet(26, 1, (u, v) => arm(u, 0.123 + 0.016 * v, 0.007)),
      [0, 0, 0],
      0x575249,
      'linen',
    )
    const [x, y, z] = arm(0, 0.073, 0.014)
    e(x, y, z, 0.009, 0.009, 0.006, black)
    if (s === -1) {
      const stained = (u, v) => {
        const t = u * 0.423 - 0.162
        const rise = 0.212 + 0.083 * cos(12 * u) + 0.055 * cos(37 * u)
        return arm(t, rise * v, 0.012)
      }
      a(sheet(19, 5, stained), [0, 0, 0], 0x791d16, 'linen')
      for (let i = 0; i < 17; i++) {
        const [x, y, z] = arm(0.138 * sin(7 * i), 0.164 + 0.23 * Math.abs(sin(8 * i)), 0.017)
        e(x, y, z, 0.003 + 0.003 * (i % 4), 0.013 + 0.009 * (i % 5), 0.004, 0x742620, 'linen')
      }
      sign('别关门', x, y, z + 0.014, 0.093, 0.031, '#170e0c', 'transparent')
    }
  }
  wire(
    [
      [0.069, 2.349, 0],
      [0.083, 2.416, 0],
      [0.032, 2.447, 0],
      [-0.038, 2.43, 0],
      [-0.057, 2.394, 0],
      [0, 2.331, 0],
      [0, 2.227, 0],
    ],
    0.009,
    chrome,
    'polish',
  )
  wire(
    [
      [0, 2.239, 0],
      [-0.327, 2.076, 0],
      [-0.323, 2.045, 0],
      [0.302, 2.045, 0],
      [0.323, 2.08, 0],
      [0, 2.239, 0],
    ],
    0.009,
    brass,
    'steel',
  )
  for (const s of sides) {
    r([s * 0.735, 0.071, 0], [s * 0.735, 2.399, 0], 0.019, chrome, 'steel')
    r([s * 0.735, 0.071, -0.296], [s * 0.735, 0.071, 0.296], 0.021, iron, 'steel')
  }
  r([-0.834, 2.399, 0], [0.834, 2.399, 0], 0.018, chrome, 'polish')
  for (let i = 0; i < 17; i++) {
    const d = 0.017 + 0.041 * Math.abs(sin(3 * i))
    e(
      -0.363 + d * 3.89 * cos(4 * i),
      0.007,
      0.081 + sin(4 * i) * d * 3.61,
      d,
      0.0025,
      d * 0.773,
      0x53231c,
      'polish',
    )
  }
}

function laundryCart(g) {
  const { b, wire, r, soft, a } = g
  for (const s of sides) {
    for (const t of sides) {
      const x = 0.649 * s,
        z = 0.332 * t
      r([x - 0.021, 0.088, z], [x + 0.03, 0.088, z], 0.086, black, 'paint', 0.084, 0.35, 14)
      r([x - 0.033, 0.088, z], [x + 0.043, 0.088, z], 0.044, chrome, 'steel')
      b(x, 0.157, z, 0.087, 0.091, 0.074, iron, 'steel')
      r([x, 0.196, z], [0.731 * s, 0.948, 0.401 * t], 0.019, chrome, 'steel')
    }
    for (let i = 0; i < 18; i++)
      r(
        [-0.627 + i * 0.074, 0.204, s * 0.338],
        [-0.675 + i * 0.079, 0.935, s * 0.391],
        0.007,
        0xb7a895,
        'steel',
        0.007,
        0.44,
        5,
      )
    for (let i = 0; i < 8; i++)
      r(
        [s * 0.649, 0.204, -0.286 + i * 0.081],
        [s * 0.731, 0.944, -0.317 + i * 0.092],
        0.007,
        chrome,
        'steel',
        0.007,
        0.43,
        5,
      )
    for (let i = 0; i < 7; i++) {
      const y = 0.224 + 0.118 * i,
        z = 0.335 + i * 0.011,
        x = 0.654 + i * 0.013
      const diameter = i === 6 ? 0.016 : 0.008
      r([-x, y, s * z], [x, y, s * z], diameter, chrome, 'steel')
      r([s * x, y, -z], [s * x, y, z], diameter, chrome, 'steel')
    }
  }
  wire(
    [
      [-0.717, 0.691, 0.376],
      [-0.806, 1.093, 0.369],
      [-0.803, 1.14, 0],
      [-0.795, 1.097, -0.377],
      [-0.718, 0.691, -0.378],
    ],
    0.016,
    iron,
    'steel',
  )
  b(0, 0.211, 0, 1.308, 0.052, 0.716, iron, 'steel')
  for (let i = 0; i < 8; i++) {
    const x = (i % 2 ? 1 : -1) * 0.298,
      y = 0.314 + Math.floor(i / 2) * 0.163
    soft(x, y, 0, 0.638, 0.219, 0.598, 0.104, i % 3 === 1 ? 0x447078 : 0xd8cba8, 'linen', [
      0.061 * sin(i),
      0.033 * cos(i),
      0.097 * cos(i * 2),
    ])
  }
  // A striped sheet caught over the rim.
  const drape = (u, v) => {
    const x = 0.096 + 0.721 * (u - 0.5)
    const y =
      0.973 + 0.044 * sin(u * 7 + v * 4) + 0.017 * cos(24 * u + v * 3) - 0.517 * v ** 5 - 0.104 * (1 - v) ** 7
    return [x, y, 0.041 + 0.426 * (1 - (1 - v) ** 3) + 0.034 * sin(28 * u) * v]
  }
  a(sheet(32, 14, drape), [0, 0, 0], 0xd7d7c4, 'linen')
  for (const stripe of [0.906, 0.974])
    a(
      sheet(32, 2, (u, v) => drape(u, stripe + 0.017 * v)),
      [0, 0.003, 0.004],
      blue,
      'linen',
    )
}

function trough(g) {
  const { b, r, ring, wire } = g
  b(0, 0.772, -0.041, 3.134, 0.083, 0.757, 0xb3b8ac, 'wet')
  b(0, 0.867, 0.339, 3.185, 0.268, 0.126, 0xbcc6b1, 'tile')
  b(0, 1.082, -0.358, 3.168, 0.537, 0.114, 0xb1baa0, 'tile')
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.031
    b(x, 0.818, -0.021, 0.96, 0.017, 0.557, 0x29362e, 'glass')
    b(x, 0.413, -0.327, 0.151, 0.787, 0.184, 0xa3aa91, 'wet')
    wire(
      [
        [x, 0.754, -0.121],
        [x, 0.506, -0.136],
        [x, 0.44, -0.296],
        [x, 0.39, -0.387],
      ],
      0.049,
      chrome,
      'steel',
    )
    wire(
      [
        [x, 1.168, -0.346],
        [x, 1.24, -0.132],
        [x, 1.205, -0.067],
        [x, 1.127, -0.052],
      ],
      0.023,
      chrome,
      'polish',
    )
    r([x, 1.209, -0.17], [x, 1.302, -0.17], 0.023, chrome, 'polish')
    ring(x, 1.299, -0.171, 0.063, 0.013, i === 0 ? red : blue, 'steel', true, 18)
    r([x - 0.059, 1.301, -0.17], [x + 0.059, 1.301, -0.17], 0.008, chrome, 'steel')
    if (i === 0) r([x, 1.133, -0.05], [x, 0.824, -0.032], 0.004, 0x82a7bd, 'polish')
  }
  for (let i = 0; i < 4; i++) b((i - 1.5) * 1.031, 0.866, 0, 0.087, 0.275, 0.724, ivory, 'tile')
  for (const s of sides) {
    wire(
      [
        [1.432 * s, 1.241, -0.285],
        [1.438 * s, 1.569, -0.283],
        [1.371 * s, 1.614, -0.298],
        [0.032, 1.601, -0.297],
      ],
      0.039,
      iron,
      'steel',
    )
    wheel(g, 1.432 * s, 1.341, -0.154, 0.117)
  }
}

function folded(g, x, y, z, count) {
  for (let i = 0; i < count; i++) {
    const rot = [0.017, 0.097 * cos(2 * i), 0.031 * sin(i)]
    g.soft(
      x + 0.043 * cos(i),
      y + 0.063 + i * 0.118,
      z,
      0.693,
      0.124,
      0.527,
      0.057,
      i % 4 ? 0xd9ccb3 : 0x548386,
      'linen',
      rot,
    )
  }
}

function station(g) {
  const { b, r, wire, stool, soft, sign, nest, turn } = g
  stool(0, 0, 0, 2.161, 0.824, 0.709, green, 'steel')
  b(0, 0.389, 0, 2.071, 0.052, 0.699, 0x999383, 'steel')
  soft(0, 0.833, 0, 2.21, 0.064, 0.772, 0.023, 0xbaa17a, 'wood')
  folded(g, 0.527, 0.411, 0, 2)
  folded(g, -0.477, 0.411, 0, 2)
  folded(g, 0.554, 0.865, -0.062, 4)
  // Heavy tailor's iron on a cork pad at the far end.
  const box = nest(-0.866, 0.895, -0.033, -0.132)
  b(-0.86, 0.878, 0, 0.382, 0.026, 0.548, 0x856747, 'wood')
  box.soft(0, 0.038, 0, 0.179, 0.067, 0.345, 0.023, iron, 'steel')
  box.soft(0, 0.092, 0, 0.145, 0.064, 0.308, 0.021, 0xd6ccb3, 'polish')
  box.wire(
    [
      [0, 0.099, 0.115],
      [0, 0.189, 0.09],
      [0, 0.191, -0.116],
      [0, 0.089, -0.119],
    ],
    0.024,
    black,
  )
  wire(
    [
      [-0.844, 0.973, -0.184],
      [-0.77, 1.063, -0.271],
      [-0.97, 0.907, -0.399],
      [-0.907, 0.359, -0.426],
      [-0.99, 0.147, -0.309],
      [-0.931, 0.074, 0.121],
    ],
    0.006,
    black,
  )
  turn(
    0.048,
    0.865,
    -0.244,
    [
      [0.045, 0],
      [0.052, 0.122],
      [0, 0.122],
    ],
    0x617271,
    'steel',
  )
  for (let i = 0; i < 3; i++)
    r(
      [0.048, 0.913, -0.244],
      [0.048 + 0.048 * cos(i * 3), 1.044 + i * 0.028, -0.238 + 0.044 * sin(i)],
      0.005,
      black,
    )
  sign('被 服 组', 0, 0.675, 0.282, 0.471, 0.166, '#efe9ce', '#2e574d')
  b(0, 0.675, 0.261, 0.507, 0.196, 0.031, iron, 'steel')
  b(0, 0.743, 0.241, 0.531, 0.21, 0.043, green, 'steel')
}

function pipes(g) {
  const { b, r, wire, nest } = g
  for (let i = 0; i < 4; i++) {
    const x = -2.52 + i * 0.521
    r(
      [x, 3.116, -4.618],
      [x, 3.116, 4.979],
      0.071 + 0.012 * (i % 2),
      i % 2 ? rust : green,
      'steel',
      0.08,
      0.65,
      14,
    )
    for (let j = 0; j < 5; j++) {
      const z = -4.012 + 2.111 * j
      r([x, 3.116, z], [x, 3.116, z + 0.104], 0.103, iron, 'steel')
      if (i === 0) b(-1.743, 3.018, z, 2.105, 0.036, 0.082, iron, 'steel')
      if (i % 3 === 0) r([x, 3.006, z], [x, roof, z], 0.016, iron, 'steel')
    }
  }
  for (const y of [2.811, 3.046]) {
    r([-4.797, y, -4.442], [4.792, y, -4.442], 0.068, green, 'steel')
    for (let i = 0; i < 6; i++)
      r([-4.198 + 1.513 * i, y, -4.442], [-4.076 + 1.513 * i, y, -4.442], 0.092, rust, 'steel')
  }
  for (const z of [-1.215, 3.714]) {
    const feed = nest(-4.751, 0, z, PI / 2)
    for (const s of sides) {
      feed.r([s * 0.126, 0, 0.156], [s * 0.126, roof, 0.156], 0.058, iron, 'steel')
      for (const h of [0.427, 1.126, 2.604])
        feed.r([s * 0.126, h - 0.061, 0.156], [s * 0.126, h + 0.046, 0.156], 0.078, rust, 'steel')
      wheel(feed, 0.126 * s, 1.472 + s * 0.269, 0.311, 0.139)
    }
  }
  wire(
    [
      [4.664, 3.02, -4.528],
      [4.662, 3.019, -2.585],
      [4.648, 2.883, -1.916],
      [4.646, 1.227, -1.93],
      [4.628, 0.921, -1.564],
      [4.589, 0.884, 1.751],
    ],
    0.067,
    iron,
    'steel',
  )
  for (const z of [-2.077, 1.99]) b(0, 3.475, z, 9.68, 0.194, 0.258, 0xa6ac98, 'plaster')
}

function grate({ b }, x, z, w, d) {
  b(x, 0.007, z, w, 0.013, d, black, 'steel')
  for (const s of sides) b(x + s * (w * 0.5 - 0.017), 0.018, z, 0.035, 0.022, d, iron, 'steel')
  const n = Math.ceil(d / 0.056)
  for (let i = 0; i < n; i++)
    b(x, 0.019, z - d * 0.5 + (d * (i + 0.5)) / n, w - 0.06, 0.022, 0.024, 0x7d8271, 'steel')
}

export function furnish(kit) {
  const g = institution(kit, layout, 'laundry', roof)
  const { nest, b, sign } = g
  pipes(g)
  rainWindow(nest(-4.84, 0, 1.274, PI / 2), 3.938, 1.805, 2.908)
  rainWindow(nest(4.84, 0, -0.021, -PI / 2), 2.849, 1.721, 2.938)
  pendant(nest(-0.124, 2.382, -2.928), roof - 2.382, 0xafffe2)
  pendant(nest(1.164, 2.39, 1.579), roof - 2.39, 0xffdfa0)
  pendant(nest(-2.123, 2.305, 3.763), roof - 2.305, 0xbbf8e6)
  for (let i = 0; i < 3; i++) washer(nest(-4.133, 0, -0.066 + i * 1.341, PI / 2), 1.291, 1.562, 1 + i)
  washer(nest(-1.115, 0, -3.937), 1.383, 1.757, 4, true)
  for (let i = 0; i < 2; i++) washer(nest(1.784 + i * 1.606, 0, -3.968), 1.552, 1.881, 5 + i, true)
  boiler(nest(-3.39, 0, -3.194))
  switchboard(nest(0.258, 0, -4.66))
  b(2.756, 2.515, -4.493, 1.303, 0.418, 0.117, 0x916447, 'wood')
  sign('当心蒸汽烫伤', 2.756, 2.515, -4.425, 1.257, 0.367, '#ecdba4', '#812c1c')
  locker(nest(-2.646, 0, 4.461, PI), 2.213, 4, 0.897)
  filing(nest(3.372, 0, 4.53, PI), 2.392, 0.854, 0.751, 4, 2)
  filing(nest(4.269, 0, 2.768, -PI / 2), 1.043, 0.93, 0.839, 2, 3)
  folded(g, 4.111, 0.854, 4.492, 5)
  folded(g, 2.584, 0.854, 4.527, 3)
  trough(nest(4.266, 0, -0.021, -PI / 2))
  station(nest(1.604, 0, -0.717, PI / 2))
  coat(nest(-0.797, 0, -1.372, 0.133))
  laundryCart(nest(-1.401, 0, 1.072, -0.058))
  grate(g, 3.219, -0.196, 0.427, 3.448)
  grate(g, -3.009, 1.31, 0.321, 3.775)
  grate(g, 1.311, -2.577, 0.619, 0.622)
}
