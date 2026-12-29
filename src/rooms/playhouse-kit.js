import * as T from 'three'
import { corner, locker, sheet } from './workshop.js'

// The three rooms share the same mill's paint, brass lettering and joinery.
// All props go through corner() so even articulated parts stay in the original
// surface, cloth and floor batches.
const { PI, sin, cos } = Math
export const sides = [-1, 1]
export const brass = 0xc59857,
  gilt = 0xf4ca84,
  black = 0x1e1e1c,
  iron = 0x444541,
  nickel = 0xafa995,
  walnut = 0x663927,
  oak = 0x9b5e3c,
  sage = 0x627e72,
  cream = 0xe4cf9b,
  red = 0xa5241b,
  wine = 0x641710

export function walls(g, width, h) {
  const { b, r } = g
  b(0, 1.54, -0.08, width, 3.08, 0.16, 0xe9d6ad, 'wall')
  b(0, (h + 3.08) / 2, -0.08, width, h - 3.08, 0.16, 0xbcad94, 'plaster')
  b(0, 3.08, 0.036, width, 0.115, 0.072, walnut, 'wood')
  b(0, 3.05, 0.074, width, 0.011, 0.013, brass, 'steel')
  b(0, 0.58, 0.016, width, 1.16, 0.032, 0x638779, 'plaster')
  b(0, 1.169, 0.036, width, 0.042, 0.036, 0x34493d, 'paint')
  b(0, 1.207, 0.038, width, 0.011, 0.018, 0x4b604c)
  b(0, 0.083, 0.047, width, 0.166, 0.058, 0x3c4036, 'wet')
  // The waterline continues through the auditorium at the same height.
  g.a(
    sheet(90, 1, (u, v) => [
      (u - 0.5) * width,
      0.706 + 0.026 * v + 0.011 * sin(107 * u) + 0.013 * cos(144 * u) + 0.004 * sin(354 * u),
      0.035,
    ]),
    [0, 0, 0],
    0x344d43,
    'wet',
  )
  b(0, h - 0.109, 0.069, width, 0.218, 0.138, 0xbdb08a, 'plaster')
  r([-width / 2, h - 0.341, 0.077], [width / 2, h - 0.341, 0.077], 0.022, sage, 'steel')
  for (let j = -2; j <= 2; j++) b(j * width * 0.192, h - 0.34, 0.044, 0.065, 0.077, 0.13, iron, 'steel')
}

// Omit the street walls where the lobby needs real depth behind the glazing.
export function shell(kit, layout, height, lobby = false) {
  const g = corner(kit, 0, 0, 0)
  const [l, t, r, b] = layout.bounds
  const w = r - l,
    d = b - t,
    z = (t + b) * 0.5
  g.b(0, -0.077, z, w + 0.08, 0.154, d + 0.08, lobby ? 0xc3bbb0 : 0xaca697, 'floor')
  g.b(0, height + 0.08, z, w + 0.22, 0.16, d + 0.22, 0xb7ad90, 'plaster')
  walls(g.nest(0, 0, t), w + 0.32, height)
  walls(g.nest(r, 0, z, -PI / 2), d, height)
  if (!lobby) {
    walls(g.nest(0, 0, b, PI), w + 0.32, height)
    walls(g.nest(l, 0, z, PI / 2), d, height)
    door(g.nest(0, 0, b - 0.057, PI), false)
  }
  for (const s of sides) {
    kit.shadow(s * r, z, 1.14, d * 1.74, 0.73)
    kit.shadow(0, z + (s * d) / 2, w * 1.65, 1.27, 0.81)
  }
  for (const [x, z, w, d] of layout.blocks) kit.shadow(x, z, w * 1.52 + 0.36, d * 1.63 + 0.31, 0.89)
  return g
}

export function border({ b }, x, y, z, w, h, bar, c = brass, k = 'polish') {
  for (const s of sides) {
    b(x + (s * (w - bar)) / 2, y, z, bar, h, 0.016, c, k)
    b(x, y + (s * (h - bar)) / 2, z, w - 2 * bar, bar, 0.016, c, k)
  }
}

// An old sprung pair with wired glass and wear plates. The front entrance
// looks onto the street. Interior fire doors have dark panes.
export function door(g, street, checkpoint = false, label = '观 众 厅') {
  const { b, r, sign, wire } = g
  const w = street ? 1.22 : checkpoint ? 1.13 : 0.86
  for (const s of sides) {
    const x = (s * w) / 2
    b((w + 0.061) * s, 1.3, 0.075, 0.13, 2.6, 0.186, walnut, 'wood')
    b((w + 0.112) * s, 1.315, 0.166, 0.029, 2.63, 0.044, brass, 'steel')
    b(x, 0.51, 0.068, w - 0.019, 1.02, 0.103, walnut, 'wood')
    b(x, 2.381, 0.068, w - 0.019, 0.244, 0.103, walnut, 'wood')
    b(x, 0.572, 0.138, w - 0.193, 0.602, 0.038, 0x7b3925, 'wood')
    border(g, x, 0.572, 0.166, w - 0.237, 0.557, 0.014)
    b(x, 0.153, 0.141, w - 0.111, 0.164, 0.025, 0x927145, 'steel')
    for (const t of sides) {
      b(x + t * (w / 2 - 0.071), 1.65, 0.07, 0.123, 1.28, 0.112, walnut, 'wood')
      b(x, 1.644 + t * 0.624, 0.105, w - 0.146, 0.044, 0.044, brass, 'polish')
      b(x + t * w * 0.161, 1.64, 0.079, 0.021, 1.217, 0.03, iron, 'steel')
      b(x, 1.64 + t * 0.246, 0.083, w - 0.177, 0.025, 0.039, iron, 'steel')
    }
    if (!street) b(x, 1.64, 0.047, w - 0.154, 1.25, 0.033, 0x7f8b79, 'glass')
    b(s * 0.079, 1.16, 0.137, 0.103, 0.474, 0.021, brass, 'steel')
    wire(
      [
        [0.076 * s, 1.327, 0.142],
        [0.077 * s, 1.29, 0.219],
        [0.077 * s, 1.049, 0.219],
        [0.077 * s, 1.015, 0.142],
      ],
      0.019,
      gilt,
      'polish',
    )
    for (const y of [0.953, 1.373]) r([s * 0.078, y, 0.146], [s * 0.078, y, 0.152], 0.011, iron, 'steel')
    if (!street) sign(checkpoint ? '推' : '拉', s * 0.082, 1.55, 0.139, 0.109, 0.15, '#ffe5ac', '#8d2720')
  }
  b(0, 2.566, 0.09, 2 * w + 0.28, 0.132, 0.19, walnut, 'wood')
  b(0, 0.021, 0.081, w * 2, 0.04, 0.147, 0x927147, 'steel')
  b(0, 0.026, 0.153, 2 * w - 0.14, 0.009, 0.009, 0xf5944c, 'light')
  if (!checkpoint) {
    b(0, 2.8, 0.086, 1.186, 0.35, 0.165, iron, 'steel')
    b(0, 2.8, 0.173, 1.12, 0.294, 0.016, 0x3bba88, 'light')
    sign(street ? '安 全 出 口' : label, 0, 2.8, 0.185, 1.09, 0.282, '#f2ffe0', '#176146')
  }
}

export function cloakroom(g, w, d, label) {
  locker(g, w, 2, d)
  g.b(0, 2.062, d / 2 + 0.055, 0.568, 0.157, 0.035, walnut, 'wood')
  g.sign(label, 0, 2.062, d / 2 + 0.075, 0.552, 0.147, '#ffe0aa', '#71301f')
  g.b(0, 1.358, d / 2 + 0.028, 0.009, 0.568, 0.01, 0x86cba1, 'light')
}

export function table(g, w, h, d, paint = oak) {
  const { b, stool, wire } = g
  stool(0, 0, 0, w - 0.08, h - 0.071, d - 0.061, walnut)
  b(0, h - 0.041, 0, w, 0.082, d, paint, 'wood')
  b(0, h - 0.167, -0.018, w - 0.17, 0.185, d - 0.182, walnut, 'wood')
  b(0, 0.174, -d * 0.32, w - 0.17, 0.102, 0.073, walnut, 'wood')
  for (const s of sides) {
    const x = s * (w - 0.17) * 0.25
    b(x, h - 0.166, d / 2 - 0.085, (w - 0.192) * 0.5, 0.148, 0.063, paint, 'wood')
    wire(
      [
        [x - 0.081, h - 0.166, d / 2 - 0.061],
        [x - 0.073, h - 0.18, d / 2 - 0.012],
        [x + 0.073, h - 0.18, d / 2 - 0.012],
        [x + 0.081, h - 0.166, d / 2 - 0.061],
      ],
      0.009,
      brass,
      'steel',
    )
  }
}

// Rotate the atlas plane as well as the paper it is printed on.
const floorAxis = new T.Vector3(1, 0, 0)
export function flatPrint(kit, g, text, w, d, fg, bg) {
  const world = kit.transforms.clone()
  const x = g.p(0, 0, 1),
    p = g.p(0, 0, 0)
  kit.transforms.multiply(new T.Matrix4().makeRotationY(Math.atan2(x[0] - p[0], x[2] - p[2])).setPosition(...p))
  kit.transforms.multiply(new T.Matrix4().makeRotationAxis(floorAxis, -PI / 2))
  kit.sign(text, 0, 0, 0, w, d, 0, fg, bg)
  kit.transforms.copy(world)
}

export function mug({ turn, wire, sign, r }, color = cream) {
  turn(
    0,
    0,
    0,
    [
      [0.045, 0.001],
      [0.052, 0.008],
      [0.053, 0.11],
      [0.056, 0.112],
      [0.054, 0.117],
      [0.05, 0.116],
      [0.05, 0.036],
    ],
    color,
    'polish',
    0.6,
    16,
  )
  wire(
    [
      [0.045, 0.089, 0],
      [0.082, 0.092, 0],
      [0.085, 0.041, 0],
      [0.044, 0.035, 0],
    ],
    0.006,
    color,
    'polish',
  )
  r([0, 0.037, 0], [0, 0.042, 0], 0.05, 0x673119, 'polish')
  r([0, 0.111, 0], [0, 0.114, 0], 0.056, 0x363f4d, 'steel')
  sign('★', 0, 0.063, 0.054, 0.048, 0.043, '#bc2118', 'transparent')
}

export function pendant(g, drop, tint = 0xffc986) {
  const { turn, r, wire } = g
  r([0, 0.146, 0], [0, drop, 0], 0.012, black, 'steel')
  r([0, drop - 0.068, 0], [0, drop, 0], 0.089, iron, 'steel', 0.13)
  turn(
    0,
    0,
    0,
    [
      [0.076, 0.15],
      [0.122, 0.121],
      [0.272, 0.049],
      [0.322, 0.028],
      [0.332, 0],
      [0.32, -0.016],
    ],
    0x617367,
    'steel',
    0.42,
    20,
  )
  r([0, 0.018, 0], [0, 0.132, 0], 0.306, 0xbfb093, 'paint', 0.083)
  r([0, 0.124, 0], [0, 0.215, 0], 0.073, iron, 'steel')
  turn(
    0,
    0,
    0,
    [
      [0, -0.095],
      [0.035, -0.083],
      [0.062, -0.054],
      [0.067, -0.023],
      [0.038, 0.023],
      [0.033, 0.077],
    ],
    tint,
    'light',
    0.4,
    14,
  )
  wire(
    [
      [0, drop, 0],
      [0.098, drop - 0.251, 0.051],
      [0.12, 0.26, 0.052],
      [0, 0.194, 0],
    ],
    0.008,
    black,
  )
}

export function pleats(g, w, h, depth, c, folds = 12) {
  // Bias the bell of each pleat toward the floor and vary the spacing. The
  // bottom fringe follows the very same surface, including its rolled edge.
  const pt = (u, v, off = 0) => {
    const a = 2 * PI * folds * u + 0.57 * sin(4 * v + u * 7) + 0.36 * sin(26 * u)
    const z = depth * (0.63 + 0.37 * (1 - v)) * (cos(a) + 0.27 * sin(a * 2 + 0.6))
    return [(u - 0.5) * w, h * v + (0.024 * cos(a) + 0.025 * sin(20 * u)) * (1 - v), z + off]
  }
  g.a(sheet(folds * 6, 14, pt), [0, 0, 0], c, 'linen')
  for (const [y, t] of [
    [0.084, 0.041],
    [0.143, 0.013],
  ])
    g.a(
      sheet(folds * 6, 1, (u, v) => pt(u, (y + t * v) / h, 0.004)),
      [0, 0, 0],
      brass,
      'linen',
    )
}
