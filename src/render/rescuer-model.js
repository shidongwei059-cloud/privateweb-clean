import { Figure, PI, abs, sin, cos, tint, smoothstep, bell, sides } from '../actors/rig.js'
import { arm, coat, legs } from '../actors/wardrobe.js'
import { head } from '../actors/head.js'

// The hands are closest to the child's eyes. Use denser cross sections
// for their silhouettes, keeping the original folds and skin weights.
class RescuerFigure extends Figure {
  loft(b, tile, rgb, n, ...shape) {
    super.loft(b, tile, rgb, this.sleeves && tile === 6 ? 2 * n : n, ...shape)
  }
  vertex(b, tile, rgb, p) {
    if (this.sleeves && tile === 6) {
      p.gloss = (p.gloss ?? 1) * 1.31
      p.u = 0.16 + 0.58 * p.u
      p.v = 0.17 + 0.66 * p.v
      if (p.y < -0.19) {
        // Project the skin over the palm, with two curved folds above the thumb pad.
        const y = -p.y - 0.266
        const fold = bell((y - 0.052 + 0.23 * p.z) / 0.004) + bell((y - 0.073 - 0.16 * p.z) / 0.004)
        p.u = 0.307 + 3.7 * p.z
        p.v = 0.166 + 2.95 * y
        p.light *= 0.76 * (1 - 0.41 * fold * smoothstep(p.x, 0, 0.018))
      } else if (p.y < 0.018) {
        const pad = smoothstep(-p.y, 0.018, 0.089)
        p.light *= 0.85 + 0.1 * pad
        rgb = [rgb[0], rgb[1] * (1 - 0.135 * pad), rgb[2] * (1 - 0.13 * pad)]
      }
    }
    super.vertex(b, tile, rgb, p)
  }
}

// In the memory both hands are free. Cut a second copy of the investigator's
// articulated sleeve, reversing triangle winding along with its bind pose.
function sleeve(g, spine, side) {
  const vertex = g.pos.length
  const first = g.bones.length
  const near = g.idx.length,
    far = g.distant.length
  const limb = arm(g, spine, -1, false, false, 1)
  if (side === 1) {
    for (let i = first; i < g.bones.length; i++) {
      const b = g.bones[i]
      b.rest.x *= -1
      b.position.x *= -1
    }
    for (let i = vertex; i < g.pos.length; i += 3) g.pos[i] *= -1
    for (const [indices, start] of [
      [g.idx, near],
      [g.distant, far],
    ]) {
      for (let i = start; i < indices.length; i += 3) {
        const a = indices[i]
        indices[i] = indices[i + 1]
        indices[i + 1] = a
      }
    }
  }
  return { ...limb, side }
}

// Lift the inner brows on the male portrait and open the existing mouth
// crease into two skinned edges. The corners stay attached when he speaks.
function portrait(g, skull) {
  const start = g.pos.length / 3,
    near = g.idx.length,
    far = g.distant.length
  const facePose = head(g, skull, false, 0)
  const [leftEye, , , rightEye, , , jaw] = skull.children
  const brows = g.bone(skull, 0, 0.141, -0.081)
  const lips = new Map()
  for (let i = start, n = g.pos.length / 3; i < n; i++) {
    if (
      g.joints[i * 4] !== skull.idInRig ||
      g.uv[i * 2] < 1 / 3 ||
      g.uv[i * 2] > 2 / 3 ||
      g.uv[i * 2 + 1] < 2 / 3
    )
      continue
    const x = g.pos[i * 3] - skull.rest.x
    const y = g.pos[i * 3 + 1] - skull.rest.y
    const z = g.pos[i * 3 + 2] - skull.rest.z
    const d = abs(x)
    if (y > 0.128 && y < 0.185) {
      const arch = smoothstep(y, 0.128, 0.136) * smoothstep(0.185 - y, 0, 0.041)
      const inner = bell((d - 0.014) / 0.021)
      g.pos[i * 3 + 1] += arch * (0.0073 * inner - 0.0031 * bell((d - 0.052) / 0.018))
      g.joints[i * 4 + 1] = brows.idInRig
      const weight = Math.round(65535 * inner * arch)
      g.weights[i * 4] = 65535 - weight
      g.weights[i * 4 + 1] = weight
    }
    const cheek = bell((d - 0.042) / 0.019) * bell((y - 0.092) / 0.018)
    g.colors[i * 3] *= 1 + 0.22 * cheek
    if (y < 0.04 || y > 0.062 || d >= 0.029) continue
    const arch = 1 - smoothstep(d, 0.012, 0.029)
    g.pos[i * 3 + 1] += 0.0017 * (1 - arch) * bell((y - 0.046) / 0.008)
    if (y > 0.0461) {
      g.weights[i * 4 + 1] = Math.round(g.weights[i * 4 + 1] * (1 - arch))
      g.weights[i * 4] = 65535 - g.weights[i * 4 + 1]
      continue
    }
    if (abs(y - 0.046) > 0.0001) continue
    const weight = g.weights[i * 4 + 1] / 65535
    const j = g.pos.length / 3
    const edge = {
      x,
      y: g.pos[i * 3 + 1] - skull.rest.y,
      z,
      u: (3 * g.uv[i * 2] - 1.017) / 0.966,
      v: (3 * (1 - g.uv[i * 2 + 1]) - 0.017) / 0.966,
      other: jaw,
      weight: weight * (1 - arch),
    }
    g.vertex(skull, 1, g.colors.slice(i * 3, i * 3 + 3), edge)
    lips.set(i, { j, edge, weight })
  }
  for (const [indices, first] of [
    [g.idx, near],
    [g.distant, far],
  ]) {
    for (let i = first; i < indices.length; i += 3) {
      const isUpper = [0, 1, 2].some((k) => g.pos[indices[i + k] * 3 + 1] - skull.rest.y > 0.0485)
      if (isUpper) for (let k = i; k < i + 3; k++) if (lips.has(indices[k])) indices[k] = lips.get(indices[k]).j
    }
  }
  const cols = [...lips.values()]
  const folds = [
    [0, 0, 1],
    [0.0015, 0.04, 0.68],
    [0.009, 0.22, 0.13],
    [0.018, 0.48, 0.04],
    [0.009, 0.82, 0.14],
    [0.0015, 0.96, 0.61],
    [0, 1, 1],
  ]
  g.loft(
    skull,
    6,
    [0.46, 0.093, 0.079],
    cols.length - 1,
    folds,
    (p, a, j) => {
      const { edge, weight } = cols[Math.round((1 - p.u) * (cols.length - 1))]
      const [depth, f, light] = folds[j]
      p.x = edge.x
      p.y = edge.y
      p.z = edge.z + depth
      p.other = jaw
      p.weight = edge.weight + (weight - edge.weight) * f
      p.light = light
    },
    0,
    1,
  )
  for (const side of sides) {
    for (let i = 0; i < 3; i++) {
      const x = (0.0039 + 0.0075 * i) * side
      g.form(
        skull,
        6,
        [1.12, 0.99, 0.83],
        x,
        0.0452 + 0.00044 * i,
        -0.082 + 9 * x * x,
        0.0044,
        0.0046,
        0.0027,
        8,
        4,
      )
    }
  }
  // A tiny catchlight on the globe travels with the eye, behind both lids.
  for (const globe of [leftEye, rightEye]) {
    g.form(globe, 6, [5.2, 4.6, 3.8], -0.0024, 0.0014, -0.01996, 0.00094, 0.00081, 0.00036, 7, 4, { glow: 1.1 })
  }
  return { facePose, jaw, brows }
}

// Faded blue canvas, a short curved peak and an old brass miner's lamp.
// These fittings use the investigator's cloth atlas and the skull joint.
function cap(g, b) {
  const canvas = [0.48, 0.69, 0.93],
    piping = tint(canvas, 1.55)
  const seam = []
  g.loft(
    b,
    7,
    canvas,
    48,
    [
      [0.267, 0.001, 0.001, 0.005],
      [0.265, 0.054, 0.067, 0],
      [0.256, 0.081, 0.092, -0.002],
      [0.247, 0.093, 0.111, -0.002],
      [0.237, 0.098, 0.119, 0.001],
      [0.213, 0.097, 0.122, 0.007],
      [0.195, 0.093, 0.116, 0.008, 0, 0.72],
      [0.192, 0.091, 0.115, 0.009, 0, 0.44],
      [0.19, 0.095, 0.119, 0.009],
      [0.17, 0.095, 0.118, 0.009],
      [0.168, 0.094, 0.116, 0.009, 0, 0.51],
      [0.17, 0.076, 0.086, 0.009, 0, 0.27],
    ],
    (p, a, j) => {
      const ripple = sin(8 * a + 0.4 * j) + 0.46 * cos(13 * a - j)
      const cloth = 0.0013 * ripple
      p.y += 0.005 * sin(a) + 0.002 * sin(3 * a) - 0.011 * (1 - cos(a)) * smoothstep(j, 5, 9)
      p.x += cloth * sin(a)
      p.z -= cloth * cos(a)
      p.light *= 0.87 + 0.096 * ripple
      p.gloss = 0.29
      if (j === 9) seam.push([p.x, p.y, p.z, 0.00144])
    },
  )
  g.strand(b, 7, piping, seam, 4)
  const rim = []
  g.loft(
    b,
    7,
    tint(canvas, 0.64),
    32,
    [
      [0, 1],
      [1, 0.89],
      [1, 0.61],
      [0, 0.33],
    ],
    (p, a, j) => {
      const front = j === 1 || j === 2
      const reach = cos(a)
      p.x = 0.094 * sin(a)
      p.z = 0.003 - (front ? 0.161 : 0.089) * reach
      p.y = 0.14 + 0.042 * reach + 0.005 * sin(a) - (front ? 0.008 * reach : 0) - (j >= 2 ? 0.004 : 0)
      p.gloss = 0.33
      if (j === 1) rim.push([p.x, p.y, p.z, 0.002])
    },
    -PI / 2,
    PI,
  )
  g.strand(b, 7, piping, rim, 5)
  const iron = [0.18, 0.145, 0.12],
    copper = [2.32, 1.42, 0.68]
  const bezel = [
    [0.106, 0.018, iron],
    [0.119, 0.025, iron],
    [0.126, 0.025, iron],
    [0.128, 0.026, copper],
    [0.132, 0.025, copper],
    [0.133, 0.021, copper],
    [0.13, 0.019, iron],
    [0.131, 0.018, [4.2, 3.2, 1.72]],
    [0.132, 0.008, [5, 4.1, 2.1]],
    [0.133, 0, [8, 5.2, 2.4]],
  ]
  const band = iron.slice()
  g.loft(b, 7, band, 28, bezel, (p, a, j) => {
    const [d, r, c] = bezel[j]
    p.x = 0.011 + r * sin(a)
    p.z = -d - 0.11 * p.x
    p.y = 0.211 + r * cos(a)
    p.glow = j >= 7 ? 0.45 + 0.52 * (j - 7) : 0
    p.gloss = j >= 7 ? 5 : 2
    p.u = 0.52 + 1.3 * r * sin(a)
    p.v = 0.56 + 1.3 * r * cos(a)
    for (let k = 0; k < 3; k++) band[k] = c[k]
    p.light = 1
  })
  for (let i = 0; i < 4; i++) {
    const a = 0.25 * PI + i * 0.5 * PI
    g.form(
      b,
      7,
      iron,
      0.011 + 0.0227 * sin(a),
      0.211 + 0.0227 * cos(a),
      -0.134 - 0.0025 * sin(a),
      0.00145,
      0.00145,
      0.0013,
      8,
      4,
      { gloss: 2.91 },
    )
  }
  for (const s of sides) {
    g.form(b, 7, copper, s * 0.085, 0.161 + 0.006 * s, -0.04, 0.0078, 0.006, 0.006, 10, 6, { gloss: 2.6 })
    for (let i = 0; i < 12; i++) {
      const a = 0.01 * sin(i * 71)
      g.strand(
        b,
        7,
        tint(canvas, 0.69 + 0.43 * sin(i * 11)),
        [
          [s * 0.079, 0.17, -0.041 + a, 0.00068],
          [s * 0.081, 0.134 + 0.006 * sin(i), -0.034 + a, 0.00055],
          [s * 0.078, 0.115 + 0.009 * cos(i), -0.025 + a, 0.00008],
        ],
        3,
      )
    }
  }
}

export function rescuerModel(material) {
  const g = new RescuerFigure()
  const hip = g.bone(null, 0, 0.91, 0)
  const spine = g.bone(hip, 0, 0.23, 0)
  const skull = g.bone(spine, 0, 0.393, -0.032)
  g.sleeves = true
  const arms = sides.map((s) => sleeve(g, spine, s))
  g.sleeves = false
  const lower = sides.map((s) => legs(g, hip, s, false))
  const face = portrait(g, skull)
  const collar = g.pos.length / 3
  coat(g, hip, spine, false, 1, skull)
  // Keep the throat under the chin in shade as he bends into the light.
  for (let i = collar; i < g.pos.length / 3; i++) {
    if (g.uv[2 * i] < 1 / 3 && g.uv[2 * i + 1] < 1 / 3) {
      const light = 0.36 + 0.37 * smoothstep(g.pos[3 * i + 1] - spine.rest.y, 0.356, 0.39)
      for (let c = 0; c < 3; c++) g.colors[i * 3 + c] *= light
    }
  }
  cap(g, skull)
  const body = g.bind(material)
  body.rotation.y = PI
  return { body, hip, spine, skull, arms, lower, ...face }
}
