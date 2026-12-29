export { weddingDress } from './cloth-wedding.js'
import { fingers } from './cloth-hands.js'
import {
  PI,
  sin,
  cos,
  abs,
  pow,
  max,
  TAU,
  lerp,
  smoothstep,
  clamp,
  tint,
  soot,
  brass,
  silk,
  panel,
  bell,
  sides,
} from './rig.js'

const jackets = [
  [1.13, 0.88, 0.58],
  [0.55, 0.83, 1.16],
  [0.61, 0.84, 0.53],
  [1.08, 0.4, 0.35],
]
const overalls = [0.337, 0.508, 0.579],
  leather = [0.18, 0.115, 0.085]

// 陈有生 is identified on the missing-person notice by his work jacket
// and this bunch of keys. The loop and the worn fob stay with the belt.
function keys(g, hip) {
  const fob = g.bone(hip, 0.119, 0.052, -0.144)
  const oxidised = [1.49, 0.88, 0.37]
  const metal = (p) => {
    p.gloss = 3.91
  }
  g.strand(
    hip,
    7,
    leather,
    [
      [0.094, 0.116, -0.084, 0.013],
      [0.116, 0.094, -0.133, 0.012],
      [0.119, 0.068, -0.142, 0.012],
      [0.119, 0.054, -0.142, 0.011],
      [0.113, 0.058, -0.126, 0.01],
    ],
    6,
  )
  g.form(hip, 7, oxidised, 0.119, 0.074, -0.151, 0.006, 0.006, 0.003, 7, 3, { gloss: 3.4 })
  const ring = (x, y, z, r, wire, hue, n) => {
    const path = Array.from({ length: n + 1 }, (_, j) => {
      const a = (j * TAU) / n
      return [x + cos(a) * r, y + sin(a) * r, z, wire]
    })
    g.strand(fob, 7, hue, path, 4, metal)
  }
  ring(0, -0.021, 0, 0.024, 0.002, [1.04, 1.03, 0.97], 16)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.014
    const y = -0.046 + i * i * 0.004
    const z = 0.004 * i
    const hue = i === 1 ? [0.83, 0.81, 0.74] : tint(oxidised, 1.19 + 0.42 * i)
    ring(x, y, z, 0.011, 0.0037, hue, 9)
    // Square shafts, shoulder and individually cut teeth.
    const end = -0.066 + sin(4 * i + 1) * 0.012
    g.loft(
      fob,
      7,
      hue,
      4,
      [
        [-0.01, 0.012],
        [-0.018, 0.012],
        [-0.019, 0.006],
        [end + 0.018, 0.006],
        [end + 0.017, 0.011],
        [end + 0.012, 0.011],
        [end + 0.011, 0.006],
        [end + 0.006, 0.006],
        [end + 0.004, 0.011],
        [end, 0.009],
        [end, 0.001],
      ],
      (p) => {
        p.x += x - p.y * (0.24 * i - 0.08) - (p.x < 0 && p.y < -0.019 ? p.x + 0.004 : 0)
        p.y += y
        p.z = z + 0.003 * Math.sign(p.z)
        metal(p)
      },
      PI / 4,
    )
  }
  return (phase, walk, fall, reach) => {
    fob.rotation.set(
      0.18 + 0.24 * walk * sin(phase + 0.42) + 0.29 * reach,
      -0.41 + 0.3 * walk * cos(phase),
      0.09 + 0.26 * walk * sin(2 * phase - 0.73) + 1.21 * fall,
    )
  }
}

function coat(g, hip, spine, dead, variant, skull, neck = skull) {
  const jacket = dead ? [1.29, 1.44, 1.57] : jackets[variant]
  const shirt = dead ? overalls : jacket
  const shape = [
    [0.366, 0.039, 0.045, -0.005, 0, 0.15],
    [0.358, 0.133, 0.099, 0.004, 0, 0.52],
    [0.336, 0.197, 0.12, 0.012],
    [0.298, 0.218, 0.128, 0.011],
    [0.258, 0.218, 0.135, 0.008],
    [0.21, 0.21, 0.138, 0],
    [0.181, 0.206, 0.134, -0.002],
    [0.159, 0.202, 0.131, 0],
    [0.124, 0.194, 0.127, 0],
    [0.092, 0.187, 0.124, 0],
    [0.077, 0.182, 0.123, 0],
    [0.062, 0.171, 0.122, 0.003],
    [0.007, 0.167, 0.125, 0.003],
    [-0.016, 0.177, 0.129, -0.003],
    [-0.037, 0.168, 0.121, 0.003],
    [-0.079, 0.172, 0.128, 0.003],
    [-0.105, 0.182, 0.13, 0.002],
    [-0.13, 0.188, 0.129, 0.004],
    [-0.159, 0.199, 0.138, 0.003],
    [-0.184, 0.204, 0.147, 0.003, 0, 0.84],
    [-0.215, 0.205, 0.147, 0.002],
    [-0.247, 0.208, 0.151, 0.003, 0, 0.85],
    [-0.254, 0.21, 0.153, 0.004, 0, 0.92],
    [-0.263, 0.206, 0.151, 0.003, 0, 0.76],
  ]
  const seam = []
  for (const front of [true, false]) {
    const cut = []
    // Cut the yoke separately. Its fabric runs over the shoulders, almost
    // perpendicular to the jacket front in close views from above.
    for (const yoke of [true, false]) {
      g.loft(
        spine,
        yoke || !front ? 7 : dead ? 3 : 4,
        yoke || !front ? shirt : jacket,
        front ? 32 : 24,
        yoke ? shape.slice(0, 3) : shape.slice(2),
        (p, a, j) => {
          j += yoke ? 0 : 2
          const f = j / (shape.length - 1),
            c = cos(a)
          const r = sin(a * 7 + f * 2) * 0.006 + 0.004 * sin(f * 26 + a * 9) + 0.003 * sin(a * 11 + f * 13)
          p.x += (dead ? 1.35 : 1) * sin(a) * r
          p.z -= c * r + (variant % 2 === 1 && !dead ? 0.012 * bell((p.y - 0.206) / 0.085) : 0)
          p.z -= (Math.sign(c) * pow(abs(c), 0.667) - c) * 0.137 * smoothstep(f, 0.51, 0.78)
          // Register the pocket flaps and the button placket to the cloth.
          if (front) {
            p.u = lerp(p.u, 0.5 - sin(a) * 0.5, 0.77)
            const wing = smoothstep(abs(p.u - 0.5), 0.09, 0.16) * (1 - smoothstep(abs(p.u - 0.5), 0.4, 0.47))
            const flap = wing * smoothstep(p.y, 0.076, 0.091) * (1 - smoothstep(p.y, 0.108, 0.192))
            const strip = bell((p.u - (dead ? 0.525 : 0.5)) / 0.042)
            p.z -= 0.013 * flap + 0.005 * strip
            p.light *= 1 + 0.08 * strip - 0.41 * wing * bell((p.y - 0.077) / 0.009)
            if (abs(p.u - (dead ? 0.545 : 0.5)) < 0.014 && j > (dead ? 3 : 7))
              seam.push([p.x + 0.009, p.y, p.z, 0.002])
          }
          // UVs stay within the tile even where the hem hangs far lower.
          p.v = (0.336 - p.y) / (dead ? 0.627 : 0.609)
          const opening = front ? 1 - smoothstep(abs(p.x), 0.059, 0.099) : 0
          p.v += (dead ? 0.022 : 0.062) * opening * smoothstep(p.y, 0.217, 0.339)
          if (j === 2) {
            p.y += 0.01 * opening
            p.z += 0.017 * opening
          }
          if (yoke) {
            p.light *= 1 - (dead ? 0.81 : 0.928) * opening
            p.u = 0.5 - 1.93 * p.x
            p.v = 0.5 - 1.93 * p.z
          } else if (front) {
            p.light *= 1 - 0.53 * opening * smoothstep(p.y, 0.265, 0.331)
          }
          const last = shape.length - 1
          if (dead) {
            const damp = smoothstep(f + 0.12 * sin(5 * a + 4 * f) + 0.06 * cos(13 * a), 0.49, 0.97)
            const torn = 0.029 * sin(a * 17) + 0.023 * cos(a * 7) + 0.036 * sin(a * 3)
            const hem = pow(smoothstep(j, last - 4, last), 2)
            p.y -= torn * hem
            p.v += torn * 1.26 * hem - 0.066 * smoothstep(j, last - 9, last)
            p.light *= 1 - 0.4 * damp
            p.gloss = 0.66 + 1.42 * damp
            if (j === last) cut.push(p)
          } else {
            p.y += 0.005 * sin(5 * a + 3 * f)
            p.gloss = 0.41
          }
          p.light *= (1 + 23 * r) * (0.51 + 0.49 * abs(c) ** 0.4)
          p.other = hip
          p.weight = smoothstep(-p.y, -0.04, 0.216)
        },
        front ? -PI / 2 : PI / 2,
        PI,
      )
    }
    if (dead)
      tatters(g, spine, cut, 0.085, front ? 5 : 1, (p) => {
        p.other = hip
        p.weight = smoothstep(-p.y, -0.04, 0.216)
      })
  }
  if (seam.length) {
    g.strand(spine, 7, tint(shirt, 1.13), seam, 4, (p) => {
      p.other = hip
      p.weight = smoothstep(-p.y, -0.04, 0.216)
    })
  }
  const neckColor = dead ? [0.64, 0.72, 0.69] : [1.04, 0.64, 0.49]
  // Keep the front of the throat behind the lower jaw, even when the
  // skull snaps back over the shoulders. Only the base stays on the spine.
  g.loft(
    spine,
    6,
    neckColor,
    18,
    [
      [0.461, 0.044, 0.041, 0.004],
      [0.443, 0.049, 0.046, 0.004],
      [0.421, 0.052, 0.047, 0.003],
      [0.405, 0.053, 0.049, 0.002],
      [0.393, 0.055, 0.052, 0.002],
      [0.38, 0.059, 0.054],
      [0.364, 0.064, 0.062, -0.003],
      [0.344, 0.072, 0.074],
    ],
    (p, a) => {
      if (!dead) p.z -= 0.008
      p.u *= dead ? 0.87 : 0.49
      p.v = 0.18 + 0.43 * p.v
      p.gloss = dead ? 1.21 : 0.5
      p.light = 0.73 + 0.16 * sin(7 * a)
      if (p.y >= 0.405) {
        p.primary = neck
        p.other = skull
        p.weight = smoothstep(p.y, 0.391, 0.428)
      } else {
        p.other = neck
        p.weight = smoothstep(p.y, 0.369, 0.405)
      }
    },
  )

  // Stand collar, rolled at the edge, open over the printed lapels.
  g.loft(
    spine,
    7,
    tint(soot, 0.76),
    20,
    [
      [0.384, 0.057, 0.056, -0.006],
      [0.376, 0.073, 0.074, -0.006],
      [0.363, 0.084, 0.085, -0.003],
      [0.34, 0.104, 0.101],
    ],
    (p, a) => {
      p.y -= 0.008 * pow(max(0, cos(a)), 3)
      p.gloss = 0.31
      p.u = 0.5 + p.x * 2.6
      p.v = 0.5 - p.z * 2.6
    },
  )
  const lip = []
  g.loft(
    spine,
    7,
    tint(shirt, 0.94),
    28,
    [
      [0.379, 0.072, 0.074, -0.005],
      [0.396, 0.073, 0.08, -0.006],
      [0.399, 0.078, 0.084, -0.005],
      [0.394, 0.084, 0.09],
      [0.356, 0.108, 0.099],
      [0.336, 0.122, 0.093],
    ],
    (p, a, j) => {
      const tip = smoothstep(cos(a), 0.28, 0.78)
      p.y -= 0.039 * tip - 0.004 * sin(a * 4)
      p.z -= tip * 0.021 * (1 - smoothstep(j, 3, 5))
      p.v = 0.52 + p.v * 0.36
      p.light *= 0.76 + 0.12 * sin(9 * a) - 0.33 * (j === 0)
      if (j === 2) lip.push([p.x, p.y, p.z, 0.002])
    },
    0.68,
    TAU - 1.36,
  )
  g.strand(spine, 7, tint(shirt, 1.33), lip, 4)
  if (dead) return keys(g, hip)

  // Cross-body canvas field satchel.
  const strap = (p) => {
    p.other = hip
    p.weight = smoothstep(-p.y, 0, 0.23)
  }
  for (const back of [false, true]) {
    const points = [
      [-0.142, 0.366, 0.005, 0.023],
      [-0.136, 0.342, 0.084, 0.022],
      [-0.118, 0.273, 0.126, 0.022],
      [-0.05, 0.183, 0.149, 0.022],
      [0.021, 0.075, 0.139, 0.022],
      [0.066, -0.007, 0.133, 0.022],
      [0.129, -0.101, 0.114, 0.022],
      [0.18, -0.206, 0.094, 0.02],
    ].map(([x, y, z, d]) => [x, y, z * (back ? 1.06 : -1), d])
    g.strand(spine, 7, leather, points, 6, (p, a, j) => {
      strap(p)
      p.z = lerp(points[j][2], p.z, 0.23 + smoothstep(-j, -3, 0) * 0.64)
    })
  }
  g.loft(hip, 7, [0.39, 0.25, 0.16], 16, [
    [0.078, 0.011, 0.028, 0, 0.19],
    [0.062, 0.054, 0.099, 0, 0.203],
    [0.032, 0.058, 0.114, 0, 0.204],
    [-0.028, 0.061, 0.12, 0, 0.2],
    [-0.034, 0.052, 0.109, 0, 0.197, 0.5],
    [-0.114, 0.049, 0.103, 0, 0.196],
    [-0.123, 0.038, 0.088, 0, 0.196],
    [-0.125, 0.001, 0.005, 0, 0.196],
  ])
  g.form(hip, 7, brass, 0.258, -0.021, 0, 0.006, 0.014, 0.014, 8, 4)
  g.strand(
    hip,
    7,
    tint(leather, 1.4),
    [
      [0.2, -0.027, -0.119, 0.003],
      [0.242, -0.03, -0.085, 0.003],
      [0.262, -0.032, 0, 0.003],
      [0.242, -0.03, 0.085, 0.003],
      [0.2, -0.027, 0.119, 0.003],
    ],
    5,
  )
  // Strap slider and its tongue, in the sloped plane of the strap.
  const corner = (x, y) => [
    -0.067 + 0.021 * x - 0.011 * y,
    0.207 + 0.015 * x + 0.014 * y,
    -0.151 + 0.004 * y,
    0.003,
  ]
  g.strand(
    spine,
    7,
    tint(brass, 0.72),
    [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1)],
    6,
  )
  g.strand(spine, 7, tint(brass, 0.62), [corner(0, 1), [-0.067, 0.207, -0.155, 0.002], corner(0, -1)], 4)
}

function legs(g, hip, s, dead) {
  const leg = g.bone(hip, s * 0.087, 0, 0)
  const shin = g.bone(leg, 0, -0.43, 0)
  const foot = g.bone(shin, 0, -0.41, 0)
  const pants = dead ? [0.181, 0.244, 0.272] : [0.185, 0.214, 0.247]
  const shape = [
    [0.105, 0.053, 0.067, 0.002],
    [0.061, 0.074, 0.082, 0.003],
    [0, 0.093, 0.096, 0.005],
    [-0.066, 0.096, 0.11, 0],
    [-0.121, 0.092, 0.117, -0.004],
    [-0.208, 0.086, 0.107, -0.008],
    [-0.276, 0.083, 0.095, -0.01],
    [-0.338, 0.071, 0.083, -0.01],
    [-0.358, 0.078, 0.083, -0.01],
    [-0.383, 0.071, 0.078, -0.013],
    [-0.409, 0.082, 0.091, -0.014],
    [-0.44, 0.072, 0.08, -0.013],
    [-0.461, 0.074, 0.083, -0.006],
    [-0.48, 0.065, 0.068, 0.003],
    [-0.505, 0.077, 0.078, 0.004],
    [-0.555, 0.078, 0.083, 0.007],
    [-0.61, 0.074, 0.078, 0.012],
    [-0.683, 0.064, 0.071, 0.013],
    [-0.722, 0.067, 0.069, 0.009],
    [-0.743, 0.059, 0.065, 0.006],
    [-0.759, 0.069, 0.078, 0.003],
    [-0.79, 0.072, 0.083, 0.004],
    [-0.801, 0.067, 0.073, 0.006, 0, 0.66],
  ]
  g.loft(leg, 7, pants, 20, shape, (p, a, j) => {
    const outer = s * sin(a)
    const seam = smoothstep(outer, 0.946, 1)
    const r = sin(a * 6 - j * 0.47) * 0.004 + 0.003 * sin(a * 5 + j * 2) + 0.004 * seam
    const knee = bell((p.y + 0.421) / 0.094)
    const twist = s * 0.54 + a * 4 + j * 0.42
    const damp = dead ? smoothstep(j + 1.9 * sin(3 * a + s) + 0.88 * cos(twist), 9, 19) : 0.08
    p.x += r * sin(a)
    p.y += 0.007 * sin(twist) + (0.006 + 0.008 * knee) * cos(2 * a - j * 0.99)
    p.z -= r * cos(a) + 0.009 * max(0, cos(a)) * knee
    p.light *= (0.39 + smoothstep(j, 0, 7) * 0.54 + 33 * r + 0.12 * seam) * (1 - 0.46 * damp)
    p.gloss = 0.36 + 1.91 * damp
    p.other = shin
    p.weight = smoothstep(-p.y, 0.347, 0.51)
  })

  const leather = dead ? [0.126, 0.119, 0.104] : [0.157, 0.109, 0.074]
  g.loft(
    foot,
    7,
    leather,
    20,
    [
      [0.089, 0.046, 0.057, 0.009],
      [0.039, 0.051, 0.061, 0.005],
      [0.026, 0.054, 0.067, 0.002],
      [0.012, 0.055, 0.075, -0.006],
      [-0.005, 0.056, 0.103, -0.035],
      [-0.01, 0.058, 0.126, -0.059],
      [-0.017, 0.06, 0.133, -0.064],
      [-0.03, 0.061, 0.138, -0.068],
      [-0.042, 0.062, 0.139, -0.068],
      [-0.045, 0.064, 0.14, -0.067, 0, 0.64],
      [-0.049, 0.065, 0.14, -0.067, 0, 1.72],
      [-0.051, 0.065, 0.14, -0.067, 0, 0.39],
      [-0.066, 0.065, 0.14, -0.067, 0, 0.38],
      [-0.072, 0.064, 0.14, -0.067, 0, 0.48],
      [-0.072, 0.001, 0.001, -0.067, 0, 0.69],
    ],
    (p, a, j) => {
      const toe = cos(a)
      const base = smoothstep(j, 3, 8)
      p.x *= 0.98 + 0.08 * toe
      p.x += base * (Math.sign(sin(a)) * pow(abs(sin(a)), 0.61) - sin(a)) * 0.057
      if (j < 14) p.z -= base * (Math.sign(toe) * pow(abs(toe), 0.76) - toe) * 0.14
      p.u = 0.333 + 0.35 * p.u
      p.v *= 0.65
      p.gloss = dead ? (j > 10 ? 2.92 : 1.17) : 0.72
      p.light *= 0.52 + 0.48 * smoothstep(j, 0, 5)
      p.other = shin
      p.weight = 1 - smoothstep(j, 0, 4)
    },
  )
  for (const side of sides) {
    const lace = Array.from({ length: 5 }, (_, i) => {
      const dir = i % 2 ? side : -side
      return [0.032 * dir, 0.021 - i * 0.0085, -0.059 - 0.016 * i, 0.0032]
    })
    g.strand(foot, 7, tint(soot, 1.89), lace, 4)
  }
  // In a fall the camera sees the tread and the wet underside of the heel.
  for (let i = 0; i < 7; i++) {
    const z = 0.048 - 0.037 * i
    const w = 0.043 + 0.008 * sin(i * 0.68)
    g.strand(
      foot,
      7,
      tint(soot, 0.54),
      [
        [-w, -0.072, z, 0.002],
        [0, -0.072, z - 0.016, 0.005],
        [w, -0.072, z, 0.002],
      ],
      4,
    )
  }
  return { leg, shin, foot }
}

// Start the loose threads exactly on the cut edge. Each one tapers to a
// twisted strip of cloth that follows the motion of the sleeve.
function tatters(g, bone, edge, length, salt, bind) {
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i],
      b = edge[i + 1]
    const skew = sin(i * 135.2 + salt)
    const rag = cos(i * 61 + salt)
    if (rag < -0.58) continue
    const drop = length * (0.14 + 0.86 * abs(skew) ** 3)
    const span = rag > 0.4 ? 0.88 : 0.135
    g.loft(
      bone,
      3,
      [1.08, 1.14, 1.17],
      2,
      [
        [0, 1],
        [0.27, 0.92],
        [0.69, 0.31],
        [1, 0.026],
      ],
      (p, t) => {
        const f = p.y
        const u = 0.5 + 0.5 * p.x * span + 0.24 * f * skew
        p.x = lerp(a.x, b.x, u) + f * (0.009 * skew + 0.003 * cos(t))
        p.z = lerp(a.z, b.z, u) + f * (0.008 * rag + 0.006 * sin(t))
        p.y = lerp(a.y, b.y, u) - drop * f
        p.u = 0.43 + 0.28 * skew + p.u * 0.055
        p.v = 0.76 + p.v * 0.19
        p.light = 0.55 + 0.32 * rag + 0.18 * f
        p.gloss = 1.7
        bind?.(p)
      },
      -PI / 2,
      PI,
    )
  }
}

function arm(g, spine, s, dead, bride, variant, patient = false) {
  const arm = g.bone(spine, (bride ? 0.181 : 0.186) * s, 0.296, 0)
  const fore = g.bone(arm, 0.012 * s, dead ? -0.407 : -0.315, 0.003)
  const hand = g.bone(fore, 0, dead ? -0.403 : -0.266, 0)
  const color = patient ? [2.08, 2.8, 3.48] : bride ? silk : dead ? overalls : jackets[variant]
  const rows = [
    [0.068, 0.0003, 0.0003, 0, -s * 0.018],
    [0.055, 0.048, 0.062, 0, -s * 0.012],
    [0.035, 0.068, 0.08],
    [0.013, 0.078, 0.09],
    [-0.029, 0.086, 0.094],
    [-0.067, 0.084, 0.092],
    [-0.103, 0.077, 0.085],
    [-0.151, 0.072, 0.08],
    [-0.19, 0.066, 0.076],
    [-0.216, 0.069, 0.08],
    [-0.228, 0.064, 0.072],
    [-0.247, 0.072, 0.078],
  ]
  if (dead) {
    rows.push(
      [-0.265, 0.074, 0.081],
      [-0.281, 0.067, 0.072],
      [-0.298, 0.07, 0.075],
      [-0.32, 0.073, 0.078],
      [-0.342, 0.072, 0.074],
      [-0.341, 0.067, 0.069],
      [-0.312, 0.061, 0.064],
      [-0.289, 0.038, 0.042],
    )
  } else if (bride) {
    // Long silk sleeves hang below the wrists. Fold the embroidered edge
    // back into a deep, dark lining so one can see inside a raised sleeve.
    rows.push(
      [-0.281, 0.077, 0.086, 0.006],
      [-0.307, 0.074, 0.083, 0.009],
      [-0.33, 0.081, 0.094, 0.012],
      [-0.36, 0.078, 0.091, 0.016],
      [-0.398, 0.087, 0.102, 0.023],
      [-0.461, 0.091, 0.115, 0.032],
      [-0.517, 0.098, 0.13, 0.046],
      [-0.529, 0.101, 0.134, 0.049],
      [-0.534, 0.104, 0.137, 0.051],
      [-0.573, 0.11, 0.144, 0.055],
      [-0.58, 0.11, 0.144, 0.055],
      [-0.583, 0.108, 0.142, 0.055],
      [-0.579, 0.104, 0.138, 0.055],
      [-0.554, 0.099, 0.133, 0.052],
      [-0.495, 0.081, 0.112, 0.045],
      [-0.437, 0.063, 0.077, 0.024],
      [-0.419, 0.017, 0.02],
    )
  } else {
    rows.push(
      [-0.26, 0.067, 0.074],
      [-0.296, 0.071, 0.074],
      [-0.318, 0.074, 0.08, 0.006],
      [-0.334, 0.065, 0.071],
      [-0.355, 0.071, 0.081],
      [-0.367, 0.066, 0.069],
      [-0.404, 0.068, 0.073],
      [-0.448, 0.059, 0.067],
      [-0.486, 0.058, 0.063],
      [-0.512, 0.063, 0.067],
      [-0.529, 0.059, 0.063],
      [-0.536, 0.046, 0.049],
      [-0.541, 0.048, 0.052],
      [-0.571, 0.046, 0.05],
      [-0.574, 0.044, 0.048],
      [-0.572, 0.039, 0.043],
      [-0.541, 0.023, 0.026],
    )
  }
  const seam = [],
    torn = []
  const bind = (p) => {
    if (p.y > -0.123) {
      p.other = spine
      p.weight = smoothstep(p.y, -0.088, 0.094) * (0.51 - 0.23 * sin(p.x * s * 16))
    } else {
      p.other = fore
      p.weight = smoothstep(fore.position.y - p.y, -0.074, 0.071)
    }
  }
  g.loft(arm, bride ? 8 : 7, color, patient ? 36 : dead || bride ? 24 : 16, rows, (p, a, j) => {
    if (patient) {
      // The striped cloth is cut from a flat panel. Preserve the stripe
      // width over the shoulder cap instead of converging at its pole.
      p.cotton = true
      p.u = 0.39 + 0.093 * Math.asin(clamp(10.1 * p.x - s * 3.4 * p.z, -0.97, 0.97))
      p.v = 0.11 + 0.78 * p.v
    }
    const h = -p.y
    const relaxed = smoothstep(h, -0.06, 0.03)
    const tension = smoothstep(h, 0.038, 0.27) * (1 - smoothstep(h, 0.36, 0.56))
    const long = sin(a * 6 + h * 7 + s) + 0.55 * sin(a * 9 - 4 * h)
    const fold = 0.0054 * long * relaxed + tension * 0.007 * cos(3 * a + 53 * h)
    p.x += 0.012 * s * smoothstep(h, 0, 0.35) + sin(a) * fold
    p.z -= cos(a) * fold
    p.y += (0.009 * relaxed + 0.009 * tension) * sin(a * 2 + 13 * h + s) + 0.004 * cos(a * 5 + h * 21)
    p.light = (0.93 + 21 * fold) * (0.71 + 0.29 * s * sin(a))
    if (dead) {
      const fray = smoothstep(j, 12, 16) * (1 - smoothstep(j, 17, 19))
      const cut = 0.021 * sin(4 * a - s) + 0.017 * cos(a * 9) + 0.019 * sin(11 * a + s)
      p.y += cut * fray + (s === 1 ? -0.033 : 0.003) * fray
      const damp = smoothstep(j + 2 * sin(a * 4 + 11 * h), 8, 16)
      p.light *= 1.18 - 0.63 * damp
      p.gloss = 0.81 + damp * 1.6
      if (j === 16) torn.push(p)
      if (j > 16) {
        p.gloss = 0.06
        p.light *= 0.34 - 0.1 * (j - 17)
      }
    } else if (bride) {
      p.u = panel(a)
      p.v = j <= 19 ? (0.86 * p.v * 28) / 19 : [0.888, 0.969, 0.984, 0.998, 0.98, 0.89, 0.7, 0.54, 0.47][j - 20]
      p.light *= j <= 22 ? 1.13 : 0.53 * (1 - smoothstep(j, 23, 28))
      p.gloss = j < 20 ? 0.73 : j < 24 ? 1.61 : 0.08
    } else {
      p.y = lerp(p.y, -h + 0.002 * cos(2 * a), smoothstep(j, 20, 24))
      p.light *= j < 23 ? 1 : j < 27 ? 0.75 : 0.22
      p.gloss = 0.44
    }
    if (abs(a - (s * PI) / 2) < 0.01 && j > 0 && j < (dead ? 17 : 23)) {
      seam.push([p.x, p.y, p.z, bride ? 0.0016 : 0.0023, p.light])
    }
    bind(p)
  })
  if (dead) tatters(g, arm, torn, 0.109, 3 * s, bind)
  g.strand(arm, 7, bride ? tint(brass, 0.64) : tint(color, 1.32), seam, 4, bind)
  const flex = fingers(g, hand, s, dead, bride)
  return { arm, fore, hand, flex }
}

function step(side, pose, height, run, limp, fallen, kneel) {
  const { leg, shin, foot, amount } = pose
  const swing = max(0, sin(run))
  const bend = max(fallen, kneel)
  const travel = swing > 0 ? cos(run) : lerp(cos(run), (Math.asin(cos(run)) * 2) / PI, 0.68)
  const reach = (limp ? 0.196 : 0.31) * travel * amount
  const lift = (limp ? 0.022 : 0.076) * pow(swing, 1.25) * amount
  const toe = -swing * (0.13 + 0.29 * cos(run)) * amount
  const sole = lerp(toe, fallen ? 1.31 + side * 0.13 : side === 1 ? 0 : -1.26, bend)

  // Place the lowest edge of the turning boot at the ground. Standing,
  // kneeling on a toe and landing on a heel all have different ankle heights.
  const support = max(
    0.072 * cos(sole) + (sole < 0 ? -0.207 : 0.073) * sin(sole),
    0.077 * cos(sole) + (sole < 0 ? -0.19 : 0.032) * sin(sole),
  )
  const bank = side * (0.038 + 0.31 * fallen)
  const yaw = -side * (0.051 + 0.175 * fallen)
  const dy = ((bend ? leg.parent.position.y : height) - support - lift) / cos(bank)
  const dz = lerp(
    reach + side * (1 - amount) * 0.043,
    fallen ? (side === 1 ? -0.574 : -0.813) : side === 1 ? -0.55 : 0.12,
    bend,
  )
  const thigh = -shin.position.y,
    calf = -foot.position.y
  const flex = Math.acos(clamp((dy * dy + dz * dz - thigh * thigh - calf * calf) / (2 * thigh * calf), -1, 1))
  const hip = Math.atan2(-dz, dy) + Math.atan2(calf * sin(flex), thigh + calf * cos(flex))

  // Rotate the whole leg plane outward, then undo its bank at the ankle.
  leg.rotation.set(-leg.parent.rotation.x, yaw, bank)
  leg.rotateX(hip)
  shin.rotation.x = -flex
  foot.rotation.set(flex - hip, -side * (0.045 + 0.25 * fallen), -bank, 'XZY')
  foot.rotateX(sole)
}

export { coat, arm, legs, step }
