import { sides, sin, cos, abs, min, max, lerp, clamp, smoothstep, bell, PI, tint } from './rig.js'
import { mouth } from './usher-mouth.js'
import { headwear } from './usher-cap.js'

// Landmarks on the lip contour of the 1254 px skin, in pixels from the
// centre line. Each column carries a pair of boundaries, palate and jaw.
// The corners coincide, leaving one opening even when the jaw dislocates.
const upper = [
  [0, 598],
  [89, 595],
  [173, 589],
  [251, 582],
  [316, 572],
  [375, 562],
  [421, 548],
  [454, 534],
  [481, 521],
  [500, 508],
  [519, 491],
  [533, 475],
  [544, 461],
]
const lower = [
  [0, 880],
  [98, 880],
  [178, 876],
  [238, 868],
  [288, 855],
  [334, 834],
  [371, 804],
  [403, 765],
  [430, 716],
  [455, 654],
  [477, 578],
  [507, 519],
  [544, 461],
]
const heights = [
  [
    230, 217, 197, 182, 165, 151, 139, 130, 121, 114, 107, 102, 97, 93, 90, 87, 84, 82, 80, 78, 76, 74, 72, 70,
    68, 66, 64, 62, 60, 58, 56, 54, 52, 50, 49, 48, 47,
  ],
  [20, 19, 18, 16.5, 15, 13, 11, 9, 7, 5, 3, 1, -1, -3, -5, -7, -9, -11, -13, -14, -15],
]
const profile = [
  // Height, half-width, forward projection, ear plane, depth to occiput (mm).
  [230, 0.1, -8, 8, 8],
  [217, 41, 55, 8, 70],
  [190, 69, 81, 7, 94],
  [162, 78, 92, 6, 105],
  [144, 78, 91, 5, 106],
  [115, 77, 88, 5, 99],
  [96, 77, 87, 4, 90],
  [80, 75, 84, 3, 74],
  [61, 71, 90, 3, 50],
  [46, 68, 89, 1, 31],
  [26, 64, 86, -3, 8],
  [12, 59, 88, -9, 0],
  [3, 54, 87, -18, -5],
  [-5, 43, 86, -29, -19],
  [-10, 35, 82, -41, -31],
  [-13, 23, 78, -52, -42],
  [-13.5, 20, 76.5, -55, -45],
  [-14, 16.7, 75, -58, -49],
  [-14.5, 12, 72.5, -61, -54],
  [-14.9, 5, 69, -63, -60],
  [-15, 0.1, 65, -65, -65],
]

function section(y) {
  const i = max(
    1,
    profile.findIndex((row) => row[0] <= y),
  )
  const a = profile[i - 1],
    b = profile[i]
  return a.map((v, j) => lerp(v, b[j], clamp((y - a[0]) / (b[0] - a[0]), 0, 1)))
}

const skin = [1.1, 1.27, 1.24]
const edge = 24,
  half = 40
const skinY = (py) => 104 - 0.095 * py

// The nose, alar creases, buccal hollows and strained lips are geometry.
// Keep their slopes and the stubble on the skin when light rakes across it.
function relief(p, x, h, lip, bottom) {
  const tip = bell(x / 10.5) * bell((h - 80) / 8)
  const bridge = bell(x / 8.2) * bell((h - 95) / 19)
  const wing = bell((x - 15.6) / 6) * bell((h - 78) / 6.5)
  const nostril = bell((x - 10.6) / 4.9) * bell((h - 74 - 0.18 * (x - 10)) / 2.4)
  const septum = bell(x / 4.3) * bell((h - 73) / 5.3)
  const root = bell((x - 19) / 2.6) * bell((h - 72) / 6)
  const nose = 17 * bridge + 21 * tip + 15 * wing + 14 * septum - 6 * nostril - 4 * root
  const cheek = bell((x - 49) / 19) * bell((h - 96) / 14)
  const crease = x - 19 - 0.92 * (80 - h)
  const cheekFold = bell(crease / 2.5) * bell((h - 68) / 22)
  const hollow = bell((x - 52) / 13) * bell((h - 42) / 18)
  const corner = bell((x - 52) / 4.8) * bell((h - 59) / 7)
  const philtrum = (bell((x - 6.1) / 2.3) - 0.68 * bell(x / 4)) * bell((h - 61) / 6)
  const chin = 5 * bell((x - 6) / 18) * bell((h + 5) / 6.2) - 3 * bell(x / 21) * bell((h - 7) / 4.6)
  const ridge = bell((lip - 4.6) / 4.1)
  const lipTurn = bell(lip / 1.45)
  const side = 1 - smoothstep(x, 54, 68)
  const skinCrease = 5.4 * cheekFold - 3.8 * bell((crease - 6) / 6.3) * bell((h - 68) / 20)
  p.z -=
    side *
    (nose +
      8 * cheek -
      skinCrease -
      7 * hollow +
      chin -
      5 * corner +
      1.6 * philtrum +
      (bottom ? 6.7 : 5.9) * ridge -
      2.2 * lipTurn)
  p.light *=
    (1 - 0.51 * nostril - 0.22 * root - 0.31 * cheekFold - 0.33 * hollow - 0.41 * corner - 0.28 * lipTurn) *
    (1 - 0.34 * bell((h - 70) / 4) * bell(x / 17))
  p.gloss = 1.16 + 1.65 * ridge + 1.92 * lipTurn + 1.3 * tip + 0.86 * cheek
}

function face(g, skull, jaw) {
  const lips = [[], []]
  for (let k = 0; k < 2; k++) {
    const bottom = k === 1,
      contour = bottom ? lower : upper
    const rim = bottom ? 20 : 47
    const rows = heights[k].map((h) => [h, 1])
    g.loft(
      skull,
      9,
      skin,
      2 * half,
      rows,
      (p) => {
        const col = Math.round((1 - 2 * p.u) * half)
        const side = col < 0 ? -1 : 1,
          n = abs(col),
          q = n / edge
        const i = min(edge, n) >> 1,
          mix = n < edge && n % 2 ? 0.5 : 0
        const dx = lerp(contour[i][0], contour[min(i + 1, 12)][0], mix)
        const py = lerp(contour[i][1], contour[min(i + 1, 12)][1], mix)
        const lip = abs(p.y - rim)
        const influence = 1 - smoothstep(lip, 0, bottom ? 35 : 29)
        const temple = max(0, (n - edge) / (half - edge))
        const corner = lerp(skinY(py) + side * 3.9 * smoothstep(q, 0.36, 1), 48, temple)
        const h = p.y + (corner - rim) * influence
        const [, rx, d, plane] = section(h)
        const span = min(51.68, rx * 0.887)
        const u = lerp(min(1, q) * 544, dx, influence)
        const x = n <= edge ? (u / 544) * span : rx * sin(lerp(Math.asin(span / rx), PI / 2, temple))
        const y =
          h +
          (bottom ? -0.85 : 1.1) *
            sin(x * 0.25) *
            bell((x - 7) / 12) *
            bell(lip / 6) *
            (1 - smoothstep(q, 0.75, 1))
        p.x = side * x
        p.y = y
        p.z = plane - (d + plane) * max(0, 1 - (x / rx) ** 2) ** 0.39
        const skinWeight = 1 - smoothstep(y, -2, 83)
        p.other = jaw
        p.weight = lerp(k, skinWeight, smoothstep(q, 0.48, 1))
        p.light =
          (1 - 0.43 * temple) * (1 - 0.91 * smoothstep(h, 87, 121)) * (0.68 + 0.32 * smoothstep(y, -14, -2))
        relief(p, x, h, lip + max(0, x - span) * 0.84, bottom && q < 1)
        // The mouth pulls further towards one ear, leaving a taut diagonal
        // groove on the other cheek and an uneven line of front incisors.
        p.x += 2.5 * sin(h * 0.072) * bell(x / 39) * (1 - temple)
        p.z += side * 1.92 * bell((x - 36) / 14) * bell((h - 50) / 23)
        p.z = lerp(p.z, plane, smoothstep(temple, 0.86, 1))
        p.u = clamp((627 - side * (u + temple * 78)) / 1254, 0.002, 0.998)
        p.v = clamp((104 - h + 3.9 * side * smoothstep(q, 0.36, 1) * influence) / (0.095 * 1254), 0.002, 0.998)
        p.x *= 0.001
        p.y *= 0.001
        p.z *= 0.001
        if (!lip && n <= edge) lips[k].push(p)
      },
      0,
      1,
    )
  }
  // Continue the face around the back of the head. Its front seam uses
  // the same profile and joint weights as the face at both temples.
  const rows = heights.flatMap((group, k) => {
    const lip = k ? 20 : 47
    return group.map((h) => [h + (48 - lip) * (1 - smoothstep(abs(h - lip), 0, k ? 35 : 29)), 1])
  })
  rows.splice(heights[0].length, 1)
  g.loft(
    skull,
    6,
    tint(skin, 0.53),
    24,
    rows,
    (p, a) => {
      const [, rx, , plane, back] = section(p.y)
      p.x = rx * sin(a)
      p.z = plane - (back - plane) * cos(a)
      p.other = jaw
      p.weight = 1 - smoothstep(p.y, -2, 83)
      p.light = 0.7 - 0.46 * smoothstep(p.y, 69, 140)
      p.x *= 0.001
      p.y *= 0.001
      p.z *= 0.001
    },
    PI / 2,
    PI,
  )
  return lips
}

function ear(g, skull, s) {
  const lobe = [1, 0.93, 0.83, 0.67, 0.57, 0.44, 0.28, 0.01].map((r) => [r, 1])
  g.loft(skull, 6, tint(skin, 0.88), 26, lobe, (p, a, j) => {
    const d = p.y
    p.x = s * (0.074 + 0.007 * d + 0.002 * sin(a))
    p.z = 0.004 - 0.018 * d * sin(a) + 0.011 * cos(a) - [0, 0.006, 0.008, 0.002, 0.005, 0.003, 0.001, -0.006][j]
    p.y = 0.082 + 0.037 * d * cos(a)
    p.light = [0.42, 1, 0.78, 0.37, 0.74, 0.63, 0.38, 0.1][j]
    p.gloss = 1.7
    p.u = 0.24 + 0.45 * p.u
  })
  g.form(skull, 6, tint(skin, 0.56), s * 0.071, 0.081, 0.006, 0.011, 0.032, 0.016, 12, 7)
  for (let i = 0; i < 23; i++) {
    const length = 0.099 + 0.055 * sin(i * 2.52)
    const path = Array.from({ length: 9 }, (_, j) => {
      const f = j / 8
      const wave = 0.005 * sin(f * 6.2 + i)
      return [
        s * (0.068 + 0.009 * sin(i * 0.25) - 0.011 * f ** 2 + wave),
        0.155 - f * length,
        0.036 + 0.037 * cos(i * 1.51) + 0.017 * f + 0.006 * sin(f * 4 + i),
        0.00162 * (1 - f) ** 1.21 + 0.00012,
      ]
    })
    g.strand(skull, 7, [0.072, 0.057, 0.049], path, 3, (p) => {
      p.gloss = 1.31
    })
  }
}

function scalp(g, skull) {
  // Wet locks plastered down by the cap, visible through the holes and
  // in the narrow gap where the leather visor lifts off the brow.
  g.loft(
    skull,
    7,
    [0.069, 0.051, 0.045],
    56,
    [
      [0.168, 0.077, 0.094, 0.005],
      [0.159, 0.079, 0.096, 0.005],
      [0.15, 0.079, 0.098, 0.005],
      [0.137, 0.079, 0.099, 0.006],
      [0.121, 0.078, 0.1, 0.006],
      [0.115, 0.076, 0.095, 0.003],
      [0.109, 0.072, 0.092, 0.002],
    ],
    (p, a, j) => {
      const clump = sin(21 * a + 0.4 * j)
      p.y += smoothstep(j, 1, 6) * (0.006 * clump - 0.013 * (1 - cos(a)))
      p.x += 0.00069 * sin(a) * clump
      p.z -= 0.00069 * cos(a) * clump
      p.gloss = 1.23 + 0.29 * clump
      p.light = 0.72 + 0.41 * clump
      p.v = 0.16 + 0.4 * p.v
    },
  )
}

export function usherHead(g, skull) {
  const jaw = g.bone(skull, 0, 0.067, -0.021)
  const tongue = g.bone(jaw, 0, -0.044, -0.032)
  if (!g.template) {
    const lips = face(g, skull, jaw)
    mouth(g, skull, jaw, tongue, lips)
    for (const s of sides) ear(g, skull, s)
    scalp(g, skull)
  }
  const flutter = headwear(g, skull)
  return ({ time, open, spasm, snap, freeze, recoil }) => {
    const shift = sin(4.3 * time) + spasm * 0.8
    jaw.rotation.set(
      0.156 - 0.61 * open,
      -0.052 + 0.153 * open + 0.026 * shift + 0.16 * snap,
      -0.047 + 0.092 * open + 0.03 * spasm,
    )
    jaw.position.set(
      -0.0024 + 0.0071 * open + 0.0021 * shift + 0.007 * snap,
      0.071 - 0.023 * open,
      -0.019 - 0.018 * open,
    )
    tongue.rotation.set(0.09 + 0.39 * open + 0.15 * spasm, -0.18 + 0.28 * shift, 0.16 * open * shift)
    flutter(time, open, spasm, freeze, recoil)
  }
}
