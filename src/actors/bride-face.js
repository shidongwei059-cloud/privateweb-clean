import { CatmullRomCurve3, Vector3 } from 'three'
import { PI, sin, cos, abs, min, max, pow, lerp, smoothstep, bell, sides, hair, tint } from './rig.js'

// A section is [height, half width, forward extent, nape] in mm relative
// to the neck. The second part of the mandible hangs below that joint.
const profile = [
  [242, 1, -2, 5],
  [235, 33, 33, 49],
  [216, 60, 69, 78],
  [192, 74, 83, 97],
  [168, 78, 90, 105],
  [143, 79, 93, 107],
  [124, 78, 89, 106],
  [109, 77, 92, 100],
  [96, 77, 91, 96],
  [82, 75, 87, 88],
  [68, 70, 89, 84],
  [54, 66, 89, 73],
  [42, 63, 87, 60],
  [31, 57, 83, 39],
  [22, 51, 83, 15],
  [10, 43, 85, -16],
  [2, 35, 84, -30],
  [-6, 24, 81, -48],
  [-11, 12, 76, -61],
  [-13, 1, 69, -68],
]

function sections() {
  const bands = []
  for (let i = 0; i < profile.length - 1; i++) {
    const a = profile[i],
      b = profile[i + 1]
    const n = Math.ceil((a[0] - b[0]) / (a[0] > 170 ? 10 : 2.45))
    for (let j = 0; j < n; j++) bands.push(a.map((v, k) => lerp(v, b[k], j / n)))
  }
  bands.push(profile.at(-1))
  return bands
}
const rows = sections()

// A moving light should pick out separate brow bones, spherical corneas,
// lids, nostrils, teeth and the rim of a recessed, almost black throat.
function relief(x, h, p) {
  const r = abs(x)
  const eye = r - (x > 0 ? 30.9 : 32.2)
  const lid = h - 123 + (x > 0 ? 0.7 : -0.35) - eye * 0.065
  const iris = Math.hypot(eye / 14.2, lid / 7.6)
  const orbit = bell(eye / 20)
  const lower = bell((h - 101) / 12)
  let d = -10.6 * orbit * bell(lid / 13)
  d += 8.2 * bell(eye / 25) * bell((h - 143 + 0.12 * eye) / 11)
  d += 10.3 * orbit * lower - 7.7 * bell((r - 44) / 14) * bell((h - 69) / 24)
  if (iris < 1.72) {
    const wet = 1 - smoothstep(iris, 0.75, 1.1)
    d += 10.4 * Math.sqrt(max(0, 1 - (eye * eye + lid * lid) / 234)) * (1 - smoothstep(iris, 0.91, 1.35))
    d += 2.25 * bell((iris - 1.095) / 0.16) - 1.75 * bell((iris - 1.32) / 0.15)
    p.gloss = 1 + wet * 3.25
    p.glow = 0.47 * wet
  }
  d += 10.8 * bell(x / 9) * bell((h - 108) / 29)
  d += 20.8 * bell((x + 0.85) / 10.7) * bell((h - 91) / 11.6)
  d += 12.6 * bell((r - 11) / 5.8) * bell((h - 86) / 6.4)
  d -= 7 * bell((r - 9) / 4) * bell((h - 84) / 2.7)
  d -= 3.3 * bell((r - 18 + (h - 82) * 0.39) / 3.5) * bell((h - 79) / 10)
  d += 3 * bell((r - 3.1) / 2.8) * bell((h - 76) / 7)
  const cx = x + 1.5
  const mouth = pow(pow(abs(cx) / (22.8 + 0.038 * (h - 42)), 2.6) + pow(abs(h - 41.6) / 22.3, 2.6), 1 / 2.6)
  const depth = 1 - smoothstep(mouth, 0.72, 1.04)
  d += (7.3 + 2.6 * bell(cx / 11)) * bell((mouth - 1.119) / 0.16)
  d -= 3.2 * bell((mouth - 1.43) / 0.12)
  d -= 4.1 * bell((r - 27.6 + 0.23 * (h - 59)) / 4.1) * bell((h - 57) / 19)
  d += 3.6 * bell(cx / 21) * bell((h - 5) / 7)
  if (mouth < 1.43) {
    const teeth = max(bell((h - 58.8 - 0.011 * cx * cx) / 6.71), bell((h - 23 + 0.007 * cx * cx) / 5.75))
    d -= depth * (31 - 25 * teeth)
    d += teeth * bell(cx / 24) * (1.43 * cos(1.048 * cx) + 1.32)
    p.gloss = (1 - depth) * 1.85 + depth * 1.63 * teeth
    p.light *= 1 - depth * (1 - teeth) * 0.98
  }
  return d
}

function neckAndHair(g, skull, bone) {
  g.loft(
    skull,
    6,
    [0.6, 0.65, 0.71],
    23,
    [
      [0.122, 0.048, 0.054, 0.021],
      [0.076, 0.054, 0.064, 0.017],
      [0.028, 0.051, 0.052, 0.016],
      [-0.028, 0.055, 0.051, 0.024],
      [-0.078, 0.062, 0.057, 0.034],
      [-0.116, 0.082, 0.067, 0.042],
    ],
    (p, a, j) => {
      const sine = sin(a)
      const tendon = bell((abs(sine) - (0.52 - 0.046 * j)) / 0.19)
      p.z -= 0.005 * cos(a) * tendon
      p.light = (0.45 + 0.49 * smoothstep(j, 1, 4)) * (1 - 0.39 * smoothstep(j, 3, 5))
      p.other = skull.parent
      p.weight = smoothstep(j, 0, 5)
    },
  )
  // Hair starts at the crown. Part it unevenly over one eyebrow and let
  // the longer locks follow a separate bone, away from the open mouth.
  g.loft(
    skull,
    7,
    tint(hair, 1.27),
    30,
    [
      [0.251, 0.002, 0.003],
      [0.245, 0.034, 0.046],
      [0.221, 0.064, 0.081],
      [0.199, 0.079, 0.097],
      [0.184, 0.087, 0.108],
      [0.174, 0.089, 0.111],
      [0.162, 0.087, 0.113],
    ],
    (p, a, j) => {
      const drop = smoothstep(j, 3, 6)
      p.y -= drop * ((1 - smoothstep(cos(a), 0.31, 0.84)) * 0.168 + 0.011 * sin(a * 3) + 0.006 * cos(a * 7))
      p.z += drop * 0.011
      p.y += drop * 0.014 * smoothstep(cos(a), 0.5, 0.94)
      p.gloss = 0.11
    },
  )
  for (const s of sides) {
    for (let i = 0; i < 21; i++) {
      const t = i / 20,
        k = sin(i * 173 + s * 35),
        length = 0.57 + 0.17 * t + 0.077 * k
      const points = Array.from({ length: 12 }, (_, j) => {
        const f = j / 11,
          root = 1 - smoothstep(f, 0, 0.3)
        const x = 0.074 - 0.018 * t + 0.018 * sin(PI * t) + k * 0.003
        const z = -0.163 + t * 0.279
        return [
          s * ((1 - root) * x + 0.039 * root + 0.009 * sin(9 * f + t * 13) + 0.033 * smoothstep(f, 0.39, 0.8)),
          0.212 - length * f,
          lerp(z * (0.51 + 0.46 * smoothstep(f, 0.25, 0.51)), -0.061 + 0.084 * t, root) - f * 0.015 * k,
          (0.0031 + 0.0057 * t + 0.0015 * k) * (1 - 0.99 * f ** 2),
        ]
      })
      g.strand(skull, 7, tint(hair, 0.64 + 1.09 * t), points, 4, (p, a, j) => {
        p.other = bone
        p.weight = smoothstep(j, 4, 9)
        p.gloss = 0.72 + 0.63 * cos(a)
      })
    }
    // Damp hair clings to the temples. Sparse flyaways are thinner,
    // irregular Catmull-Rom strands that catch a grazing light.
    for (let i = 0; i < 19; i++) {
      const w = sin(79 * i + s * 16),
        q = cos(278 * i + s)
      const arc = new CatmullRomCurve3([
        new Vector3((0.017 + 0.021 * w) * s, 0.202, -0.074),
        new Vector3((0.037 + 0.019 * w) * s, 0.17, -0.095 + 0.009 * q),
        new Vector3((0.053 + 0.008 * w) * s, 0.129, -0.084 + 0.011 * w),
        new Vector3((0.054 + 0.013 * q) * s, 0.076, -0.08 - 0.021 * q),
        new Vector3((0.056 + 0.011 * w) * s, 0.015, -0.082 + 0.013 * w),
        new Vector3((0.071 + 0.023 * q) * s, -0.082 - 0.051 * w, -0.104 + 0.013 * w),
      ])
      const width = 0.00072 + 0.00044 * w
      g.strand(
        skull,
        7,
        tint(hair, 1 + q * 0.36),
        arc.getPoints(14).map((v, j) => [v.x, v.y, v.z, width * (1.12 - j / 13)]),
        3,
        (p, a, j) => {
          p.gloss = 0.57 + 0.34 * cos(a)
          p.other = bone
          p.weight = smoothstep(j, 10, 16)
        },
      )
    }
  }
}

export function portrait(g, b, jaw, tint, sculpt) {
  // A denser grid across the front gives the nose and lips a readable
  // profile while spending almost no vertices on the back of the head.
  g.loft(
    b,
    9,
    tint,
    70,
    rows,
    (p, a, j) => {
      const [h, width, front, back] = rows[j]
      const t = (a * 2) / PI
      a *= 0.622 + 0.378 * t * t
      const x = width * sin(a)
      const c = max(0, cos(a))
      p.x = x * 0.001
      p.y = h * 0.001
      p.light =
        (1 - 0.68 * smoothstep(abs(t), 0.41, 0.97)) *
        (1 - 0.69 * smoothstep(h, 124, 166)) *
        (1 - 0.35 * smoothstep(-h, -0.5, 11))
      const base = (front - back) / 2 + (front + back) * 0.5 * pow(c, 0.61)
      const d = sculpt(x, h, p)
      p.z = -(base + d * c) * 0.001
      p.other = jaw
    },
    -PI / 2,
    PI,
  )
  // Close the cranium behind the temples without reprojecting the face.
  g.loft(
    b,
    7,
    hair,
    14,
    rows,
    (p, a, j) => {
      const [h, width, front, back] = rows[j]
      p.x = 0.001 * width * sin(a)
      p.y = 0.001 * h
      p.z = -0.0005 * (front - back + (front + back) * cos(a))
      p.other = jaw
      p.weight = 0.68 * (1 - smoothstep(h, 43, 81))
    },
    PI / 2,
    PI,
  )
}

export function bridalFace(g, b, tresses) {
  const jaw = g.bone(b, 0, 0.103, -0.009)
  if (!g.template) neckAndHair(g, b, tresses)
  portrait(g, b, jaw, [0.83, 1.02, 1.24], (x, h, p) => {
    const depth = relief(x, h, p)
    p.u = 0.501 - x / 156.8
    p.v = h < 130 ? (155.8 - h) / 157 : 0.16433 * max(0, (176 - h) / 46)
    const hinge = 1 - smoothstep(h, 21, 62)
    const chin = 1 - smoothstep(h, 43, 81)
    p.weight = lerp(hinge, chin * 0.68, smoothstep(abs(x), 15, 43))
    return depth
  })
  // Fine strands bridge the parted lips. Their far ends follow the
  // mandible so the gap really widens, even from a side angle.
  for (const i of [-1, 1]) {
    const x = i * 0.0165
    g.strand(
      b,
      9,
      [1.42, 1.13, 1.02],
      [
        [x, 0.058, -0.095, 0.00067],
        [x + i * 0.0016, 0.054, -0.094, 0.00028],
        [x + i * 0.0021, 0.042, -0.091, 0.00019],
        [x + i * 0.0017, 0.032, -0.09, 0.00024],
        [x + i * 0.0013, 0.027, -0.09, 0.00064],
      ],
      4,
      (p, a, j) => {
        p.u = 0.386 + 0.002 * sin(a)
        p.v = 0.287 + j * 0.001
        p.other = jaw
        p.weight = j / 4
        p.gloss = 4.4
      },
    )
  }
  return (time, open, terror) => {
    const tremor = sin(time * 33.7) * cos(time * 4.6)
    jaw.rotation.x = 0.237 * (1 - open) - terror * 0.094 + tremor * (0.006 + 0.023 * terror)
    jaw.rotation.y = 0.037 * sin(time * 3.8) - 0.054 * terror
    jaw.position.z = -0.009 + 0.014 * (1 - open) - 0.005 * terror
    jaw.position.y = 0.103 - 0.01 * terror
  }
}
