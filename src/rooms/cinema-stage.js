import * as T from 'three'
import { corner, sheet } from './workshop.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const brass = 0xdaa45e,
  bronze = 0xa87940,
  oak = 0x81452d,
  iron = 0x414036,
  black = 0x1d1a18
const red = 0xca2924,
  gold = 0xf5c67c

// Top and bottom are loose. The rope gathers the full width at waist height.
function curtain(g, s) {
  const { a, wire, r, b } = g
  const velvet = (u, v, d = 0) => {
    const gather = Math.exp(-(((v - 0.318) / 0.171) ** 2))
    const spread = (1 - gather) * (1 - 0.38 * v)
    const t = (u * 10.15 + 0.071 * sin(v * 8 + u * 4) + 0.082 * sin(u * 23) + 0.04 * s) * 2 * PI
    const pleat = (0.081 + 0.041 * spread) * (cos(t) + 0.37 * sin(t * 2 + 0.6) + 0.22 * cos(t * 3 - 1.2))
    return [
      s * (4.119 + 2.435 * u + gather * (1.152 - 1.06 * u) + 0.042 * sin(PI * v * 3 + 2 * u + s)),
      0.56 + v * 6.39 + 0.054 * (1 - v) * cos(14 * u) + 0.043 * pleat,
      -8.458 + pleat + 0.19 * sin(PI * u) + 0.132 * sin(10 * v + u * 2.1) + 0.141 * spread + d,
    ]
  }
  a(sheet(82, 18, velvet), [0, 0, 0], red, 'linen')
  for (const u of [0.012, 0.037]) {
    a(
      sheet(2, 17, (t, v) => velvet(u + t * (u > 0.02 ? 0.007 : 0.014), v, 0.014)),
      [0, 0, 0],
      gold,
      'linen',
    )
  }
  a(
    sheet(82, 1, (u, v) => velvet(u, 0.012 + 0.009 * v, 0.002)),
    [0, 0, 0],
    brass,
    'linen',
  )
  // Two lengths of twisted rope are draped over the tie-back, with tassels.
  for (const k of [0, 1]) {
    wire(
      [
        [s * 5.36, 2.724, -8.6],
        [s * 5.24, 2.627, -8.243],
        [s * 5.57, 2.54 + 0.085 * k, -8.033],
        [s * 6.17, 2.475 + 0.083 * k, -8.09],
        [s * 6.58, 2.62, -8.16],
        [s * 6.67, 2.74, -8.38],
      ],
      0.031,
      brass,
      'linen',
    )
    const x = s * (5.64 + k * 0.171),
      h = 2.087 - k * 0.19,
      z = -8.04 + k * 0.05
    wire(
      [
        [s * 5.6, 2.61, -8.166],
        [s * (5.54 + 0.093 * k), 2.479, -8],
        [x, h, z],
      ],
      0.024,
      gold,
      'linen',
    )
    r([x, h, z], [x, h - 0.151, z], 0.048, brass, 'polish', 0.076)
    r([x, h - 0.139, z], [x, h - 0.424, z], 0.049, gold, 'linen', 0.116, 0.35, 12)
    for (let i = 0; i < 7; i++) {
      const t = i * 0.89
      b(x + 0.082 * sin(t), h - 0.294, z + 0.085 * cos(t), 0.016, 0.251, 0.015, bronze, 'linen', [
        cos(t) * -0.25,
        0,
        sin(t) * 0.25,
      ])
    }
  }
}

// Five overlapping swags. Vertical folds bend into the sagging lower hem.
function valance(g) {
  const { a, b, r } = g
  b(0, 6.389, -8.591, 13.42, 1.224, 0.151, 0x601b18, 'linen')
  for (let i = -2; i <= 2; i++) {
    const sag = 0.399 + 0.063 * Math.abs(i)
    const swag = (u, v, d = 0) => {
      const t = 2 * u - 1
      const arc = 1 - t * t
      const fold = sin(15 * v + arc * 5 + 1.164) + 0.23 * cos(31 * v + 5 * arc)
      return [
        i * 2.505 + t * (1.427 - 0.101 * v),
        6.275 + (v - 1) * arc * sag + 0.514 * v - 0.078 * arc,
        -8.011 +
          0.14 * arc +
          0.128 * (1 - v) +
          fold * 0.075 +
          0.024 * sin(36 * u) +
          d +
          0.067 * (2 - Math.abs(i)),
      ]
    }
    a(sheet(29, 15, swag), [0, 0, 0], i % 2 ? 0xc32420 : 0xd33125, 'linen')
    a(
      sheet(32, 2, (u, v) => swag(u, v * 0.059, 0.017)),
      [0, 0, 0],
      gold,
      'linen',
    )
    a(
      sheet(32, 1, (u, v) => swag(u, 0.084 + v * 0.013, 0.022)),
      [0, 0, 0],
      brass,
      'linen',
    )
  }
  // Copper star and a curved spray of wheat on the old union crest.
  b(0, 6.901, -7.991, 13.61, 0.367, 0.442, oak, 'wood')
  for (const h of [6.741, 7.063]) b(0, h, -7.754, 13.64, 0.041, 0.082, brass, 'polish')
  const crest = g.nest(0, 6.453, -7.582)
  crest.r([0, 0, -0.133], [0, 0, 0.02], 0.421, bronze, 'polish', 0.423, 0.4, 28)
  crest.r([0, 0, 0.014], [0, 0, 0.024], 0.39, 0x831916, 'paint', 0.394, 0.16, 28)
  crest.ring(0, 0, 0.028, 0.368, 0.016, brass)
  const star = new T.Shape()
  for (let j = 0; j < 10; j++) {
    const t = (j * PI) / 5
    const radius = j % 2 ? 0.145 : 0.323
    star[j ? 'lineTo' : 'moveTo'](radius * sin(t), radius * cos(t))
  }
  star.closePath()
  crest.a(
    new T.ExtrudeGeometry(star, { depth: 0.036, bevelSize: 0.013, bevelThickness: 0.015, bevelSegments: 1 }),
    [0, 0, 0.024],
    0xfac371,
    'polish',
  )
  for (const s of sides) {
    crest.wire(
      [
        [0, -0.451, 0],
        [s * 0.449, -0.385, 0],
        [s * 0.886, -0.167, 0],
        [s * 1.136, 0.132, 0],
      ],
      0.026,
      bronze,
      'polish',
    )
    for (let j = 0; j < 7; j++) {
      const x = s * (0.432 + 0.1 * j),
        y = -0.364 + 0.084 * j * 0.384 + 0.00543 * j * j
      for (const k of sides) {
        r(
          [x, y + 6.45, -7.572],
          [x + s * 0.139, y + 6.543 + 0.112 * k, -7.563],
          0.048,
          brass,
          'polish',
          0.009,
          0.37,
          6,
        )
      }
    }
  }
}

function microphone(g) {
  const { b, soft, r, wire, turn, ring } = g
  const enamel = 0x48605a,
    chrome = 0xadada4
  turn(
    0,
    0,
    0,
    [
      [0.169, 0],
      [0.172, 0.031],
      [0.131, 0.058],
      [0.053, 0.069],
      [0.047, 0.114],
      [0.022, 0.122],
    ],
    black,
    'steel',
  )
  r([0, 0.033, 0], [0, 0.043, 0], 0.168, brass, 'steel', 0.153)
  r([0, 0.103, 0], [0, 0.571, 0], 0.029, enamel, 'steel')
  r([0, 0.564, 0], [0, 0.786, 0], 0.017, chrome, 'polish')
  for (const y of [0.164, 0.544]) {
    r([0, y, 0], [0, y + 0.043, 0], 0.038, black, 'steel')
    r([0, y, 0], [0, y + 0.008, 0], 0.04, brass, 'polish')
  }
  // Articulated broadcast microphone in its yoke.
  b(0, 0.776, 0, 0.179, 0.018, 0.026, brass, 'polish')
  for (const s of sides) {
    b(0.083 * s, 0.842, 0, 0.014, 0.129, 0.025, brass, 'polish')
    r([s * 0.057, 0.903, 0], [s * 0.099, 0.903, 0], 0.024, chrome, 'polish', 0.021, 0.65, 14)
    r([s * 0.098, 0.903, 0], [s * 0.105, 0.903, 0], 0.014, black, 'steel')
    b(0.108 * s, 0.903, 0, 0.009, 0.006, 0.022, chrome, 'steel', [0.85, 0, 0])
  }
  soft(0, 0.906, 0, 0.132, 0.192, 0.114, 0.027, enamel, 'steel')
  soft(0, 0.92, 0.044, 0.118, 0.142, 0.046, 0.018, black)
  for (let i = -4; i <= 4; i++)
    b(0, 0.923 + i * 0.014, 0.069, 0.112 - 0.0021 * i * i, 0.006, 0.007, chrome, 'polish')
  b(0, 0.923, 0.074, 0.011, 0.139, 0.006, brass, 'polish')
  r([0, 0.832, 0.049], [0, 0.832, 0.062], 0.011, brass, 'steel')
  r([0, 0.832, 0.063], [0, 0.832, 0.067], 0.007, 0xff3917, 'light')
  ring(0, 0.917, 0.079, 0.022, 0.003, brass, 'polish', false, 14)
  r([0, 0.92, 0.079], [0, 0.92, 0.083], 0.018, 0x81211a, 'paint')
  wire(
    [
      [0, 0.853, -0.057],
      [0.04, 0.766, -0.116],
      [0.136, 0.678, -0.069],
      [0.065, 0.431, 0.017],
      [-0.046, 0.283, 0],
      [0.011, 0.17, -0.072],
      [0.253, 0.023, -0.133],
      [0.577, 0.012, -0.131],
      [1.13, 0.012, -0.186],
      [2.78, 0.012, -0.758],
      [4.62, 0.012, -0.959],
    ],
    0.009,
    black,
    'steel',
  )
}

function speaker(g) {
  const { b, r, ring, sign } = g
  b(0, 0.633, 0, 0.801, 1.261, 0.515, 0x583225, 'wood')
  b(0, 0.642, 0.265, 0.728, 1.177, 0.018, 0x231d1b, 'linen')
  for (const [h, rad] of [
    [0.4, 0.284],
    [0.956, 0.164],
  ]) {
    r([0, h, 0.276], [0, h, 0.291], rad, iron, 'steel', rad, 0.35, 18)
    r([0, h, 0.292], [0, h, 0.314], rad * 0.88, black, 'linen', rad * 0.53, 0.25, 18)
    ring(0, h, 0.302, rad, 0.016, black, 'steel', false, 18)
    r([0, h, 0.316], [0, h, 0.342], rad * 0.331, iron, 'steel', rad * 0.26, 0.21, 12)
  }
  for (let j = 0; j < 13; j++) b(0, 0.113 + j * 0.087, 0.35, 0.697, 0.021, 0.019, 0x745740, 'wood')
  sign('红 星', 0, 0.733, 0.365, 0.167, 0.065, '#fde9ab', '#712519')
  for (const s of sides) b(s * 0.359, 0.629, 0.324, 0.052, 1.137, 0.099, oak, 'wood')
}

export function platform(kit) {
  const g = corner(kit, 0, 0, 0)
  const { b, r, nest } = g
  b(0, 0.27, -8.58, 13.58, 0.54, 1.84, 0x4a261e, 'wood')
  b(0, 0.511, -8.6, 13.6, 0.079, 1.9, 0x845035, 'wood')
  for (let j = -18; j <= 18; j++)
    b(j * 0.363, 0.554, -8.58, 0.359, 0.012, 1.86, j % 3 ? 0x93603e : 0xa16f4a, 'wood')
  for (let j = -9; j <= 9; j++) {
    const x = j * 0.702
    b(x, 0.264, -7.651, 0.695, 0.389, 0.036, oak, 'wood')
    b(x, 0.261, -7.629, 0.564, 0.267, 0.022, 0x5e341d, 'wood')
    if (j % 2) continue
    b(x, 0.273, -7.604, 0.296, 0.119, 0.054, iron, 'steel')
    b(x, 0.264, -7.575, 0.24, 0.081, 0.012, j === 4 || j === -2 ? 0x43251d : 0xdd752e, 'light')
    b(x, 0.321, -7.563, 0.323, 0.031, 0.096, bronze, 'steel')
    for (const s of sides) b(x + s * 0.071, 0.256, -7.562, 0.01, 0.102, 0.019, black)
  }
  for (const y of [0.058, 0.451, 0.513]) b(0, y, -7.613, 13.564, 0.049, 0.09, y > 0.5 ? brass : oak, 'wood')
  b(0, 3.45, -9.093, 9.038, 4.987, 0.157, black, 'paint')
  b(0, 3.45, -8.997, 8.61, 4.61, 0.014, 0xbcb6a7, 'paint')
  for (const s of sides) {
    b(0, 3.45 + s * 2.417, -8.983, 8.979, 0.027, 0.054, bronze, 'steel')
    b(s * 4.426, 3.45, -8.984, 0.035, 4.838, 0.054, bronze, 'steel')
    curtain(g, s)
    speaker(nest(4.946 * s, 0.56, -8.127, -0.153 * s))
  }
  valance(g)
  microphone(nest(0, 0.56, -7.929))
}
