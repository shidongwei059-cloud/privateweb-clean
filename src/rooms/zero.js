import * as T from 'three'

const PI = Math.PI,
  sides = [-1, 1]
export const layout = {
  bounds: [-7.5, -13, 7.5, 5],
  spawn: [0, 3.7, 0, -0.12],
  blocks: [
    [0, -4.58, 6.66, 2.226],
    ...sides.flatMap((s) => [
      [3.87 * s, 0.085, 2.53, 4.07],
      [7.337 * s, -4, 0.326, 18],
      [6.98 * s, -4.67, 1.04, 2.23],
      [3.755 * s, -8.226, 3.39, 1.502],
      [4.866 * s, -9.838, 1.168, 2.002],
    ]),
    [-6.86, 3.925, 1.14, 1.78],
    [0, -12.365, 3.12, 1.27],
    [0, 4.867, 3.2, 0.266],
  ],
  spots: {
    exit: [0, 1.24, 4.807, PI],
    hide: [-6.235, 1.302, 3.92, PI / 2],
    valveA: [6.408, 1.351, -4.67, -PI / 2],
    valveB: [-6.408, 1.351, -4.67, PI / 2],
    panel: [2.08, 1.04, -3.4, 0],
    puzzle: [0, 1.134, -11.807, 0],
    loot1: [-3.74, 0.943, 1.954, 0],
    loot2: [3.36, 0.943, -7.668, 0],
  },
  lights: [
    [0, 2.754, 0.939, 0x8bdfca, 4.72, 8.2],
    [0, 2.214, -2.46, 0xf6441e, 2.49, 5.743],
    [5.981, 2.19, -4.601, 0xe74a24, 1.6, 4.55],
    [-5.981, 2.19, -4.601, 0x5da1ed, 1.64, 4.73],
    [-0.421, 3.03, -8.278, 0x86cab3, 3.94, 7.87],
    [0, 1.913, -11.883, 0xff6726, 1.63, 4.32],
  ],
}

const { sin, cos } = Math
const tau = 2 * PI,
  halfPi = PI / 2
const brass = 0xb09562,
  yellow = 0xcf8d2f,
  white = 0xceceb3,
  black = 0x252421
const iron = 0x595953,
  rust = 0x8c5036,
  lightSteel = 0x978d73,
  green = 0x497870,
  dark = 0x2d4442
const red = 0xaf2820,
  blue = 0x1a548e,
  ruby = 0xff341c,
  sea = 0xabf5d8

function assembly(kit, p, yaw, draw) {
  const saved = kit.transforms.clone()
  kit.transforms.multiply(new T.Matrix4().makeRotationY(yaw).setPosition(...p))
  draw()
  kit.transforms.copy(saved)
}

function ring({ add }, x, y, z, r, t, c = iron, yaw = 0, n = 22, shine = 0.57) {
  add(new T.TorusGeometry(r, t, 6, n), [x, y, z], c, 'steel', shine, [0, yaw, 0])
}
function flange(kit, x, y, z, r, c, axis = 0, bolts = 8) {
  const { rod } = kit
  const pt = (d, i = 0, j = 0) =>
    axis === 0 ? [x + i, y + j, z + d] : axis === 1 ? [x + i, y + d, z + j] : [x + d, y + j, z + i]
  for (const s of sides) rod(pt(s * 0.012), pt(s * 0.061), r, c, 'steel', r, 0.41, 16)
  for (let i = 0; i < bolts; i++) {
    const u = 0.859 * r * cos((tau * i) / bolts),
      v = 0.859 * r * sin((tau * i) / bolts)
    rod(pt(-0.084, u, v), pt(0.084, u, v), 0.026, lightSteel, 'steel', 0.026, 0.34, 6)
  }
}

function hazard({ box }, x, y, z, width, height, axis = 1) {
  box(x, y, z, width, height, 0.036, 0x34302a, 'steel')
  const n = Math.floor(width / (height * 1.49))
  for (let i = 0; i < n; i++) {
    box(
      x + (width * (i + 0.5)) / n - width * 0.5,
      y,
      z + 0.022,
      height * 0.66,
      height * 0.989,
      0.018,
      yellow,
      'paint',
      [0, 0, -axis * 0.655],
    )
  }
}

function bell({ box, ell, rod, articulate }, x, y, z, tint = ruby, name) {
  // Bakelite-cased warning beacons.
  box(x, y, z - 0.088, 0.212, 0.293, 0.133, iron, 'steel')
  rod([x, y - 0.156, z], [x, y - 0.108, z], 0.112, iron, 'steel')
  rod([x, y + 0.106, z], [x, y + 0.141, z], 0.106, iron, 'steel')
  articulate(name, () => ell(x, y, z, 0.081, 0.138, 0.081, tint, 'light'))
  for (let i = 0; i < 5; i++) {
    const u = x + 0.092 * cos((tau * i) / 5),
      v = z + 0.092 * sin((tau * i) / 5)
    rod([u, y - 0.121, v], [u, y + 0.115, v], 0.006, iron, 'steel', 0.005, 0.37, 5)
  }
}

function lamp({ box, rod, wire }, x, y, z, h = 6.32) {
  box(x, y, z, 1.624, 0.133, 0.316, iron, 'steel')
  box(x, y - 0.074, z, 1.497, 0.056, 0.268, lightSteel, 'steel')
  for (const s of sides) {
    rod([x + 0.591 * s, y, z], [x + 0.591 * s, h, z], 0.013, iron, 'steel', 0.013, 0.45, 6)
    rod([x - 0.701, y - 0.105, z + 0.064 * s], [x + 0.701, y - 0.105, z + 0.064 * s], 0.035, sea, 'light')
    box(x + 0.724 * s, y - 0.105, z, 0.057, 0.092, 0.31, iron, 'steel')
  }
  wire(
    [
      [x + 0.531, y + 0.067, z],
      [x + 0.454, y + 0.378, z - 0.149],
      [x + 0.667, 0.5 * (y + h), z],
      [x + 0.56, h, z],
    ],
    0.011,
    black,
  )
}

function gauge(kit, x, y, z, r, angle, name) {
  const { rod, box } = kit
  rod([x, y, z - 0.096], [x, y, z], r, iron, 'steel', r, 0.63, 16)
  rod([x, y, z], [x, y, z + 0.012], 0.833 * r, 0xd6c599, 'paint', 0.833 * r, 0.36, 16)
  ring(kit, x, y, z + 0.012, r * 0.885, 0.011, lightSteel, 0, 18)
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * 0.43
    box(
      x + sin(a) * r * 0.621,
      y + cos(a) * r * 0.621,
      z + 0.022,
      r * 0.032,
      r * 0.189,
      0.008,
      i > 8 ? red : black,
      'paint',
      [0, 0, -a],
    )
  }
  kit.articulate(
    name,
    () =>
      box(
        x + 0.264 * r * sin(angle),
        y + 0.264 * r * cos(angle),
        z + 0.035,
        0.015,
        0.78 * r,
        0.007,
        red,
        'paint',
        [0, 0, -angle],
      ),
    [x, y, z],
  )
  rod([x, y, z + 0.016], [x, y, z + 0.044], 0.015, black, 'steel')
}

function wheel(kit, x, y, z, r, color) {
  const { rod, box } = kit
  rod([x, y, z - 0.473], [x, y, z], 0.103, iron, 'steel', 0.082, 0.61, 16)
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3 + 0.11
    rod([x, y, z - 0.078], [x + r * sin(a), y + r * cos(a), z], 0.026, color, 'steel', 0.018, 0.56, 7)
    rod(
      [x + r * sin(a), y + r * cos(a), z - 0.012],
      [x + r * sin(a), y + r * cos(a), z + 0.027],
      0.047,
      color,
      'steel',
    )
  }
  ring(kit, x, y, z, r, 0.044, color, 0, 34)
  rod([x, y, z - 0.128], [x, y, z + 0.036], 0.113, color, 'steel', 0.097, 0.62, 12)
  rod([x, y, z + 0.037], [x, y, z + 0.073], 0.064, brass, 'polish', 0.059, 0.59, 6)
  box(x, y, z + 0.079, 0.087, 0.014, 0.014, black)
}

function chain({ add, rod }, x, z, top, bottom, hook = false) {
  const count = Math.round((top - bottom) / 0.099)
  const loop = new T.TorusGeometry(0.035, 0.009, 4, 9)
  for (let i = 0; i < count; i++) {
    const q = 0.251 + (i % 2) * halfPi + i * 0.047
    add(loop, [x, top - i * 0.099, z], i % 3 ? iron : rust, 'steel', 0.39, [0, q, 0], [1, 1.81, 1])
  }
  if (hook) {
    rod([x, bottom - 0.112, z], [x, bottom + 0.084, z], 0.037, rust, 'steel')
    add(
      new T.TorusGeometry(0.124, 0.039, 7, 19, 4.628),
      [x - 0.029, bottom - 0.188, z],
      rust,
      'steel',
      0.59,
      [0, -0.213, 1.234],
    )
  }
}

function concreteHall(kit) {
  const { box, rod, shadow } = kit
  box(0, -0.109, -4, 15.02, 0.218, 18.01, 0xb5ada2, 'water')
  box(0, 6.638, -4, 15.33, 0.266, 18.33, 0x99a197, 'wet')
  for (const s of sides) {
    for (const [y, h, c, k] of [
      [3.259, 6.519, 0x9caa9b, 'plaster'],
      [0.715, 1.43, 0x518179, 'wet'],
      [0.116, 0.232, 0x5c584e, 'steel'],
      [1.457, 0.057, 0xa58a53, 'paint'],
    ]) {
      const a = y === 3.259 ? 0.111 : y === 0.715 ? 0.056 : 0.024
      box(s * (7.5 + a), y, -4, 0.222, h, 18.01, c, k)
      box(0, y, -4 + s * (9 + a), 15.191, h, 0.222, c, k)
    }
    shadow(s * 7.34, -4, 2.13, 29, 0.87)
    shadow(0, -4 + s * 8.845, 26, 2.47, 0.87)
    for (const z of [-12.817, -8.28, -4.58, -0.18, 4.671]) {
      const x = 7.291 * s
      box(x, 3.252, z, 0.429, 6.501, 0.572, 0xaeaca2, 'plaster')
      box(x, 0.811, z, 0.456, 1.623, 0.631, 0x416960, 'wet')
      box(x, 5.854, z, 0.746, 0.713, 0.914, 0x9c9d93, 'wet')
      if (s === 1) box(0, 6.196, z, 15, 0.638, 0.792, 0x94988e, 'plaster')
    }
    // High transoms give the water a narrow blue horizon.
    for (const z of [-10.543, -6.418, -2.407, 2.194]) {
      box(7.442 * s, 4.684, z, 0.145, 1.612, 2.617, iron, 'steel')
      box(7.337 * s, 4.684, z, 0.084, 1.47, 2.47, 0x547f91, 'window')
      for (let i = -4; i <= 4; i++) box(7.279 * s, 4.684, z + i * 0.316, 0.064, 1.5, 0.039, iron, 'steel')
      for (const y of [3.933, 4.638, 5.425]) box(7.279 * s, y, z, 0.083, 0.052, 2.647, iron, 'steel')
    }
    for (const x of [5.91, 3.76, 1.411]) {
      rod(
        [s * x, 5.687, -12.974],
        [s * x, 5.687, 4.997],
        0.147,
        x === 3.76 ? rust : iron,
        'steel',
        0.147,
        0.42,
        12,
      )
      for (let i = 0; i < 6; i++) {
        const z = 4.356 - 3.261 * i
        rod([s * x, 5.687, z], [s * x, 5.687, z - 0.177], 0.186, 0x585449, 'steel', 0.186, 0.37, 12)
        box(s * x, 5.997, z, 0.104, 0.601, 0.077, iron, 'steel')
      }
    }
    // Flooded floor channels disappear into the level of the water.
    for (const z of [-10.344, -5.632, -1.051, 3.272]) {
      box(s * 2.239, 0.004, z, 0.343, 0.012, 4.36, 0x1f2e2c, 'steel')
      for (let i = 0; i < 22; i++)
        box(s * 2.239, 0.011, z - 2.078 + 0.197 * i, 0.371, 0.011, 0.039, iron, 'steel')
      box(s * 2.032, 0.003, z, 0.041, 0.009, 4.366, 0x957547, 'steel')
    }
    for (const z of [-8.73, 0.132]) {
      box(s * 6.988, 2.771, z, 0.673, 0.126, 7.47, iron, 'steel')
      for (let j = 0; j < 2; j++) {
        const x = (6.855 + j * 0.336) * s
        rod(
          [x, 3.061, z - 3.706],
          [x, 3.061, z + 3.706],
          0.161,
          j === 0 ? rust : dark,
          'steel',
          0.161,
          0.49,
          14,
        )
      }
      for (const a of [-2.95, -1, 1, 2.95])
        box(6.704 * s, 3.016, z + a, 0.051, 0.481, 0.077, lightSteel, 'steel')
    }
  }
}

function walkway(kit, z, width, span, height) {
  const { box } = kit
  // Open checkerplate and I-section webs beneath a yellow guard rail.
  const n = Math.ceil(span / 1.412)
  const step = span / n
  for (const s of sides) {
    const zz = z + s * (width / 2 - 0.051)
    for (const y of [height - 0.052, height - 0.279]) box(0, y, zz, span, 0.045, 0.143, iron, 'steel')
    box(0, height - 0.16, zz, span, 0.251, 0.051, rust, 'steel')
    for (const y of [height + 0.522, height + 0.961]) box(0, y, zz, span, 0.041, 0.047, yellow, 'steel')
    for (let i = 0; i <= n; i++) {
      const x = -span / 2 + step * i
      box(x, height + 0.463, zz, 0.047, 1.014, 0.051, yellow, 'steel')
      if (s === 1) box(x, height - 0.139, z, 0.125, 0.243, width, iron, 'steel')
    }
  }
  for (let i = 0; i < 11; i++)
    box(0, height, z + (i / 10 - 0.5) * width, span, 0.069, width * 0.074, 0x635d49, 'steel')
}

function stairway({ box, rod }, s) {
  for (let i = 0; i < 11; i++) {
    const y = 3.517 + i * 0.171
    const z = -5.299 - i * 0.267
    box(5.656 * s, y, z, 1.226, 0.091, 0.292, iron, 'steel')
    box(5.656 * s, y + 0.027, z + 0.142, 1.217, 0.054, 0.022, yellow, 'steel')
  }
  for (const x of [5.097 * s, 6.261 * s]) {
    rod([x, 3.299, -5.217], [x, 5.196, -8.182], 0.068, rust, 'steel')
    rod([x, 4.439, -5.221], [x, 6.307, -8.132], 0.021, yellow, 'steel')
    for (let i = 0; i < 6; i++) {
      const y = 3.517 + i * 0.342,
        z = -5.299 - 0.534 * i
      rod([x, y, z], [x, y + 0.962, z], 0.022, yellow, 'steel')
    }
  }
}

function overhead(kit) {
  const { box, wire } = kit
  walkway(kit, -4.58, 1.597, 14.91, 3.412)
  walkway(kit, -8.712, 1.44, 14.91, 5.362)
  lamp(kit, 0, 3.261, 1.924, 6.491)
  lamp(kit, -0.421, 3.482, -8.278, 5.182)
  for (const s of sides) {
    stairway(kit, s)
    const x = 2.571 * s
    chain(kit, x, 1.042 + 0.559 * s, 5.978, s === 1 ? 1.445 : 1.667, s < 0)
    chain(kit, 4.164 * s, -7.69, 5.362, 2.296, s === 1)
    for (let i = 0; i < 3; i++) {
      const xx = 1.43 * s + 0.171 * i
      wire(
        [
          [xx, 5.908, 4.882],
          [xx + 0.119, 4.126, 3.523],
          [xx - 0.164, 3.569 - 0.179 * i, 1.442],
          [xx - 0.228, 4.916, -0.929],
          [xx - 0.319, 3.385, -3.069],
          [xx + 0.131, 3.289, -3.892],
        ],
        0.019 + i * 0.003,
        black,
        'paint',
      )
      wire(
        [
          [s * 7.26, 4.728, -11.094],
          [s * 4.25, 3.084 - 0.161 * i, -11.675],
          [s * 2.698, 4.11, -12.43],
          [s * 1.332, 2.416, -12.841],
        ],
        0.024,
        black,
        'paint',
      )
    }
    box(3.173 * s, 1.694, -4.641, 0.214, 3.321, 1.648, 0x8d9383, 'wet')
    for (let i = 0; i < 4; i++) {
      const z = -3.819 - i * 0.455
      box(3.314 * s, 1.604, z, 0.08, 2.999, 0.062, rust, 'steel')
    }
  }
}
function fan(kit, x, y, z, r) {
  const { box, rod } = kit
  rod([x, y, z - 0.151], [x, y, z], r, 0x141b1d, 'paint', r, 0.28, 28)
  ring(kit, x, y, z, r, 0.052, iron, 0, 32)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    const q = new T.Quaternion().setFromEuler(new T.Euler(0.37, 0, -a + 0.281, 'ZXY'))
    box(
      x + r * 0.536 * sin(a),
      y + r * 0.536 * cos(a),
      z + 0.036,
      0.239 * r,
      0.768 * r,
      0.041,
      0x76746b,
      'steel',
      q,
    )
    if (i % 2 === 1) rod([x, y, z + 0.159], [x + r * sin(a), y + r * cos(a), z + 0.076], 0.016, iron, 'steel')
  }
  rod([x, y, z], [x, y, z + 0.178], 0.184 * r, lightSteel, 'steel', 0.13 * r, 0.43, 16)
  for (let i = 1; i <= 5; i++) ring(kit, x, y, z + 0.133 - i * 0.009, r * 0.166 * i, 0.009, iron, 0, 22)
}

function shelf(kit, x, z) {
  const { box } = kit
  box(x, 0.917, z, 0.947, 0.052, 0.591, lightSteel, 'steel')
  box(x, 0.451, z - 0.25, 0.867, 0.893, 0.062, dark, 'steel')
  for (const s of sides) {
    box(x + 0.386 * s, 0.453, z + 0.226, 0.047, 0.899, 0.051, iron, 'steel')
    box(x + 0.386 * s, 0.543, z, 0.043, 0.906, 0.038, iron, 'steel', [0.506, 0, 0])
    box(x + s * 0.231, 0.954, z - 0.245, 0.461, 0.059, 0.046, iron, 'steel')
  }
}

function pump(kit, s) {
  const { rod, box, wire, shadow, sign } = kit
  const X = 3.87 * s
  shadow(X, 0.085, 4.26, 6.08, 0.93)
  assembly(kit, [X, 0, 0], 0, () => {
    box(0, 0.161, 0.056, 2.424, 0.322, 3.989, 0x727162, 'wet')
    box(0, 0.375, 0.111, 2.277, 0.133, 3.624, dark, 'steel')
    hazard(kit, 0, 0.248, 2.052, 2.307, 0.112, s)
    for (const j of sides) {
      box(j * 0.61, 0.634, 0.116, 0.224, 0.431, 2.901, iron, 'steel')
      box(j * 0.61, 0.457, 0.125, 0.411, 0.114, 3.075, rust, 'steel')
      box(j * 0.61, 0.82, 0.103, 0.361, 0.099, 2.811, rust, 'steel')
    }
    // Axial motor with longitudinal cooling fins, cast casing and guard.
    const y = 1.443
    rod([0, y, -1.341], [0, y, 1.424], 0.841, green, 'steel', 0.84, 0.57, 26)
    for (let i = 0; i < 28; i++) {
      const a = (tau * i) / 28
      box(0.859 * sin(a), y + 0.859 * cos(a), 0.161, 0.069, 0.128, 1.733, 0x648678, 'steel', [0, 0, -a])
    }
    for (const z of [-1.243, -0.694, 1.037, 1.389]) flange(kit, 0, y, z, 0.971, green, 0, 12)
    rod([0, y, 1.406], [0, y, 1.519], 0.879, dark, 'steel', 0.796, 0.55, 24)
    fan(kit, 0, y, 1.519, 0.722)
    rod([0, y, -1.353], [0, y, -1.521], 0.777, 0x3e5450, 'steel', 0.478, 0.53, 20)
    // Upturned delivery pipe with a bolted expansion collar.
    rod([0, y, -1.534], [0, 5.593, -1.534], 0.362, rust, 'steel', 0.362, 0.51, 20)
    rod([0, 0.097, -1.513], [0, y, -1.513], 0.353, iron, 'steel', 0.353, 0.58, 18)
    for (const h of [0.747, 2.114, 3.673, 5.207]) flange(kit, 0, h, -1.534, 0.456, iron, 1)
    for (let i = 0; i < 4; i++) {
      rod([0, 3.197 + i * 0.117, -1.534], [0, 3.245 + i * 0.117, -1.534], 0.387, dark, 'steel', 0.387, 0.55, 18)
    }
    box(0, 2.411, 0.199, 0.867, 0.398, 0.856, dark, 'steel')
    box(0, 2.61, 0.199, 0.926, 0.073, 0.934, lightSteel, 'steel')
    box(0, 2.409, 0.638, 0.636, 0.232, 0.037, iron, 'steel')
    sign(s < 0 ? '西 泵 组' : '东 泵 组', 0, 2.401, 0.668, 0.531, 0.157, 0, '#d6c8a1', '#283536')
    // Side pressure line, bleed valve and isolated service manometer.
    const p = -s * 0.994
    rod([p, 0.451, -1.271], [p, 2.743, -1.271], 0.085, brass, 'steel')
    rod([p, 2.717, -1.271], [p, 2.717, 0.794], 0.082, brass, 'steel')
    rod([p, 2.724, 0.793], [p, 1.816, 0.793], 0.079, brass, 'steel')
    flange(kit, p, 2.717, 0.104, 0.144, rust, 0, 5)
    gauge(kit, p, 2.387, 0.934, 0.191, s * 0.632)
    wire(
      [
        [0.319 * s, 2.483, 0.162],
        [0.811 * s, 2.662, -0.118],
        [0.965 * s, 1.671, -0.77],
        [1.079 * s, 0.49, -1.043],
        [1.041 * s, 0.091, -1.66],
      ],
      0.045,
      black,
    )
    for (const z of [-1.562, -0.173, 1.191]) {
      const x = -1.15 * s
      rod([x, 0.321, z], [x, 1.151, z], 0.029, yellow, 'steel')
    }
    for (const h of [0.733, 1.131]) rod([-1.15 * s, h, -1.562], [-1.15 * s, h, 1.191], 0.026, yellow, 'steel')
    if (s < 0) shelf(kit, 0.13, 1.892)
    else {
      rod([0.713, 0.374, 1.837], [0.713, 2.241, 1.837], 0.036, iron, 'steel')
      box(0.713, 2.114, 1.865, 0.415, 0.514, 0.116, iron, 'steel')
      gauge(kit, 0.713, 2.166, 1.989, 0.171, 0.512)
      bell(kit, 0.715, 1.727, 1.943)
      wire(
        [
          [0.713, 2.109, 1.784],
          [0.133, 2.486, 1.125],
          [0.005, 2.429, 0.651],
        ],
        0.015,
        black,
      )
    }
  })
}

function barrier(kit) {
  const { box, rod, shadow, sign, wire } = kit
  shadow(0, -4.58, 9.264, 3.43, 0.96)
  box(0, 1.555, -4.58, 6.512, 3.11, 1.704, 0x8c8c79, 'wet')
  for (const s of sides) {
    const face = s === 1
    assembly(kit, [0, 0, -4.58 + s * 0.851], face ? 0 : PI, () => {
      box(0, 0.206, 0.024, 6.571, 0.412, 0.098, 0x42605a, 'wet')
      box(0, 2.911, 0.034, 6.564, 0.231, 0.134, iron, 'steel')
      hazard(kit, 0, 0.35, 0.081, 6.318, 0.138)
      if (face) {
        box(0, 1.591, 0.048, 2.186, 2.241, 0.136, 0x2c3431, 'steel')
        box(0, 1.582, 0.114, 2.006, 2.041, 0.067, iron, 'steel')
        fan(kit, 0, 1.594, 0.159, 0.903)
        bell(kit, 0, 2.791, 0.247)
        box(0, 2.863, 0.059, 0.605, 0.519, 0.219, 0x35332b, 'steel')
      } else {
        box(0, 1.77, 0.041, 2.221, 1.856, 0.161, dark, 'steel')
        for (let i = 0; i < 16; i++)
          box(0, 0.954 + i * 0.106, 0.166, 2.079, 0.072, 0.089, iron, 'steel', [0.35, 0, 0])
        box(0, 1.964, 0.227, 1.388, 0.363, 0.099, 0x78513c, 'steel')
        sign('当 心 触 电', 0, 1.96, 0.284, 1.266, 0.273, 0, '#251e14', '#be943f')
      }
      for (const j of sides) {
        const color = j === s ? red : blue
        const x = 2.079 * j
        box(x, 1.664, 0.054, 1.632, 2.113, 0.113, 0x42544e, 'steel')
        box(x, 1.653, 0.131, 1.493, 1.956, 0.085, 0x30382e, 'steel')
        for (const y of [0.819, 1.007, 1.186, 2.401])
          box(x, y, 0.213, 1.252, 0.097, 0.075, 0x464d40, 'steel', [0.41, 0, 0])
        box(x, 1.811, 0.196, 1.331, 0.739, 0.074, color, 'paint')
        const direction = face ? (j > 0 ? '东 阀 →' : '← 西 阀') : '电 梯 ↑'
        sign(direction, x, 1.824, 0.241, 1.313, 0.495, 0, '#fff3ca', 'transparent')
        rod([j * 3.061, 0.11, 0.115], [j * 3.061, 2.968, 0.115], 0.088, lightSteel, 'steel')
        for (let i = 0; i < 4; i++)
          rod(
            [j * 3.061, 0.696 + i * 0.624, 0.115],
            [j * 3.061, 0.752 + i * 0.624, 0.115],
            0.116,
            iron,
            'steel',
          )
        bell(kit, x, 2.819, 0.208, j === s ? ruby : 0x4c8fc3)
        wire(
          [
            [x, 2.837, 0.11],
            [x + 0.296, 2.691, 0.104],
            [2.782 * j, 2.787, 0.076],
            [3.088 * j, 2.938, 0.047],
          ],
          0.013,
          black,
        )
      }
    })
  }
  // Suspended metal bay number and warning strip in the line of sight from the lift.
  box(0, 3.758, -3.714, 2.612, 0.667, 0.121, 0x2f3834, 'steel')
  sign('零 层  ·  泵 房', 0, 3.758, -3.646, 2.391, 0.508, 0, '#d1c698', '#383b31')
  for (const x of [-1.253, 1.253]) box(x, 3.763, -3.633, 0.024, 0.651, 0.027, yellow, 'steel')
}

function serviceValve(kit, s) {
  const { box, rod, shadow, wire, sign } = kit
  const x = 6.98 * s,
    z = -4.67
  shadow(x, z, 1.744, 3.293, 0.9)
  assembly(kit, [x, 0, z], -s * halfPi, () => {
    const valve = s > 0 ? 'valveA' : 'valveB'
    const color = s > 0 ? 0xda2215 : 0x1265c4
    const signal = s > 0 ? ruby : 0x3b94ed
    const bg = s > 0 ? '#8a2919' : '#1a5480'
    box(0, 1.554, -0.198, 2.174, 3.109, 0.501, dark, 'steel')
    box(0, 1.542, 0.054, 2.038, 2.955, 0.041, 0x34413b, 'steel')
    box(0, 0.209, 0.076, 2.218, 0.415, 0.481, iron, 'steel')
    rod([0, 0.167, 0.203], [0, 3.61, 0.203], 0.224, 0x7d6554, 'steel', 0.224, 0.47, 18)
    for (const h of [0.486, 0.94, 1.743, 2.893]) flange(kit, 0, h, 0.203, 0.317, iron, 1)
    rod([-0.894, 1.351, 0.183], [0.894, 1.351, 0.183], 0.139, iron, 'steel', 0.139, 0.42, 18)
    rod([0, 1.351, 0.177], [0, 1.351, 0.427], 0.283, color, 'steel', 0.244, 0.48, 20)
    for (const k of sides) {
      rod([k * 0.937, 0.098, 0.173], [k * 0.937, 2.939, 0.173], 0.075, rust, 'steel')
      flange(kit, 0.747 * k, 1.351, 0.19, 0.181, iron, 2, 6)
      gauge(kit, k * 0.644, 1.931, 0.248, 0.159, k * 0.67, valve + 'meter' + k)
      for (let i = 0; i < 5; i++)
        box(k * 0.632, 0.586 + i * 0.092, 0.148, 0.324, 0.053, 0.125, iron, 'steel', [0.382, 0, 0])
    }
    kit.articulate(valve, () => wheel(kit, 0, 1.351, 0.561, 0.407, color), [0, 1.351, 0.561])
    box(0, 2.433, 0.363, 1.532, 0.624, 0.113, iron, 'steel')
    sign(s > 0 ? '东 · 泄压阀' : '西 · 泄压阀', 0, 2.451, 0.428, 1.448, 0.469, 0, '#e9dcc0', bg)
    hazard(kit, 0, 0.234, 0.331, 1.988, 0.131)
    bell(kit, 0, 2.912, 0.426, signal, valve + 'lamp')
    wire(
      [
        [-0.789, 2.979, 0.186],
        [-0.874, 2.628, 0.194],
        [-0.631, 2.206, 0.223],
        [-0.721, 1.974, 0.159],
      ],
      0.021,
      black,
    )
  })
}
export function furnish(kit) {
  concreteHall(kit)
  overhead(kit)
  for (const s of sides) {
    pump(kit, s)
    serviceValve(kit, s)
    reservoirs(kit, s)
  }
  barrier(kit)
  entranceAndLocker(kit)
  emergencyDesk(kit)
  floorCables(kit)
}
function reservoirs(kit, s) {
  const { box, rod, wire, shadow, sign } = kit
  const x = s * 3.755,
    z = -8.226
  shadow(x, z, 4.729, 2.639, 0.81)
  shadow(4.866 * s, -9.82, 2.042, 3.44, 0.88)
  assembly(kit, [x, 0, z], 0, () => {
    // Parallel settling tanks and pipe manifolds form the rear baffles.
    box(0, 0.167, 0, 3.344, 0.334, 1.482, 0x7d796d, 'wet')
    box(0, 0.445, 0, 3.24, 0.244, 1.366, rust, 'steel')
    hazard(kit, 0, 0.259, 0.742, 3.236, 0.134)
    for (let i = -1; i <= 1; i++) {
      const u = i * 1.055
      rod([u, 0.381, 0], [u, 2.671, 0], 0.494, 0x51716a, 'steel', 0.494, 0.43, 18)
      rod([u, 2.671, 0], [u, 2.847, 0], 0.493, iron, 'steel', 0.189, 0.39, 18)
      rod([u, 2.843, 0], [u, 4.347, 0], 0.148, rust, 'steel', 0.148, 0.37, 14)
      for (const y of [0.624, 1.534, 2.491])
        rod([u, y, 0], [u, y + 0.078, 0], 0.516, lightSteel, 'steel', 0.516, 0.49, 18)
      for (const y of [3.214, 4.036]) flange(kit, u, y, 0, 0.231, iron, 1, 6)
      box(u, 2.011, 0.497, 0.267, 0.473, 0.061, iron, 'steel')
      sign('泵\n房', u, 2.011, 0.537, 0.217, 0.412, 0, '#d2c6a3', '#263835')
      gauge(kit, u, 1.276, 0.572, 0.117, 1.177 * cos(i))
    }
    for (const j of sides) {
      rod([1.533 * j, 0.514, 0.51], [1.533 * j, 2.945, 0.51], 0.088, iron, 'steel')
      rod([1.533 * j, 0.544, -0.521], [1.533 * j, 2.969, -0.521], 0.088, rust, 'steel')
      for (const y of [1.26, 2.469]) flange(kit, 1.533 * j, y, 0.51, 0.143, rust, 1, 5)
    }
    rod([-1.665, 4.33, 0], [1.665, 4.33, 0], 0.16, rust, 'steel', 0.16, 0.58, 14)
    rod([-1.621, 2.984, 0.52], [1.621, 2.984, 0.52], 0.091, iron, 'steel')
    wire(
      [
        [-1.47, 2.966, 0.465],
        [-0.864, 2.427, 0.361],
        [0.09, 2.374, 0.546],
        [0.764, 2.641, 0.392],
        [1.273, 2.923, 0.45],
      ],
      0.026,
      black,
    )
    if (s > 0) shelf(kit, -0.395, 0.539)
    else bell(kit, -1.281, 2.156, 0.603)
  })
  const xx = 4.866 * s
  box(xx, 1.49, -9.826, 1.134, 2.983, 1.966, 0x878d7d, 'wet')
  for (const t of sides) {
    rod([xx + t * 0.359, 0.335, -10.679], [xx + t * 0.359, 4.103, -10.679], 0.106, rust, 'steel')
    for (let i = 0; i < 4; i++) {
      box(xx + t * 0.522, 0.661 + 0.6 * i, -9.825, 0.118, 0.162, 1.901, iron, 'steel')
    }
  }
  box(xx, 0.245, -9.846, 1.171, 0.491, 2.019, 0x586860, 'wet')
  box(xx, 2.926, -9.813, 1.185, 0.177, 2.042, lightSteel, 'steel')
  box(xx, 1.796, -10.775, 0.634, 0.433, 0.093, iron, 'steel')
  sign('禁 火', xx, 1.794, -10.831, 0.543, 0.302, PI, '#e2c492', '#982c17')
}

function emergencyDesk(kit) {
  const { box, rod, wire, sign, shadow, ell, add } = kit
  const z = -12.34
  shadow(0, z, 4.479, 2.364, 0.89)
  box(0, 0.411, z, 3.064, 0.822, 1.131, dark, 'steel')
  box(0, 0.877, z, 3.133, 0.108, 1.234, lightSteel, 'steel')
  box(0, 0.938, z, 3.092, 0.026, 1.202, iron, 'steel')
  box(0, 1.403, -12.64, 2.996, 1.057, 0.482, dark, 'steel')
  box(0, 1.907, -12.654, 3.1, 0.103, 0.539, lightSteel, 'steel')
  box(0, 2.366, -12.78, 2.658, 0.494, 0.151, iron, 'steel')
  sign('防 汛 应 急 广 播', 0, 2.366, -12.698, 2.506, 0.403, 0, '#e6d5aa', '#782e1a')
  bell(kit, 0, 2.741, -12.604, ruby, 'broadcast')
  for (const s of sides) {
    box(s * 0.752, 0.438, -11.742, 1.348, 0.656, 0.052, green, 'steel')
    box(s * 0.753, 0.444, -11.707, 1.243, 0.553, 0.039, dark, 'steel')
    for (let i = 0; i < 7; i++)
      box(s * 0.751, 0.255 + i * 0.058, -11.681, 0.946, 0.033, 0.033, iron, 'steel', [0.412, 0, 0])
    box(s * 0.989, 1.416, -12.377, 0.885, 0.786, 0.061, 0x5a6559, 'steel')
    for (const j of sides) gauge(kit, s * 0.991 + 0.192 * j, 1.586, -12.269, 0.146, (s + j + 0.71) * 0.637)
    for (let i = 0; i < 5; i++) {
      const x = s * 0.989 + 0.154 * (i - 2)
      rod([x, 1.298, -12.36], [x, 1.298, -12.267], 0.052, black, 'steel')
      box(x, 1.316, -12.257, 0.009, 0.045, 0.014, white, 'paint', [0, 0, cos(56 * i + s)])
      box(x, 1.173, -12.334, 0.092, 0.047, 0.031, i % 2 ? 0xe69838 : 0x533b27, i % 2 ? 'light' : 'paint')
      box(x, 0.981, -12.059, 0.104, 0.08, 0.162, i % 2 ? black : red, 'steel', [0.163, 0, 0])
    }
    // Hooded wall speakers and conduit.
    const x = 1.913 * s
    rod([x, 2.446, -12.963], [x, 2.446, -12.506], 0.1, iron, 'steel', 0.321, 0.55, 20)
    rod([x, 2.446, -12.503], [x, 2.446, -12.494], 0.282, black, 'paint', 0.282, 0.32, 20)
    rod([x, 2.446, -12.51], [x, 2.446, -12.444], 0.076, lightSteel, 'steel')
    ring(kit, x, 2.446, -12.497, 0.311, 0.024, lightSteel)
    wire(
      [
        [x, 2.461, -12.881],
        [x, 1.861, -12.904],
        [s * 1.655, 1.491, -12.88],
        [s * 1.421, 1.436, -12.722],
      ],
      0.023,
      black,
    )
  }
  box(0, 1.423, -12.371, 0.953, 0.787, 0.077, black, 'steel')
  for (let i = 0; i < 13; i++)
    box(0, 1.291 + i * 0.035, -12.327, 0.832, 0.017, 0.037, iron, 'steel', [0.277, 0, 0])
  sign('应 急 电 源', 0, 1.155, -12.309, 0.478, 0.116, 0, '#c9c8ad', '#30291f')
  // The intercom is a stamped metal capsule on a gooseneck with spiral cable.
  const x = -0.326
  rod([x, 0.946, -12.006], [x, 1.002, -12.006], 0.126, black, 'steel', 0.108, 0.46, 14)
  wire(
    [
      [x, 1, -12.006],
      [x, 1.111, -12.011],
      [x + 0.013, 1.224, -11.972],
      [x + 0.014, 1.28, -11.915],
    ],
    0.023,
    lightSteel,
    'polish',
  )
  ell(x, 1.345, -11.897, 0.088, 0.117, 0.071, lightSteel, 'polish')
  for (let i = -4; i <= 4; i++)
    box(x, 1.344 + i * 0.021, -11.825 - 0.023 * (i / 4) ** 2, 0.123 - 0.0033 * i * i, 0.009, 0.019, black)
  box(x, 1.344, -11.812, 0.013, 0.188, 0.013, lightSteel, 'polish')
  const coil = []
  for (let i = 0; i <= 72; i++) {
    const a = (tau * i) / 6
    coil.push([-0.109 - (0.43 * i) / 72, 0.986 + 0.029 * cos(a), -12.267 + 0.028 * sin(a)])
  }
  add(
    new T.TubeGeometry(new T.CatmullRomCurve3(coil.map((p) => new T.Vector3(...p))), 112, 0.005, 4),
    [0, 0, 0],
    black,
  )
  box(0.055, 1.007, -11.927, 0.327, 0.132, 0.279, 0xbe9238, 'steel')
  rod([0.055, 1.072, -11.928], [0.055, 1.107, -11.928], 0.118, black, 'steel', 0.113, 0.47, 20)
  rod([0.055, 1.104, -11.928], [0.055, 1.148, -11.928], 0.092, red, 'paint', 0.1, 0.57, 20)
  kit.articulate('button', () =>
    rod([0.055, 1.148, -11.928], [0.055, 1.153, -11.928], 0.082, ruby, 'light', 0.082, 0.59, 20),
  )
  box(0.348, 1.006, -11.932, 0.184, 0.098, 0.186, iron, 'steel')
  box(0.348, 1.063, -11.932, 0.112, 0.067, 0.092, 0x4d7765, 'paint', [-0.443, 0, 0])
}

function entranceAndLocker(kit) {
  const { sign, box, rod, shadow, wire } = kit
  shadow(0, 4.839, 4.741, 1.638, 0.87)
  assembly(kit, [0, 0, 4.928], PI, () => {
    box(0, 1.376, 0, 3.194, 2.751, 0.133, 0x333937, 'steel')
    for (const s of sides) {
      box(1.269 * s, 1.331, 0.11, 0.273, 2.672, 0.204, iron, 'steel')
      box(0.552 * s, 1.214, 0.089, 1.084, 2.437, 0.091, 0x607e78, 'steel')
      box(0.559 * s, 1.901, 0.145, 0.481, 0.559, 0.044, lightSteel, 'steel')
      box(0.558 * s, 1.902, 0.176, 0.409, 0.493, 0.033, 0x202e32, 'glass')
      for (let i = -2; i <= 2; i++) box(0.558 * s + i * 0.073, 1.901, 0.199, 0.022, 0.496, 0.021, iron, 'steel')
      box(0.556 * s, 0.246, 0.159, 1.076, 0.277, 0.046, iron, 'steel')
      for (let i = 0; i < 4; i++) box(0.552 * s, 0.468 + 0.061 * i, 0.146, 0.761, 0.022, 0.028, iron, 'steel')
    }
    box(0, 2.548, 0.133, 2.891, 0.243, 0.23, iron, 'steel')
    box(0, 2.854, 0.057, 0.756, 0.316, 0.127, iron, 'steel')
    sign('电 梯', 0, 2.853, 0.126, 0.669, 0.256, 0, '#e0d4b9', '#315448')
    hazard(kit, 0, 2.496, 0.253, 2.193, 0.136)
    box(-1.291, 1.351, 0.238, 0.177, 0.449, 0.069, 0xc1b9a9, 'steel')
    rod([-1.292, 1.342, 0.262], [-1.292, 1.342, 0.299], 0.06, 0xe67430, 'light')
    bell(kit, 1.273, 2.164, 0.286, 0xef5b22)
    for (const s of sides) {
      wire(
        [
          [s * 1.176, 2.668, 0.059],
          [s * 1.771, 2.347, 0.041],
          [s * 2.648, 2.172, 0.082],
          [s * 3.883, 2.938, 0.111],
        ],
        0.018,
        black,
      )
      box(s * 3.251, 1.508, 0.008, 1.116, 0.989, 0.106, iron, 'steel')
      sign('当 心\n积 水', s * 3.251, 1.508, 0.069, 0.957, 0.893, 0, '#231b13', '#bb8d3a')
    }
  })
  shadow(-6.866, 3.925, 1.941, 2.717, 0.9)
  assembly(kit, [-6.86, 0, 3.925], halfPi, () => {
    box(0, 1.184, 0, 1.759, 2.359, 0.947, dark, 'steel')
    box(0, 2.36, 0, 1.781, 0.109, 0.995, lightSteel, 'steel')
    for (const s of sides) {
      const x = s * 0.431
      box(x, 1.169, 0.494, 0.822, 2.197, 0.084, green, 'steel')
      box(x, 1.169, 0.539, 0.741, 2.101, 0.023, 0x637d72, 'steel')
      for (let i = 0; i < 6; i++)
        for (const y of [0.314, 1.827]) {
          box(x, y + 0.051 * i, 0.556, 0.507, 0.024, 0.024, 0x192822, 'paint')
          box(x, y + 0.051 * i + 0.017, 0.571, 0.521, 0.017, 0.038, green, 'steel', [0.459, 0, 0])
        }
      box(x, 1.624, 0.558, 0.276, 0.124, 0.022, lightSteel, 'steel')
      sign(s < 0 ? '防 汛' : '备 用', x, 1.624, 0.576, 0.234, 0.091, 0, '#433727', '#c1b98b')
      box(0.132 * s, 1.175, 0.571, 0.067, 0.326, 0.061, iron, 'steel')
      rod([0.132 * s, 1.046, 0.616], [0.132 * s, 1.282, 0.616], 0.019, brass, 'polish')
    }
  })
}

function floorCables(kit) {
  const { wire, rod, box, shadow } = kit
  for (let i = 0; i < 3; i++) {
    const j = 0.208 * i
    wire(
      [
        [-3.918, 0.44, 1.938],
        [-3.43, 0.116, 2.34],
        [-2.326 + j, 0.029, 2.674 - j],
        [-1.628 + j, 0.027, 2.025 - j],
        [-1.717 + j, 0.022, 0.474 - j],
        [-1.25 + j, 0.023, -0.86 - j],
        [0.536, 0.019, -1.943 + j],
        [2.107, 0.026, -2.264 + j],
        [3.244, 0.081, -2.067],
        [3.688, 0.224, -1.77],
      ],
      [0.019, 0.014, 0.011][i],
      i === 0 ? 0x422b20 : black,
      'paint',
    )
  }
  for (const s of sides) {
    const x = 5.731 * s
    wire(
      [
        [x, 0.263, -4.841],
        [x - 0.115, 0.042, -5.386],
        [x - 0.432, 0.023, -5.905],
        [3.694 * s, 0.022, -6.148],
        [3.036 * s, 0.024, -6.967],
        [3.145 * s, 0.284, -7.587],
      ],
      0.023,
      black,
      'paint',
    )
    wire(
      [
        [s * 1.184, 0.481, -12.101],
        [s * 1.415, 0.109, -11.753],
        [s * 2.339, 0.025, -11.302],
        [s * 3.826, 0.024, -12.241],
        [s * 4.336, 0.138, -10.686],
      ],
      0.029,
      black,
      'paint',
    )
  }
  // Broken packing floats just above the water.
  for (let i = 0; i < 27; i++) {
    const x = 1.864 * sin(i * 14.513),
      z = 1.043 - 2.653 * cos(i * 24.303)
    if (Math.abs(x) < 0.833 && i % 2) continue
    box(x, 0.008 + i * 0.00027, z, 0.151 + 0.061 * sin(i), 0.008, 0.053, i % 2 ? 0x664931 : 0x8b7254, 'wood', [
      0,
      0.797 * i,
      0,
    ])
    shadow(x, z, 0.234, 0.175, 0.416)
  }
}
