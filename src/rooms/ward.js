import * as T from 'three'

const PI = Math.PI
const rows = [1.98, -1.15, -4.24]
export const layout = {
  bounds: [-3.6, -7, 3.6, 5],
  spawn: [0, 3.7, 0, -0.12],
  blocks: [
    ...rows.flatMap((z) => [
      [-2.33, z, 2.16, 1.05],
      [2.33, z, 2.16, 1.05],
    ]),
    [-1.61, 0.85, 0.79, 0.65],
    [-2.36, 1.13, 0.4, 0.4],
    [-0.93, -1.91, 0.84, 1.03],
    [-1.75, -5.29, 0.8, 0.64],
    [2.21, 1.63, 2.66, 2.17, 2.25],
    [2.42, -2.59, 2.22, 1.42, 2.25],
    [2.26, -0.12, 0.7, 0.54],
    [2.79, 4.52, 1.32, 0.79],
    [0, -6.59, 1.66, 0.78, 2.25],
    [2.51, -6.67, 1.64, 0.62, 2.21],
    // Keep the near plane off the protruding window bars, return pipes and door stiles.
    [-3.51, -1, 0.18, 12],
    [3.518, -1, 0.164, 12],
    [0, 4.922, 2.068, 0.156],
    [-2.19, -6.924, 1.741, 0.152],
    [-3.453, -3.194, 0.294, 0.212],
  ],
  spots: {
    exit: [0, 1.24, 4.85, PI],
    hide: [1.24, 1.34, -2.59, -PI / 2],
    puzzle: [0, 1.18, -6.15, 0],
    clue: [-1.47, 0.96, 0.97, 0.24],
    loot1: [-1.62, 0.94, -5.22, 0],
    loot2: [2.68, 0.9, 4.37, PI],
    omen: [0.94, 1.62, 1.93, -1.24],
  },
  lights: [
    [-2.89, 2.25, 1.27, 0x8cc5fe, 1.36, 5.6],
    [-2.89, 2.31, -3.73, 0x739fcc, 1.05, 5.2],
    [0.05, 2.78, -2.21, 0xa3ffd7, 1.78, 6.4],
    [0.06, 2.46, -6.01, 0xff3a2e, 1.17, 3.8],
    [0.34, 1.284, 2.26, 0xffefc7, 0.95, 2.44],
    [0, 2.87, 4.08, 0x6abda6, 0.65, 3.6],
  ],
}

const sides = [-1, 1]
const { sin, cos } = Math
const green = 0x54796c,
  iron = 0x565a55,
  chrome = 0xb3b6a8,
  enamel = 0xc9c6ac
const halfPi = PI / 2

// Set the individual pleats and gathers in the silhouette as well as the surface.
function cloth(kit, columns, rows, point, color, kind = 'linen', value = 0) {
  const panel = new T.PlaneGeometry(1, 1, columns, rows)
  const { position, uv } = panel.attributes
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...point(uv.getX(i), uv.getY(i)))
  panel.computeVertexNormals()
  kit.add(panel, [0, 0, 0], color, kind, value)
}

function envelope({ box, rod, wire, sign, shadow }) {
  const height = 3.52
  box(0, -0.08, -1, 7.3, 0.16, 12.1, 0xb8b7ac, 'floor')
  box(0, height + 0.08, -1, 7.3, 0.16, 12.1, 0x8a968b, 'plaster')
  for (const s of sides) {
    box(3.68 * s, height / 2, -1, 0.16, height, 12.1, 0xe1dfce, 'wall')
    box(0, height / 2, -1 + 6.08 * s, 7.2, height, 0.16, 0xe1dfce, 'wall')
    // The last band of green glazed tiles is capped by a bullnose and a dark course.
    for (const [y, h, c] of [
      [0.64, 1.28, 0x427768],
      [1.29, 0.035, 0x1b392f],
      [1.322, 0.025, 0x7c9283],
      [0.061, 0.122, 0x293c35],
    ]) {
      const t = y === 0.64 ? 0.045 : 0.08
      box(3.6 * s, y, -1, t, h, 12, c, 'tile')
      box(0, y, -1 + 6 * s, 7.2, h, t, c, 'tile')
    }
    for (const [y, h] of [
      [0.08, 0.22],
      [1.28, 0.08],
      [3.45, 0.145],
    ]) {
      box(3.58 * s, y, -1, 0.064, h, 12, 0x47574f, 'wet')
      box(0, y, -1 + 5.98 * s, 7.2, h, 0.08, 0x47574f, 'wet')
    }
    for (const z of [-6.81, -3.26, -0.14, 3.01, 4.8]) {
      box(3.53 * s, 1.77, z, 0.25, 3.54, 0.23, 0xd7d6c5, 'wall')
      box(3.52 * s, 0.635, z, 0.27, 1.27, 0.24, 0x456b5b, 'tile')
      box(3.514 * s, 1.291, z, 0.28, 0.06, 0.26, 0x31483d, 'steel')
      box(3.46 * s, 3.26, z, 0.39, 0.25, 0.37, 0x9a9b83, 'plaster')
      if (s === 1) box(0, 3.416, z, 7.13, 0.21, 0.31, 0xadac99, 'plaster')
    }
    shadow(3.42 * s, -1, 0.89, 19, 0.7)
    shadow(0, -1 + 5.86 * s, 12, 0.84, 0.67)
    for (const k of [0, 1]) {
      const x = s * (3.19 + k * 0.13)
      rod([x, 3.193, 4.93], [x, 3.193, -6.98], 0.04 + k * 0.017, 0x716d54, 'steel')
      for (let z = 4.33; z > -7; z -= 1.55)
        rod([x, 3.193, z], [x, 3.193, z - 0.047], 0.056 + 0.017 * k, 0x3c4237, 'steel')
    }
  }
  for (const [z, w] of [
    [1.44, 2.62],
    [-1.71, 2.65],
    [-5.06, 2.81],
  ]) {
    box(-3.517, 2.19, z, 0.048, 1.84, w, 0x303934, 'steel')
    box(-3.486, 2.19, z, 0.028, 1.7, w - 0.13, 0xbad7f1, 'window')
    for (let i = -6; i <= 6; i++) {
      const r = i % 3 === 0 ? 0.061 : 0.014
      box(-3.443, 2.19, z + (i * (w - 0.09)) / 12, 0.066, 1.83, r, 0x2a3736, 'steel')
    }
    for (const y of [1.31, 2.02, 2.61, 3.071])
      box(-3.43, y, z, 0.08, y === 2.02 ? 0.027 : 0.07, w, 0x394743, 'steel')
    box(-3.44, 1.244, z, 0.302, 0.082, w + 0.14, 0x989383, 'wet')
    box(-3.421, 3.11, z, 0.183, 0.061, w + 0.12, iron, 'steel')
    // Slightly open transom and pivot plates.
    box(-3.373, 2.835, z, 0.041, 0.44, 0.059, iron, 'steel', [0, 0, -0.289])
    box(-3.309, 3.042, z, 0.061, 0.049, w * 0.49, iron, 'steel')
    for (const s of sides)
      box(-3.373, 2.835, z + s * w * 0.24, 0.048, 0.444, 0.046, iron, 'steel', [0, 0, -0.289])
  }
  for (const [x, z] of [
    [-3.365, 3.23],
    [-3.343, -3.19],
    [3.41, -3.42],
    [3.38, 3.17],
  ]) {
    rod([x, 0, z], [x, 3.45, z], 0.059, 0x8a8c79, 'steel')
    for (const y of [0.13, 0.86, 1.29, 2.53, 3.09]) rod([x, y, z], [x, y + 0.05, z], 0.076, 0x616454, 'steel')
  }
  // Wall call rail and flexible cords.
  for (const z of rows) {
    box(3.461, 1.38, z, 0.14, 0.207, 1.83, 0xece2c9, 'steel')
    box(3.389, 1.388, z, 0.019, 0.108, 1.77, 0x75877c, 'paint')
    for (let i = -1; i <= 1; i++) {
      box(3.361, 1.387, z + i * 0.19, 0.056, 0.093, 0.103, 0xc9c7ab, 'paint')
      rod([3.329, 1.38, z + i * 0.19], [3.308, 1.38, z + i * 0.19], 0.027, i ? 0x393628 : 0xa84036, 'paint')
    }
    wire(
      [
        [3.31, 1.38, z],
        [3.18, 1.15, z - 0.03],
        [3.13, 0.778, z + 0.16],
        [3.16, 0.74, z + 0.31],
      ],
      0.009,
      0xe1dabe,
      'paint',
    )
  }
  box(3.557, 2.169, -4.12, 0.062, 1.06, 0.76, 0x534c39, 'wood')
  sign(
    '病 房 规 则\n \n请 保 持 安 静\n \n严 禁 吸 烟\n \n探 视 请 登 记',
    3.516,
    2.169,
    -4.12,
    0.701,
    0.997,
    -halfPi,
    '#572d24',
    '#c2ba95',
  )
  sign('肃 静', 3.54, 2.37, -0.64, 0.663, 0.298, -halfPi, '#8b382b', '#e5dabe')
}

function doorAndLights({ box, rod, ell, sign, wire, add }) {
  const frame = 0x405c50
  for (const s of sides) {
    const x = 0.474 * s
    box(0.99 * s, 1.22, 4.905, 0.099, 2.44, 0.19, frame, 'wood')
    box(x, 1.145, 4.924, 0.935, 2.29, 0.108, 0x739b88, 'wood')
    box(x, 0.56, 4.864, 0.72, 0.847, 0.03, green, 'wood')
    box(x, 1.681, 4.862, 0.753, 0.96, 0.047, 0x2c3432, 'steel')
    box(x, 1.68, 4.836, 0.689, 0.911, 0.024, 0x253c3d, 'glass')
    for (const y of [1.373, 1.69, 2.01]) box(x, y, 4.809, 0.69, 0.033, 0.033, frame, 'wood')
    box(x, 1.682, 4.806, 0.034, 0.912, 0.032, frame, 'wood')
    for (const i of sides) {
      box(x + i * 0.369, 0.56, 4.843, 0.025, 0.888, 0.023, 0x87a590, 'wood')
      box(x, 0.56 + i * 0.432, 4.841, 0.76, 0.025, 0.023, 0x87a590, 'wood')
    }
    box(0.111 * s, 1.078, 4.836, 0.091, 0.166, 0.048, iron, 'steel')
    rod([0.11 * s, 1.085, 4.839], [0.11 * s, 1.085, 4.733], 0.023, chrome, 'polish')
    rod([0.11 * s, 1.085, 4.738], [0.265 * s, 1.085, 4.738], 0.024, chrome, 'polish')
    box(x, 0.081, 4.842, 0.876, 0.114, 0.024, iron, 'steel')
  }
  box(0, 2.368, 4.926, 2.08, 0.16, 0.162, frame, 'wood')
  box(0, 2.652, 4.919, 0.888, 0.31, 0.133, 0x333831, 'steel')
  box(0, 2.652, 4.845, 0.848, 0.273, 0.029, 0x4c9a6f, 'light')
  sign('安 全 出 口', 0, 2.656, 4.81, 0.715, 0.19, PI, '#e5efd4', 'transparent')
  wire(
    [
      [-0.045, 2.81, 4.92],
      [-0.047, 3.04, 4.9],
      [-0.51, 3.13, 4.91],
      [-1.85, 3.14, 4.92],
    ],
    0.019,
    iron,
    'steel',
  )
  for (const [z, on] of [
    [-2.21, true],
    [4.08, false],
    [-5.56, false],
  ]) {
    for (const s of sides) {
      rod([s * 0.46, 2.943, z], [s * 0.46, 3.51, z], 0.009, iron, 'steel')
      box(0.641 * s, 2.861, z, 0.049, 0.09, 0.253, iron, 'steel')
      rod(
        [-0.6, 2.849, z + s * 0.067],
        [0.6, 2.849, z + s * 0.067],
        0.025,
        on ? 0xb4ffe1 : 0x717e71,
        on ? 'light' : 'paint',
      )
    }
    box(0, 2.923, z, 1.342, 0.058, 0.296, iron, 'steel')
    box(0, 2.889, z, 1.301, 0.013, 0.287, enamel, 'steel')
    wire(
      [
        [0.39, 3.53, z],
        [0.46, 3.32, z + 0.1],
        [0.377, 3.04, z + 0.088],
        [0.421, 2.939, z],
      ],
      0.007,
      0x25231c,
    )
  }
  // The stalled fan sits at an odd angle above the beds.
  const z = 0.92
  rod([-0.1, 3.53, z], [-0.1, 2.914, z], 0.028, 0x313930, 'steel')
  for (const [y, r, h] of [
    [3.451, 0.085, 0.115],
    [2.932, 0.088, 0.097],
    [2.853, 0.172, 0.096],
    [2.791, 0.143, 0.039],
    [2.767, 0.079, 0.023],
  ])
    rod([-0.1, y - h / 2, z], [-0.1, y + h / 2, z], r, iron, 'steel', r * 0.96, 0.4, 18)
  for (let i = 0; i < 3; i++) {
    const angle = 0.278 + (i * PI * 2) / 3
    const q = new T.Quaternion().setFromEuler(new T.Euler(0.129, angle, 0.013, 'YXZ'))
    box(-0.1 + 0.519 * cos(angle), 2.856, z - 0.519 * sin(angle), 0.76, 0.018, 0.164, 0x777b69, 'steel', q)
    box(-0.1 + 0.239 * cos(angle), 2.878, z - 0.239 * sin(angle), 0.281, 0.024, 0.087, iron, 'steel', q)
  }
}

function bed(kit, side, z, index) {
  const { shadow, rod, box, ell, add } = kit
  const X = (u) => side * (2.33 - u)
  const metal = index % 2 === 0 ? 0xb7b79d : 0x91a397
  shadow(X(0), z, 3.34, 1.77, 0.94)
  for (const end of sides) {
    const x = X(1.01 * end)
    const h = end < 0 ? 1.064 : 0.883
    rod([x, h, z - 0.378], [x, h, z + 0.378], 0.023, metal, 'steel')
    rod([x, 0.505, z - 0.477], [x, 0.505, z + 0.477], 0.021, iron, 'steel')
    for (const s of sides) {
      // Radiused corners in the bent enamel tubes.
      add(
        new T.TorusGeometry(0.105, 0.023, 6, 6, halfPi),
        [x, h - 0.105, z + s * 0.378],
        metal,
        'steel',
        0.36,
        [0, -s * halfPi, 0],
      )
      rod([x, 0.091, z + s * 0.483], [x, h - 0.105, z + s * 0.483], 0.023, metal, 'steel')
      rod([x, 0.097, z + s * 0.483], [x, 0.173, z + s * 0.483], 0.03, iron, 'steel')
      rod([x - 0.024, 0.057, z + s * 0.483], [x + 0.024, 0.057, z + s * 0.483], 0.056, 0x292d2b, 'paint')
      box(x, 0.527, z + s * 0.483, 0.067, 0.088, 0.067, iron, 'steel')
      shadow(x, z + s * 0.483, 0.31, 0.25, 0.84)
    }
    for (let i = -2; i <= 2; i++)
      rod([x, 0.511, z + i * 0.148], [x, h, z + i * 0.148], 0.011, metal, 'steel', 0.011, 0.25, 6)
    if (end > 0) {
      box(x, 0.802, z, 0.055, 0.108, 0.19, iron, 'steel')
      box(X(1.043), 0.802, z, 0.015, 0.082, 0.154, 0xede3bc)
      box(X(1.054), 0.802, z, 0.014, 0.053, 0.017, 0x941b1d)
      box(X(1.055), 0.802, z, 0.014, 0.016, 0.052, 0x941b1d)
    }
  }
  for (const s of sides) box(X(0), 0.511, z + s * 0.457, 2.047, 0.083, 0.047, metal, 'steel')
  box(X(0), 0.541, z, 1.99, 0.039, 0.968, iron, 'steel')
  box(X(0), 0.622, z, 1.958, 0.145, 0.932, 0xc2c7af, 'linen')
  for (const s of sides) box(X(0), 0.632, z + s * 0.468, 1.94, 0.019, 0.007, 0x7f8273, 'linen')
  // Quilted pillows and irregularly crumpled, striped bedcovers.
  ell(X(-0.732), 0.739, z + 0.042 * sin(index), 0.284, 0.129, 0.398, 0xe6dfc7, 'linen', [
    0.021,
    0.12 * sin(index),
    0.05,
  ])
  const tint = [0x6e8da1, 0x81959f, 0xa1a992, 0x73878a, 0x819f94, 0xb5b5a3][index]
  const blanket = (u, v) => {
    const phase = u * 19 + v * 8 + index
    const zz = 2 * v - 1
    const drop = Math.max(0, Math.abs(zz) - 0.679) / 0.321
    const edge = zz < 0 ? -1 : 1
    const ridge = 0.058 * sin(phase) + 0.027 * sin(u * 39 + index) + 0.013 * sin(3 * phase)
    const y =
      0.755 +
      0.019 * cos(phase * 2.12) +
      ridge * (0.62 + 0.28 * cos(v * 9)) +
      0.056 * (1 - u) +
      0.057 * sin(PI * v) * sin(u * PI) -
      drop * (0.22 + 0.109 * sin(u * 6 + index))
    return [
      X(-0.514 + 1.467 * u + 0.102 * cos(6 * v + index) * (1 - u)),
      y,
      z + 0.675 * (zz - edge * 0.27 * drop) + edge * (0.035 * ridge + drop * 0.043 * sin(47 * u + index)),
    ]
  }
  const near = index === 0
  cloth(kit, near ? 42 : 26, 24, blanket, tint)
  if (near || index === 2) {
    // The raised warp stripes follow the same wrinkles as the blanket underneath.
    for (let i = 1; i < 24; i++) {
      cloth(
        kit,
        near ? 42 : 26,
        1,
        (u, v) => {
          const p = blanket(u, (i + 0.095 * v) / 24)
          p[1] += 0.004
          if (i < 4 || i > 20) p[2] += (i < 4 ? -1 : 1) * 0.006
          return p
        },
        0xc8caba,
      )
    }
  }
}

function drawer(kit, x, z, surface, front = 1, w = 0.769, d = 0.636) {
  const { box, rod, shadow } = kit
  const f = front
  const material = 0x939989
  shadow(x, z, w * 1.7, d * 1.68, 0.89)
  const center = surface * 0.5 + 0.047
  box(x, center, z, w - 0.045, surface - 0.154, d - 0.03, material, 'steel')
  box(x, surface - 0.031, z, w, 0.062, d, 0xb1b2a1, 'steel')
  for (const i of sides) {
    for (const j of sides)
      box(x + i * (w / 2 - 0.062), 0.072, z + j * (d / 2 - 0.06), 0.063, 0.144, 0.063, iron, 'steel')
  }
  for (const [y, h] of [
    [surface - 0.189, 0.215],
    [0.075 + (surface - 0.319) * 0.5, surface - 0.355],
  ]) {
    const Z = z + f * (d / 2 - 0.002)
    box(x, y, Z, w - 0.086, h, 0.027, 0xa9ad9f, 'steel')
    for (const i of sides)
      rod([x + i * 0.083, y + h * 0.19, Z], [x + i * 0.083, y + h * 0.19, Z + f * 0.051], 0.013, iron, 'steel')
    rod(
      [x - 0.094, y + h * 0.19, Z + f * 0.051],
      [x + 0.094, y + h * 0.19, Z + f * 0.051],
      0.013,
      0x80684b,
      'polish',
    )
  }
}

function bedside(kit) {
  const { box, rod, wire, ell, add, sign, shadow } = kit
  drawer(kit, -1.61, 0.85, 0.924)
  drawer(kit, -1.75, -5.29, 0.94)
  drawer(kit, 2.79, 4.52, 0.9, -1, 1.32, 0.79)
  drawer(kit, 2.26, -0.12, 0.845, 1, 0.7, 0.54)
  // Fibreboard case sheet and clip under the readable chart.
  const [x, y, z, a] = layout.spots.clue
  box(x, y - 0.021, z, 0.355, 0.032, 0.428, 0x593f2b, 'wood', [0, a, 0])
  box(x - 0.044, y + 0.007, z - 0.18, 0.156, 0.017, 0.043, chrome, 'polish', [0, a, 0])
  for (let i = 0; i < 5; i++)
    box(-1.66, 0.927 + i * 0.009, 0.628, 0.401, 0.008, 0.313, i === 4 ? 0x9d8660 : 0xd8c69a, 'paper', [
      0,
      0.065 * i,
      0,
    ])
  wire(
    [
      [-1.714, 0.979, 0.463],
      [-1.686, 0.981, 0.757],
      [-1.686, 0.923, 0.788],
    ],
    0.004,
    0x8c2820,
  )
  // The red floral enamel mug.
  const mx = -1.862,
    mz = 0.954
  rod([mx, 0.926, mz], [mx, 1.091, mz], 0.074, 0xe2ddbe, 'paint', 0.079, 0.47, 18)
  for (const h of [0.936, 1.091, 1.11])
    rod([mx, h - 0.004, mz], [mx, h + 0.004, mz], 0.081, 0x2b4440, 'polish', 0.081, 0.67, 20)
  ell(mx, 1.109, mz, 0.083, 0.021, 0.083, 0xe8e3c7)
  ell(mx, 1.141, mz, 0.021, 0.017, 0.021, 0xcac6a6)
  add(new T.TorusGeometry(0.052, 0.009, 6, 16), [mx - 0.078, 1.012, mz], 0xccc6ab, 'steel')
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    ell(
      mx + 0.035 + 0.022 * cos(a),
      1.019 + 0.022 * sin(a),
      mz + 0.068 - 0.009 * cos(a),
      0.013,
      0.019,
      0.007,
      0x982429,
      'paint',
      [0, 0.47, a - halfPi],
    )
  }
  // Inverted glass saline bottle, clamp, hook, drip chamber and air vent.
  const hx = -2.36,
    hz = 1.13
  shadow(hx, hz, 0.544, 0.48, 0.7)
  rod([hx, 0.032, hz], [hx, 1.33, hz], 0.018, iron, 'polish')
  rod([hx, 1.29, hz], [hx, 2.024, hz], 0.013, chrome, 'polish')
  for (const h of [0.068, 1.31, 2.026]) rod([hx, h, hz], [hx, h + 0.034, hz], 0.024, 0x635541, 'polish')
  for (let i = 0; i < 4; i++)
    rod(
      [hx, 0.073, hz],
      [hx + 0.207 * sin(i * halfPi), 0.021, hz + 0.207 * cos(i * halfPi)],
      0.017,
      iron,
      'steel',
    )
  wire(
    [
      [hx - 0.182, 2.048, hz],
      [hx - 0.208, 2.003, hz],
      [hx - 0.225, 2.041, hz],
      [hx - 0.181, 2.079, hz],
      [hx + 0.188, 2.079, hz],
      [hx + 0.212, 2.035, hz],
      [hx + 0.174, 2.029, hz],
      [hx + 0.168, 2.053, hz],
    ],
    0.009,
    0xa29780,
    'polish',
  )
  const bx = hx + 0.182
  wire(
    [
      [bx - 0.062, 1.949, hz],
      [bx, 2.039, hz],
      [bx + 0.062, 1.949, hz],
    ],
    0.005,
    0xacae93,
    'polish',
  )
  const glass = [
    [1.615, 0.019],
    [1.665, 0.019],
    [1.681, 0.05],
    [1.705, 0.067],
    [1.929, 0.067],
    [1.949, 0.059],
    [1.953, 0],
  ]
  add(
    new T.LatheGeometry(
      glass.map(([y, r]) => new T.Vector2(r, y)),
      18,
    ),
    [bx, 0, hz],
    0x89b6b2,
    'glass',
    0.85,
  )
  rod([bx, 1.935, hz], [bx, 1.953, hz], 0.069, chrome, 'polish')
  rod([bx, 1.873, hz], [bx, 1.881, hz], 0.068, 0xbfb184, 'polish')
  rod([bx, 1.612, hz], [bx, 1.638, hz], 0.031, 0xbda883, 'polish')
  rod([bx, 1.54, hz], [bx, 1.615, hz], 0.012, 0x98c9bf, 'glass')
  rod([bx, 1.546, hz], [bx, 1.569, hz], 0.014, 0xd4c9a4, 'paint')
  for (let i = 0; i < 6; i++)
    box(bx + 0.019, 1.745 + i * 0.019, hz + 0.064, i % 2 ? 0.014 : 0.023, 0.002, 0.003, 0xccd4bd)
  wire(
    [
      [bx, 1.54, hz],
      [bx - 0.012, 1.39, hz],
      [hx + 0.078, 1.218, hz],
      [hx - 0.021, 0.84, hz],
      [hx - 0.005, 0.583, hz],
      [hx + 0.123, 0.504, hz],
      [hx + 0.254, 0.648, hz + 0.142],
      [hx + 0.324, 0.74, hz + 0.426],
    ],
    0.005,
    0xb7bfa6,
    'polish',
  )
  // Second, partially used, infusion stand by the partition.
  rod([2.492, 0.843, -0.241], [2.492, 1.85, -0.241], 0.014, chrome, 'polish')
  rod([2.371, 1.85, -0.241], [2.613, 1.85, -0.241], 0.011, iron, 'steel')
  box(2.389, 1.667, -0.242, 0.166, 0.302, 0.057, 0xb6b9a7, 'linen')
  wire(
    [
      [2.389, 1.51, -0.245],
      [2.385, 1.19, -0.389],
      [2.253, 0.864, -0.583],
    ],
    0.005,
    enamel,
  )
}
function partitions(kit) {
  const { shadow, rod, add, box } = kit
  const top = 2.25,
    rail = 2.342
  function draw([x, z], [x1, z1], material, kind = 'linen') {
    const w = Math.hypot(x1 - x, z1 - z)
    const nx = (z - z1) / w,
      nz = (x1 - x) / w
    const shroud = kind === 'shroud'
    const n = Math.round(w / 0.145)
    const point = (u, v) => {
      const a = 2 * PI * u * n + (1 - v) * (0.36 * cos(u * 17) + 0.42 * sin(3 * v + 8 * u))
      let depth = 0.034 * sin(a) + 0.011 * cos(2 * a + 0.4)
      if (shroud) {
        // Tension falls off towards the two lower corners of the curtain.
        const press = (U, V, W, H) => Math.exp(-(((u - U) / W) ** 2 + ((v - V) / H) ** 2))
        const head = press(0.505, 0.8, 0.149, 0.157)
        const palms = press(0.175, 0.555, 0.094, 0.089) + press(0.822, 0.49, 0.102, 0.094)
        const face = 0.044 * press(0.501, 0.87, 0.039, 0.026) - 0.066 * press(0.503, 0.753, 0.044, 0.058)
        const stretch = Math.min(1, 4 * v * (1 - v) * 1.19) * sin(PI * u)
        depth *= 1 - 0.95 * Math.min(1, stretch + head + palms)
        depth += 0.125 * head + 0.093 * palms + face + 0.034 * stretch
      }
      const y = 0.092 + (top - 0.092) * v + 0.018 * sin(PI * n * u * 2 + 1.1) * (0.93 - 0.67 * v)
      return [x + (x1 - x) * u + nx * depth, y, z + (z1 - z) * u + nz * depth]
    }
    cloth(kit, shroud ? 92 : 10 * n, shroud ? 68 : 10, point, material, kind)
    // Bound hem catches the backlight at the foot of each panel.
    cloth(
      kit,
      10 * n,
      1,
      (u, v) => {
        const [xx, y, zz] = point(u, 0.011 + 0.009 * v)
        return [xx + 0.005 * nx, y, zz + 0.005 * nz]
      },
      0xbcaf92,
      'linen',
      shroud ? -1 : 0,
    )
    rod([x, rail, z], [x1, rail, z1], 0.021, chrome, 'polish')
    const r = Math.atan2(nx, nz)
    for (let i = 0; i <= n; i++) {
      const pos = [x + ((x1 - x) * i) / n, rail - 0.025, z + ((z1 - z) * i) / n]
      add(new T.TorusGeometry(0.046, 0.0048, 5, 12), pos, 0x9d9478, 'polish', 0.38, [0, r, 0], [1, 1.575, 1])
      box(pos[0], top - 0.003, pos[2], 0.024, 0.046, 0.024, 0xa7936a, 'polish')
    }
  }
  function suspension(x, z) {
    rod([x, rail, z], [x, 3.498, z], 0.014, iron, 'polish')
    rod([x, 3.457, z], [x, 3.52, z], 0.043, iron, 'steel')
    rod([x, rail - 0.026, z], [x, rail + 0.061, z], 0.031, iron, 'polish')
  }
  draw([0.846, 0.537], [0.844, 1.255], 0xddd3b7)
  draw([0.844, 1.255], [1.122, 2.605], 0xfff7da, 'shroud')
  draw([1.067, 2.562], [3.438, 2.72], 0xe0d6bd)
  draw([3.413, 0.537], [0.846, 0.537], 0xded4b9)
  suspension(0.846, 0.537)
  suspension(1.122, 2.605)
  shadow(0.947, 1.566, 0.69, 3.66, 0.91)
  shadow(2.34, 2.68, 3.68, 0.54, 0.76)
  draw([1.32, -3.25], [1.32, -1.95], 0x90aa9f)
  draw([1.32, -1.95], [3.46, -1.95], 0x95a899)
  draw([3.46, -3.25], [2.93, -3.25], 0x939e8d)
  rod([1.32, rail, -3.25], [2.93, rail, -3.25], 0.021, chrome, 'polish')
  suspension(1.32, -3.25)
  suspension(1.32, -1.95)
  shadow(1.32, -2.59, 0.56, 2.21, 0.82)
  shadow(2.36, -1.95, 3.58, 0.48, 0.76)
}

function chair({ box, rod, add, shadow }) {
  const x = -0.93,
    z = -1.91,
    a = 0.583
  const q = new T.Quaternion().setFromEuler(new T.Euler(0, a, 0))
  const p = (u, y, v) => [x + u * cos(a) + v * sin(a), y, z + v * cos(a) - u * sin(a)]
  const tube = (from, to, r = 0.013, c = chrome, kind = 'polish') =>
    rod(p(...from), p(...to), r, c, kind, r, 0.57, 7)
  const wheel = (cx, y, cz, rad, thickness, c, k = 'steel') =>
    add(new T.TorusGeometry(rad, thickness, 7, 28), p(cx, y, cz), c, k, 0.45, [0, a + halfPi, 0])
  const seat = 0x312c25
  shadow(x, z, 1.45, 1.54, 0.86)
  box(...p(0, 0.454, 0.026), 0.459, 0.048, 0.412, seat, 'linen', q)
  box(
    ...p(0, 0.727, -0.216),
    0.443,
    0.386,
    0.045,
    0x45372d,
    'linen',
    q.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -0.104)),
  )
  tube([-0.238, 0.902, -0.245], [0.238, 0.902, -0.245])
  tube([-0.238, 0.522, -0.191], [0.238, 0.522, -0.191])
  for (const s of sides) {
    const cx = s * 0.294,
      cy = 0.315,
      cz = -0.119
    wheel(cx, cy, cz, 0.297, 0.021, 0x242526, 'paint')
    wheel(cx, cy, cz, 0.274, 0.01, chrome, 'polish')
    wheel(cx + s * 0.048, cy, cz, 0.248, 0.009, iron, 'polish')
    shadow(...[p(cx, 0, cz)[0], p(cx, 0, cz)[2], 0.49, 0.49, 0.92])
    tube([s * 0.203, cy, cz], [cx + s * 0.033, cy, cz], 0.029, iron)
    for (let i = 0; i < 16; i++) {
      const b = (i * PI) / 8
      tube([cx + 0.013 * cos(i * PI), cy, cz], [cx, cy + 0.27 * sin(b), cz + 0.27 * cos(b)], 0.003, 0x938d80)
      if (i % 4 === 0)
        tube(
          [cx, cy + 0.269 * sin(b), cz + 0.269 * cos(b)],
          [cx + s * 0.05, cy + 0.245 * sin(b), cz + 0.245 * cos(b)],
          0.006,
        )
    }
    const u = s * 0.231
    tube([u, 0.193, -0.179], [u, 0.934, -0.25], 0.018)
    tube([u, 0.924, -0.25], [u, 0.924, -0.412], 0.022, seat, 'paint')
    tube([u, 0.451, -0.191], [u, 0.451, 0.269], 0.019)
    tube([u, 0.186, -0.193], [u, 0.186, 0.226], 0.015)
    tube([-u, 0.192, -0.136], [u, 0.443, -0.136])
    tube([u, 0.178, 0.21], [u, 0.67, 0.21])
    tube([u, 0.671, 0.209], [u, 0.683, -0.218])
    box(...p(u, 0.689, 0.027), 0.065, 0.042, 0.385, seat, 'paint', q)
    tube([u, 0.098, 0.214], [u, 0.219, 0.214], 0.02, iron)
    tube([u, 0.401, 0.24], [u, 0.121, 0.39], 0.015, iron)
    tube([u, 0.121, 0.39], [s * 0.064, 0.121, 0.39], 0.015, iron)
    box(...p(s * 0.145, 0.131, 0.42), 0.179, 0.024, 0.184, iron, 'steel', q)
    wheel(u, 0.079, 0.245, 0.064, 0.015, 0x171a1d, 'paint')
    wheel(u, 0.079, 0.245, 0.043, 0.009, chrome)
    tube([u - 0.025, 0.079, 0.245], [u + 0.025, 0.079, 0.245], 0.014, chrome)
    tube([u - 0.023, 0.071, 0.248], [u, 0.144, 0.214], 0.009, iron)
  }
}

function cabinet(kit) {
  const { box, rod, ell, shadow, sign, wire } = kit
  const base = 0x33594d,
    outer = 0x58826e
  shadow(0, -6.56, 2.85, 1.68, 0.96)
  box(0, 1.133, -6.641, 1.62, 2.191, 0.658, base, 'steel')
  box(0, 2.183, -6.595, 1.721, 0.141, 0.799, outer, 'steel')
  box(0, 0.119, -6.594, 1.598, 0.195, 0.742, 0x314239, 'steel')
  sign('药 品 专 柜', 0, 2.178, -6.179, 0.567, 0.109, 0, '#253d2e', '#c2bd9c')
  for (const s of sides) {
    const x = 0.396 * s
    kit.articulate(
      s > 0 ? 'door' : null,
      () => {
        box(x, 1.162, -6.279, 0.774, 1.884, 0.112, outer, 'steel')
        box(x, 1.64, -6.217, 0.627, 0.807, 0.026, base, 'steel')
        box(x, 1.642, -6.197, 0.59, 0.766, 0.021, 0x203b38, 'glass')
        for (const y of [1.492, 1.767]) box(x, y, -6.18, 0.602, 0.022, 0.036, base, 'steel')
        box(x, 0.634, -6.211, 0.595, 0.651, 0.047, base, 'steel')
        box(x, 0.636, -6.185, 0.546, 0.608, 0.023, 0x6f9180, 'steel')
        for (let i = 0; i < 5; i++) {
          box(x, 0.544 + 0.056 * i, -6.164, 0.281, 0.021, 0.019, 0x223933, 'paint')
          box(x, 0.556 + 0.056 * i, -6.155, 0.294, 0.014, 0.029, base, 'steel')
        }
        for (const y of [0.341, 1.139, 1.981]) {
          rod([0.776 * s, y - 0.062, -6.193], [0.776 * s, y + 0.062, -6.193], 0.019, iron, 'steel')
        }
        for (const y of [1.029, 1.233])
          rod([0.213 * s, y, -6.236], [0.213 * s, y, -6.094], 0.021, chrome, 'polish')
        rod([0.213 * s, 1.03, -6.094], [0.213 * s, 1.234, -6.094], 0.017, chrome, 'polish')
      },
      [0.776, 1.162, -6.193],
    )
  }
  // Waterproof red cross stencil and the recessed membrane keypad.
  box(-0.388, 1.642, -6.183, 0.287, 0.224, 0.019, 0xd6d0b2, 'paper')
  box(-0.388, 1.642, -6.169, 0.169, 0.054, 0.01, 0xb11a13)
  box(-0.388, 1.642, -6.168, 0.054, 0.167, 0.01, 0xb11a13)
  box(0, 1.179, -6.194, 0.269, 0.397, 0.088, 0x293733, 'steel')
  box(0, 1.179, -6.138, 0.234, 0.349, 0.029, 0x857e64, 'polish')
  box(0, 1.292, -6.119, 0.198, 0.079, 0.012, 0x10100e)
  kit.articulate('keypad', () => {
    for (let i = 0; i < 4; i++) box(0.042 * (i - 1.5), 1.292, -6.109, 0.023, 0.006, 0.009, 0xff4525, 'light')
  })
  for (let j = 0; j < 4; j++)
    for (let i = -1; i <= 1; i++) {
      const c = j === 3 && i !== 0 ? (i === 1 ? green : 0x943524) : 0x3a403c
      box(i * 0.064, 1.212 - 0.056 * j, -6.112, 0.053, 0.044, 0.032, c, 'paint')
      box(i * 0.064, 1.211 - 0.056 * j, -6.091, 0.009, 0.009, 0.006, 0xdfd7bd)
    }
  // Fault light and its cage.
  rod([0, 2.28, -6.392], [0, 2.338, -6.392], 0.133, iron, 'steel')
  kit.articulate('beacon', () => ell(0, 2.409, -6.392, 0.087, 0.122, 0.087, 0xff2813, 'light'))
  for (let i = 0; i < 6; i++) {
    const p = [0.109 * sin((i * PI) / 3), 0.109 * cos((i * PI) / 3) - 6.392]
    rod([p[0], 2.328, p[1]], [p[0], 2.531, p[1]], 0.005, iron, 'steel')
  }
  rod([0, 2.532, -6.392], [0, 2.555, -6.392], 0.119, iron, 'steel')
  wire(
    [
      [-0.239, 2.241, -6.804],
      [-0.432, 2.481, -6.925],
      [-0.71, 2.512, -6.921],
      [-0.882, 2.947, -6.946],
      [-1.044, 3.52, -6.937],
    ],
    0.014,
    0x262921,
  )
  // Open sterilising shelves. Leave the two bedside surfaces clear for pickups.
  box(2.51, 1.106, -6.927, 1.64, 2.185, 0.094, 0x49594e, 'steel')
  for (const s of sides) box(2.51 + s * 0.778, 1.115, -6.67, 0.075, 2.191, 0.594, 0x708678, 'steel')
  shadow(2.51, -6.643, 2.43, 1.63, 0.91)
  for (let i = 0; i <= 5; i++) {
    const y = 0.095 + 0.42 * i
    box(2.51, y, -6.651, 1.637, 0.044, 0.61, 0x8b998e, 'steel')
    if (i === 0 || i === 3) {
      for (let j = 0; j < 4; j++)
        box(2.122 + j * 0.008, y + 0.071 + j * 0.081, -6.591, 0.665, 0.081, 0.423, 0xe3d9bb, 'linen', [
          0,
          0.13 * sin(j * 3.1 + i),
          0,
        ])
      box(2.782, y + 0.159, -6.61, 0.621, 0.269, 0.36, 0xc6b387, 'paper')
      sign('纱 布', 2.782, y + 0.166, -6.426, 0.29, 0.092, 0, '#643529', '#c6b387')
    }
    if (i === 1 || i === 2 || i === 4)
      for (let j = 0; j < 7; j++) {
        if ((i + j) % 5 === 0) continue
        const x = 1.914 + 0.182 * j,
          z = -6.539 + sin(i + j * 4) * 0.097
        const h = 0.183 + 0.046 * cos(i * 2 + j)
        const tint = j % 3 === 1 ? 0x355047 : 0x593925
        rod([x, y + 0.028, z], [x, y + h, z], 0.066, tint, 'glass')
        rod([x, y + h, z], [x, y + h + 0.043, z], 0.066, tint, 'glass', 0.033)
        rod([x, y + h + 0.043, z], [x, y + h + 0.076, z], 0.038, iron, 'polish')
        rod([x, y + 0.062, z], [x, y + 0.126, z], 0.067, 0xcfbc90, 'paper')
      }
  }
  sign('谨 防 交 叉 感 染', -2.221, 2.421, -6.959, 1.924, 0.351, 0, '#762b1a', '#cec8a7')
  box(-2.221, 1.607, -6.927, 1.597, 0.963, 0.116, 0x524736, 'wood')
  box(-2.221, 1.607, -6.859, 1.515, 0.89, 0.032, 0x41524a)
  for (let i = 0; i < 4; i++) {
    const x = -2.768 + i * 0.352
    const y = 1.606 + 0.053 * cos(i * 2)
    box(x, y, -6.826, 0.306, 0.511, 0.018, 0xd8ccad, 'paper', [0, 0, sin(i * 13) * 0.08])
    for (let j = 0; j < 9; j++)
      box(x, y + 0.146 - 0.032 * j, -6.805, 0.226 + 0.042 * cos(j * 5), 0.006, 0.002, 0x756c5b)
    rod([x, y + 0.218, -6.821], [x, y + 0.218, -6.779], 0.013, 0x71251a)
  }
}

function litter({ box, rod, shadow, ell, add }) {
  for (let i = 0; i < 12; i++) {
    const x = -2.63 + 0.183 * i + 0.425 * sin(9 * i),
      z = -3.814 - 0.766 * cos(i * i * 0.77)
    box(x, 0.002 + i * 0.00049, z, 0.16, 0.003, 0.213, 0xc6bc9e, 'paper', [0, i * 0.86, 0])
    shadow(x, z, 0.347, 0.329, 0.81)
  }
  for (const [x, z, a] of [
    [-1.204, 1.023, 0.702],
    [-0.85, 1.378, -0.364],
  ]) {
    ell(x, 0.027, z, 0.062, 0.021, 0.129, 0x444e47, 'paint', [0, a, 0])
    ell(x, 0.038, z, 0.054, 0.016, 0.117, 0x888677, 'paint', [0, a, 0])
    add(
      new T.TorusGeometry(0.056, 0.012, 6, 11, PI),
      [x + 0.015 * sin(a), 0.034, z + 0.015 * cos(a)],
      0x5c6c63,
      'paint',
      0.3,
      [0, a, 0],
      [1, 1.09, 2.28],
    )
    shadow(x, z, 0.296, 0.378, 0.78)
  }
  // Abandoned steel basin.
  const x = 2.163,
    z = -4.997
  rod([x, 0.016, z], [x, 0.127, z], 0.133, chrome, 'polish', 0.211, 0.73, 20)
  rod([x, 0.124, z], [x, 0.132, z], 0.196, 0x485353, 'glass', 0.199, 0.8, 20)
  add(new T.TorusGeometry(0.216, 0.011, 7, 24), [x, 0.128, z], chrome, 'polish', 0.66, [halfPi, 0, 0])
  shadow(x, z, 0.649, 0.659, 0.84)
}

export function furnish(kit) {
  envelope(kit)
  doorAndLights(kit)
  rows.forEach((z, i) => {
    bed(kit, -1, z, i * 2)
    bed(kit, 1, z, i * 2 + 1)
  })
  bedside(kit)
  partitions(kit)
  chair(kit)
  cabinet(kit)
  litter(kit)
}
