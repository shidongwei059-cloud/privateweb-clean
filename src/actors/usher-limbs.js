import { sin, cos, abs, smoothstep, PI, tint, bell, sides } from './rig.js'
import { fingers } from './cloth-hands.js'
import { legs } from './wardrobe.js'
import { print } from './usher-finish.js'
import { navy, brass } from './usher-uniform.js'

// Lengthen the two trouser panels in the bind pose. Keep the existing
// tread and shoe unscaled, so the heel-and-toe contact solver still fits.
export function trousers(g, hip, s) {
  const start = g.pos.length
  const pose = legs(g, hip, s, false)
  const { leg, shin, foot } = pose
  const stretch = 1.176
  const extra = -shin.position.y * (stretch - 1)
  const drop = extra - foot.position.y * (stretch - 1)
  for (let j = start; j < g.pos.length; j += 3) {
    if (g.joints[(j / 3) * 4] === leg.idInRig) {
      const tuck = 1 - smoothstep(hip.rest.y - g.pos[j + 1], 0.019, 0.193)
      g.pos[j] = leg.rest.x + (g.pos[j] - leg.rest.x) * (0.87 - 0.12 * tuck)
      g.pos[j + 1] = hip.rest.y + (g.pos[j + 1] - hip.rest.y) * stretch
      g.pos[j + 2] *= 0.89 - 0.19 * tuck
      if (tuck > 0) {
        const i = (j / 3) * 4
        g.joints[i + 1] = hip.idInRig
        g.weights[i + 1] = Math.round(0.95 * tuck * 65535)
        g.weights[i] = 65535 - g.weights[i + 1]
      }
      g.colors[j] *= 0.68
      g.colors[j + 1] *= 0.93
      g.colors[j + 2] *= 1.44
      g.surface[(j / 3) * 4] = Math.round(g.surface[(j / 3) * 4] * 0.27)
    } else {
      g.pos[j + 1] -= drop
      g.colors[j] *= 0.59
      g.colors[j + 1] *= 0.71
      g.colors[j + 2] *= 0.87
    }
  }
  shin.position.y *= stretch
  foot.position.y *= stretch
  shin.rest.y -= extra
  foot.rest.y -= drop
  return pose
}

function band(g, arm, s) {
  const top = [],
    bottom = []
  const sleeve = [
    [-0.113, 0.072],
    [-0.115, 0.073],
    [-0.12, 0.072],
    [-0.126, 0.072],
    [-0.146, 0.071],
    [-0.174, 0.068],
    [-0.194, 0.069],
    [-0.207, 0.068],
    [-0.209, 0.069],
    [-0.214, 0.068],
    [-0.215, 0.064],
  ]
  const place = (p, a, j) => {
    const h = -p.y
    const r = 0.0051 * sin(a * 6 + h * 7 + s) + 0.0032 * sin(a * 9 - 4 * h) + 0.0027 * sin(a * 4 + h * 46)
    p.x += s * 0.008 + r * sin(a)
    p.z -= r * cos(a)
    p.y += 0.009 * sin(a * 2 + h * 8) + 0.006 * sin(a + 3)
    p.v = (h - 0.113) / 0.102
    p.light = (0.93 + r * 31) * (1 - 0.38 * bell((j - 7) / 1.1))
    p.gloss = 0.76
  }
  g.loft(
    arm,
    9,
    [1.28, 1.19, 1.14],
    36,
    sleeve,
    (p, a, j) => {
      place(p, a, j)
      print(p, 3)
      if (j === 1) top.push([p.x, p.y, p.z, 0.0012])
      if (j === 9) bottom.push([p.x, p.y, p.z, 0.0017])
    },
    -1.68,
    2.51,
  )
  g.loft(
    arm,
    8,
    [1.86, 0.85, 0.69],
    20,
    sleeve,
    (p, a, j) => {
      place(p, a, j)
      p.v = 0.22 + 0.46 * p.v
    },
    0.83,
    2 * PI - 2.51,
  )
  for (const edge of [top, bottom]) g.strand(arm, 7, [1.29, 0.21, 0.13], edge, 4)
  // Loose ties at the seam on the back of the arm.
  for (const side of sides) {
    g.strand(
      arm,
      8,
      [1.42, 0.73, 0.62],
      [
        [-0.048, -0.118, 0.047, 0.008],
        [-0.046, -0.153, 0.059, 0.01],
        [-0.042, -0.175, 0.064, 0.014],
        [-0.053, -0.192, 0.075, 0.011],
        [-0.057 + side * 0.016, -0.219, 0.075, 0.009],
        [-0.067 + side * 0.015, -0.268, 0.074, 0.006],
        [-0.061 + side * 0.023, -0.304, 0.056, 0.001],
      ],
      5,
      (p) => {
        p.v = 0.36 + 0.38 * p.v
      },
    )
  }
}

function sleeve(g, spine, arm, fore, s) {
  const rows = [
    [0.051, 0.001, 0.001, 0, -s * 0.019],
    [0.049, 0.026, 0.026, 0, -s * 0.013],
    [0.043, 0.041, 0.045, 0, -s * 0.012],
    [0.037, 0.055, 0.057, 0, -s * 0.007],
    [0.027, 0.063, 0.066],
    [0.008, 0.066, 0.071],
    [-0.015, 0.069, 0.074],
    [-0.051, 0.067, 0.072],
    [-0.083, 0.064, 0.071],
    [-0.101, 0.061, 0.068],
    [-0.119, 0.057, 0.064],
    [-0.151, 0.056, 0.062],
    [-0.19, 0.054, 0.059],
    [-0.21, 0.054, 0.059],
    [-0.225, 0.061, 0.066],
    [-0.246, 0.058, 0.061],
    [-0.269, 0.054, 0.059],
    [-0.287, 0.058, 0.063],
    [-0.303, 0.054, 0.059],
    [-0.323, 0.053, 0.059],
    [-0.342, 0.056, 0.06],
    [-0.366, 0.049, 0.059],
    [-0.384, 0.058, 0.063],
    [-0.398, 0.052, 0.06],
    [-0.416, 0.054, 0.057],
    [-0.431, 0.058, 0.06],
    [-0.456, 0.053, 0.062],
    [-0.482, 0.055, 0.064],
  ]
  if (s > 0)
    rows.push(
      [-0.516, 0.054, 0.061],
      [-0.564, 0.051, 0.059],
      [-0.598, 0.047, 0.054],
      [-0.624, 0.049, 0.055],
      [-0.662, 0.046, 0.052],
      [-0.682, 0.05, 0.053],
      [-0.697, 0.044, 0.05],
      [-0.714, 0.043, 0.045],
    )
  const stop = rows.at(-1)[0]
  const edge = rows.length
  rows.push(
    [stop - 0.004, 0.053, 0.057],
    [stop - 0.012, 0.054, 0.057],
    [stop - 0.038, 0.051, 0.054],
    [stop - 0.043, 0.049, 0.053],
    [stop - 0.042, 0.044, 0.049],
    [stop - 0.023, 0.035, 0.038],
  )
  const line = [],
    welt = [],
    hem = []
  const bind = (p) => {
    if (p.y > -0.1) {
      p.other = spine
      p.weight = smoothstep(p.y, -0.083, 0.067) * (0.48 - 0.29 * sin(p.x * s * 20))
    } else {
      p.other = fore
      p.weight = smoothstep(fore.position.y - p.y, -0.068, 0.092)
    }
  }
  g.loft(arm, 7, navy, 28, rows, (p, a, j) => {
    const h = -p.y
    const cuff = smoothstep(j, edge - 2, edge + 1)
    const tension = bell((h - 0.376) / 0.127)
    const folds =
      0.0046 * sin(a * 6 + h * 7 + s) +
      0.0029 * sin(a * 9 - 4 * h) +
      (0.0027 + tension * 0.004) * sin(a * 4 + h * 46)
    const r = folds * smoothstep(h, -0.065, 0.019) * (1 - 0.56 * cuff)
    p.x += s * 0.012 * smoothstep(h, 0.002, 0.35) + r * sin(a)
    p.z -= r * cos(a)
    p.y +=
      smoothstep(h, -0.049, 0.021) *
      ((0.007 + tension * 0.008) * sin(a * 2 + h * 8) + 0.005 * sin(a * 4 + h * 25))
    p.light = (0.93 + r * 31) * (0.78 + 0.22 * s * sin(a)) * (1 - 0.43 * cuff)
    p.gloss = 0.217 + tension * 0.13 + cuff * 0.36
    p.u = 0.146 + p.u * 0.674
    p.v = 0.16 + (h + 0.066) * 0.839
    if (s < 0 && h > 0.093 && h < 0.225) p.light *= 0.57
    if (j > edge + 3) p.light *= 0.18
    if (abs(a - (s * PI) / 2) < 0.001 && j > 1 && j < edge) line.push([p.x, p.y, p.z, 0.00187])
    if (j === edge) welt.push([p.x, p.y, p.z, 0.00197])
    if (j === edge + 3) hem.push([p.x, p.y, p.z, 0.00161])
    bind(p)
  })
  g.loft(
    arm,
    7,
    [0.42, 0.41, 0.35],
    24,
    [
      [0.019, 0.046],
      [0.004, 0.047],
      [0, 0.041],
      [0.004, 0.032],
      [0.011, 0.024],
    ],
    (p, a, j) => {
      p.y += stop - 0.045 + 0.006 * sin(a * 2 - 0.03)
      p.x += s * 0.012
      p.light = [0.27, 0.51, 0.74, 0.49, 0.16][j] * (1 + 0.17 * sin(7 * a))
      p.v = 0.14 + 0.19 * p.v
      bind(p)
    },
  )
  g.strand(arm, 7, tint(navy, 1.51), line, 4, bind)
  g.strand(arm, 7, tint(brass, 0.63), welt, 4, bind)
  g.strand(arm, 7, tint(navy, 1.29), hem, 4, bind)
  g.form(fore, 7, tint(brass, 0.81), s * 0.049, stop - 0.026 - fore.position.y, 0, 0.003, 0.008, 0.008, 10, 6, {
    gloss: 3.1,
  })
  if (s < 0) band(g, arm, s)
}

function palm(g, hand, s) {
  const start = g.pos.length
  const flex = fingers(g, hand, s, true, false)
  // Old iodine, ink and paper dust on the fingertips.
  for (let j = start; j < g.pos.length; j += 3) {
    if (g.joints[(j / 3) * 4] === hand.parent.idInRig) {
      const cover = smoothstep(g.pos[j + 1] - hand.rest.y, s < 0 ? 0.195 : 0.025, s < 0 ? 0.284 : 0.091)
      const radius = 1 - 0.42 * cover
      g.pos[j] = hand.rest.x + radius * (g.pos[j] - hand.rest.x)
      g.pos[j + 2] = hand.rest.z + radius * (g.pos[j + 2] - hand.rest.z)
    }
    const stain = smoothstep(hand.rest.y - g.pos[j + 1], 0.136, 0.231)
    g.colors[j] *= 0.82 - 0.16 * stain
    g.colors[j + 1] *= 0.79 - 0.43 * stain
    g.colors[j + 2] *= 0.73 - 0.41 * stain
  }
  if (!g.template) {
    for (let i = 0; i < 3; i++) {
      const r = 0.0011 + 0.00036 * i
      g.strand(
        hand,
        6,
        [0.76, 0.72, 0.63],
        [
          [s * 0.024, 0.024, -0.009 + i * 0.01, 0.0001],
          [s * 0.027, 0.002, -0.012 + i * 0.01, r],
          [s * 0.028, -0.029, -0.014 + i * 0.014, r],
          [s * 0.029, -0.046, -0.018 + i * 0.017, r],
          [s * 0.027, -0.063, -0.024 + i * 0.02, 0.0012],
          [s * 0.025, -0.079, -0.028 + i * 0.022, 0.0004],
        ],
        5,
        (p) => {
          p.other = hand.parent
          p.weight = smoothstep(p.y, -0.034, 0.026)
          p.gloss = 1.36
        },
      )
    }
    const middle = hand.children[1]
    if (s > 0)
      g.loft(
        middle,
        7,
        tint(brass, 0.84),
        16,
        [
          [-0.012, 0.0154],
          [-0.014, 0.0162],
          [-0.02, 0.0163],
          [-0.023, 0.0149],
        ],
        (p, a) => {
          p.gloss = 3.1
          p.y += 0.0016 * sin(a)
        },
      )
  }
  return flex
}

export function sleeveAndHand(g, spine, s) {
  const arm = g.bone(spine, s * 0.179, 0.339, 0.002)
  const fore = g.bone(arm, s * 0.012, -0.391, 0.004)
  const hand = g.bone(fore, 0, -0.403, 0)
  if (!g.template) sleeve(g, spine, arm, fore, s)
  const flex = palm(g, hand, s)
  return { arm, fore, hand, flex }
}
