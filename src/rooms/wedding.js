import * as T from 'three'

const PI = Math.PI
const attendants = [
  [-1.9, 1.65, 0.73],
  [2.28, 0.83, -0.69],
  [-2.68, -2.31, 0.64],
  [2.75, -2.88, -0.51],
  [-3.62, 4.12, 2.17],
  [3.77, 4.13, -2.43],
]
const posts = [-5.93, -2.63, 1.15, 4.69]
export const layout = {
  bounds: [-4.6, -7, 4.6, 5],
  spawn: [0, 3.7, 0, -0.12],
  blocks: [
    [-1.05, -2.56, 1.18, 1.15],
    [1.05, -2.7, 1.01, 0.88],
    [0, -5.64, 4.13, 0.96],
    [-4.12, -3.53, 0.86, 1.46, 2.39],
    [-4.17, -0.55, 0.78, 1.65],
    [3.95, -5.61, 0.83, 1.87],
    ...attendants.map(([x, z]) => [x, z, 0.53, 0.47]),
    ...posts.flatMap((z) => [
      [-3.19, z, 0.5, 0.5, 4.2],
      [3.19, z, 0.5, 0.5, 4.2],
    ]),
    // The interior lattice sits in front of the plaster shell.
    [-4.457, -1, 0.286, 12],
    [4.457, -1, 0.286, 12],
    [0, -6.749, 5.571, 0.502],
    [0, 4.835, 3.012, 0.33],
  ],
  spots: {
    exit: [0, 1.28, 4.83, PI],
    hide: [-3.61, 1.28, -3.53, PI / 2],
    puzzle: [0, 1.39, -5.32, 0],
    clue: [1.055, 0.579, -2.65, -0.13],
    loot1: [-3.99, 0.931, -0.41, PI / 2],
    loot2: [3.79, 0.931, -5.46, -PI / 2],
    omen: [-1.05, 1.49, -2.49, 0],
    blueCup: [-0.471, 1.305, -5.336, 0],
    redCup: [0.471, 1.305, -5.336, 0],
    supper: [1.055, 0.72, -2.65, 0],
  },
  lights: [
    [-1.99, 2.68, -3.23, 0xff4426, 1.23, 4.65],
    [1.99, 2.68, -3.23, 0xff4226, 1.29, 4.68],
    [0, 1.93, -5.23, 0xffa253, 1.37, 4.48],
    [3.76, 2.56, -1.93, 0x80b9ff, 1.98, 6.9],
    [-0.49, 1.86, -1.32, 0xffd4aa, 0.91, 3.43],
    [0.66, 2.84, 3.99, 0xf27547, 1.77, 5.01],
  ],
}

const { sin, cos } = Math
const halfPi = PI / 2,
  tau = PI * 2,
  sides = [-1, 1]
const wood = 0x844730,
  deep = 0x40291e,
  rosewood = 0x592d21,
  inlay = 0xbf8346,
  gilt = 0xe2ac63
const ink = 0x191615,
  vermilion = 0xbd211a,
  wine = 0x6a1411,
  ruby = 0xa31914,
  ivory = 0xe4c9a3

// Local assemblies keep the rails, cut paper and textile layers in register.
function local(kit, point, rotation, draw) {
  const prev = kit.transforms.clone()
  const rot = new T.Euler(...rotation, 'YXZ')
  const mat = new T.Matrix4().makeRotationFromEuler(rot).setPosition(...point)
  kit.transforms.multiply(mat)
  draw()
  kit.transforms.copy(prev)
}

function fabric({ add }, nx, ny, point, color, kind = 'silk') {
  const shape = new T.PlaneGeometry(1, 1, nx, ny)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...point(uv.getX(i), uv.getY(i)))
  shape.computeVertexNormals()
  add(shape, [0, 0, 0], color, kind)
}

// Each row specifies height, radii, the centre of its elliptical section, and gathering.
function drape(kit, rows, color, kind = 'silk', nx = 36, pleats = 9, trim) {
  fabric(
    kit,
    nx,
    rows.length - 1,
    (u, v) => {
      const a = u * tau
      const [h, w, d, z = 0, x = 0, k = 0] = rows[Math.round(v * (rows.length - 1))]
      const r = k * (cos(a * pleats + 0.8 * v) + 0.41 * sin(a * pleats * 2 + v))
      const p = [x + (w + r) * sin(a), h, z + (d + r) * cos(a)]
      return trim ? trim(p, a, v) : p
    },
    color,
    kind,
  )
}

function turned({ add }, x, y, z, profile, color, kind = 'wood', n = 14) {
  const shape = new T.LatheGeometry(
    profile.map(([r, h]) => new T.Vector2(r, h)),
    n,
  )
  add(shape, [x, y, z], color, kind, kind === 'light' ? 2 : 0.52)
}

function ring({ add }, x, y, z, r, t, c = inlay, kind = 'polish', rotation = [0, 0, 0], n = 24) {
  add(new T.TorusGeometry(r, t, 5, n), [x, y, z], c, kind, 0.52, rotation)
}

function piercedPanel(kit, w, h, cols, rows, c = wood) {
  const { box } = kit
  const bar = 0.034
  const stepX = w / cols,
    stepY = h / rows
  for (let i = 0; i <= cols; i++) box(i * stepX - w / 2, 0, 0, bar, h, 0.078, c, 'wood')
  for (let i = 0; i <= rows; i++) box(0, i * stepY - h / 2, 0, w, bar, 0.078, c, 'wood')
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = (i + 0.5) * stepX - w / 2,
        y = (j + 0.5) * stepY - h / 2
      for (const s of sides) {
        box(x + s * 0.242 * stepX, y, 0, bar * 0.7, 0.52 * stepY, 0.046, c, 'wood')
        box(x, y + s * 0.242 * stepY, 0, 0.52 * stepX, bar * 0.7, 0.046, c, 'wood')
        if ((i + j) % 2 === 1) box(x + s * 0.37 * stepX, y, 0, 0.26 * stepX, bar * 0.7, 0.046, c, 'wood')
        else box(x, y + s * 0.37 * stepY, 0, bar * 0.7, 0.26 * stepY, 0.046, c, 'wood')
      }
    }
}

function architecture(kit) {
  const { box, rod, shadow } = kit
  box(0, -0.089, -1, 9.24, 0.178, 12.1, 0xb2a699, 'floor')
  // Laid stone, worn flush at the threshold.
  for (let i = -6; i <= 14; i++) {
    const z = 0.5 - i * 0.52
    box(0, 0.0007, z, 9.16, 0.001, 0.008, 0x31291e, 'paint')
    for (let j = -4; j <= 4; j++) {
      box(j * 0.971 + 0.46 * cos(PI * i), 0.0008, z - 0.26, 0.007, 0.001, 0.51, 0x31291e, 'paint')
    }
  }
  box(0, 0.014, -1.663, 9.19, 0.036, 0.255, 0x8b8170, 'wet')
  for (let i = -4; i <= 4; i++) box(i * 0.971, 0.034, -1.663, 0.011, 0.006, 0.244, 0x28221e, 'wet')
  box(0, 4.757, -1, 9.31, 0.184, 12.23, deep, 'wood')
  for (let i = -8; i <= 8; i++) box(i * 0.53, 4.539, -1, 0.12, 0.219, 12, rosewood, 'wood')
  for (const s of sides) {
    box(4.68 * s, 2.357, -1, 0.16, 4.714, 12.17, 0xa6967f, 'plaster')
    box(0, 2.357, -1 + 6.08 * s, 9.2, 4.714, 0.16, 0x906b50, 'plaster')
    for (const [y, h] of [
      [0.121, 0.242],
      [1.182, 0.114],
      [3.66, 0.177],
      [4.28, 0.251],
    ]) {
      box(4.51 * s, y, -1, 0.17, h, 12, deep, 'wood')
      box(0, y, -1 + s * 5.91, 9.2, h, 0.17, deep, 'wood')
    }
    for (let i = 0; i < 12; i++) {
      box(4.507 * s, 0.669, 4.485 - i, 0.131, 0.915, 0.973, rosewood, 'wood')
      box(4.448 * s, 0.665, 4.485 - i, 0.066, 0.791, 0.841, deep, 'wood')
    }
    shadow(4.43 * s, -1, 1.47, 20, 0.72)
    shadow(0, -1 + 5.867 * s, 15, 1.15, 0.79)
    box(3.19 * s, 4.221, -1, 0.341, 0.464, 12, rosewood, 'wood')
    for (const z of posts) {
      const x = 3.19 * s
      // The painted timber shafts sit on chipped octagonal plinths.
      rod([x, 0.18, z], [x, 4.19, z], 0.172, rosewood, 'wood', 0.19, 0.4, 20)
      turned(
        kit,
        x,
        0,
        z,
        [
          [0.249, 0],
          [0.263, 0.074],
          [0.235, 0.09],
          [0.235, 0.187],
          [0.208, 0.224],
          [0.179, 0.258],
        ],
        0x7b7164,
        'wet',
        8,
      )
      for (const [y, h, r] of [
        [0.271, 0.056, 0.193],
        [0.341, 0.019, 0.179],
        [3.563, 0.033, 0.202],
        [3.726, 0.107, 0.209],
      ]) {
        rod([x, y, z], [x, y + h, z], r, y < 0.31 ? deep : inlay, 'steel', r, 0.45, 16)
      }
      box(x, 3.879, z, 0.513, 0.213, 0.554, wood, 'wood')
      box(x, 3.997, z, 0.731, 0.103, 0.703, rosewood, 'wood')
      box(x, 4.091, z, 0.96, 0.097, 0.469, wood, 'wood')
      box(x - s * 0.342, 3.794, z, 0.14, 0.893, 0.147, wood, 'wood', [0, 0, s * 0.808])
      box(x, 3.787, z - 0.226, 0.146, 0.822, 0.143, wood, 'wood', [-0.677, 0, 0])
      if (s < 0) box(0, 4.276, z, 9.2, 0.305, 0.321, rosewood, 'wood')
      shadow(x, z, 1.194, 1.124, 0.96)
      box(4.452 * s, 2.237, z, 0.242, 4.474, 0.297, rosewood, 'wood')
    }
  }
  for (const [z, w] of [
    [-4.28, 2.81],
    [-0.74, 3.323],
    [2.922, 3.111],
  ]) {
    for (const s of sides) {
      box(s * 4.491, 2.419, z, 0.157, 2.402, w + 0.17, deep, 'wood')
      box(s * 4.388, 2.41, z, 0.054, 2.216, w, s > 0 ? 0xaac4de : 0x402518, s > 0 ? 'window' : 'wood')
      for (const j of sides) {
        box(s * 4.309, 2.403, z + (j * w) / 2, 0.153, 2.39, 0.109, wood, 'wood')
        box(s * 4.309, 2.416 + j * 1.153, z, 0.167, 0.122, w + 0.244, rosewood, 'wood')
      }
      local(kit, [s * 4.326, 2.409, z], [0, -s * halfPi, 0], () => {
        piercedPanel(kit, w, 2.212, 5, 4, s > 0 ? deep : wood)
      })
      for (let i = 1; i < 5; i++)
        box(s * 4.283, 2.409, z - w / 2 + (i * w) / 5, 0.102, 2.24, 0.043, deep, 'wood')
    }
  }
}

function happiness(kit, x, y, z, size, c) {
  const { box } = kit
  // A hand-cut double happiness emblem with the two characters sharing the centre strokes.
  const stroke = (u, v, w, h) => box(x + size * u, y + size * v, z, size * w, size * h, 0.024, c, 'paper')
  const t = 0.049
  for (const s of sides) {
    const u = 0.238 * s
    stroke(u, 0.419, t, 0.158)
    stroke(u, 0.427, 0.458, t)
    stroke(u, 0.324, 0.385, t)
    for (const r of sides) {
      stroke(u + r * 0.163, 0.177, t, 0.158)
      stroke(u, 0.175 + r * 0.071, 0.367, t)
      stroke(u + r * 0.109, 0.033, t, 0.123)
      stroke(u + r * 0.164, -0.316, t, 0.249)
      stroke(u, -0.316 + r * 0.106, 0.371, t)
    }
  }
  stroke(0, -0.044, 0.974, t)
  stroke(0, -0.148, 0.903, t * 0.84)
}

function backWall(kit) {
  const { box, sign } = kit
  box(0, 2.244, -6.781, 5.478, 4.487, 0.239, deep, 'wood')
  for (const s of sides) {
    for (const x of [0.067, 1.492, 2.365, 2.718]) box(x * s, 2.226, -6.591, 0.137, 4.46, 0.164, wood, 'wood')
    for (const y of [0.29, 1.171, 3.958, 4.201])
      box(s * 1.356, y, -6.603, 2.725, 0.181, 0.228, rosewood, 'wood')
    local(kit, [s * 1.928, 2.555, -6.529], [0, 0, 0], () => piercedPanel(kit, 0.687, 2.603, 2, 6))
    local(kit, [s * 0.782, 2.555, -6.529], [0, 0, 0], () => piercedPanel(kit, 1.287, 2.603, 3, 5))
    for (let i = 0; i < 3; i++) {
      const x = s * (0.445 + 0.866 * i)
      box(x, 0.766, -6.582, 0.786, 0.586, 0.151, rosewood, 'wood')
      box(x, 0.766, -6.504, 0.691, 0.49, 0.048, deep, 'wood')
    }
    box(s * 2.557, 2.62, -6.495, 0.296, 2.414, 0.034, 0x921b13, 'paper')
    const words = s < 0 ? '结\n发\n为\n夫\n妻\n' : '同\n心\n永\n不\n离\n'
    sign(words.trim(), s * 2.557, 2.614, -6.47, 0.313, 2.27, 0, '#deb370', 'transparent')
  }
  const y = 2.799
  turned(
    kit,
    0,
    0,
    -6.405,
    [
      [0.015, 1.667],
      [0.013, 3.915],
    ],
    deep,
  )
  kit.rod([0, y, -6.482], [0, y, -6.394], 1.048, 0x2d1914, 'wood', 1.048, 0.3, 40)
  happiness(kit, 0, y, -6.331, 1.386, 0xe3281f)
  for (const r of [0.871, 0.905, 1.031]) ring(kit, 0, y, -6.333, r, 0.014, vermilion, 'paper', [0, 0, 0], 48)
  for (let i = 0; i < 28; i++) {
    const a = (i * tau) / 28
    const x = 0.964 * cos(a),
      yy = y + 0.964 * sin(a)
    box(x, yy, -6.302, 0.077, 0.077, 0.019, 0xc52113, 'paper', [0, 0, a + PI / 4])
    box(0.788 * cos(a), y + 0.788 * sin(a), -6.301, 0.045, 0.045, 0.017, 0xb61f12, 'paper', [0, 0, a + PI / 4])
  }
}

function doors(kit) {
  const { box, rod, sign } = kit
  box(0, 1.471, 4.928, 2.823, 2.941, 0.126, deep, 'wood')
  for (const s of sides) {
    const x = 0.515 * s
    box(1.083 * s, 1.464, 4.786, 0.146, 2.93, 0.233, wood, 'wood')
    box(x, 1.358, 4.823, 0.982, 2.716, 0.145, rosewood, 'wood')
    box(x, 1.795, 4.751, 0.811, 1.654, 0.113, deep, 'wood')
    box(x, 0.541, 4.723, 0.8, 0.631, 0.109, wood, 'wood')
    local(kit, [x, 1.801, 4.706], [0, PI, 0], () => piercedPanel(kit, 0.785, 1.551, 2, 4))
    for (let i = 0; i < 3; i++) box(x, 0.374 + 0.161 * i, 4.671, 0.672, 0.049, 0.042, rosewood, 'wood')
    box(1.371 * s, 1.744, 4.776, 0.248, 2.482, 0.039, ruby, 'paper')
    sign(
      s < 0 ? '永\n结\n同\n心' : '百\n年\n好\n合',
      1.371 * s,
      1.73,
      4.752,
      0.25,
      2.302,
      PI,
      '#301d12',
      'transparent',
    )
    box(0.141 * s, 1.213, 4.634, 0.218, 0.338, 0.035, 0x93653c, 'steel')
    rod([0.144 * s, 1.261, 4.66], [0.144 * s, 1.261, 4.552], 0.048, inlay, 'polish')
    ring(kit, 0.144 * s, 1.197, 4.555, 0.078, 0.014)
  }
  box(0, 2.856, 4.805, 2.415, 0.216, 0.267, wood, 'wood')
  box(0, 0.056, 4.671, 2.451, 0.112, 0.25, rosewood, 'wood')
}

function lantern(kit, x, y, z, r = 0.348) {
  const { rod, box, sign } = kit
  // Reed ribs, wire bail and silk fringe around the glowing paper.
  rod([x, y + 0.47, z], [x, 4.155, z], 0.013, ink, 'steel')
  const rows = [
    [-1.23, 0.44],
    [-1.14, 0.69],
    [-0.86, 0.925],
    [-0.51, 0.989],
    [0.51, 0.989],
    [0.86, 0.925],
    [1.14, 0.69],
    [1.23, 0.44],
  ]
  turned(
    kit,
    x,
    y,
    z,
    rows.map(([h, w]) => [w * r, h * r]),
    0xe13b23,
    'light',
    18,
  )
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9
    const k = r * 1.003
    const p = ([h, w]) => [x + sin(a) * w * k, y + h * k, z + cos(a) * w * k]
    const path = new T.CatmullRomCurve3(rows.map((row) => new T.Vector3(...p(row))))
    kit.add(new T.TubeGeometry(path, 9, 0.005, 4), [0, 0, 0], 0x521713, 'paint')
  }
  for (const s of sides) {
    const yy = y + 1.235 * s * r
    rod([x, yy - 0.039, z], [x, yy + 0.039, z], 0.535 * r, inlay, 'steel', 0.535 * r, 0.36, 16)
    rod([x, yy - 0.013, z], [x, yy + 0.013, z], 0.553 * r, 0xdda55f, 'polish', 0.553 * r, 0.56, 16)
  }
  for (let i = 0; i < 21; i++) {
    const a = (i * tau) / 21
    const bx = x + 0.433 * r * cos(a),
      bz = z + 0.433 * r * sin(a)
    rod(
      [bx, y - 1.299 * r, bz],
      [bx, y - 2.011 * r + 0.025 * cos(i * 4), bz],
      0.012,
      i % 3 ? ruby : wine,
      'linen',
      0.009,
      0.14,
      4,
    )
  }
  rod([x, y - 1.206 * r, z], [x, y - 2.488 * r, z], 0.008, wine, 'linen')
  rod([x, y - 2.56 * r, z], [x, y - 2.45 * r, z], 0.032, inlay, 'polish')
  rod([x, y - 2.56 * r, z], [x, y - 2.905 * r, z], 0.027, vermilion, 'linen', 0.049)
  sign('囍', x, y, z + r + 0.007, 0.312, 0.329, 0, '#541712', 'transparent')
}

function draperies(kit) {
  const { box } = kit
  function swag([x0, z0], [x1, z1], height, droop, w, seed) {
    const dx = x1 - x0,
      dz = z1 - z0,
      len = Math.hypot(dx, dz)
    fabric(
      kit,
      40,
      7,
      (u, v) => {
        const sy = sin(PI * u),
          a = tau * (v * 2.16 + 0.23 * cos(u * 7 + seed))
        const side = 0.054 * sin(a) + sy * 0.193 + 0.037 * cos(9 * u)
        const fray = u > 0.58 && u < 0.8 ? (1 - v) * 0.046 * cos(u * 221 + seed) : 0
        return [
          x0 + dx * u - (side * dz) / len,
          height - sy * droop + w * (v - 0.5) * (0.59 + sy * 0.67) + 0.018 * sin(a) + fray,
          z0 + dz * u + (side * dx) / len,
        ]
      },
      ruby,
    )
  }
  function streamer(x, y, z, len, w, seed) {
    fabric(
      kit,
      14,
      12,
      (u, v) => {
        const twist = v * 0.8 + 0.15 * sin(5 * v)
        const t = w * (u - 0.5)
        const torn = 0.12 * cos(u * 42.5 + seed) + 0.26 * sin(6 * u + seed) + 0.091 * sin(126 * u)
        return [
          x + t * cos(twist) + 0.109 * sin(seed + v * 3.3),
          y - len * (1 - v) + torn * (1 - v) ** 5,
          z + t * sin(twist) + 0.043 * sin(23 * u + twist) + 0.095 * sin(v * 4 + seed),
        ]
      },
      0x8f1715,
    )
  }
  function rosette(x, y, z, r) {
    fabric(
      kit,
      38,
      9,
      (u, v) => {
        const a = u * tau
        const rr = r * (0.096 + v * (0.833 + 0.123 * sin(9 * a) + 0.087 * cos(17 * a)))
        return [x + rr * sin(a), y + rr * cos(a), z + 0.09 * cos(7 * a + 8 * v) + 0.124 * (1 - v)]
      },
      vermilion,
    )
    box(x, y, z + 0.187, 0.139, 0.148, 0.081, vermilion, 'silk', [0, 0, 0.41])
  }
  const center = [0, -4.07]
  for (const s of sides) {
    const corner = [s * 3.19, -2.63]
    swag(center, corner, 3.875, 0.521, 0.291, s)
    swag([s * 3.19, -5.93], corner, 3.697, 0.612, 0.27, s + 2)
    swag(corner, [s * 3.19, 1.15], 3.837, 0.664, 0.211, s)
    swag([s * 3.19, 1.15], [s * 3.19, 4.69], 3.826, 0.612, 0.248, 3 * s)
    swag([0, 4.58], [s * 3.19, 4.69], 3.803, 0.454, 0.322, 4 * s)
    for (const [x, z, h, w] of [
      [s * 3.06, -2.454, 2.55, 0.26],
      [s * 3.27, 1.23, 1.63, 0.255],
      [s * 2.178, -3.127, 1.448, 0.157],
    ]) {
      streamer(x, 3.644, z, h, w, x + z)
      rosette(x, 3.653, z, 0.199)
    }
  }
  rosette(0, 3.812, -4.029, 0.271)
  streamer(0.06, 3.793, -4.012, 1.046, 0.127, 5)
  lantern(kit, -1.99, 2.687, -3.23)
  lantern(kit, 1.99, 2.687, -3.23)
  lantern(kit, 0.66, 3.459, 3.99, 0.264)
}
function pillarCandle(kit, x, y, z, h, wick) {
  const { rod, flame } = kit
  turned(
    kit,
    x,
    y,
    z,
    [
      [0.103, 0],
      [0.116, 0.027],
      [0.068, 0.044],
      [0.039, 0.061],
      [0.024, 0.191],
      [0.055, 0.221],
      [0.026, 0.246],
      [0.041, 0.265],
      [0.103, 0.279],
      [0.115, 0.319],
      [0.087, 0.326],
      [0.069, 0.302],
      [0, 0.298],
    ],
    inlay,
    'polish',
    12,
  )
  const base = y + 0.302,
    top = base + h
  rod([x, base, z], [x, top, z], 0.046, 0xe02716, 'paint', 0.044, 0.47, 14)
  for (let i = 0; i < 8; i++) {
    const u = x + 0.04 * sin((PI * i) / 4),
      v = z + 0.04 * cos((PI * i) / 4)
    rod(
      [u, top - 0.057 - 0.042 * cos(42 * i), v],
      [u, top + 0.011 * sin(7 * i), v],
      0.005,
      0xd53b23,
      'paint',
      0.012,
      0.35,
      5,
    )
  }
  rod([x, top - 0.005, z], [x, top + 0.029, z], 0.005, 0x1a120e, 'paint', 0.005, 0.12, 6)
  kit.articulate(wick, () => flame(x, top + 0.035, z, 0.157))
}

function censer(kit) {
  const { rod, add } = kit
  const z = -5.321
  turned(
    kit,
    0,
    1.198,
    z,
    [
      [0, 0],
      [0.123, 0],
      [0.127, 0.046],
      [0.09, 0.063],
      [0.163, 0.091],
      [0.196, 0.153],
      [0.179, 0.218],
      [0.172, 0.234],
      [0.197, 0.245],
      [0.201, 0.267],
      [0.173, 0.269],
      [0.163, 0.235],
      [0, 0.228],
    ],
    0x926234,
    'polish',
    24,
  )
  for (const s of sides) {
    const arc = new T.TorusGeometry(0.093, 0.015, 7, 19, PI * 1.36)
    add(arc, [0.199 * s, 1.418, z], inlay, 'polish', 0.61, [0, s < 0 ? PI : 0, -0.602 * PI], [0.71, 1, 1])
    rod([s * 0.114, 1.319, z + 0.051], [s * 0.141, 1.201, z + 0.073], 0.034, inlay, 'polish', 0.019)
  }
  rod([0, 1.423, z], [0, 1.431, z], 0.159, 0x706151, 'paint', 0.157, 0.19, 16)
  for (let i = -1; i <= 1; i++) {
    const x = 0.058 * i
    rod([x * 0.66, 1.43, z], [x, 1.683, z], 0.005, ruby, 'paint', 0.005, 0.21, 6)
    rod([x, 1.683, z], [x * 1.32, 1.864, z], 0.005, 0x4e3627, 'paint', 0.005, 0.21, 6)
    rod([x * 1.32, 1.864, z], [x * 1.32, 1.879, z], 0.007, 0xff5f27, 'light', 0.006, 0.23, 6)
  }
}

function table(kit, w, d, h, ceremonial = false) {
  const { box } = kit
  const material = ceremonial ? wood : rosewood
  box(0, h - 0.053, 0, w, 0.106, d, material, 'wood')
  box(0, h - 0.117, 0, w - 0.084, 0.027, d - 0.033, deep, 'wood')
  box(0, h - 0.136, 0, w - 0.11, 0.012, d - 0.04, inlay, 'steel')
  for (const s of sides) {
    const x = s * (w / 2 - 0.228)
    box(x, h * 0.27, 0, 0.067, 0.074, d - 0.144, rosewood, 'wood')
    for (const j of sides) {
      const z = j * (d / 2 - 0.113)
      box(x, (h - 0.118) / 2, z, 0.102, h - 0.118, 0.102, material, 'wood')
      box(x, 0.089, z, 0.128, 0.178, 0.128, rosewood, 'wood')
      box(x, h - 0.36, z, 0.124, 0.056, 0.121, deep, 'wood')
      box(x - s * 0.096, h - 0.345, z, 0.073, 0.426, 0.061, material, 'wood', [0, 0, 0.567 * s])
    }
    box(0, h - 0.221, s * (d / 2 - 0.114), w - 0.43, 0.178, 0.08, rosewood, 'wood')
    box(0, h - 0.321, s * (d / 2 - 0.113), w - 0.436, 0.021, 0.097, wood, 'wood')
    box(0, 0.239, s * (d / 2 - 0.129), w - 0.461, 0.043, 0.041, deep, 'wood')
    if (ceremonial) box(s * (w / 2 - 0.051), h + 0.011, 0, 0.207, 0.096, d, wood, 'wood', [0, 0, 0.37 * s])
  }
  const n = ceremonial ? 22 : 6
  const dx = (w - 0.63) / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * dx
    box(x, h - 0.222, d / 2 - 0.064, 0.095, 0.095, 0.027, inlay, 'steel', [0, 0, PI / 4])
    box(x, h - 0.222, d / 2 - 0.046, 0.073, 0.073, 0.025, deep, 'wood', [0, 0, PI / 4])
  }
}

function furniture(kit) {
  const { box, shadow, rod } = kit
  // The three candles flank the censer but leave the front edge open.
  local(kit, [0, 0, -5.64], [0, 0, 0], () => table(kit, 4.132, 0.963, 1.198, true))
  shadow(0, -5.64, 5.776, 1.863, 0.91)
  box(0, 1.201, -5.639, 2.554, 0.007, 0.961, wine, 'silk')
  box(0, 1.018, -5.139, 2.56, 0.373, 0.016, wine, 'silk')
  box(0, 0.851, -5.127, 2.561, 0.021, 0.012, inlay, 'polish')
  censer(kit)
  pillarCandle(kit, 0, 1.203, -5.945, 0.479, 'wick1')
  for (const s of sides) {
    pillarCandle(kit, s * 0.748, 1.206, -5.502, 0.371, 'wick' + (1 + s))
    turned(
      kit,
      s * 1.603,
      1.201,
      -5.692,
      [
        [0.112, 0],
        [0.123, 0.033],
        [0.117, 0.049],
        [0.164, 0.222],
        [0.14, 0.281],
        [0.152, 0.297],
        [0.073, 0.331],
        [0.014, 0.348],
        [0.019, 0.385],
        [0, 0.39],
      ],
      0x665a43,
      'steel',
      18,
    )
    turned(
      kit,
      s * 0.471,
      1.207,
      -5.336,
      [
        [0.062, 0],
        [0.072, 0.019],
        [0.061, 0.039],
        [0.101, 0.087],
        [0.092, 0.097],
        [0.079, 0.087],
        [0.048, 0.041],
        [0, 0.033],
      ],
      inlay,
      'polish',
      14,
    )
    rod([s * 0.471, 1.277, -5.336], [s * 0.471, 1.283, -5.336], 0.076, 0x482227, 'glass')
    // Ritual envelopes and stick bundles.
    for (let j = 0; j < 4; j++)
      box(s * 1.142, 1.209 + 0.015 * j, -5.479, 0.224, 0.012, 0.331, j % 2 ? 0xa32d1c : 0xc3965e, 'paper', [
        0,
        j * 0.067 * s,
        0,
      ])
  }
  for (const [x, z, w, s] of [
    [-4.17, -0.55, 1.65, 1],
    [3.95, -5.61, 1.87, -1],
  ]) {
    local(kit, [x, 0, z], [0, halfPi * s, 0], () => table(kit, w, 0.762, 0.931))
    shadow(x, z, 1.49, 2.769, 0.89)
    pillarCandle(kit, x, 0.932, z - w * 0.334, 0.245)
    for (let i = 0; i < 5; i++)
      box(
        x - 0.116 * s,
        0.944 + i * 0.015,
        z + w * 0.316,
        0.363,
        0.019,
        0.246,
        i === 4 ? ruby : ivory,
        'paper',
        [0, 0.32 * sin(i * 7.2), 0],
      )
  }
  // Red lacquer wedding chest, tall enough to conceal a visitor.
  shadow(-4.12, -3.53, 1.829, 2.333, 0.89)
  local(kit, [-4.12, 0, -3.53], [0, halfPi, 0], () => {
    box(0, 1.193, 0, 1.451, 2.286, 0.753, rosewood, 'wood')
    box(0, 2.307, 0, 1.533, 0.153, 0.844, wood, 'wood')
    box(0, 0.119, 0, 1.496, 0.145, 0.831, wood, 'wood')
    for (const s of sides) {
      box(0.353 * s, 1.204, 0.387, 0.689, 1.974, 0.091, 0x842d21, 'wood')
      box(0.351 * s, 1.235, 0.443, 0.544, 1.781, 0.021, deep, 'wood')
      box(0.351 * s, 1.253, 0.461, 0.514, 1.759, 0.019, 0x862819, 'wood')
      for (const i of sides) {
        box(0.612 * s, 1.222 + i * 0.728, 0.493, 0.203, 0.082, 0.029, inlay, 'steel')
        box(0.355 * s, 1.26 + i * 0.47, 0.475, 0.384, 0.384, 0.019, wine, 'paper', [0, 0, PI / 4])
      }
      ring(kit, s * 0.08, 1.226, 0.521, 0.055, 0.009)
      rod([s * 0.08, 1.264, 0.464], [s * 0.08, 1.264, 0.532], 0.022, inlay, 'polish')
    }
  })
}

function armchair(kit, x, z) {
  const { box, wire, shadow, rod } = kit
  shadow(x, z, 1.63, 1.51, 0.89)
  local(kit, [x, 0, z], [0, 0, 0], () => {
    box(0, 0.483, 0, 0.907, 0.085, 0.774, wood, 'wood')
    box(0, 0.545, 0, 0.763, 0.064, 0.649, ruby, 'silk')
    box(0, 0.529, 0, 0.791, 0.008, 0.681, inlay, 'steel')
    for (const s of sides) {
      const u = s * 0.381
      for (const i of sides) {
        const v = i * 0.317,
          h = i === -1 ? 1.177 : 0.893
        box(u, h / 2, v, 0.057, h, 0.059, wood, 'wood')
        box(u, 0.056, v, 0.076, 0.111, 0.078, rosewood, 'wood')
        for (const y of [0.195, 0.427, 0.827]) box(u, y, v, 0.068, 0.031, 0.069, inlay, 'steel')
      }
      box(0, 0.156, s * 0.318, 0.782, 0.039, 0.041, wood, 'wood')
      box(u, 0.207, 0, 0.034, 0.028, 0.689, wood, 'wood')
      box(u, 0.874, 0, 0.078, 0.061, 0.783, wood, 'wood')
      rod([u, 0.869, 0.399], [u, 0.869, 0.287], 0.047, wood, 'wood')
      box(u, 0.693, -0.067, 0.047, 0.362, 0.046, rosewood, 'wood')
      box(s * 0.162, 0.918, -0.323, 0.036, 0.811, 0.065, wood, 'wood')
    }
    wire(
      [
        [-0.413, 0.923, -0.317],
        [-0.366, 1.209, -0.317],
        [-0.227, 1.264, -0.317],
        [0, 1.293, -0.317],
        [0.227, 1.264, -0.317],
        [0.366, 1.209, -0.317],
        [0.413, 0.923, -0.317],
      ],
      0.032,
      wood,
      'wood',
    )
    box(0, 0.903, -0.323, 0.309, 0.714, 0.041, rosewood, 'wood')
    box(0, 0.927, -0.296, 0.273, 0.473, 0.017, deep, 'wood')
    for (const h of [0.649, 1.179]) box(0, h, -0.293, 0.322, 0.034, 0.024, wood, 'wood')
    ring(kit, 0, 0.92, -0.278, 0.124, 0.009, inlay, 'steel')
    ring(kit, 0, 0.92, -0.269, 0.102, 0.005, inlay, 'polish')
    happiness(kit, 0, 0.921, -0.255, 0.145, inlay)
  })
}

function redString({ wire, box }) {
  const points = [
    [1.358, 0.582, -2.871],
    [1.357, 0.581, -2.383],
    [1.351, 0.542, -2.281],
    [1.338, 0.437, -2.261],
    [1.29, 0.068, -2.103],
    [1.247, 0.021, -2.021],
    [1.165, 0.017, -1.838],
    [1.08, 0.051, -1.722],
    [0.913, 0.048, -1.552],
    [0.858, 0.018, -1.371],
    [0.487, 0.012, -0.713],
    [0.153, 0.012, -0.449],
    [0.094, 0.012, 0.133],
    [0.228, 0.012, 0.78],
    [0.076, 0.012, 1.261],
    [-0.113, 0.012, 1.477],
    [-0.156, 0.012, 2.163],
    [0.135, 0.012, 2.939],
    [0.132, 0.013, 3.732],
    [0.343, 0.012, 4.374],
    [0.446, 0.057, 4.527],
    [0.551, 0.126, 4.727],
  ]
  wire(points, 0.009, 0xf22515, 'paint')
  box(1.36, 0.592, -2.482, 0.052, 0.021, 0.047, vermilion, 'silk')
}
export function furnish(kit) {
  architecture(kit)
  doors(kit)
  backWall(kit)
  draperies(kit)
  furniture(kit)
  armchair(kit, -1.05, -2.56)
  armchair(kit, 1.05, -2.7)
  redString(kit)
  attendants.forEach((a, i) => attendant(kit, a, i))
  kit.articulate('paperBride', () => bride(kit))
  votivePaper(kit)
}

// Faceted, pasted paper faces. Every painted feature follows the curved mask.
function paperFace(kit, bob) {
  const { add, box } = kit
  const profile = [
    [-0.199, 0.052, 0.061, 0.058],
    [-0.169, 0.094, 0.089, 0.043],
    [-0.113, 0.143, 0.129, 0.009],
    [0, 0.167, 0.146],
    [0.121, 0.169, 0.143],
    [0.175, 0.132, 0.108],
    [0.185, 0.002, 0.005],
  ]
  drape(kit, profile, 0xf0dcbc, 'paper', 14)
  const surface = (x, y) => {
    const j = Math.max(
      1,
      profile.findIndex((p) => p[0] >= y),
    )
    const a = profile[j - 1],
      b = profile[j]
    const t = (y - a[0]) / (b[0] - a[0])
    const w = a[1] + (b[1] - a[1]) * t,
      d = a[2] + (b[2] - a[2]) * t
    return d * Math.sqrt(Math.max(0.001, 1 - (x / w) ** 2)) + (a[3] ?? 0) * (1 - t) + (b[3] ?? 0) * t
  }
  function applique(points, c, offset = 0.006) {
    const path = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
    const patch = new T.ShapeGeometry(path)
    const a = patch.attributes.position
    for (let i = 0; i < a.count; i++) a.setZ(i, surface(a.getX(i), a.getY(i)) + offset)
    patch.computeVertexNormals()
    add(patch, [0, 0, 0], c, 'paper')
  }
  function disk(x, y, r, c, offset) {
    const circle = new T.CircleGeometry(r, 16)
    const a = circle.attributes.position
    for (let i = 0; i < a.count; i++) a.setZ(i, surface(x + a.getX(i), y + a.getY(i)) + offset)
    circle.computeVertexNormals()
    add(circle, [x, y, 0], c, 'paper')
  }
  const mirror = (s, p) => p.map(([x, y]) => [s * x, y])
  for (const s of sides) {
    const almond = [
      [0.02, 0.012],
      [0.029, 0.034],
      [0.05, 0.048],
      [0.072, 0.05],
      [0.094, 0.042],
      [0.117, 0.037],
      [0.1, 0.021],
      [0.095, 0.012],
      [0.08, 0.003],
      [0.057, 0.001],
      [0.037, 0.005],
    ]
    applique(mirror(s, almond), ink, 0.009)
    applique(
      mirror(s, [
        [0.028, 0.015],
        [0.046, 0.032],
        [0.073, 0.039],
        [0.103, 0.031],
        [0.08, 0.008],
        [0.049, 0.007],
      ]),
      0xc5a77e,
      0.012,
    )
    disk(s * 0.063, 0.023, 0.019, 0x100e0c, 0.015)
    disk(s * 0.058, 0.028, 0.0036, ivory, 0.018)
    applique(
      mirror(s, [
        [0.023, 0.058],
        [0.032, 0.073],
        [0.064, 0.085],
        [0.099, 0.082],
        [0.126, 0.07],
        [0.095, 0.075],
        [0.058, 0.073],
        [0.042, 0.066],
      ]),
      ink,
    )
    disk(s * 0.097, -0.049, 0.031, 0xb2221e, 0.003)
  }
  applique(
    [
      [-0.016, -0.051],
      [-0.001, -0.038],
      [0.001, 0.006],
      [0.007, -0.043],
      [0.015, -0.056],
      [0.006, -0.062],
    ],
    0x855e46,
  )
  applique(
    [
      [-0.041, -0.092],
      [-0.013, -0.095],
      [-0.007, -0.088],
      [0, -0.091],
      [0.008, -0.088],
      [0.014, -0.095],
      [0.041, -0.092],
      [0.011, -0.099],
      [0.003, -0.116],
      [-0.011, -0.109],
      [-0.018, -0.099],
    ],
    0x8a100c,
  )
  applique(
    [
      [-0.029, -0.096],
      [0.033, -0.095],
      [0.006, -0.1],
    ],
    ink,
    0.01,
  )
  drape(
    kit,
    [
      [0.103, 0.173, 0.161],
      [0.169, 0.181, 0.159],
      [0.211, 0.152, 0.122],
      [0.237, 0.072, 0.068],
      [0.237, 0, 0],
    ],
    ink,
    'paper',
    14,
  )
  drape(
    kit,
    [
      [0.091, 0.174, 0.16],
      [0.116, 0.177, 0.162],
    ],
    0x281f1b,
    'paper',
    14,
  )
  fabric(
    kit,
    11,
    4,
    (u, v) => {
      const a = 1.063 + 4.16 * u
      return [0.177 * sin(a), -0.159 + 0.273 * v + 0.018 * sin(a), 0.153 * cos(a) - 0.006]
    },
    0x1e1b19,
    'paper',
  )
  if (bob) {
    for (const s of sides) {
      add(
        new T.SphereGeometry(0.071, 8, 6),
        [0.162 * s, 0.11, -0.042],
        ink,
        'paper',
        0.13,
        [0, 0, 0],
        [0.76, 1.235, 1],
      )
      box(0.184 * s, 0.091, -0.035, 0.087, 0.032, 0.132, ruby, 'paper', [0, 0, 0.356 * s])
    }
  } else {
    box(0, 0.228, -0.019, 0.118, 0.064, 0.085, deep, 'paper')
    box(0, 0.224, 0.043, 0.029, 0.032, 0.021, inlay, 'paper', [0, 0, PI / 4])
  }
}

function attendant(kit, [x, z, yaw], i) {
  const { box, rod, shadow } = kit
  const coat = [0x8f281d, 0x72221d, 0x927359, 0x653029, 0x5a372b, 0x90251d][i]
  const hem = i % 2 ? ivory : 0xb48962
  const leaning = i % 2 === 0 ? -1 : 1
  shadow(x, z, 1.084, 0.991, 0.91)
  local(kit, [x, 0, z], [0, yaw, 0], () => {
    // The crossed collar and the flared paper sleeves are cut in separate layers.
    drape(
      kit,
      [
        [0.025, 0.269, 0.216, 0, 0, 0.015],
        [0.114, 0.263, 0.211, 0, 0, 0.016],
        [0.678, 0.177, 0.142, 0, 0, 0.006],
        [0.778, 0.167, 0.132],
      ],
      i % 2 ? 0xb59068 : 0x77493a,
      'paper',
      16,
      8,
    )
    drape(
      kit,
      [
        [0.031, 0.277, 0.229, 0, 0, 0.015],
        [0.074, 0.274, 0.224, 0, 0, 0.014],
      ],
      wine,
      'paper',
      16,
      8,
    )
    drape(
      kit,
      [
        [0.598, 0.234, 0.178, 0, 0, 0.008],
        [0.741, 0.188, 0.163],
        [1.069, 0.202, 0.139],
        [1.151, 0.169, 0.121],
        [1.198, 0.067, 0.072],
      ],
      coat,
      i % 2 ? 'linen' : 'silk',
      12,
    )
    drape(
      kit,
      [
        [0.701, 0.213, 0.182],
        [0.751, 0.208, 0.172],
      ],
      hem,
      'paper',
      12,
    )
    drape(
      kit,
      [
        [1.135, 0.079, 0.075],
        [1.315, 0.072, 0.07, 0.019],
      ],
      0xc4a789,
      'paper',
      10,
    )
    for (const s of sides) {
      box(s * 0.049, 1.072, 0.131, 0.056, 0.223, 0.029, hem, 'paper', [-0.201, 0, 0.445 * s])
      box(s * 0.053, 1.061, 0.145, 0.016, 0.219, 0.018, wine, 'paper', [-0.201, 0, 0.445 * s])
      const arm = [
        [0.598, 0.121, 0.149, 0.039, s * 0.216],
        [0.783, 0.105, 0.142, 0.035, s * 0.217],
        [1.008, 0.086, 0.117, 0.021, s * 0.197],
        [1.111, 0.071, 0.091, 0, s * 0.167],
        [1.149, 0.034, 0.064, 0, s * 0.149],
      ]
      drape(kit, arm, coat, i % 2 ? 'paper' : 'silk', 9)
      drape(
        kit,
        [
          [0.582, 0.124, 0.158, 0.041, s * 0.217],
          [0.676, 0.119, 0.157, 0.038, s * 0.216],
        ],
        hem,
        'paper',
        9,
      )
      drape(
        kit,
        [
          [0.711, 0.117, 0.157, 0.038, s * 0.217],
          [0.731, 0.114, 0.154, 0.037, s * 0.216],
        ],
        wine,
        'paper',
        9,
      )
      rod([s * 0.197, 0.606, 0.114], [s * 0.181, 0.483, 0.117], 0.036, ivory, 'paper', 0.041, 0.12, 7)
    }
    box(0.074, 0.854, 0.171, 0.019, 0.257, 0.016, hem, 'paper', [-0.051, 0, -0.474])
    box(-0.021, 0.718, 0.191, 0.068, 0.068, 0.011, vermilion, 'paper', [0, 0, 0.785])
    box(-0.009, 0.586, 0.204, 0.036, 0.223, 0.015, wine, 'paper', [-0.26, 0, 0.164])
    // Each head is slightly off-axis, all looking toward the threshold.
    const tilt = leaning * (i < 2 ? 0.295 : 0.229)
    local(kit, [-leaning * 0.054, 1.416, 0.019], [-0.073, 0.044 * leaning, tilt], () =>
      paperFace(kit, i % 2 === 1),
    )
  })
}

// A low bead cluster and a tied ring of thread finish the embroidered borders.
function flower(kit, x, y, z, size) {
  const { add } = kit
  const gem = new T.SphereGeometry(1, 6, 4)
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    add(
      gem,
      [x + size * 0.57 * cos(a), y + size * 0.57 * sin(a), z],
      gilt,
      'polish',
      0.6,
      [0, 0, a],
      [size * 0.457, size * 0.177, 0.0057],
    )
  }
  add(gem, [x, y, z + 0.007], 0xb72d12, 'polish', 0.5, [0, 0, 0], [size * 0.323, size * 0.323, 0.009])
}

function veil(kit) {
  const { add, rod } = kit
  const contours = [
    [1.139, 0.319, 0.254, 0.047, 0, 0.032],
    [1.214, 0.285, 0.247, 0.048, 0, 0.026],
    [1.317, 0.251, 0.226, 0.049, 0, 0.024],
    [1.433, 0.203, 0.209, 0.052, 0, 0.017],
    [1.552, 0.174, 0.176, 0.045, 0, 0.011],
    [1.659, 0.155, 0.152, 0.041, 0, 0.009],
    [1.734, 0.111, 0.106, 0.038, 0, 0.005],
    [1.769, 0.074, 0.058, 0.038],
    [1.789, 0, 0, 0.038],
  ]
  const edge = (p, a, v) => {
    p[1] -= (1 - v) ** 3 * (0.095 * cos(a * 4) + 0.015 * sin(a * 11) + 0.067 * cos(a))
    return p
  }
  drape(kit, contours, 0xd3231b, 'silk', 68, 14, edge)
  for (const [dy, w, col] of [
    [0.001, 0.017, gilt],
    [0.034, 0.027, inlay],
    [0.079, 0.009, gilt],
  ]) {
    const rows = [0, w].map((v) => [
      1.139 + dy + v,
      0.333 - 0.34 * (dy + v),
      0.269 - 0.09 * (dy + v),
      0.047,
      0,
      0.032 - 0.04 * dy,
    ])
    drape(kit, rows, col, 'paper', 68, 14, (p, a, v) => edge(p, a, (dy + w * v) * 0.942))
  }
  const beads = new T.SphereGeometry(1, 7, 4)
  for (let i = 0; i < 41; i++) {
    const a = (i * tau) / 41
    const r = 0.032 * (cos(14 * a) + 0.41 * sin(28 * a))
    const [x, y, z] = edge([(0.329 + r) * sin(a), 1.154, 0.046 + (0.264 + r) * cos(a)], a, 0)
    const drop = 0.084 + 0.023 * cos(17 * a)
    rod([x, y, z], [x, y - drop, z], 0.004, 0xd59443, 'polish', 0.005, 0.49, 5)
    add(beads, [x, y - drop, z], i % 3 === 1 ? gilt : ruby, 'polish', 0.54, [0, 0, 0], [0.011, 0.017, 0.011])
  }
  // Gold forehead comb, tassel pins and tiny seed beads.
  for (let i = -5; i <= 5; i++) {
    const a = 0.244 * i
    const h = 1.717 - 0.048 * (1 - cos(a))
    add(
      beads,
      [0.169 * sin(a), h, 0.053 + 0.127 * cos(a)],
      gilt,
      'polish',
      0.56,
      [0, 0, -a * 0.3],
      [0.006, 0.014, 0.006],
    )
    if (Math.abs(i) % 2 === 1)
      rod(
        [0.171 * sin(a), h, 0.056 + 0.135 * cos(a)],
        [0.174 * sin(a), h - 0.052, 0.06 + 0.144 * cos(a)],
        0.003,
        inlay,
        'polish',
        0.004,
        0.53,
        5,
      )
  }
  flower(kit, 0, 1.72, 0.181, 0.042)
  for (const s of sides) flower(kit, 0.131 * s, 1.645, 0.157, 0.022)
}

function gown(kit) {
  const skirt = [
    [0.012, 0.556, 0.542, 0.136, 0, 0.061],
    [0.038, 0.495, 0.491, 0.142, 0, 0.064],
    [0.106, 0.426, 0.449, 0.149, 0, 0.049],
    [0.298, 0.399, 0.398, 0.151, 0, 0.044],
    [0.461, 0.378, 0.389, 0.163, 0, 0.039],
    [0.568, 0.354, 0.388, 0.16, 0, 0.042],
    [0.621, 0.341, 0.383, 0.156, 0, 0.037],
    [0.703, 0.298, 0.353, 0.168, 0, 0.024],
    [0.758, 0.238, 0.306, 0.161, 0, 0.014],
    [0.773, 0.17, 0.223, 0.142, 0, 0.009],
    [0.763, 0.072, 0.121, 0.103, 0, 0.01],
    [0.759, 0, 0, 0.128],
  ]
  const edge = (p, a, v) => {
    if (v < 0.1) p[1] += 0.011 * (0.6 + sin(7 * a))
    p[1] += Math.max(0, v - 0.576) * Math.min(1, 1.627 - 1.5 * v) * 0.056 * cos(2 * a)
    return p
  }
  drape(kit, skirt, 0xc41c17, 'silk', 84, 16, edge)
  const border = [
    [0.027, 0.518, 0.514, 0.141, 0, 0.067],
    [0.039, 0.511, 0.51, 0.135, 0, 0.067],
  ]
  drape(kit, border, inlay, 'linen', 84, 16, edge)
  drape(
    kit,
    [
      [0.093, 0.458, 0.463, 0.145, 0, 0.051],
      [0.117, 0.442, 0.461, 0.146, 0, 0.049],
    ],
    gilt,
    'paper',
    84,
    16,
    edge,
  )
  drape(
    kit,
    [
      [0.69, 0.193, 0.166, 0.038, 0, 0.009],
      [0.829, 0.182, 0.151, 0.019, 0, 0.013],
      [0.973, 0.161, 0.137, 0.014, 0, 0.011],
      [1.135, 0.217, 0.152, 0.012, 0, 0.011],
      [1.256, 0.251, 0.12, 0.011, 0, 0.009],
      [1.305, 0.126, 0.087, 0.014, 0, 0.012],
    ],
    ruby,
    'silk',
    38,
    11,
  )
  // A long decorative front panel falls from the knees to the embroidered hem.
  const apron = (u, v, dz = 0) => {
    const x = (u - 0.5) * (0.396 - 0.137 * v)
    const a = v * 1.287
    return [
      x,
      0.083 + 0.649 * v,
      0.622 - 0.094 * sin(a) - 0.064 * 0.5 * (2 * u - 1) ** 2 + 0.022 * cos(u * 15.1) + dz,
    ]
  }
  fabric(kit, 29, 14, (u, v) => apron(u, v, 0.022), 0x9a1315)
  for (const s of sides)
    fabric(kit, 2, 14, (u, v) => apron(0.5 + s * (0.463 + 0.024 * u), v, 0.029), gilt, 'paper')
  // Feathered gold sprigs.
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const a = s * (0.13 + 0.09 * i)
      const u = 0.5 + s * (0.109 + 0.026 * i)
      const v = 0.327 + i * 0.082
      const [x, y, z] = apron(u, v, 0.041)
      const shape = new T.SphereGeometry(1, 8, 5)
      kit.add(shape, [x, y, z], inlay, 'polish', 0.55, [0.19, 0, -a], [0.006, 0.03, 0.006])
    }
  }
  for (const [v, w] of [
    [0.138, 0.041],
    [0.387, 0.056],
    [0.734, 0.033],
  ]) {
    const [x, y, z] = apron(0.5, v, 0.058)
    flower(kit, x, y, z, w)
  }
}

function sleeve(kit, s) {
  const { add, rod } = kit
  const p = (u, v) => {
    // Arc from the shoulder to the wrist with wide, falling bell cuffs.
    const a = tau * u
    const x = s * (0.207 + 0.143 * sin(PI * v) - 0.082 * v)
    const y = 1.239 - 0.408 * v - 0.086 * sin(PI * v)
    const z = 0.014 + 0.331 * v ** 1.67
    const tangent = new T.Vector3(
      s * (0.143 * PI * cos(PI * v) - 0.082),
      -0.408 - 0.086 * PI * cos(PI * v),
      0.553 * v ** 0.67,
    ).normalize()
    const radial = new T.Vector3(tangent.y, -tangent.x, 0).normalize()
    const across = radial.clone().cross(tangent)
    const r = 0.092 + 0.014 * sin(v * PI) + 0.047 * v ** 4 + 0.009 * cos(8 * a + 0.87 * v)
    return new T.Vector3(x, y - 0.038 * v ** 3, z)
      .addScaledVector(radial, r * sin(a))
      .addScaledVector(across, r * cos(a))
      .toArray()
  }
  fabric(kit, 32, 18, p, 0xdc281e)
  for (const [lo, hi, c] of [
    [0.976, 1, gilt],
    [0.926, 0.94, inlay],
    [0.871, 0.885, gilt],
  ]) {
    fabric(
      kit,
      32,
      3,
      (u, v) => {
        const [x, y, z] = p(u, lo + v * (hi - lo))
        return [x + 0.005 * s, y - 0.005, z + 0.006]
      },
      c,
      'paper',
    )
  }
  // The interlaced hands rest over the knees and disappear inside the cuffs.
  const pale = 0xd0b693
  const h = s === 1 ? 0.839 : 0.821
  add(
    new T.SphereGeometry(1, 10, 7),
    [s * 0.108, h, 0.394],
    pale,
    'paint',
    0.26,
    [0.091, 0.31 * s, 0.316 * s],
    [0.086, 0.031, 0.058],
  )
  rod([s * 0.091, h + 0.022, 0.365], [s * 0.023, h + 0.01, 0.412], 0.017, pale, 'paint', 0.012, 0.15, 8)
  for (let i = 0; i < 4; i++) {
    const z = 0.392 + i * 0.019
    const mid = s * (0.008 + 0.003 * i)
    rod([s * 0.087, h + 0.008, z], [mid, h - 0.012, z + 0.016], 0.012, pale, 'paint', 0.0105, 0.19, 7)
    rod(
      [mid, h - 0.012, z + 0.016],
      [mid - s * (0.035 - i * 0.003), h - 0.032, z + 0.034],
      0.0105,
      pale,
      'paint',
      0.008,
      0.19,
      7,
    )
  }
}

function bride(kit) {
  kit.shadow(-1.05, -2.331, 1.825, 1.934, 0.97)
  local(kit, [-1.05, 0, -2.56], [0, 0.03, 0], () => {
    gown(kit)
    for (const s of sides) sleeve(kit, s)
    veil(kit)
  })
}

function votivePaper(kit) {
  const { box } = kit
  for (let i = 0; i < 31; i++) {
    const a = 34 * i + 0.163
    const x = sin(9.47 * i + 1.184) * (1.35 + 1.866 * (1 + cos(615 * i)) * 0.5)
    const z = -1.368 + 5.34 * (0.5 + 0.49 * sin(617 * i))
    const c = i % 3 ? 0xc59649 : 0xdeb76e
    local(kit, [x, 0.004 + 0.00014 * i, z], [0, a, 0], () => {
      for (const s of sides) {
        box(s * 0.051, 0, 0, 0.059, 0.002, 0.157, c, 'paper')
        box(0, 0, s * 0.051, 0.045, 0.002, 0.056, c, 'paper')
      }
    })
  }
}
