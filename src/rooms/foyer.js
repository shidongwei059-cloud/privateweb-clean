import * as T from 'three'
import { files, sheet } from './workshop.js'
import {
  brass,
  gilt,
  black,
  iron,
  nickel,
  walnut,
  oak,
  sage,
  cream,
  red,
  wine,
  sides,
  shell,
  border,
  door,
  cloakroom,
  table,
  flatPrint,
  mug,
  pendant,
  pleats,
} from './playhouse-kit.js'

// +Z faces the street. The box office and the inspection lanes split the
// sightlines while leaving a path across the full width of the lobby.
const { PI } = Math
const lanes = [0.62, 2.72]
export const layout = {
  bounds: [-5.5, -5.5, 5.5, 5],
  spawn: [0, 3.46, 0, -0.058],
  blocks: [
    [-3.105, -4.18, 4.79, 2.64, 3.55],
    [-3.075, -2.81, 4.85, 0.5, 1.03],
    ...lanes.map((x) => [x, -3.49, 0.26, 2.53, 1.05]),
    [1.67, -5.26, 3.43, 0.48, 3.58],
    [4.379, -5.33, 1.87, 0.34, 2.15],
    [5.34, -2.72, 0.32, 3.52, 2.72],
    [5.2, 0.85, 0.6, 1.26, 2.21],
    [5, 3.85, 1, 1.76, 2.36],
    [-5.05, -0.22, 0.9, 3.96, 1.08],
    [-4.88, 3.48, 1.24, 1.31, 1.13],
    [-2.09, 0.25, 2.05, 0.89, 0.89],
    [2.39, 0.13, 0.58, 0.58, 4.68],
    [-3.58, 1.92, 0.54, 0.54, 4.68],
    [2.97, 4.48, 1.72, 1.04, 0.94],
    [0, 4.895, 2.75, 0.21, 2.63],
  ],
  spots: {
    exit: [0, 1.28, 4.81, PI],
    cinema: [1.67, 1.37, -5.02, 0],
    counter: [-1.92, 1.16, -2.99, 0],
    board: [5.18, 1.54, -2.72, -PI / 2],
    breaker: [5.04, 1.44, 0.85, -PI / 2],
    hide: [4.48, 1.32, 3.85, -PI / 2],
    loot1: [-2.57, 0.87, 0.48, 0],
    loot2: [2.82, 0.91, 4.29, PI],
  },
  lights: [
    [-2.02, 2.13, -2.49, 0xff9f52, 2.15, 5.58],
    [1.62, 2.73, -4.02, 0xff5732, 2.1, 6.1],
    [4.21, 2.34, -2.55, 0xffdf9f, 1.51, 4.1],
    [-4.67, 2.04, 0.96, 0x83caff, 2.68, 7.8],
    [3.97, 1.84, 1.61, 0x78d5dc, 1.63, 5.28],
    [0.02, 2.32, 4.28, 0x8bc8ff, 2.34, 7.85],
  ],
}

const { sin, cos } = Math
const ceiling = 4.68
const bronze = 0x997242,
  forest = 0x245345

function emblem(g, radius) {
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5,
      r = radius * (i % 2 ? 0.46 : 1)
    shape[i ? 'lineTo' : 'moveTo'](r * sin(a), r * cos(a))
  }
  shape.closePath()
  g.a(
    new T.ExtrudeGeometry(shape, { depth: 0.027, bevelSegments: 1, bevelSize: 0.01, bevelThickness: 0.016 }),
    [0, 0, 0],
    0xdd3d23,
    'polish',
  )
  g.ring(0, 0, -0.018, radius + 0.025, 0.016, gilt, 'polish')
  for (const s of sides)
    for (let j = 0; j < 7; j++) {
      const a = 0.27 + j * 0.235
      g.b(
        s * sin(a) * (radius + 0.081),
        -cos(a) * (radius + 0.083),
        -0.016,
        0.039,
        0.117,
        0.014,
        brass,
        'polish',
        [0, 0, s * (a - 0.45)],
      )
    }
}

function gallery(kit, g) {
  const { b, nest, r, wire, sign } = g
  // Slab with ground-in expansion joints, aggregate border and brass inlay.
  for (let i = -8; i <= 8; i++) {
    b(i * 0.64 + 0.12, 0.001, -0.25, 0.012, 0.001, 10.45, 0x494339, 'wet')
    b(0, 0.001, -0.25 + i * 0.64, 11, 0.001, 0.008, 0x494339, 'wet')
  }
  for (const s of sides) {
    b(s * 3.87, 0.002, -0.25, 0.276, 0.002, 10.47, 0x3a554f, 'wet')
    b(0, 0.002, -0.25 + s * 3.87, 10.96, 0.002, 0.276, 0x3a554f, 'wet')
    for (const v of sides) {
      b(s * (3.87 + v * 0.123), 0.004, -0.25, 0.019, 0.001, 10.46, bronze, 'polish')
      b(0, 0.004, -0.25 + s * (3.87 + v * 0.123), 10.92, 0.001, 0.019, bronze, 'polish')
    }
    for (let i = -5; i <= 5; i++) {
      b(s * 3.87, 0.004, i * 0.64 - 0.25, 0.113, 0.001, 0.113, cream, 'paint', [0, PI / 4, 0])
      b(i * 0.64, 0.004, -0.25 + s * 3.87, 0.113, 0.001, 0.113, cream, 'paint', [0, PI / 4, 0])
    }
  }
  for (const [x, z] of [
    [2.39, 0.13],
    [-3.58, 1.92],
  ]) {
    b(x, ceiling / 2, z, 0.466, ceiling, 0.466, 0xb2a384, 'plaster')
    b(x, 0.612, z, 0.508, 1.224, 0.508, 0x436a5c, 'steel')
    for (const [y, d, h, c] of [
      [0.091, 0.569, 0.182, iron],
      [1.21, 0.54, 0.046, brass],
      [3.93, 0.51, 0.049, brass],
      [4.06, 0.561, 0.192, forest],
      [4.2, 0.721, 0.079, brass],
      [4.39, 0.844, 0.31, 0x9a876b],
    ])
      b(x, y, z, d, h, d, c, 'steel')
    for (const s of sides)
      for (const t of sides) b(x + s * 0.221, 2.531, z + t * 0.221, 0.034, 2.592, 0.034, bronze, 'steel')
    for (const a of [0, PI, -PI / 2, PI / 2]) {
      const c = nest(x, 0, z, a)
      c.b(0, 3.457, 0.257, 0.248, 0.71, 0.084, walnut, 'wood')
      c.b(0, 3.45, 0.301, 0.185, 0.592, 0.02, 0xe37440, 'light')
      for (const s of [-1, 0, 1]) c.b(s * 0.067, 3.45, 0.316, 0.009, 0.625, 0.013, brass, 'polish')
      for (const s of sides) c.b(0, 3.45 + s * 0.276, 0.316, 0.213, 0.037, 0.021, brass, 'polish')
    }
  }
  sign('临时安置点', 2.39, 1.853, 0.367, 0.397, 0.166, '#a72617', '#edd4a9', -0.12)
  sign('凭票入场', -3.58, 1.662, 2.155, 0.381, 0.161, '#943122', '#ead9b3', 0.056)
  for (const z of [-3.34, 0.13, 1.92, 4.43]) {
    b(0, 4.497, z, 11, 0.366, 0.327, 0x8a795c, 'plaster')
    b(0, 4.318, z, 11, 0.036, 0.378, 0x5a3d27, 'wood')
  }
  for (let j = -5; j <= 5; j++) b(j, 4.604, -0.25, 0.093, 0.169, 10.54, 0x7b6848, 'wood')
  for (const x of [-2.42, 0, 2.42]) {
    const lamp = nest(x, 3.734, -0.675)
    lamp.r([0, 0.292, 0], [0, 0.945, 0], 0.018, iron, 'steel')
    lamp.turn(
      0,
      0,
      0,
      [
        [0.06, -0.151],
        [0.212, -0.092],
        [0.267, 0.027],
        [0.246, 0.193],
        [0.113, 0.288],
      ],
      x ? 0xa4724d : 0xe0b07a,
      'light',
      0.2,
      12,
    )
    for (const y of [-0.105, 0.163, 0.267])
      lamp.ring(0, y, 0, y === 0.267 ? 0.169 : y > 0 ? 0.259 : 0.199, 0.018, bronze, 'steel', true, 12)
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3
      lamp.r(
        [0.202 * sin(a), -0.098, 0.202 * cos(a)],
        [0.279 * sin(a), 0.201, 0.279 * cos(a)],
        0.013,
        brass,
        'polish',
      )
    }
    lamp.r([0, -0.143, 0], [0, -0.1, 0], 0.114, bronze, 'polish', 0.217)
  }
  wire(
    [
      [-2.42, 4.57, -0.675],
      [-2.41, 4.168, -0.651],
      [-1.512, 3.834, -0.715],
      [0, 4.08, -0.675],
      [2.25, 3.99, -0.64],
      [2.42, 4.673, -0.675],
    ],
    0.012,
    black,
  )
  // The name on the heavy beam sits well behind the two small ticket lamps.
  b(0, 3.98, -3.365, 11, 1.306, 0.394, 0x663223, 'wood')
  for (const y of [3.455, 3.517, 4.457, 4.527]) b(0, y, -3.139, 11, 0.026, 0.068, brass, 'polish')
  b(0, 3.978, -3.14, 10.984, 0.829, 0.123, 0x802116, 'wood')
  for (const [i, char] of [...'南纺工人礼堂'].entries()) {
    const x = (i - 2.5) * 0.873
    sign(char, x, 3.978, -3.066, 0.778, 0.85, '#ffe0a2', 'transparent')
  }
  for (const s of sides) {
    emblem(nest(3.247 * s, 3.989, -3.038), 0.262)
    for (let j = -1; j <= 1; j++) {
      const w = 1.307 - 0.342 * Math.abs(j)
      b(s * (3.836 + w / 2), 3.984 + j * 0.122, -3.048, w, 0.047, 0.065, gilt, 'polish')
    }
  }
  r([-5.445, 3.263, -3.082], [5.5, 3.263, -3.082], 0.055, iron, 'steel')
  kit.shadow(0, 4.6, 3.84, 1.14, 0.82)
}

// A view through the front and west windows into the closed mill opposite.
// Bare panes are filled by one shared rain shader in playhouse.js.
function street(g) {
  const { b, r, nest, wire } = g
  function bay({ b }, w, low) {
    const y = (low + 3.49) / 2,
      h = 3.49 - low
    b(0, low / 2, -0.046, w, low, 0.154, 0x566d62, 'plaster')
    b(0, low, 0.004, w, 0.088, 0.273, 0x8c8167, 'steel')
    for (let i = -3; i <= 3; i++)
      b((i * w) / 6, y, 0.013, i % 3 ? 0.031 : 0.075, h, i % 3 ? 0.065 : 0.128, iron, 'steel')
    for (const a of [1.3, 2.76, 3.465]) b(0, a, 0.032, w, 0.049, 0.089, iron, 'steel')
    for (const s of sides) b((w * s) / 2, y, 0.016, 0.111, h, 0.166, 0x33483c, 'steel')
  }
  const side = nest(-5.5, 0, 0.1, PI / 2),
    rear = nest(0, 0, 5, PI)
  bay(side.nest(0.355, 0, 0), 9.79, 0.84)
  for (const s of sides) bay(rear.nest(3.39 * s, 0, 0), 4.19, 0.57)
  rear.b(0, 3.115, -0.041, 2.65, 1.013, 0.16, 0x355347, 'steel')
  for (const [wall, w] of [
    [side, 10.72],
    [rear, 11.21],
  ]) {
    wall.b(0, 4.08, -0.022, w, 1.21, 0.215, 0xc3ac8c, 'plaster')
    wall.b(0, 3.537, 0.046, w, 0.111, 0.207, walnut, 'wood')
    wall.b(0, 3.671, -1.186, w, 0.116, 2.638, 0x4b4236, 'steel')
    for (let x = -4; x <= 4; x += 2) {
      wall.b(x, 3.538, -1.29, 0.068, 0.106, 2.55, iron, 'steel')
      wall.r([x, 2.843, -0.112], [x, 3.586, -1.62], 0.031, iron, 'steel')
    }
  }
  door(rear, true)
  rear.b(0, 0.886, 0.14, 0.474, 0.082, 0.043, iron, 'steel')
  rear.r([-0.179, 0.912, 0.191], [0.225, 0.912, 0.191], 0.022, nickel, 'polish')
  rear.r([0.084, 0.908, 0.189], [0.084, 0.861, 0.221], 0.018, brass, 'polish')
  for (const s of sides) rear.sign('推', s * 0.294, 1.649, 0.116, 0.223, 0.24, '#f4e9cf', '#9b2318')
  rear.sign('小 心 地 滑', 0, 0.611, 0.189, 0.869, 0.218, '#392d19', '#cbae57', -0.068)
  b(0, 3.945, 5.384, 11.4, 1.84, 0.16, 0x334f65, 'plaster')
  // Backlit factory windows, leaning utility pole and a flood marker. All
  // exterior detail is low-poly. The weather pane adds streaks at true depth.
  b(-10.48, -0.12, 0, 9.94, 0.22, 24, 0x6d869c, 'wet')
  b(2, -0.12, 8.51, 15, 0.22, 6.99, 0x6d869c, 'wet')
  for (const facade of [nest(-11.63, 0, 1, PI / 2), nest(-2, 0, 10.9, PI)]) {
    facade.b(0, 3.52, -0.073, 22, 8, 0.148, 0x53758c, 'light')
    for (let i = -6; i <= 6; i++) {
      const top = 4.71 + 2.18 * cos(i * 4)
      facade.b(i * 1.75, top / 2, -0.001, 1.734, top, 0.121, 0x263d50, 'light')
      for (let j = 0; j < 3; j++) {
        const y = 0.796 + j * 1.742
        if (y > top - 0.5) continue
        const warm = (13 * i + j * 3) % 7 === 1
        facade.b(
          i * 1.75,
          y,
          0.079,
          1.107,
          0.9,
          0.046,
          warm ? 0xd99462 : (i + j) % 5 ? 0x142537 : 0x679bb6,
          'light',
        )
        facade.b(i * 1.75, y, 0.113, 0.048, 0.91, 0.029, black)
        facade.b(i * 1.75, y + 0.161, 0.113, 1.1, 0.043, 0.027, black)
      }
    }
    facade.b(0, 2.39, 0.421, 21, 0.093, 0.951, black, 'steel')
    facade.b(0, 2.251, 0.871, 21, 0.259, 0.062, 0x233344, 'light')
  }
  b(-7.157, 2.881, 4.73, 0.17, 6.14, 0.217, 0x373b3d, 'steel')
  for (const y of [3.62, 4.129]) {
    b(-7.157, y, 4.73, 1.46, 0.085, 0.108, black, 'steel')
    for (const s of sides)
      wire(
        [
          [-7.157 + s * 0.55, y - 0.32, -7],
          [-7.157 + s * 0.55, y - 0.883, -1],
          [-7.157 + s * 0.55, y + 0.061, 4.73],
          [-5, y - 0.61, 7.96],
          [6, y + 0.307, 8.62],
        ],
        0.019,
        black,
        'steel',
      )
  }
  for (const [g, title] of [
    [nest(-8.407, 0.23, -1.613, PI / 2), '南纺浴室'],
    [nest(2.795, 0.17, 8.336, PI), '工人招待所'],
  ]) {
    const len = title.length
    g.b(0, 1.894, 0, 0.627, 0.617 * len, 0.199, black, 'steel')
    g.b(0, 1.887, 0.111, 0.561, 0.6 * len, 0.029, 0xb33126, 'light')
    for (const s of sides) g.b(s * 0.264, 1.879, 0.134, 0.015, 0.585 * len, 0.018, 0xffb681, 'light')
    for (let i = 0; i < len; i++)
      g.sign(title[i], 0, 1.891 + ((len - 1) / 2 - i) * 0.571, 0.14, 0.54, 0.57, '#fff1bb', 'transparent')
    g.r([0, 0, 0], [0, 0.834, 0], 0.053, iron, 'steel')
  }
  for (const [x, z] of [
    [-7.286, 1.622],
    [-2.772, 8.935],
  ]) {
    r([x, 0, z], [x, 3.215, z], 0.054, iron, 'steel')
    b(x, 3.163, z, 0.53, 0.124, 0.315, iron, 'steel')
    b(x, 3.098, z, 0.442, 0.068, 0.282, 0xc7eeff, 'light')
  }
}

// The padlocked change tin is deep enough for a folded ticket. Its lid and
// clasp pivot together. The bars have a wider spacing at the pass-through.
function tin(kit, g) {
  const { b, r, wire, part, soft, nest } = g
  soft(0, 0.023, 0, 0.511, 0.046, 0.348, 0.009, iron, 'steel')
  for (const s of sides) {
    b(0.238 * s, 0.102, 0, 0.022, 0.139, 0.332, sage, 'steel')
    b(0, 0.102, 0.162 * s, 0.487, 0.139, 0.017, 0x41786d, 'steel')
    for (const t of sides) b(0.211 * s, 0.104, 0.173 * t, 0.021, 0.138, 0.014, bronze, 'steel')
  }
  b(0, 0.046, 0, 0.44, 0.01, 0.281, 0x472d1a, 'linen')
  b(0, 0.083, -0.008, 0.403, 0.06, 0.251, 0xa58e66, 'paper')
  b(0, 0.132, -0.008, 0.419, 0.037, 0.256, 0x683023, 'linen')
  flatPrint(kit, nest(0.018, 0.153, -0.058, 0.012), '检票员交班簿', 0.289, 0.103, '#502919', '#dfca8d')
  flatPrint(kit, nest(0.013, 0.155, 0.052, 0.073), '渡口来信 • 票根', 0.214, 0.088)
  b(0, 0.111, 0.172, 0.079, 0.067, 0.021, brass, 'polish')
  part(
    'tin',
    () => {
      soft(0, 0.196, 0, 0.516, 0.06, 0.362, 0.012, 0x508376, 'steel')
      b(0, 0.177, 0.186, 0.079, 0.093, 0.014, brass, 'steel')
      r([0, 0.144, 0.185], [0, 0.144, 0.211], 0.021, iron, 'steel')
      b(0, 0.141, 0.213, 0.007, 0.018, 0.004, black)
      for (const s of sides) b(s * 0.106, 0.23, 0, 0.046, 0.011, 0.086, brass, 'steel')
      wire(
        [
          [-0.107, 0.23, 0],
          [-0.092, 0.278, 0],
          [0.099, 0.278, 0],
          [0.107, 0.23, 0],
        ],
        0.011,
        brass,
        'steel',
      )
      r([-0.078, 0.28, 0], [0.078, 0.28, 0], 0.017, walnut, 'wood')
    },
    [0, 0.169, -0.174],
  )
  g.sign('票 款', 0, 0.085, 0.175, 0.236, 0.064, '#ebcf92', '#70281c')
}

function ticketOffice(kit, g) {
  const { b, r, wire, sign, nest } = g
  b(0, 0.447, -1.038, 4.244, 0.892, 2.216, forest, 'steel')
  b(0, 0.896, -0.006, 4.326, 0.09, 0.757, walnut, 'wood')
  b(0, 0.974, -0.004, 4.401, 0.068, 0.82, 0x86705a, 'polish')
  b(0, 0.97, 0.408, 4.399, 0.023, 0.021, gilt, 'polish')
  b(0, 0.111, 0.103, 4.277, 0.221, 0.122, 0x312b26, 'wood')
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.212
    b(x, 0.491, 0.075, 0.195, 0.683, 0.046, 0x477166, 'wood')
    b(x, 0.494, 0.1, 0.079, 0.584, 0.016, 0x395445, 'wood')
  }
  for (const s of sides) {
    b(2.102 * s, 1.727, -1.212, 0.147, 3.454, 2.513, 0x713a27, 'wood')
    b(2.083 * s, 1.637, 0.07, 0.154, 1.853, 0.178, walnut, 'wood')
    for (let i = -1; i <= 1; i++) b(2.087 * s + i * 0.041, 1.777, 0.168, 0.014, 1.493, 0.017, brass, 'polish')
    border(g, 2.19 * s, 1.624, -1.103, 0.074, 1.773, 0.018)
  }
  b(-2.396, 1.684, -0.091, 0.539, 3.373, 0.219, forest, 'steel')
  for (let i = 0; i < 9; i++) b(-2.4, 1.22 + 0.052 * i, 0.022, 0.312, 0.018, 0.032, black)
  // Ticket grille, two service bays and arched brass channels.
  b(-0.034, 1.739, 0.064, 0.129, 1.465, 0.157, walnut, 'wood')
  b(-0.033, 1.73, 0.148, 0.031, 1.477, 0.014, gilt, 'polish')
  for (const x of [-1.02, 0.932]) {
    const k = nest(x, 1.008, 0.015)
    for (let j = -6; j <= 6; j++) {
      const px = j * 0.144,
        py = Math.abs(j) < 3 ? 0.39 + Math.sqrt(0.424 ** 2 - px ** 2) : 0
      k.r([px, py, 0], [px, 1.459, 0], 0.013, j % 2 ? bronze : brass, 'steel', 0.013, 0.37, 6)
    }
    const arch = Array.from({ length: 19 }, (_, i) => [
      0.424 * cos((PI * i) / 18),
      0.39 + 0.424 * sin((PI * i) / 18),
      0.003,
    ])
    k.wire(
      [[0.424, 0, 0], [0.424, 0.355, 0], ...arch, [-0.424, 0.355, 0], [-0.424, 0, 0]],
      0.024,
      brass,
      'polish',
    )
    for (const py of [0.887, 1.228]) k.r([-0.922, py, 0], [0.935, py, 0], 0.016, gilt, 'steel')
    for (const s of sides) k.r([s * 0.433, 0.348, 0], [s * 0.967, 0.348, 0], 0.016, gilt, 'steel')
    k.b(0, 1.066, 0.023, 0.644, 0.243, 0.05, 0x612516, 'wood')
    k.sign(x < 0 ? '团 体' : '散 座', 0, 1.067, 0.055, 0.604, 0.2, '#ffdc98', '#7d2017')
  }
  b(-1.024, 1.335, 0.061, 0.849, 0.643, 0.029, 0x683320, 'wood')
  sign('暂停售票', -1.034, 1.377, 0.083, 0.694, 0.276, '#842517', '#e5c48f', -0.05)
  for (let i = 0; i < 9; i++) {
    const x = -1.397 + i * 0.091
    b(x, 1.189, 0.081, 0.003, 0.286, 0.006, walnut)
  }
  // A scalloped canopy with a row of warm incandescent lamps.
  b(0, 2.794, -0.839, 4.67, 0.687, 2.537, walnut, 'wood')
  b(0, 2.793, 0.464, 4.628, 0.527, 0.089, 0x831d17, 'wood')
  border(g, 0, 2.799, 0.514, 4.545, 0.489, 0.032, gilt)
  for (const s of sides) {
    for (const y of [2.439, 3.151]) b(0, y, 0.267, 4.709, 0.057, 0.542, brass, 'polish')
    for (const y of [2.484, 3.09]) b(0, y, 0.495, 4.646, 0.025, 0.079, bronze, 'steel')
    for (let i = 0; i < 3; i++)
      b(
        s * 1.582,
        2.793 + (i - 1) * 0.061,
        0.528,
        1.061 - 0.124 * Math.abs(i - 1),
        0.019,
        0.03,
        brass,
        'polish',
      )
  }
  sign('售 票 处', 0, 2.799, 0.529, 1.948, 0.471, '#f3d491', 'transparent')
  for (let i = -10; i <= 10; i++) {
    r([i * 0.21, 2.447, 0.463], [i * 0.21, 2.382, 0.463], 0.038, iron, 'steel', 0.031, 0.32, 7)
    r(
      [i * 0.21, 2.393, 0.463],
      [i * 0.21, 2.35, 0.463],
      0.041,
      i === -7 || i === 4 || i === 5 ? 0x93776a : 0xffbf72,
      'light',
      0.025,
      0.25,
      7,
    )
  }
  // The shut window is still full of unsold seats.
  for (let y = 0; y <= 3; y++) b(-0.967, 1.014 + y * 0.238, -1.828, 1.84, 0.034, 0.377, walnut, 'wood')
  for (let x = 0; x <= 6; x++) {
    b(-1.866 + x * 0.3, 1.376, -1.828, 0.026, 0.77, 0.38, oak, 'wood')
    if (x === 6) continue
    for (let j = 0; j < 3; j++) {
      const h = 0.018 + (0.5 + 0.5 * cos(j * 3 + x * 1.5)) * 0.173
      b(
        -1.712 + x * 0.3,
        1.033 + j * 0.238 + h / 2,
        -1.782,
        0.225,
        h,
        0.269,
        j === 1 ? 0xbc7961 : cream,
        'paper',
      )
      b(-1.712 + x * 0.3, 1.036 + j * 0.238 + h / 2, -1.78, 0.051, h + 0.005, 0.28, 0xab422b, 'paper')
    }
  }
  b(0.517, 0.932, -1.113, 2.641, 0.142, 1.672, oak, 'wood')
  pendant(nest(0.486, 2.314, -0.881), 0.261)
  files(nest(0.484, 1.006, -0.771, 0.071), 0.528, 0.285, 4)
  mug(nest(1.546, 1.009, -0.142, -0.31))
  sign('一九九七年\n七 月\n十 五', 1.22, 1.76, -2.46, 0.58, 0.697, '#961d19', '#c5b996', 0.031)
  sign('内部票价\n全票 叁角\n半票 壹角伍分', -1.722, 1.566, 0.052, 0.499, 0.613, '#78251f', '#cab181', 0.041)
  for (const s of sides)
    wire(
      [
        [-1.722 + s * 0.205, 1.823, 0.05],
        [-1.668 + s * 0.189, 1.959, 0.042],
        [-1.637 + s * 0.167, 2.08, 0.018],
      ],
      0.005,
      iron,
    )
  tin(kit, nest(0.93, 1.008, -0.021))
  handPunch(nest(1.441, 1.008, 0.208, 0.357))
  for (let i = 0; i < 3; i++)
    flatPrint(
      kit,
      nest(0.34 + i * 0.055, 1.011 + 0.002 * i, 0.222 - 0.032 * i, -0.271 + i * 0.375),
      '副券',
      0.245,
      0.09,
    )
}

function checkpoint(g) {
  const { b, r, sign, nest, wire } = g
  const gate = nest(1.67, 0, -5.21)
  gate.b(0, 1.88, -0.157, 3.284, 3.76, 0.111, 0x322222, 'wood')
  door(gate, false, true)
  for (const s of sides) {
    gate.b(1.5 * s, 1.701, 0.044, 0.326, 3.392, 0.371, walnut, 'wood')
    for (const j of [-1, 0, 1]) gate.b(1.5 * s + j * 0.074, 1.61, 0.242, 0.018, 2.865, 0.029, brass, 'polish')
    pleats(gate.nest(s * 1.214, 0.036, 0.18), 0.449, 2.778, 0.067, red, 5)
    gate.b(1.5 * s, 0.167, 0.069, 0.419, 0.334, 0.396, 0x463a31, 'steel')
    gate.b(1.5 * s, 2.424, 0.233, 0.184, 0.616, 0.137, 0xff6841, 'light')
    for (const t of sides) gate.b(1.5 * s, 2.424 + 0.295 * t, 0.253, 0.255, 0.069, 0.147, gilt, 'polish')
  }
  gate.b(0, 3.007, 0.045, 3.397, 0.748, 0.442, 0x7f2019, 'wood')
  border(gate, 0, 3.007, 0.288, 3.289, 0.632, 0.029, gilt)
  gate.sign('检 票 口', 0, 3.005, 0.302, 1.922, 0.511, '#ffe1ae', 'transparent')
  for (const s of sides) emblem(gate.nest(s * 1.23, 3.017, 0.326), 0.135)
  gate.b(0, 2.605, 0.137, 2.95, 0.046, 0.177, 0xff7949, 'light')
  for (const x of lanes) {
    for (let j = 0; j < 3; j++) {
      const z = -4.53 + j * 1.068
      g.turn(
        x,
        0,
        z,
        [
          [0.151, 0.005],
          [0.143, 0.041],
          [0.051, 0.075],
          [0.038, 0.19],
          [0.029, 0.763],
          [0.051, 0.872],
          [0.03, 0.889],
          [0.065, 0.936],
          [0.048, 0.99],
          [0, 1.012],
        ],
        brass,
        'polish',
        0.49,
        10,
      )
      if (!j) continue
      wire(
        [
          [x, 0.87, z - 1.066],
          [x, 0.712, z - 0.826],
          [x, 0.635, z - 0.52],
          [x, 0.732, z - 0.244],
          [x, 0.87, z],
        ],
        0.034,
        red,
        'linen',
      )
    }
  }
  b(0.62, 0.942, -2.39, 0.406, 0.067, 0.443, oak, 'wood')
  b(0.62, 0.797, -2.39, 0.338, 0.256, 0.362, sage, 'steel')
  b(0.62, 0.98, -2.374, 0.189, 0.008, 0.029, black)
  sign('副 券', 0.62, 0.83, -2.203, 0.267, 0.113, '#521918', '#d2b88c')
  sign('对号入座', 1.67, 1.732, -5.073, 1.063, 0.224, '#efe4ab', '#8a2719')
  gate.b(0, 2.395, 0.142, 0.601, 0.142, 0.044, black, 'steel')
  gate.part('gateLamp', () => gate.b(0, 2.395, 0.167, 0.58, 0.111, 0.018, 0xff5534, 'light'))
  // Light leaking through the missing pane.
  b(1.67, 1.275, -5.087, 0.013, 2.516, 0.009, 0xea5935, 'light')
  for (const s of sides) {
    r([1.67, 2.125, -5.048], [1.67 + s * 0.434, 1.84, -5.083], 0.008, brass, 'steel')
  }
}

function schedule(g) {
  const { b, sign, r } = g
  b(0, 1.564, 0.091, 3.48, 2.284, 0.181, walnut, 'wood')
  b(0, 1.588, 0.191, 3.343, 2.12, 0.058, 0x26493d, 'paint')
  border(g, 0, 1.568, 0.228, 3.409, 2.203, 0.036)
  b(0, 2.745, 0.159, 3.575, 0.115, 0.401, oak, 'wood')
  b(0, 2.454, 0.223, 3.185, 0.298, 0.021, wine, 'wood')
  sign('今 日 排 片', 0, 2.447, 0.244, 1.199, 0.245, '#ffe9b1', 'transparent')
  sign('1997年7月15日', -1.063, 2.456, 0.243, 0.822, 0.184, '#e3ce9d', 'transparent')
  sign('南 纺 工 人 礼 堂', 1.07, 2.447, 0.243, 0.864, 0.196, '#e3ce9d', 'transparent')
  for (const [i, title] of ['河岸人家', '渡口来信', '归雁'].entries()) {
    const x = (i - 1) * 1.052
    b(x, 1.427, 0.244, 1.029, 1.754, 0.041, brass, 'steel')
    b(x, 1.428, 0.267, 0.984, 1.706, 0.013, cream, 'paper')
    sign(title, x, 1.551, 0.278, 0.961, 1.408)
    sign(
      ['午场  13:00', '夜场  开映', '晚场  17:30'][i],
      x,
      0.709,
      0.281,
      0.963,
      0.22,
      i === 1 ? '#fff4c6' : '#493025',
      i === 1 ? '#971e17' : '#dfcfaa',
    )
    for (const s of sides) {
      r([x + s * 0.449, 2.226, 0.265], [x + s * 0.449, 2.226, 0.289], 0.012, iron, 'steel')
      r([x + s * 0.449, 0.635, 0.265], [x + s * 0.449, 0.635, 0.289], 0.012, iron, 'steel')
    }
  }
  sign('今夜不停电，等人齐了再散场', 0.638, 0.459, 0.289, 1.499, 0.19, '#8e281f', '#e3d5b8', 0.042)
  r([0.632, 0.517, 0.211], [0.632, 0.517, 0.304], 0.016, red, 'steel')
  for (const s of sides) r([1.316 * s, 2.663, 0.314], [0.014 * s, 2.663, 0.314], 0.023, 0xffdeb3, 'light')
}

function breaker(g) {
  const { b, soft, r, wire, sign, part } = g
  for (let i = 0; i < 4; i++) {
    const x = 0.098 * (i - 1.5)
    wire(
      [
        [x, 1.811, 0.071],
        [x, 2.578, 0.071],
        [x, 3.87, 0.071],
        [x + 0.143, 4.15, 0.071],
        [x + 0.769, 4.31, 0.071],
        [2.88, 4.341 - i * 0.054, 0.071],
      ],
      0.021,
      iron,
      'steel',
    )
    b(x, 2.117, 0.068, 0.071, 0.166, 0.074, nickel, 'steel')
  }
  b(0, 1.448, 0.082, 1.142, 1.421, 0.163, walnut, 'wood')
  soft(0, 1.454, 0.236, 0.965, 1.241, 0.205, 0.025, 0x567b73, 'steel')
  b(0, 1.439, 0.345, 0.882, 1.127, 0.03, 0x313d37, 'steel')
  border(g, 0, 1.446, 0.372, 0.929, 1.185, 0.032, nickel, 'steel')
  sign('礼堂总闸', 0, 1.921, 0.365, 0.47, 0.139, '#ffdeb1', '#8f201c')
  for (const s of sides) {
    r([s * 0.343, 1.926, 0.347], [s * 0.343, 1.926, 0.384], 0.048, iron, 'steel')
    part('pilot' + s, () => r([s * 0.343, 1.926, 0.38], [s * 0.343, 1.926, 0.399], 0.033, 0xff4b2d, 'light'))
    b(0.312 * s, 1.52, 0.374, 0.137, 0.456, 0.029, 0x9b967b, 'steel')
    for (let j = 0; j < 5; j++) b(0.312 * s, 1.582 + j * 0.026, 0.396, 0.117, 0.011, 0.024, iron, 'steel')
    for (const y of [1.351, 1.503]) r([s * 0.312, y, 0.38], [s * 0.312, y, 0.408], 0.028, brass, 'polish')
    b(0.148 * s, 1.584, 0.391, 0.072, 0.405, 0.039, 0xc3b993, 'polish')
    r([0.147 * s, 1.49, 0.409], [0.147 * s, 1.49, 0.46], 0.044, bronze, 'steel')
    b(0.146 * s, 1.732, 0.435, 0.069, 0.083, 0.054, bronze, 'polish')
  }
  part(
    'knife',
    () => {
      for (const s of sides) b(0.147 * s, 1.408, 0.464, 0.041, 0.252, 0.024, brass, 'polish', [-0.24, 0, 0])
      r([-0.197, 1.288, 0.499], [0.197, 1.288, 0.499], 0.042, red, 'polish')
    },
    [0, 1.49, 0.444],
  )
  b(0, 1.144, 0.421, 0.595, 0.192, 0.116, black, 'steel')
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.131
    b(x, 1.142, 0.484, 0.112, 0.151, 0.027, nickel, 'steel')
    for (const s of sides)
      r([x - 0.046, 1.144 + s * 0.068, 0.496], [x + 0.046, 1.144 + s * 0.068, 0.496], 0.007, bronze, 'steel')
  }
  sign('配电闸码', 0, 1.142, 0.506, 0.524, 0.12, '#352b1c', 'transparent')
  sign('夜 场 供 电', 0, 0.951, 0.371, 0.515, 0.109, '#241c15', '#c3b08c')
  sign('当\n心\n触\n电', 0.783, 1.487, 0.068, 0.24, 0.773, '#8f2717', '#b8aa73', -0.037)
  b(0, 0.603, 0.109, 0.705, 0.226, 0.182, iron, 'steel')
  for (let i = 0; i < 8; i++) b(0, 0.541 + i * 0.021, 0.205, 0.502, 0.009, 0.019, black)
}

function bench(g) {
  const { b, r } = g
  for (let i = -3; i <= 3; i++) {
    b(0, 0.443, 0.043 + i * 0.074, 3.425, 0.046, 0.068, oak, 'wood')
    b(0, 0.771 + i * 0.082, -0.264 - i * 0.013, 3.44, 0.071, 0.038, 0x92502d, 'wood', [-0.16, 0, 0])
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.495
    b(x, 0.397, 0.032, 0.084, 0.092, 0.629, iron, 'steel')
    r([x, 0.07, -0.209], [x, 1.078, -0.347], 0.04, iron, 'steel')
    r([x, 0.031, 0.28], [x, 0.44, 0.229], 0.041, iron, 'steel')
    b(x, 0.041, 0.036, 0.109, 0.081, 0.606, iron, 'steel')
    if (i !== 1) {
      r([x, 0.391, 0.208], [x, 0.626, 0.208], 0.028, iron, 'steel')
      b(x, 0.652, 0.017, 0.103, 0.057, 0.505, walnut, 'wood')
    }
  }
}

function umbrellas(g) {
  const { b, wire, r } = g
  b(0, 0.133, 0, 0.945, 0.233, 0.754, 0x55534a, 'steel')
  for (const s of sides) {
    b(0, 0.514, s * 0.351, 0.954, 0.13, 0.039, forest, 'steel')
    b(s * 0.455, 0.514, 0, 0.039, 0.126, 0.701, forest, 'steel')
    for (const t of sides) b(s * 0.453, 0.311, t * 0.347, 0.043, 0.574, 0.043, iron, 'steel')
  }
  g.sign('雨 具 寄 存', 0, 0.511, 0.375, 0.632, 0.12, '#f0daaa', 'transparent')
  for (let i = 0; i < 6; i++) {
    const x = ((i % 3) - 1) * 0.267,
      z = (i < 3 ? 1 : -1) * 0.152,
      h = 0.803 + 0.14 * cos(i)
    const p = (u, v) => {
      const a = 2 * PI * u,
        rad = (0.014 + 0.073 * v) * (0.854 + 0.197 * cos(7 * a + v * 4))
      return [
        x + rad * sin(a) + 0.074 * v * sin(i * 3),
        0.244 + v * (h - 0.244) + 0.038 * v * cos(a * 7 + v * 4),
        z + rad * cos(a),
      ]
    }
    g.a(sheet(28, 4, p), [0, 0, 0], [0x194345, 0x73150d, 0x543353, 0x264563, 0x673526, 0x323735][i], 'linen')
    const x1 = x + 0.074 * sin(i * 3)
    r([x, 0.226, z], [x1, h + 0.174, z], 0.01, nickel, 'steel')
    wire(
      [
        [x1, h + 0.143, z],
        [x1, h + 0.216, z],
        [x1 + 0.063, h + 0.237, z],
        [x1 + 0.101, h + 0.204, z],
        [x1 + 0.099, h + 0.167, z],
      ],
      0.015,
      i % 2 ? walnut : black,
      'polish',
    )
  }
}

function intake(kit, g) {
  const { b, r, wire, sign, nest } = g
  table(g, 2.01, 0.87, 0.843)
  b(0, 0.576, 0.341, 1.496, 0.448, 0.022, 0x8d1c17, 'linen')
  sign('临 时 登 记 处', 0, 0.58, 0.358, 1.378, 0.313, '#ffe0aa', 'transparent')
  files(nest(0.543, 0.87, -0.153, -0.057), 0.451, 0.304, 3)
  flatPrint(kit, nest(0.547, 1.004, -0.159, -0.052), '安置人员登记册', 0.426, 0.268, '#642118', '#b59056')
  mug(nest(0.831, 0.869, 0.118, -0.09))
  const bottle = nest(-0.816, 0.87, -0.216)
  bottle.turn(
    0,
    0,
    0,
    [
      [0.091, 0.002],
      [0.093, 0.024],
      [0.084, 0.044],
      [0.084, 0.316],
      [0.074, 0.329],
      [0.051, 0.345],
      [0.048, 0.367],
    ],
    0xb94a28,
    'polish',
    0.4,
  )
  bottle.r([0, 0.356, 0], [0, 0.397, 0], 0.061, cream, 'steel')
  bottle.wire(
    [
      [0.067, 0.312, 0],
      [0.134, 0.271, 0],
      [0.133, 0.135, 0],
      [0.073, 0.096, 0],
    ],
    0.014,
    cream,
    'paint',
  )
  for (const y of [0.042, 0.296]) bottle.ring(0, y, 0, 0.085, 0.006, gilt, 'polish', true, 14)
  // A cloth-bound ledger left open, stamped and half-filled.
  b(0, 0.879, 0.164, 0.464, 0.019, 0.316, walnut, 'wood', [0, -0.178, 0])
  flatPrint(kit, nest(0, 0.89, 0.164, -0.178), '登记簿内页', 0.443, 0.298)
  r([0.069, 0.901, 0.211], [0.29, 0.904, 0.039], 0.007, iron, 'polish')
  wire(
    [
      [-0.311, 0.773, 0.368],
      [-0.352, 0.884, 0.448],
      [-0.464, 0.896, 0.456],
      [-0.541, 0.805, 0.409],
    ],
    0.009,
    black,
  )
}

export function furnish(kit) {
  const g = shell(kit, layout, ceiling, true)
  gallery(kit, g)
  street(g)
  g.part('arrival', () => lastArrival(g.nest(-2.316, 0, 6.438, PI - 0.189)))
  hangers(g.nest(4.379, 0, -5.48))
  ticketOffice(kit, g.nest(-2.85, 0, -2.97))
  checkpoint(g)
  schedule(g.nest(5.48, 0, -2.72, -PI / 2))
  breaker(g.nest(5.49, 0, 0.85, -PI / 2))
  bench(g.nest(-5.013, 0, -0.19, PI / 2))
  flatPrint(kit, g.nest(-5.047, 0.471, 0.827, 1.265), '南 纺 厂 报', 0.427, 0.342, '#6f2417', '#b8a47b')
  umbrellas(g.nest(-4.911, 0, 3.453, PI / 2))
  intake(kit, g.nest(-2.09, 0, 0.25))
  cloakroom(g.nest(4.966, 0, 3.85, -PI / 2), 1.632, 0.861, '寄 存 柜')
  const side = g.nest(2.97, 0, 4.48, PI)
  table(side, 1.66, 0.91, 0.918)
  files(side.nest(-0.524, 0.91, -0.15, 0.089), 0.412, 0.33, 5)
  mug(side.nest(0.575, 0.91, -0.093))
  for (let i = 0; i < 32; i++) {
    const x = 0.206 + 0.069 * i + 0.383 * sin(5 * i),
      z = 2.29 - 0.184 * i + 0.351 * cos(5 * i)
    if (x > 0.462 && z < -2.21) continue
    flatPrint(kit, g.nest(x, 0.007 + i * 0.00013, z, i * 3.59), '副券', 0.166, 0.069)
  }
}

// The figure outside is only a silhouette against the windows opposite.
// Its coat has volume even in the sliver visible past the entrance mullion.
function lastArrival(g) {
  const { r, b, wire, e, a } = g
  const coat = 0x111e22
  const rows = [
    [0.439, 0.267, 0.185],
    [0.614, 0.254, 0.181],
    [0.979, 0.209, 0.156],
    [1.224, 0.216, 0.164],
    [1.412, 0.268, 0.147],
    [1.496, 0.161, 0.121],
    [1.522, 0.106, 0.087],
  ]
  a(
    sheet(36, rows.length - 1, (u, v) => {
      const [h, w, d] = rows[Math.round(v * (rows.length - 1))]
      const angle = u * 2 * PI,
        fold = 0.017 * cos(8 * angle + 2 * v)
      return [(w + fold) * sin(angle), h + 0.012 * cos(3 * angle), (d + fold) * cos(angle)]
    }),
    [0, 0, 0],
    coat,
    'linen',
  )
  for (const s of sides) {
    const x = 0.122 * s
    r([x, 0.071, 0.034], [x, 0.564, 0], 0.071, black, 'linen', 0.089)
    b(x, 0.082, 0.063, 0.118, 0.099, 0.271, 0x171918, 'steel')
    b(x, 0.022, 0.116, 0.122, 0.042, 0.188, 0x131313)
    b(x + (s < 0 ? 0.02 : 0), 0.022, -0.038, s < 0 ? 0.079 : 0.122, 0.042, 0.073, black)
    const elbow = [0.293 * s, 1.131, s < 0 ? 0.119 : -0.016]
    const wrist = s < 0 ? [-0.101, 1.239, 0.286] : [0.289, 0.814, 0.05]
    r([0.205 * s, 1.408, 0], elbow, 0.09, coat, 'linen', 0.073)
    r(elbow, wrist, 0.077, coat, 'linen', 0.067)
    e(...wrist, 0.047, 0.068, 0.051, 0x584738, 'paint')
  }
  e(0, 1.623, 0, 0.118, 0.154, 0.143, 0x171f21, 'paint')
  // Eight ribs support the wet canopy. Its scalloped rim sits low over his eyes.
  const canopy = (u, v) => {
    const t = u * PI * 2,
      r = 0.686 * v
    return [-0.093 + r * sin(t), 1.986 - 0.272 * v * v - 0.038 * (1 + cos(8 * t)) * v, 0.262 + r * cos(t)]
  }
  a(sheet(48, 7, canopy), [0, 0, 0], 0x13171e, 'linen')
  for (let j = 0; j < 8; j++)
    wire(
      [canopy(j / 8, 0.006), canopy(j / 8, 0.391), canopy(j / 8, 0.743), canopy(j / 8, 1)],
      0.006,
      0x484d53,
      'steel',
    )
  r([-0.093, 1.077, 0.259], [-0.093, 2.044, 0.259], 0.014, nickel, 'steel')
  wire(
    [
      [-0.093, 1.088, 0.259],
      [-0.107, 0.996, 0.264],
      [-0.176, 0.981, 0.237],
      [-0.215, 1.022, 0.216],
    ],
    0.013,
    black,
    'polish',
  )
}

function hangers(g) {
  const { b, r, wire, sign } = g
  b(0, 1.911, 0.069, 1.593, 0.244, 0.084, walnut, 'wood')
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.517
    wire(
      [
        [x, 1.959, 0.099],
        [x, 1.894, 0.187],
        [x, 1.925, 0.273],
        [x, 2.047, 0.286],
      ],
      0.016,
      brass,
      'polish',
    )
    r([x, 1.894, 0.103], [x, 1.894, 0.164], 0.034, brass, 'steel')
    if (i === 1) continue
    b(x, 1.517, 0.176, 0.306, 0.741, 0.087, i ? 0x434b49 : 0x664b3c, 'linen', [0, 0, -0.038])
    for (const side of sides)
      r([x + 0.07 * side, 1.843, 0.177], [x + 0.192 * side, 1.267, 0.239], 0.043, 0x463e32, 'linen', 0.073)
    wire(
      [
        [x - 0.064, 1.879, 0.239],
        [x, 1.797, 0.258],
        [x + 0.061, 1.879, 0.229],
      ],
      0.021,
      0x856747,
      'linen',
    )
    for (let j = 0; j < 4; j++)
      r([x, 1.398 + j * 0.082, 0.208], [x, 1.398 + j * 0.082, 0.241], 0.01, brass, 'steel')
  }
  sign('引 座 员', 0.534, 2.179, 0.062, 0.479, 0.147, '#f2d9ae', '#29503f')
  wire(
    [
      [0.507, 1.995, 0.272],
      [0.528, 1.915, 0.252],
      [0.583, 1.817, 0.267],
      [0.541, 1.618, 0.269],
    ],
    0.006,
    0x335d88,
    'linen',
  )
}

function handPunch(g) {
  const { b, r, wire } = g
  r([0, 0.004, 0], [0, 0.051, 0], 0.026, brass, 'polish')
  for (const s of sides) {
    wire(
      [
        [0.066, 0.026, 0.011 * s],
        [0.021, 0.027, 0.016 * s],
        [-0.043, 0.023, 0.026 * s],
        [-0.171, 0.016, 0.031 * s],
      ],
      0.008,
      nickel,
      'steel',
    )
    wire(
      [
        [-0.059, 0.023, 0.026 * s],
        [-0.116, 0.014, 0.021 * s],
        [-0.181, 0.018, 0.032 * s],
      ],
      0.011,
      walnut,
      'wood',
    )
    b(0.071, 0.024, 0.016 * s, 0.029, 0.026, 0.019, iron, 'steel')
  }
}
