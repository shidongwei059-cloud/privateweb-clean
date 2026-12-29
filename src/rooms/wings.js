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
  cloakroom,
  table,
  flatPrint,
  mug,
  pendant,
  pleats,
} from './playhouse-kit.js'

const { PI } = Math
export const layout = {
  bounds: [-5.5, -5.5, 5.5, 5],
  spawn: [0, 3.53, 0.12, -0.058],
  blocks: [
    [-1.9, -4.96, 5.73, 1.08, 2.24],
    [-3.65, -4.09, 0.66, 0.66, 0.76],
    [-4.75, -4.609, 1.5, 1.782, 2.38],
    [0, 4.875, 2.12, 0.25, 2.62],
    [4.82, -2.58, 1.36, 5.84, 4.72],
    [4.99, 1.93, 1.02, 2.82, 4.72],
    [2.96, 4.51, 2.53, 0.98, 0.94],
    [-4.33, 4.5, 2.04, 1, 2.36],
    [-5, 2.19, 1, 1.85, 0.94],
    [-5.34, -0.44, 0.32, 1.67, 2.31],
    [-4.96, -2.75, 1.08, 1.94, 2.24],
    [-2.03, -0.29, 1.96, 0.89, 2.15],
    [1.62, -1.482, 1.89, 1.304, 0.91],
    [2.57, -4.9, 2.32, 1.2, 1.69],
    [2.2, 1.64, 0.69, 0.69, 1.85],
  ],
  spots: {
    exit: [0, 1.29, 4.84, PI],
    mirror: [-1.9, 1.59, -5.03, 0],
    trunk: [1.62, 0.74, -0.97, 0],
    rope: [4.55, 1.37, 1.89, -PI / 2],
    list: [-5.17, 1.51, -0.44, PI / 2],
    hide: [-4.33, 1.32, 3.98, PI],
    loot1: [-4.76, 0.91, 2.19, PI / 2],
    loot2: [2.67, 0.91, 4.27, PI],
  },
  lights: [
    [-1.9, 1.79, -4.33, 0xffb661, 1.93, 5.15],
    [3.84, 2.43, -2.75, 0xff4023, 1.89, 5.4],
    [1.08, 2.74, -1.32, 0xadceff, 2.16, 6.26],
    [4.09, 2.12, 2.09, 0xff9a3f, 1.73, 4.2],
    [-4.32, 2.03, -0.49, 0x88deff, 1.47, 4.81],
    [-1.55, 2.48, 3.91, 0xff6443, 1.64, 4.56],
  ],
}

export const makeupGlass = { x: -1.9, y: 1.692, z: -5.172, w: 1.45, h: 1.14 }
const { sin, cos } = Math
const ceiling = 4.72
const peach = 0xd9b294,
  porcelain = 0xe3d5b9,
  cochineal = 0xbd1912,
  velvet = 0x7d1412,
  ebony = 0x2d1817
const globe = new T.SphereGeometry(1, 9, 6)

function fixtures(g) {
  const { b, nest, r, wire } = g
  for (const z of [-4.147, -1.572, 1.45, 4.306]) {
    b(0, 4.463, z, 11, 0.329, 0.328, walnut, 'wood')
    b(0, 4.288, z, 11, 0.051, 0.382, iron, 'steel')
    r([-5.5, 3.829, z], [5.5, 3.829, z], 0.042, iron, 'steel')
    for (let j = -2; j <= 2; j++) r([j * 2.269, 3.829, z], [j * 2.269, 4.291, z], 0.024, black, 'steel')
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 1.336
    b(x, 4.603, -0.25, 0.166, 0.227, 10.487, oak, 'wood')
    wire(
      [
        [x, 3.878, -4.147],
        [x - 0.174, 3.546, -2.295],
        [x - 0.102, 3.85, -1.572],
        [x + 0.013, 3.29 + 0.403 * cos(i * 3), 0.273],
        [x + 0.09, 3.851, 1.454],
        [x + 0.12, 3.493, 3.418],
        [x, 3.856, 4.31],
      ],
      0.014,
      black,
    )
  }
  for (const [x, z, h, c] of [
    [1.072, -1.312, 3.082, 0xc3e5ff],
    [-1.646, 3.472, 2.819, 0xff8c4a],
  ])
    pendant(nest(x, h, z), 4.602 - h, c)
  for (const s of sides) {
    r([4.598 + s * 0.179, 4.098, -5.458], [4.598 + s * 0.179, 4.098, 4.996], 0.047, iron, 'steel')
    for (const z of [-4.692, -1.009, 2.579])
      r([4.598 + s * 0.179, 4.112, z], [4.598 + s * 0.179, ceiling, z], 0.021, iron, 'steel')
  }
  // Boards replaced after the old high water mark.
  for (let j = 0; j < 29; j++) {
    const x = (j - 14) * 0.379
    b(x, 0.001, -0.25, 0.009, 0.001, 10.45, 0x302920, 'paint')
    for (let i = 0; i < 3; i++) {
      const z = -4.495 + i * 3.927 + sin(j * 5) * 0.867
      b(x - 0.189, 0.001, z, 0.369, 0.001, 0.01, 0x302920, 'paint')
    }
  }
}

export function vanityLamps(visit) {
  for (const s of sides) {
    for (let i = -3; i <= 3; i++) visit(s * 0.819, i * 0.212, i + 3 + (s === 1 ? 7 : 0))
    for (let i = -2; i <= 2; i++) visit(0.261 * i, 0.662 * s, i + 16 + (s === 1 ? 5 : 0))
  }
}

export const litBulb = (i) => i !== 2 && i !== 11 && i !== 16
function bulbs(g, live) {
  const { r, a } = g
  const lamp = (x, y, i) => {
    r([x, y, 0.029], [x, y, 0.093], 0.048, bronze, 'steel', 0.034, 0.47, 8)
    const hot = live && litBulb(i)
    a(
      globe,
      [x, y, 0.118],
      hot ? 0xffd392 : 0x786751,
      hot ? 'light' : 'polish',
      0.39,
      [0, 0, 0],
      [0.055, 0.055, 0.063],
    )
  }
  const bronze = 0x735133
  vanityLamps(lamp)
}

function facePaint(g, rows) {
  const { r } = g
  for (let j = 0; j < rows; j++) {
    const c = [cochineal, cream, black, 0xbc8267, iron][j % 5]
    const x = j * 0.099,
      z = 0.031 * cos(j * 6)
    r([x, 0, z], [x, 0.068, z], 0.044, 0xb59972, 'polish', 0.043, 0.48, 12)
    r([x, 0.056, z], [x, 0.077, z], 0.046, c, 'polish', 0.044, 0.39, 12)
    r([x, 0.076, z], [x, 0.079, z], 0.033, brass, 'polish')
  }
}

function brushes(g) {
  const { r } = g
  r([0, 0, 0], [0, 0.126, 0], 0.061, 0x712c17, 'wood', 0.065)
  r([0, 0.112, 0], [0, 0.132, 0], 0.066, brass, 'steel')
  for (let j = 0; j < 7; j++) {
    const x = 0.103 * cos(j * 3),
      z = 0.089 * sin(j * 3),
      y = 0.191 + j * 0.009
    r([0, 0.041, 0], [x, y, z], 0.005, black, 'polish', 0.008, 0.25, 6)
    r([x, y, z], [x * 1.115, y + 0.029, z * 1.125], 0.009, nickel, 'steel', 0.011, 0.24, 6)
    r(
      [x * 1.115, y + 0.029, z * 1.125],
      [x * 1.223, y + 0.068, z * 1.254],
      0.012,
      j % 3 === 1 ? red : peach,
      'linen',
      0.004,
      0.41,
      6,
    )
  }
}

function powder(g) {
  const { r, b, wire } = g
  r([0, 0, 0], [0, 0.058, 0], 0.089, red, 'polish', 0.091, 0.46, 16)
  r([0, 0.055, 0], [0, 0.062, 0], 0.084, brass, 'polish', 0.084, 0.48, 16)
  r([0, 0.062, 0], [0, 0.065, 0], 0.078, porcelain, 'paint', 0.077, 0.37, 16)
  r([0, 0.121, -0.107], [0, 0.121, -0.079], 0.089, brass, 'polish', 0.087, 0.63, 18)
  r([0, 0.121, -0.083], [0, 0.121, -0.071], 0.076, 0x839497, 'glass', 0.074, 0.63, 18)
  b(0.101, 0.008, 0.092, 0.188, 0.012, 0.174, porcelain, 'linen', [0, 0.191, 0])
  wire(
    [
      [0.071, 0.016, 0.086],
      [0.079, 0.028, 0.099],
      [0.11, 0.041, 0.111],
      [0.15, 0.015, 0.128],
    ],
    0.008,
    red,
    'linen',
  )
}

function vanity(g, primary) {
  const { b, r, wire, sign, nest } = g
  table(g, 1.882, 0.91, 0.936, oak)
  b(0, 1.692, -0.363, 1.814, 1.533, 0.162, walnut, 'wood')
  b(0, 1.692, -0.277, 1.759, 1.491, 0.024, ebony, 'wood')
  b(0, 1.692, -0.251, 1.461, 1.162, 0.031, 0x889594, 'glass')
  border(g, 0, 1.692, -0.227, 1.504, 1.203, 0.026, brass, 'polish')
  border(g, 0, 1.692, -0.241, 1.806, 1.521, 0.015, brass, 'steel')
  bulbs(nest(0, 1.692, -0.287), primary)
  if (!primary) {
    const lines = [
      [-0.724, 0.344],
      [-0.496, 0.571],
      [0.114, 0.568],
      [0.722, 0.173],
      [0.723, -0.212],
      [0.298, -0.572],
      [-0.293, -0.572],
      [-0.731, -0.318],
    ]
    for (const [x, y] of lines) {
      const pt = (a, c) => [a, 1.692 + c, -0.228]
      wire(
        [
          pt(0.142, -0.109),
          pt(x * 0.42 + 0.121, y * 0.42 - 0.094),
          pt(x * 0.774 + 0.036, y * 0.779 - 0.036),
          pt(x, y),
        ],
        0.003,
        0x7a806e,
        'steel',
      )
    }
    facePaint(nest(-0.682, 0.913, -0.073), 5)
    brushes(nest(0.591, 0.914, -0.093))
    powder(nest(0.328, 0.915, 0.207))
    return
  }
  // Finely drawn red cosmetics lead the eye to the misted mirror.
  facePaint(nest(-0.724, 0.913, -0.096), 4)
  brushes(nest(0.623, 0.914, -0.062))
  powder(nest(-0.399, 0.911, 0.163))
  b(0.321, 0.918, 0.169, 0.412, 0.016, 0.229, cream, 'linen', [0, 0.234, 0])
  r([0.069, 0.912, 0.115], [0.069, 1.001, 0.115], 0.023, black, 'polish')
  r([0.069, 0.998, 0.115], [0.069, 1.049, 0.115], 0.022, brass, 'polish')
  r([0.069, 1.048, 0.115], [0.069, 1.094, 0.115], 0.017, cochineal, 'polish', 0.015)
  r([0.167, 0.949, 0.244], [0.266, 0.949, 0.244], 0.021, cochineal, 'polish')
  for (let j = 0; j < 5; j++) {
    const x = 0.412 - 0.032 * j
    b(
      x,
      0.927,
      0.078 + 0.031 * j,
      0.154 + 0.019 * cos(j * 2),
      0.002,
      0.008 + 0.005 * sin(j),
      0xa82e21,
      'linen',
      [0, 0.271 + j * 0.036, 0],
    )
  }
  sign('化 妆 台', 0, 2.602, -0.281, 0.862, 0.191, '#efe5c7', '#761c13')
  b(0, 2.61, -0.327, 0.932, 0.222, 0.078, walnut, 'wood')
  for (const x of [-0.091, 0.091]) r([x, 2.372, -0.351], [x, 2.622, -0.351], 0.011, brass, 'steel')
}

// A shaped tube of cloth. Section radii, lean and the gathering at each seam
// are independent so the silk hangs from shoulders instead of a flat plane.
function sewn(g, rows, color, finish = 'linen', n = 24) {
  const form = sheet(n, rows.length - 1, (u, v) => {
    const [y, w, d, dx = 0, dz = 0, fold = 0] = rows[Math.round((rows.length - 1) * v)]
    const t = u * PI * 2
    const rib = (0.63 * cos(t * 6 - v * 0.711) + 0.37 * sin(t * 3 + 4 * v)) * fold
    return [dx + sin(t) * (w + rib), y + rib * 0.327, dz + cos(t) * (d + rib)]
  })
  g.a(form, [0, 0, 0], color, finish)
}

// Local origin is the hook. A wide opera robe and two narrow faded coats.
function costume(g, color, embroidered) {
  const { r, b, wire } = g
  const length = embroidered ? 1.539 : 1.287
  const silk = embroidered ? 'silk' : 'linen'
  wire(
    [
      [0, -0.093, 0],
      [0, -0.015, 0],
      [0.025, 0.018, 0],
      [0.005, 0.054, 0],
      [-0.034, 0.053, 0],
      [-0.047, 0.013, 0],
    ],
    0.006,
    nickel,
    'polish',
  )
  for (const s of sides) r([0, -0.075, 0], [s * 0.217, -0.161, 0], 0.017, oak, 'wood')
  sewn(
    g,
    [
      [-length, 0.229, 0.152, 0.018, 0.01, 0.051],
      [-length + 0.103, 0.213, 0.149, 0.017, 0.009, 0.046],
      [-0.843, 0.179, 0.119, 0.025, 0, 0.043],
      [-0.652, 0.152, 0.097, 0, 0, 0.022],
      [-0.522, 0.135, 0.105, 0, 0, 0.021],
      [-0.352, 0.183, 0.119, 0, 0, 0.017],
      [-0.201, 0.222, 0.101, 0, 0, 0.021],
      [-0.157, 0.218, 0.083],
      [-0.096, 0.073, 0.056],
    ],
    color,
    silk,
  )
  sewn(
    g,
    [
      [-0.148, 0.101, 0.073],
      [-0.089, 0.078, 0.063],
      [-0.068, 0.082, 0.063],
    ],
    embroidered ? wine : walnut,
    'linen',
    16,
  )
  for (const s of sides) {
    sewn(
      g,
      [
        [-0.898, 0.104, 0.106, s * 0.269, 0.077, 0.029],
        [-0.718, 0.103, 0.094, s * 0.242, 0.039, 0.024],
        [-0.401, 0.086, 0.099, s * 0.228, 0.012, 0.018],
        [-0.196, 0.063, 0.082, s * 0.196, 0, 0.007],
        [-0.137, 0.019, 0.059, s * 0.173],
      ],
      color,
      silk,
      18,
    )
    sewn(
      g,
      [
        [-0.906, 0.108, 0.107, s * 0.269, 0.077, 0.022],
        [-0.879, 0.109, 0.108, s * 0.271, 0.078, 0.028],
        [-0.825, 0.102, 0.102, s * 0.263, 0.073, 0.026],
      ],
      embroidered ? gilt : iron,
      'linen',
      18,
    )
    if (embroidered) {
      sewn(
        g,
        [
          [-1.141, 0.063, 0.083, s * 0.263, 0.114, 0.028],
          [-1.024, 0.067, 0.07, s * 0.254, 0.119, 0.031],
          [-0.89, 0.067, 0.071, s * 0.27, 0.073, 0.026],
        ],
        porcelain,
        'linen',
        18,
      )
      wire(
        [
          [s * 0.049, -0.096, 0.051],
          [s * 0.029, -0.129, 0.09],
          [-s * 0.015, -0.214, 0.123],
          [-s * 0.083, -0.309, 0.102],
          [-s * 0.134, -0.459, 0.056],
        ],
        0.009,
        brass,
        'linen',
      )
    }
  }
  if (!embroidered) return
  sewn(
    g,
    [
      [-0.661, 0.166, 0.119, 0, 0, 0.019],
      [-0.616, 0.163, 0.118, 0, 0, 0.016],
      [-0.546, 0.161, 0.119, 0, 0, 0.019],
    ],
    wine,
    'linen',
  )
  for (const s of sides) {
    wire(
      [
        [0.018 * s, -0.592, 0.124],
        [0.083 * s, -0.708, 0.116],
        [0.109 * s, -0.974, 0.141],
        [0.141 * s, -1.254, 0.122],
        [0.128 * s, -1.485, 0.177],
      ],
      0.019,
      gilt,
      'linen',
    )
    r([0.128 * s, -1.443, 0.178], [0.127 * s, -1.568, 0.179], 0.016, brass, 'linen', 0.034)
  }
  for (let i = 0; i < 4; i++) b(0.069, -0.341 - i * 0.056, 0.126, 0.079, 0.009, 0.018, gilt, 'linen')
}

function rack(g) {
  const { r, b, nest } = g
  for (const s of sides) {
    b(s * 0.881, 0.081, 0, 0.124, 0.151, 0.774, walnut, 'wood')
    r([s * 0.88, 0.149, 0], [s * 0.88, 2.101, 0], 0.037, oak, 'wood')
    for (const t of sides) r([s * 0.88, 0.128, 0.291 * t], [s * 0.88, 0.376, 0], 0.021, brass, 'steel')
    b(s * 0.881, 2.031, 0, 0.096, 0.096, 0.096, brass, 'polish')
  }
  r([-0.978, 2.026, 0], [0.978, 2.026, 0], 0.024, nickel, 'steel')
  r([-0.919, 0.208, 0], [0.919, 0.208, 0], 0.023, oak, 'wood')
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.571
    costume(nest(x, 2.019, i ? 0.047 : -0.053, i ? 0.712 : -0.086), [0x426869, red, 0x8d775a][i + 1], i === 0)
  }
}

function mask(g, painted) {
  const { a, r, wire } = g
  const skin = painted ? porcelain : peach
  // Taper the lower jaw and push the cheekbones a little forward.
  const head = new T.SphereGeometry(1, 20, 17)
  const p = head.attributes.position
  for (let j = 0; j < p.count; j++) {
    const v = p.getY(j),
      x = p.getX(j)
    const z = p.getZ(j)
    const k = Math.max(0, -v)
    const nose = Math.max(0, 1 - Math.abs(x * 5.1)) * Math.exp(-13 * (v + 0.14) ** 2)
    p.setXYZ(j, x * 0.111 * (1 - k * 0.372), v * 0.148, z * 0.113 + 0.029 * nose * Math.max(0, z) + 0.018 * k)
  }
  head.computeVertexNormals()
  a(head, [0, 0, 0], skin, 'polish', 0.35)
  for (const s of sides) {
    a(
      globe,
      [0.044 * s, 0.009, 0.105],
      0x211710,
      'paint',
      0.14,
      [0, 0.28 * s, 0.117 * s],
      [0.026, 0.009, 0.009],
    )
    wire(
      [
        [0.014 * s, 0.027, 0.108],
        [0.042 * s, 0.043, 0.104],
        [0.063 * s, 0.044, 0.088],
        [0.091 * s, 0.052, 0.058],
      ],
      0.004,
      ebony,
      'paint',
    )
    if (painted) {
      wire(
        [
          [0.024 * s, 0.014, 0.11],
          [0.059 * s, 0.018, 0.102],
          [0.072 * s, 0.025, 0.089],
          [0.09 * s, 0.054, 0.054],
        ],
        0.006,
        cochineal,
        'paint',
      )
      r([0.086 * s, -0.047, 0.038], [0.081 * s, -0.096, 0.06], 0.006, brass, 'polish')
      r([0.081 * s, -0.092, 0.06], [0.081 * s, -0.123, 0.056], 0.012, red, 'polish', 0.009)
    }
  }
  a(globe, [0, -0.071, 0.111], painted ? cochineal : walnut, 'paint', 0.2, [0, 0, 0], [0.024, 0.008, 0.008])
  if (!painted) return
  a(globe, [0, 0.067, -0.037], 0x211714, 'paint', 0.31, [0, 0, 0], [0.119, 0.109, 0.129])
  for (const s of sides) {
    a(globe, [0.089 * s, 0.109, 0], black, 'paint', 0.38, [0, 0, 0], [0.051, 0.062, 0.066])
    for (let j = 0; j < 3; j++)
      a(
        globe,
        [0.061 * s + 0.021 * j * s, 0.092 + 0.017 * j, 0.081],
        j === 1 ? gilt : red,
        'polish',
        0.239,
        [0, 0, 0],
        [0.018, 0.021, 0.021],
      )
  }
}

function stand(g, dressed = false, watcher = false) {
  const { r, b, turn, nest } = g
  turn(
    0,
    0,
    0,
    [
      [0.238, 0],
      [0.239, 0.025],
      [0.151, 0.061],
      [0.053, 0.08],
      [0.023, 0.151],
      [0.021, 0.873],
      [0.071, 0.939],
    ],
    walnut,
    'wood',
    0.33,
    12,
  )
  r([0, 0.059, 0], [0, 0.177, 0], 0.046, brass, 'polish')
  sewn(
    g,
    [
      [0.764, 0.131, 0.107],
      [0.867, 0.165, 0.105],
      [0.992, 0.123, 0.098],
      [1.117, 0.123, 0.096],
      [1.27, 0.158, 0.129],
      [1.348, 0.179, 0.101],
      [1.42, 0.212, 0.085],
      [1.451, 0.066, 0.072],
    ],
    dressed ? cochineal : 0xb8a48b,
    dressed ? 'silk' : 'linen',
  )
  r([0, 1.405, 0], [0, 1.559, 0], 0.066, peach, 'paint', 0.053)
  r([0, 1.46, 0], [0, 1.477, 0], 0.067, brass, 'polish')
  g.part(watcher && 'observer', () => mask(nest(0, 1.643, 0, dressed ? 0.04 : -0.374), dressed), [0, 1.643, 0])
  for (const s of sides) {
    const elbow = [s * 0.231, 1.111, 0.061 * s],
      wrist = [s * 0.221, 0.853, 0.137]
    r([s * 0.179, 1.382, 0], elbow, 0.056, peach, 'wood', 0.036)
    r(elbow, wrist, 0.043, peach, 'wood', 0.028)
    r([s * 0.218, 1.117, 0.065 * s], elbow, 0.049, brass, 'polish')
    b(s * 0.216, 0.818, 0.133, 0.044, 0.066, 0.063, peach, 'wood')
    for (let j = 0; j < 4; j++)
      r(
        [s * 0.219, 0.799, 0.108 + j * 0.016],
        [s * 0.206, 0.738 + 0.012 * cos(j * 3), 0.119 + j * 0.013],
        0.008,
        peach,
        'wood',
        0.006,
        0.22,
        6,
      )
    r([s * 0.214, 0.823, 0.149], [s * 0.19, 0.785, 0.183], 0.011, peach, 'wood', 0.007)
    if (dressed)
      sewn(
        g,
        [
          [0.966, 0.084, 0.092, 0.235 * s, 0.107, 0.016],
          [1.116, 0.081, 0.093, 0.231 * s, 0.061 * s, 0.017],
          [1.394, 0.076, 0.087, 0.19 * s, 0, 0.012],
          [1.436, 0.039, 0.061, 0.179 * s],
        ],
        red,
        'silk',
        16,
      )
  }
  if (!dressed) {
    for (let i = 0; i < 6; i++) b(0, 0.864 + i * 0.094, 0.109, 0.009, 0.024, 0.006, iron)
  } else
    sewn(
      g,
      [
        [0.145, 0.251, 0.181, 0.021, 0, 0.052],
        [0.291, 0.247, 0.156, 0, 0, 0.047],
        [0.933, 0.197, 0.127, 0, 0, 0.021],
        [1.029, 0.148, 0.103],
      ],
      red,
      'silk',
    )
}

function stageLeft(kit, g) {
  const { b, r, sign, nest, wire, part } = g
  b(0, 2.126, -0.939, 5.67, 4.252, 0.16, 0x352921, 'wood')
  b(0, 0.157, -0.41, 5.561, 0.314, 0.953, walnut, 'wood')
  for (const s of sides) {
    pleats(nest(2.092 * s, 0.07, 0.019), 1.498, 4.149, 0.108, velvet, 8)
    part('drape' + s, () => pleats(nest(0.682 * s, 0.11, -0.173), 1.394, 4.056, 0.096, 0xa91c17, 8))
    part('binding' + s, () => {
      wire(
        [
          [0.021 * s, 4, -0.059],
          [0.023 * s, 2.9, -0.056],
          [0.024 * s, 1.16, -0.058],
          [0.028 * s, 0.142, -0.069],
        ],
        0.015,
        brass,
        'linen',
      )
    })
    for (let i = 0; i < 4; i++) {
      const x = (1.79 + i * 0.24) * s
      r([x, 4.226, 0.094], [x, 3.737, 0.094], 0.009, brass, 'polish')
      r([x, 3.74, 0.094], [x, 3.578, 0.094], 0.022, brass, 'linen', 0.041)
    }
  }
  pleats(nest(0, 3.755, 0.118), 5.636, 0.669, 0.127, wine, 24)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 1.792
    wire(
      [
        [x - 0.899, 4.081, 0.224],
        [x - 0.714, 3.787, 0.249],
        [x, 3.521, 0.264],
        [x + 0.714, 3.783, 0.246],
        [x + 0.899, 4.081, 0.221],
      ],
      0.032,
      gilt,
      'linen',
    )
  }
  // Reveal a row of unfinished opera figures and the dropped envelope.
  for (const s of sides) {
    stand(nest(0.824 * s, 0.314, -0.536, s * -0.311), s < 0)
    mask(nest(s * 0.493, 2.415, -0.656, s * -0.117), true)
    wire(
      [
        [s * 0.493, 2.541, -0.652],
        [s * 0.482, 3.246, -0.628],
        [s * 0.537, 4.127, -0.641],
      ],
      0.008,
      brass,
      'steel',
    )
  }
  b(0.051, 1.925, -0.771, 0.691, 0.354, 0.084, walnut, 'wood')
  sign('旧 戏 装\n暂 勿 搬 动', 0.052, 1.924, -0.724, 0.634, 0.313, '#e9d1a7', '#892215')
  part('letter', () => {
    b(0, 2.937, -0.378, 0.481, 0.016, 0.284, 0xbb8858, 'paper', [0, 0.078, 0])
    flatPrint(kit, nest(-0.068, 2.949, -0.366, -0.161), '七排二座', 0.293, 0.121)
    flatPrint(kit, nest(0.081, 2.951, -0.422, 0.217), '七排四座', 0.292, 0.12)
  })
}

function winch(g) {
  const { b, r, sign, wire, nest, part } = g
  b(0, 1.421, -0.249, 2.409, 2.841, 0.121, walnut, 'wood')
  b(0, 1.491, -0.158, 2.275, 2.357, 0.076, 0x453c2d, 'wood')
  for (const s of sides) {
    b(s * 1.127, 1.463, 0.002, 0.128, 2.926, 0.313, iron, 'steel')
    b(0, 1.374 + s * 0.896, 0.092, 2.37, 0.146, 0.179, oak, 'wood')
    for (let j = 0; j < 3; j++) {
      const x = s * (0.516 + 0.221 * j)
      r([x, 3.383, -0.074], [x, 3.383, 0.071], 0.089, iron, 'steel')
      r([x, 3.383, 0.072], [x, 3.383, 0.092], 0.034, brass, 'polish')
      wire(
        [
          [x - 0.077, 3.76, 0],
          [x - 0.082, 3.388, 0],
          [x - 0.077, 1.093, 0.196],
          [x, 0.98, 0.204],
          [x + 0.072, 1.093, 0.193],
          [x + 0.076, 3.38, 0],
          [x + 0.089, 4.191, 0],
        ],
        0.015,
        0xa08353,
        'linen',
      )
      r([x, 0.514, 0.115], [x, 1.08, 0.166], 0.046, iron, 'steel')
      r([x, 1.074, 0.161], [x, 1.326, 0.188], 0.024, brass, 'polish')
      b(x, 0.817, 0.199, 0.103, 0.319, 0.086, nickel, 'steel')
    }
  }
  b(0, 2.516, 0.118, 1.187, 0.373, 0.121, walnut, 'wood')
  sign('侧 幕 吊 杆', 0, 2.516, 0.185, 1.096, 0.297, '#f0daa7', '#801d18')
  r([0, 2.007, -0.178], [0, 2.007, 0.236], 0.213, iron, 'steel', 0.213, 0.36, 16)
  r([0, 2.007, 0.236], [0, 2.007, 0.25], 0.216, brass, 'steel', 0.216, 0.64, 21)
  r([0, 2.007, 0.25], [0, 2.007, 0.266], 0.167, black, 'steel')
  part(
    'sheave',
    () => {
      for (let i = 0; i < 3; i++) {
        const a = (i * PI) / 3
        b(0, 2.007, 0.269, 0.03, 0.342, 0.018, nickel, 'steel', [0, 0, a])
      }
      r([0, 2.007, 0.263], [0, 2.007, 0.29], 0.051, brass, 'polish')
    },
    [0, 2.007, 0],
  )
  for (const s of sides) {
    const x = 0.22 * s
    // Two runs of manila rope with small bindings at the working ends.
    wire(
      [
        [x, 3.821, -0.088],
        [x, 2.532, 0.025],
        [x, 2.008, 0.221],
        [x, 1.174, 0.245],
        [x, 0.718, 0.264],
      ],
      0.019,
      cream,
      'linen',
    )
    part('pull' + s, () => {
      const y = s > 0 ? 1.489 : 0.929
      for (let i = 0; i < 7; i++)
        r([x, y + 0.018 * i, 0.247], [x, y + 0.017 + 0.018 * i, 0.247], 0.031, red, 'linen')
      g.ring(x, y - 0.09, 0.241, 0.094, 0.019, brass, 'polish', false, 16)
    })
  }
  b(0, 0.478, 0.154, 2.401, 0.084, 0.284, oak, 'wood')
  b(0, 0.166, 0.081, 2.288, 0.316, 0.413, iron, 'steel')
  for (let i = -4; i <= 4; i++) b(i * 0.212, 0.174, 0.294, 0.119, 0.184, 0.029, black)
  sign('拉', 0, 1.156, -0.111, 0.191, 0.25, '#fff1ac', '#921913')
  const lantern = nest(0, 2.948, 0.196)
  lantern.r([0, -0.185, 0], [0, 0.101, 0], 0.06, 0xff9955, 'light')
  for (const s of sides) lantern.r([0, 0.145 * s - 0.039, 0], [0, 0.185 * s - 0.039, 0], 0.086, iron, 'steel')
}

function trunk(kit, g) {
  const { b, r, wire, part, nest, sign } = g
  // Lacquered pine and brass protection on every travelling corner.
  b(0, 0.134, 0, 1.802, 0.157, 0.948, walnut, 'wood')
  for (const s of sides) {
    b(0, 0.408, 0.451 * s, 1.82, 0.492, 0.058, velvet, 'wood')
    b(0.879 * s, 0.406, 0, 0.062, 0.494, 0.889, velvet, 'wood')
    b(0, 0.588, s * 0.486, 1.807, 0.023, 0.02, brass, 'polish')
    for (const t of sides) {
      b(s * 0.812, 0.067, t * 0.382, 0.152, 0.134, 0.162, walnut, 'wood')
      b(s * 0.872, 0.384, t * 0.464, 0.089, 0.533, 0.073, 0x9b773d, 'steel')
      for (const y of [0.168, 0.512])
        r([s * 0.881, y, t * 0.486], [s * 0.881, y, t * 0.516], 0.013, gilt, 'polish')
    }
    wire(
      [
        [s * 0.911, 0.484, -0.144],
        [s * 0.956, 0.376, -0.081],
        [s * 0.961, 0.37, 0.075],
        [s * 0.911, 0.484, 0.144],
      ],
      0.017,
      brass,
      'polish',
    )
  }
  border(g, 0, 0.352, 0.491, 1.542, 0.318, 0.018, brass, 'polish')
  sign('南 纺 文 工 团', 0, 0.349, 0.502, 1.224, 0.237, '#f1c082', 'transparent')
  // The cloth lining props up the film tin so it remains visible when opened.
  b(0, 0.363, 0, 1.686, 0.309, 0.816, 0x651710, 'linen')
  for (let i = 0; i < 3; i++) {
    const x = i * 0.355 - 0.461
    b(x, 0.533, -0.031, 0.506, 0.056, 0.667, [0x863822, 0x932216, 0x4a533f][i], 'linen', [0, -0.041 * i, 0])
  }
  r([0.168, 0.553, 0.012], [0.168, 0.633, 0.012], 0.296, iron, 'steel', 0.296, 0.405, 26)
  r([0.168, 0.619, 0.012], [0.168, 0.647, 0.012], 0.306, sage, 'steel', 0.306, 0.462, 26)
  flatPrint(kit, nest(0.173, 0.649, 0.014, -0.152), '《渡口来信》', 0.416, 0.142, '#572620', '#caae74')
  flatPrint(kit, nest(-0.483, 0.564, 0.126, 0.084), '七排父女亲启', 0.346, 0.225, '#76291a', '#d9c393')
  part(
    'lid',
    () => {
      for (const s of sides) b(s * 0.474, 0.638, 0, 0.053, 0.025, 0.729, 0x8b6e41, 'linen')
      b(0, 0.762, 0, 1.843, 0.213, 0.983, wine, 'wood')
      b(0, 0.83, 0, 1.775, 0.107, 0.913, red, 'wood')
      b(0, 0.658, 0, 1.816, 0.011, 0.934, 0x3c1611, 'linen')
      for (const s of sides) {
        b(s * 0.788, 0.646, 0, 0.026, 0.012, 0.747, brass, 'steel')
        b(0, 0.647, s * 0.361, 1.548, 0.012, 0.027, brass, 'steel')
      }
      for (const s of sides) {
        b(0, 0.694, s * 0.489, 1.845, 0.037, 0.028, brass, 'polish')
        b(s * 0.848, 0.767, 0, 0.067, 0.227, 1.026, brass, 'steel')
        b(s * 0.472, 0.886, 0, 0.058, 0.015, 0.938, 0x9b773d, 'polish')
        for (const t of sides) b(s * 0.858, 0.834, t * 0.431, 0.15, 0.067, 0.151, brass, 'steel')
      }
      for (const [i, label] of ['扇', '伞', '鼓', '灯'].entries()) {
        const x = (i - 1.5) * 0.351
        b(x, 0.689, 0.501, 0.188, 0.261, 0.047, brass, 'polish')
        b(x, 0.71, 0.526, 0.158, 0.157, 0.021, 0x473424, 'steel')
        sign(label, x, 0.711, 0.542, 0.147, 0.151, '#fbd391', '#581e14')
        r([x, 0.579, 0.513], [x, 0.579, 0.544], 0.025, brass, 'steel')
      }
    },
    [0, 0.657, -0.473],
  )
}

function list(g) {
  const { b, sign, r, wire } = g
  b(0, 1.534, 0.109, 1.535, 1.665, 0.179, walnut, 'wood')
  b(0, 1.534, 0.194, 1.446, 1.562, 0.043, 0x325b4e, 'paint')
  border(g, 0, 1.534, 0.223, 1.471, 1.6, 0.016, brass, 'polish')
  sign('后 台 场 记', 0, 2.168, 0.222, 1.216, 0.194, '#f7dfaa', '#7c1916')
  b(0.022, 1.445, 0.243, 0.879, 1.039, 0.017, cream, 'paper', [0, 0, -0.037])
  sign('舞台值班表', 0.019, 1.447, 0.256, 0.856, 1.011, undefined, undefined, -0.037)
  for (const s of sides) {
    sign(
      s < 0 ? '停\n止\n排\n练' : '道\n具\n入\n箱',
      s * 0.581,
      1.479,
      0.227,
      0.189,
      0.754,
      '#f8ddae',
      'transparent',
    )
    for (const t of sides)
      r([s * 0.353, 1.443 + t * 0.438, 0.241], [s * 0.353, 1.443 + t * 0.438, 0.285], 0.017, red, 'polish')
  }
  b(0, 0.711, 0.194, 1.608, 0.068, 0.297, oak, 'wood')
  b(0, 2.414, 0.199, 1.611, 0.103, 0.308, iron, 'steel')
  r([-0.693, 2.355, 0.264], [0.693, 2.355, 0.264], 0.028, 0xbcebff, 'light')
  wire(
    [
      [0.68, 2.413, 0.162],
      [0.795, 2.372, 0.082],
      [0.94, 2.597, 0.062],
      [1.128, 4.394, 0.074],
    ],
    0.011,
    black,
  )
}

function storeroom(g) {
  const { b, sign, wire, nest } = g
  b(0, 1.114, -0.369, 1.815, 2.228, 0.104, walnut, 'wood')
  for (const s of sides) b(s * 0.872, 1.121, 0, 0.084, 2.242, 0.834, oak, 'wood')
  for (let j = 0; j < 4; j++) {
    const y = 0.178 + 0.66 * j
    b(0, y, 0, 1.799, 0.079, 0.834, walnut, 'wood')
    if (j === 3) continue
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.547
      if (i === 0 && j === 2) {
        b(x, y + 0.135, 0.119, 0.244, 0.197, 0.269, iron, 'steel')
        mask(nest(x, y + 0.365, 0.237, -0.217), true)
      } else {
        const size = 2 + ((j + i + 2) % 3)
        for (let k = 0; k < size; k++) {
          const a = 0.093 * sin(k + i * 6)
          const c = [0x734536, 0x8b3529, 0xb0986d, 0x324c45][(j + i + 4 + k) % 4]
          b(x, y + 0.098 + k * 0.122, 0.068, 0.462, 0.117, 0.528, c, 'linen', [0, a, 0])
          b(x, y + 0.104 + k * 0.122, 0.08, 0.069, 0.122, 0.53, cream, 'linen', [0, a, 0])
        }
      }
    }
  }
  b(0, 2.273, 0.292, 0.68, 0.209, 0.033, walnut, 'wood')
  sign('戏 衣 架', 0, 2.271, 0.313, 0.591, 0.14, '#e8d4ad', '#771912')
  wire(
    [
      [-0.806, 2.207, 0.301],
      [-0.162, 2.241, 0.254],
      [0.153, 2.241, 0.282],
      [0.847, 2.195, 0.298],
    ],
    0.012,
    brass,
    'linen',
  )
}

function stageChests(g) {
  const { b, sign, wire } = g
  for (let j = 0; j < 2; j++) {
    const y = 0.72 * j
    const w = 2.062 - j * 0.418
    const x = j * 0.083
    b(x, y + 0.353, 0, w, 0.689, 0.886, j ? 0x325547 : walnut, 'wood')
    for (const s of sides) {
      b(x + (w / 2 - 0.139) * s, y + 0.355, 0, 0.077, 0.699, 0.918, iron, 'steel')
      b(x, y + 0.36 + s * 0.29, 0.451, w, 0.061, 0.039, brass, 'steel')
      b(x + s * 0.389, y + 0.452, 0.457, 0.091, 0.12, 0.043, brass, 'steel')
      wire(
        [
          [x + s * 0.464, y + 0.403, 0.449],
          [x + s * 0.451, y + 0.324, 0.479],
          [x + s * 0.349, y + 0.324, 0.479],
          [x + s * 0.322, y + 0.403, 0.449],
        ],
        0.009,
        iron,
        'steel',
      )
    }
    sign(j ? '二 号 景' : '棉 被', x, y + 0.354, 0.452, 0.387, 0.193, '#4d281a', '#ddc499', j ? 0.077 : -0.084)
  }
  b(0.172, 1.492, 0.062, 1.106, 0.135, 0.647, 0x444638, 'linen', [0, 0.077, 0])
}

export function furnish(kit) {
  const g = shell(kit, layout, ceiling)
  fixtures(g)
  flies(g)
  for (let i = -1; i <= 1; i++) vanity(g.nest(-1.9 + 1.894 * i, 0, -4.945), i === 0)
  const stool = g.nest(-3.65, 0, -4.093, 0.094)
  stool.stool(0, 0, 0, 0.503, 0.505, 0.487, walnut)
  stool.soft(0, 0.51, 0, 0.536, 0.085, 0.497, 0.03, red, 'linen')
  rack(g.nest(-2.03, 0, -0.29))
  stand(g.nest(2.2, 0, 1.64, -0.827), false, true)
  stageLeft(kit, g.nest(4.384, 0, -2.58, -PI / 2))
  winch(g.nest(4.889, 0, 1.93, -PI / 2))
  trunk(kit, g.nest(1.62, 0, -1.39))
  list(g.nest(-5.46, 0, -0.44, PI / 2))
  storeroom(g.nest(-4.912, 0, -2.75, PI / 2))
  stageChests(g.nest(2.547, 0, -4.895))
  cloakroom(g.nest(-4.33, 0, 4.51, PI), 1.957, 0.844, '服 装 柜')
  const left = g.nest(-5, 0, 2.19, PI / 2),
    right = g.nest(2.96, 0, 4.51, PI)
  table(left, 1.791, 0.91, 0.922)
  files(left.nest(-0.486, 0.91, -0.118, 0.075), 0.438, 0.482, 5)
  mug(left.nest(0.619, 0.91, -0.138))
  table(right, 2.438, 0.91, 0.906)
  brushes(right.nest(-1.016, 0.91, 0.17))
  facePaint(right.nest(-0.718, 0.91, -0.134), 5)
  mug(right.nest(0.788, 0.91, -0.071))
  fan(right.nest(-0.446, 0.911, 0.391, 0.29))
}

// A half-open fan, stored on the dressing trolley rather than painted on
// the set. Every other fold catches the warm light from the exit.
function fan(g) {
  const { a, r } = g
  const pt = (u, v) => {
    const radius = 0.082 + 0.276 * v,
      t = (u - 0.5) * 1.91
    return [radius * sin(t), 0.024 + 0.011 * cos(28 * PI * u), -radius * cos(t)]
  }
  a(sheet(28, 5, pt), [0, 0, 0], red, 'silk')
  for (let i = 0; i <= 14; i++) {
    const end = pt(i / 14, 1)
    r([0, 0.012, 0], [end[0], 0.035, end[2]], 0.004, brass, 'wood', 0.005, 0.271, 5)
  }
  r([0, 0, 0], [0, 0.039, 0], 0.015, brass, 'polish')
}

function flies(g) {
  const { b, r, sign, wire, nest } = g
  // The old company's banner and a spare set of scenery hoists.
  b(0, 3.464, -5.459, 10.742, 0.493, 0.049, 0x611916, 'linen')
  for (const i of sides) b(0, 3.464 + i * 0.206, -5.427, 10.761, 0.023, 0.011, brass, 'linen')
  for (const [i, text] of ['南 纺 文 工 团', '职 工 汇 报 演 出'].entries())
    sign(text, (i - 0.5) * 3.17, 3.464, -5.418, 3.096, 0.394, '#f1c381', 'transparent')
  const lift = nest(2.637, 2.992, -5.122)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.579
    lift.r([x, 0, 0], [x, 1.294, 0], 0.027, black, 'steel')
    lift.r([x, -0.173, -0.069], [x, -0.173, 0.068], 0.148, iron, 'steel', 0.148, 0.477, 14)
    lift.r([x, -0.173, 0.069], [x, -0.173, 0.084], 0.051, brass, 'steel')
    lift.wire(
      [
        [x - 0.127, -0.197, 0.004],
        [x - 0.139, -0.723 - 0.081 * i, 0.042],
        [x, -0.88 - 0.073 * i, 0.079],
        [x + 0.136, -0.612 - 0.069 * i, 0.022],
        [x + 0.13, -0.173, 0],
      ],
      0.012,
      0x986638,
      'linen',
    )
    lift.b(x, -0.941 - 0.076 * i, 0.081, 0.181, 0.173, 0.112, iron, 'steel')
  }
  // Folded scenery wedged between the costume cupboard and the dressing table.
  for (let j = 0; j < 5; j++) {
    const x = -5.363 + 0.099 * j
    b(x, 1.127, -4.51, 0.083, 2.228 + 0.061 * j, 1.336, oak, 'wood', [0, 0, -0.071])
    b(x + 0.047, 1.093, -4.512, 0.031, 2.116 + 0.031 * j, 1.258, 0x807454, 'linen', [0, 0, -0.071])
  }
  for (const z of [-3.975, -4.216])
    wire(
      [
        [-5.379, 1.01, z],
        [-5.091, 1.038, z],
        [-4.842, 1.036, z],
        [-4.777, 0.899, z],
        [-4.802, 0.116, z],
      ],
      0.018,
      brass,
      'linen',
    )
}
