import { sin, cos, abs, max, smoothstep, clamp, lerp, tint, sides, PI, TAU, bell } from './rig.js'
import { print } from './usher-finish.js'

export const navy = [0.141, 0.227, 0.464]
export const brass = [1.86, 1.19, 0.48]
const lining = [0.79, 0.82, 0.75]
const leather = [0.157, 0.093, 0.068]
const oxblood = [0.41, 0.084, 0.053]

function neck(g, spine, skull) {
  const bind = (p) => {
    p.other = skull
    p.weight = smoothstep(p.y, 0.39, 0.493)
  }
  const rows = [
    [0.549, 0.049, 0.047, -0.045],
    [0.531, 0.054, 0.05, -0.046],
    [0.515, 0.053, 0.05, -0.047],
    [0.501, 0.049, 0.047, -0.045],
    [0.488, 0.046, 0.044, -0.041],
    [0.473, 0.043, 0.041, -0.037],
    [0.456, 0.043, 0.043, -0.031],
    [0.437, 0.046, 0.043, -0.024],
    [0.425, 0.047, 0.047, -0.019],
    [0.408, 0.049, 0.048, -0.017],
    [0.39, 0.054, 0.053, -0.013],
    [0.376, 0.061, 0.058, -0.008],
    [0.346, 0.077, 0.071],
  ]
  const shape = (p, a, j) => {
    const cords = sin(7 * a + 0.21 * j) * 0.0023 + sin(11 * a - 0.39 * j) * 0.0018
    const adams = bell(a / 0.32) * bell((p.y - 0.444) / 0.013)
    p.x += sin(a) * cords
    p.z -= cos(a) * cords + 0.008 * adams
    p.light =
      (0.73 + 48 * cords + 0.14 * adams) *
      (0.27 + 0.73 * smoothstep(p.y, 0.386, 0.414)) *
      (1 - 0.72 * smoothstep(p.y, 0.464, 0.537))
    p.gloss = 1.56
    p.u = 0.12 + 0.63 * p.u
    p.v = 0.21 + 0.71 * p.v
    bind(p)
  }
  g.loft(spine, 6, [1.02, 1.09, 1.07], 32, rows, shape)
  for (const s of sides) {
    const path = []
    for (let j = 3; j <= 11; j++) {
      const [y, rx, rz, z] = rows[j]
      const a = s * (0.25 + 0.74 * smoothstep(y, 0.39, 0.493))
      const width = 0.00031 + 0.00295 * bell((j - 7) / 2.65)
      const p = { x: rx * sin(a), y, z: z - rz * cos(a), u: 0, v: 0 }
      shape(p, a, j)
      path.push([p.x, y, p.z, width])
    }
    g.strand(spine, 6, [0.88, 0.94, 0.91], path, 6, bind)
  }
}

// Profile shared by the coat, pocket gussets, belt, placket and stitches.
// Secondary pieces sample the same folds before any of them are skinned.
const profile = [
  [0.398, 0.04, 0.038],
  [0.393, 0.089, 0.064],
  [0.387, 0.139, 0.084],
  [0.377, 0.176, 0.094],
  [0.364, 0.192, 0.104],
  [0.346, 0.192, 0.107],
  [0.321, 0.189, 0.115],
  [0.296, 0.186, 0.121],
  [0.269, 0.181, 0.125],
  [0.241, 0.18, 0.123],
  [0.211, 0.174, 0.119],
  [0.18, 0.168, 0.117],
  [0.153, 0.16, 0.112],
  [0.122, 0.156, 0.105],
  [0.094, 0.147, 0.103],
  [0.068, 0.146, 0.104],
  [0.041, 0.14, 0.103],
  [0.019, 0.149, 0.108],
  [0.007, 0.144, 0.102],
  [-0.01, 0.143, 0.103],
  [-0.025, 0.141, 0.102],
  [-0.042, 0.139, 0.106],
  [-0.055, 0.142, 0.11],
  [-0.066, 0.151, 0.115],
  [-0.087, 0.15, 0.117],
  [-0.106, 0.156, 0.115],
  [-0.137, 0.162, 0.119],
  [-0.169, 0.166, 0.122],
  [-0.197, 0.174, 0.126],
  [-0.225, 0.179, 0.128],
  [-0.252, 0.184, 0.131],
  [-0.28, 0.187, 0.135],
  [-0.302, 0.19, 0.139],
  [-0.309, 0.192, 0.141],
  [-0.313, 0.189, 0.137],
]
function cloth(p, a, y, lift = 0) {
  const idx = max(
    1,
    profile.findIndex((row) => row[0] <= y),
  )
  const lo = profile[idx - 1],
    hi = profile[idx]
  const t = clamp((y - lo[0]) / (hi[0] - lo[0]), 0, 1)
  const rx = lerp(lo[1], hi[1], t),
    rz = lerp(lo[2], hi[2], t)
  const s = sin(a),
    c = cos(a)
  const tension = bell((y + 0.015) / 0.032)
  const folds = 0.0036 * sin(8 * a + 4 * y) + 0.0028 * sin(13 * a - 7 * y) + 0.0022 * sin(5 * a + 31 * y)
  const crease =
    folds +
    0.0047 * sin(4 * a + 87 * y) * bell((y - 0.105) / 0.126) +
    0.0026 * sin(5 * a + 38 * y) * bell((y + 0.125) / 0.12)
  const r = lift + crease * (1 - 0.71 * tension) * smoothstep(0.394 - y, 0, 0.052)
  const fray = smoothstep(-y, 0.208, 0.315)
  p.x = (rx + r) * s
  p.z = -(rz + r) * c - 0.006 * smoothstep(y, 0.19, 0.32) * max(0, c) + 0.005 * smoothstep(y, 0.254, 0.383)
  p.y = y + 0.009 * s + 0.0031 * sin(7 * a + 11 * y) + fray * (0.017 * sin(3 * a + 0.4) + 0.009 * sin(9 * a))
  p.light = (0.88 + 28 * crease) * (0.73 + 0.27 * abs(c)) * (1 - 0.46 * tension)
  p.gloss = 0.224 + fray * 0.247
  return [p.x, p.y, p.z]
}

function button(g, b, x, y, z, scale = 1) {
  const n = 12
  const shape = [
    [0.006, 0.001, 1],
    [0.005, 0.007, 0.84],
    [0.004, 0.009, 1.2],
    [0.002, 0.0094, 0.79],
    [0, 0.0093, 0.54],
    [-0.003, 0.0071, 0.3],
    [-0.006, 0.0037, 0.14],
  ]
  g.loft(b, 7, brass, n, shape, (p, a, j) => {
    p.z = z - p.y * scale
    p.y = y + shape[j][1] * cos(a) * scale
    p.x = x + p.x * scale
    p.light = shape[j][2]
    p.gloss = 3.39
    p.u = 0.4 + 0.25 * p.u
    p.v = 0.53 + 0.19 * p.v
  })
}

function pockets(g, spine, s, high, bind) {
  const base = high ? 0.222 : -0.128,
    center = high ? 0.61 : 0.78
  const reach = high ? 0.315 : 0.391
  const top = []
  const coordinates = (p, w, y, lift) => {
    const a = center * s + w * reach
    cloth(p, a, y, lift)
    bind(p)
    p.u = (w + 1) * 0.46
    p.v = (base - y + 0.031) * 4.4
  }
  g.loft(
    spine,
    7,
    tint(navy, 1.14),
    16,
    [
      [0.009, 0.92, 0.002],
      [-0.002, 1, 0.004],
      [-0.009, 1, 0.008],
      [-0.056, 1, 0.009],
      [-0.104, 1, 0.007],
      [-0.119, 0.97, 0.005],
      [-0.126, 0.78, 0.004],
      [-0.128, 0.39, 0.003],
    ],
    (p, a, j) => {
      const w = p.x
      coordinates(p, w, base + p.y, 0.003 + 0.007 * (1 - w * w) + 0.0028 * sin(w * 9))
      p.light *= 0.93 - 0.66 * bell((p.v - 0.29) / 0.062)
    },
    -PI / 2,
    PI,
  )
  g.loft(
    spine,
    7,
    tint(navy, 1.17),
    16,
    [
      [0.019, 1],
      [0.013, 1],
      [-0.013, 1],
      [-0.02, 1],
      [-0.024, 0.99],
      [-0.025, 0.95],
    ],
    (p, a, j) => {
      const w = p.x
      const point = (1 - abs(w)) * 0.012 * smoothstep(j, 1, 4)
      coordinates(p, w, base + p.y - point, 0.009 + 0.007 * (1 - w * w) + 0.006 * bell((j - 3) / 1.6))
      if (j === 4) top.push([p.x, p.y, p.z, 0.00174])
      p.light *= j > 4 ? 0.58 : 1.12
    },
    -PI / 2,
    PI,
  )
  g.strand(spine, 7, tint(navy, 1.59), top, 4, bind)
  if (high) button(g, spine, ...cloth({}, center * s, base - 0.019, 0.022), 0.87)
  if (high && s > 0) {
    const tag = (p, x, y, d) => {
      cloth(p, s * center + x * 0.36, 0.277 + y, d)
      p.u = 0.5 - 0.5 * x
      p.v = (0.015 - y) / 0.03
    }
    g.loft(
      spine,
      7,
      tint(brass, 0.71),
      12,
      [
        [0.019, 1],
        [0.019, 1],
        [-0.019, 1],
        [-0.019, 1],
      ],
      (p, a, j) => {
        tag(p, p.x, p.y, j === 0 || j === 3 ? 0 : 0.008)
        p.gloss = 1.91
      },
      -PI / 2,
      PI,
    )
    g.loft(
      spine,
      9,
      [0.94, 0.93, 0.87],
      12,
      [
        [0.015, 0.94],
        [0, 0.94],
        [-0.015, 0.94],
      ],
      (p) => {
        tag(p, p.x, p.y, 0.0092)
        print(p, 4)
        p.gloss = 1.91
      },
      -PI / 2,
      PI,
    )
  }
}

function collar(g, b, arms) {
  // Soft throat guard under the raised rim. It closes the opening when
  // the neck bends far enough to expose the inside of the tunic.
  g.loft(
    b,
    7,
    tint(navy, 0.64),
    32,
    [
      [0.399, 0.043, 0.052, -0.015],
      [0.394, 0.069, 0.073, -0.012],
      [0.373, 0.084, 0.082, -0.012],
      [0.343, 0.115, 0.107, -0.008],
      [0.319, 0.127, 0.11, -0.008],
    ],
    (p) => {
      p.gloss = 0.29
    },
  )
  // Folded stand collar with an off-white lining just visible at the rim.
  g.loft(
    b,
    7,
    tint(lining, 1.32),
    36,
    [
      [0.416, 0.059, 0.068, -0.015],
      [0.413, 0.065, 0.072, -0.014],
      [0.393, 0.073, 0.078, -0.009],
      [0.365, 0.097, 0.094, -0.005],
    ],
    (p, a) => {
      p.y -= 0.021 * max(0, cos(a)) ** 3
      p.light = 0.72 + 0.18 * sin(6 * a)
      p.v = 0.21 + 0.4 * p.v
    },
  )
  const edge = []
  g.loft(
    b,
    7,
    tint(navy, 1.38),
    42,
    [
      [0.406, 0.059, 0.071, -0.015],
      [0.412, 0.067, 0.076, -0.015],
      [0.409, 0.071, 0.079, -0.015],
      [0.391, 0.085, 0.087, -0.011],
      [0.38, 0.103, 0.092, -0.01],
      [0.374, 0.113, 0.096, -0.009],
      [0.371, 0.111, 0.093, -0.009],
      [0.377, 0.096, 0.089, -0.009],
    ],
    (p, a, j) => {
      const corner = max(0, cos(a)) ** 3
      p.y -= corner * (0.011 + 0.063 * smoothstep(j, 1, 5)) - 0.006 * sin(a * 3)
      p.z -= 0.021 * corner * smoothstep(j, 1, 5)
      p.v = 0.15 + 0.37 * p.v
      p.light *= j === 0 || j > 5 ? 0.31 : 0.97 + 0.08 * cos(11 * a)
      if (j === 5) edge.push([p.x, p.y, p.z, 0.002])
    },
    0.19,
    TAU - 0.38,
  )
  g.strand(b, 7, tint(navy, 1.71), edge, 5)
  // Soft padded shoulder boards. Tack the inner button to the bodice,
  // letting the outer ends follow the sleeve when the arms shoot up.
  for (const [i, s] of sides.entries()) {
    const bind = (p) => {
      p.other = arms[i].arm
      p.weight = 0.76 * smoothstep(abs(p.x), 0.113, 0.216)
    }
    const seam = []
    const shape = [
      [0.083, 0.002],
      [0.09, 0.019],
      [0.099, 0.029],
      [0.112, 0.031],
      [0.128, 0.031],
      [0.147, 0.031],
      [0.163, 0.031],
      [0.18, 0.032],
      [0.192, 0.032],
      [0.204, 0.031],
      [0.205, 0.03],
      [0.202, 0.028],
    ]
    g.loft(
      b,
      7,
      tint(navy, 1.22),
      14,
      shape,
      (p, a, j) => {
        const q = p.y
        p.z = p.x - 0.006
        p.x = s * q
        p.y =
          0.399 +
          0.003 * sin(27 * q) +
          s * 0.006 -
          0.012 * (p.z / 0.04) ** 2 -
          0.012 * smoothstep(q, 0.181, 0.21)
        if (j >= 10) p.y -= 0.01 * (j - 9)
        p.light = 0.92 + 0.11 * cos(9 * a)
        p.v = 0.28 + 0.44 * p.v
        if (a === -PI / 2) seam.push([p.x, p.y, p.z, 0.0019])
        bind(p)
      },
      -PI / 2,
      PI,
    )
    g.strand(b, 7, tint(oxblood, 1.6), seam, 5, bind)
    g.form(b, 7, brass, s * 0.105, 0.4 + s * 0.006, -0.008, 0.009, 0.004, 0.009, 12, 5, { gloss: 3.62 })
  }
}

function belt(g, b, bind) {
  const shape = [
    [0.016, 1],
    [0.013, 1],
    [0.011, 1],
    [-0.038, 1],
    [-0.041, 1],
    [-0.044, 1],
  ]
  g.loft(b, 7, leather, 48, shape, (p, a, j) => {
    cloth(p, a, p.y, 0.006 + 0.003 * sin((PI * j) / 5))
    p.light = j === 1 || j === 4 ? 1.45 : j === 0 || j === 5 ? 0.41 : 0.94
    p.gloss = 1.86
    p.v = 0.13 + 0.25 * p.v
    bind(p)
  })
  g.loft(
    b,
    7,
    leather,
    12,
    [
      [0.015, 1],
      [0, 1],
      [-0.043, 1],
    ],
    (p) => {
      p.x *= 0.052
      p.z = -0.126 + 0.0024 * cos(9 * p.x)
      p.v = 0.22 + 0.27 * p.v
      bind(p)
    },
    -PI / 2,
    PI,
  )
  const point = (x, y) => [x, y, -0.129, 0.0045]
  const metal = (p) => {
    bind(p)
    p.gloss = 3.75
  }
  const frame = tint(brass, 0.78)
  g.strand(
    b,
    7,
    frame,
    [point(-0.036, 0.014), point(0.031, 0.014), point(0.035, 0.008), point(0.035, -0.041)],
    8,
    metal,
  )
  g.strand(
    b,
    7,
    frame,
    [point(0.035, -0.041), point(0.029, -0.045), point(-0.036, -0.045), point(-0.036, 0.014)],
    8,
    metal,
  )
  g.strand(b, 7, brass, [point(0.036, -0.013), point(0.009, -0.01), point(-0.035, -0.013)], 6, metal)
  for (const s of sides) {
    g.loft(
      b,
      7,
      tint(navy, 0.83),
      5,
      [
        [0.037, 1],
        [0.021, 1],
        [0.013, 1],
        [-0.04, 1],
        [-0.052, 1],
        [-0.063, 1],
      ],
      (p) => {
        cloth(p, s * 0.75 + p.x * 0.078, p.y, 0.013 * (1 - 0.73 * abs(p.v - 0.5)))
        bind(p)
      },
      -PI / 2,
      PI,
    )
  }
}

// A faded back yoke and a double row of stitching along the vent.
function yoke(g, spine, bind) {
  const seam = []
  g.loft(
    spine,
    7,
    tint(navy, 0.9),
    28,
    [
      [0.391, 1],
      [0.381, 1],
      [0.361, 1],
      [0.339, 1],
      [0.311, 1],
      [0.287, 1],
      [0.279, 1],
      [0.278, 1],
    ],
    (p, a, j) => {
      const drop = 0.016 * sin((p.v * PI) / 2) * cos(2 * a)
      cloth(p, a, p.y - drop, j === 0 || j === 7 ? -0.004 : 0.006)
      if (j === 6) seam.push([p.x, p.y, p.z, 0.0015])
      p.v = 0.117 + 0.58 * p.v
      p.light *= j === 7 ? 0.49 : 1
    },
    PI - 1.011,
    2.022,
  )
  g.strand(spine, 7, tint(navy, 1.36), seam, 4)
  for (const s of sides) {
    const line = []
    for (const [y] of profile.slice(7, -2)) line.push([...cloth({}, PI + s * 0.026, y, 0.003), 0.00145])
    g.strand(spine, 7, tint(navy, 1.24), line, 4, bind)
  }
}

export function uniform(g, hip, spine, skull, arms) {
  if (g.template) return
  neck(g, spine, skull)
  const bind = (p) => {
    p.other = hip
    p.weight = smoothstep(-p.y, -0.026, 0.172)
  }
  const seam = []
  g.loft(spine, 7, navy, 64, profile, (p, a, j) => {
    cloth(p, a, p.y)
    bind(p)
    p.u = abs(((a / PI + 2.5) % 2) - 1)
    p.v = (0.4 - p.y) / 0.737
    p.light *= 1 - 0.4 * bell(a / 0.138) - 0.41 * bell((p.y - 0.382) / 0.031)
    if (j === profile.length - 2) seam.push([p.x, p.y, p.z, 0.002])
  })
  g.strand(spine, 7, tint(navy, 1.28), seam, 4, bind)
  const line = []
  g.loft(
    spine,
    7,
    tint(navy, 1.08),
    6,
    profile.slice(3, -1),
    (p, a, j) => {
      cloth(p, a + 0.012 + 0.031 * sin(5.68 * p.y), p.y, 0.011 + 0.0031 * cos(9 * a))
      p.v = (0.4 - p.y) / 0.744
      p.u = 0.37 + 0.18 * p.u
      if (a === -0.105) line.push([p.x, p.y, p.z, 0.0019])
      bind(p)
    },
    -0.105,
    0.21,
  )
  g.strand(spine, 7, tint(navy, 1.35), line, 4, bind)
  for (const y of [0.335, 0.246, 0.156, 0.068])
    button(g, spine, ...cloth({}, 0.012 + 0.031 * sin(5.68 * y), y, 0.014))
  for (const y of [-0.104, -0.195, -0.27]) {
    g.loft(
      spine,
      7,
      tint(brass, 0.74),
      10,
      [
        [0.009, 0.001],
        [0.008, 0.006],
        [0.004, 0.009],
        [0, 0.009],
        [-0.007, 0.007],
        [-0.009, 0.001],
      ],
      (p) => {
        const [x, h, z] = cloth({}, 0.012 + 0.031 * sin(5.68 * y), y, 0.015)
        p.x += x
        p.y += h
        p.z = z + p.z * 0.39
        p.gloss = 2.84
        bind(p)
      },
    )
  }
  for (const s of sides) for (const high of [true, false]) pockets(g, spine, s, high, bind)
  belt(g, spine, bind)
  yoke(g, spine, bind)
  collar(g, spine, arms)
}
