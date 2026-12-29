import * as T from 'three'

const { PI, sin, cos } = Math
const vec = (x, y, z) => new T.Vector3(x, y, z)
const point = (a) => vec(a[0], a[1], a[2])
const up = vec(0, 1, 0)
const steel = 0,
  wrap = 1,
  skin = 2,
  nail = 3,
  knit = 4,
  canvas = 5

// All measurements are in centimetres, relative to the middle of the grip.
export const wrist = vec(-3.4, -1.6, 6.7)
export const forearm = vec(-0.48, -0.42, 0.77).normalize()

export function prybarModel() {
  const xyz = [],
    uv = [],
    finish = [],
    index = [],
    seam = []

  // Connect arbitrary cross-sections as a single indexed mesh. UVs are
  // measured along the surface, so the grain turns with the forged claw.
  function strip(rows, n, kind, vertex) {
    const start = xyz.length / 3
    for (let i = 0; i < rows.length; i++) {
      const j0 = xyz.length / 3
      for (let j = 0; j <= n; j++) {
        const [p, s, t, ao, wear = 0, weight = 0] = vertex(rows[i], i, j)
        xyz.push(p.x, p.y, p.z)
        uv.push(s, t)
        finish.push(kind, ao, wear, weight)
        if (i && j) {
          const k = j0 + j,
            a = k - n - 2
          index.push(a, a + 1, k - 1, k - 1, a + 1, k)
        }
      }
      if (kind !== steel) seam.push([j0, j0 + n])
    }
    const end = xyz.length / 3 - 1 - n
    for (let j = 1; j < (kind === steel ? n : n - 1); j++)
      index.push(start, start + j + 1, start + j, end, end + j, end + j + 1)
  }
  function sections(rows) {
    let s = 0
    return rows.map((a, i) => {
      if (i) s += point(a).distanceTo(point(rows[i - 1]))
      const d = point(rows[Math.min(i + 1, rows.length - 1)])
        .sub(point(rows[Math.max(0, i - 1)]))
        .normalize()
      return { o: point(a), d, s }
    })
  }
  // Loft elliptical profiles perpendicular to the local tendon or finger.
  // Last columns are cavity shading and the fraction attached to the elbow.
  function loft(rows, kind, ref = up, n = 16, size = 1, detail) {
    const frame = sections(rows)
    strip(rows, n, kind, (r, i, j) => {
      const { o, d, s } = frame[i]
      const b = d.clone().cross(ref).normalize(),
        a = b.clone().cross(d)
      const angle = (2 * PI * j) / n
      const [f, g] = detail?.(angle, s) || [1, 0]
      const p = o
        .clone()
        .addScaledVector(a, cos(angle) * r[3] * f)
        .addScaledVector(b, sin(angle) * r[4] * f)
        .addScaledVector(d, g)
      return [p, angle * size, s, r[5] ?? 1, 0, r[6] ?? 0]
    })
  }

  // The nail puller is two contiguous half-forgings, splitting along a
  // tapered V only at the cutting edge. Each row is centre, half-thickness,
  // half-width, chamfer, exposed metal, and half-width of the slot.
  const curve = [
    [0.65, -16, 0.11, 1.69, 0.043, 1.24],
    [0.48, -15.42, 0.34, 1.65, 0.13, 1.09],
    [0.17, -13.65, 0.76, 1.41, 0.24, 1],
    [0, -11.2, 1.22, 1.22, 0.56, 0.21],
    [0, -8, 1.22, 1.22, 0.56, 0],
    [0, 6, 1.22, 1.22, 0.56, 0],
    [0, 12, 1.22, 1.22, 0.56, 0],
    [0, 26.8, 1.22, 1.22, 0.56, 0],
    [0, 29.2, 1.23, 1.23, 0.55, 0.23],
    [0.1, 30.35, 1.26, 1.25, 0.49, 0.95],
    [0.44, 31.44, 1.31, 1.3, 0.42, 1],
    [1.05, 32.42, 1.35, 1.36, 0.34, 1],
    [1.92, 33.13, 1.34, 1.39, 0.27, 1],
    [3.02, 33.6, 1.3, 1.44, 0.22, 1],
    [4.17, 33.72, 1.21, 1.5, 0.2, 1],
    [5.44, 33.51, 1.08, 1.6, 0.19, 1],
    [6.57, 32.96, 0.91, 1.72, 0.18, 1],
    [7.51, 32.14, 0.73, 1.84, 0.16, 1],
    [8.22, 31.15, 0.56, 1.92, 0.15, 1],
    [8.43, 30.7, 0.5, 1.95, 0.13, 1, 0.21],
    [8.99, 29.44, 0.36, 2, 0.11, 1, 0.43],
    [9.74, 28.4, 0.18, 2.05, 0.08, 1.19, 0.76],
    [10.13, 28.05, 0.062, 2.01, 0.04, 1.32, 0.88],
  ]
  const frame = sections(curve.map(([x, y]) => [x, y, 0]))
  const bend = vec(0.65, 0, -0.76).normalize(),
    across = bend.clone().cross(up)
  for (const side of [-1, 1]) {
    strip(curve, 10, steel, ([x, y, h, w, c, wear, slot = 0], i, j) => {
      const { d, s } = frame[i]
      const k = side < 0 ? j : 10 - j
      const corner = Math.min(0.056, 0.34 * (h - c))
      const perimeter = [
        [h, slot, 0],
        [h, w - c - corner, 0],
        [h - 0.02, w - c, 0.47],
        [h - c, w - 0.02, 0.48],
        [h - c - corner, w, 0],
        [0, w, 0],
        [-h + c + corner, w, 0],
        [-h + c, w - 0.02, 0.42],
        [-h + 0.02, w - c, 0.52],
        [-h, w - c - corner, 0],
        [-h, slot, 0],
      ]
      const [a, b, e] = perimeter[k]
      const p = bend
        .clone()
        .multiplyScalar(x + a * d.y)
        .addScaledVector(across, b * side)
      p.y = y - a * d.x
      const u = [0, 0.83, 0.89, 1.5, 1.56, 2.28, 3, 3.06, 3.67, 3.73, 4.56][k]
      return [p, u * side, s, 1, wear + e * 0.63]
    })
  }

  // Inside faces of the tapered notch. Give the two blades their own hard edges.
  const notch = curve.findIndex((r) => r[6] > 0) - 1
  for (const side of [-1, 1]) {
    strip(curve.slice(notch), 1, steel, ([x, y, h, , , , slot = 0], i, j) => {
      const { d, s } = frame[i + notch]
      const a = (1 - j * 2) * side * h
      const p = bend
        .clone()
        .multiplyScalar(x + a * d.y)
        .addScaledVector(across, slot * side)
      p.y = y - a * d.x
      return [p, a, s, 0.37, 1.13]
    })
  }
  // Overlapping turns of stained cloth. The edge rolls up slightly above
  // each previous turn, making the silhouette uneven even at low resolution.
  for (let i = 0; i < 10; i++) {
    const y = -9.7 + 1.82 * i
    const r = 1.49 + 0.042 * cos(i * 1.47)
    const slope = 0.28 * sin(i * 3.6 + 0.4)
    loft(
      [
        [0, y - 1.51, 0, 1.38, 1.38, 0.53],
        [0, y - 1.28, 0, r, r, 0.77],
        [0, y + 0.89, 0, r + 0.02, r + 0.02, 0.98],
        [0, y + 1.06, 0, r + 0.051, r + 0.051, 1.15],
        [0, y + 1.13, 0, r - 0.03, r - 0.03, 0.85],
        [0, y + 1.18, 0, 1.28, 1.28, 0.42],
      ],
      wrap,
      vec(1, 0, 0),
      24,
      1.52,
      (a, s) => [
        1 + 0.014 * sin(5 * a + i + s * 2),
        slope * sin(a + 0.3) + 0.08 * cos(a * 2 + i) + 0.036 * sin(6 * a + 0.3 * i),
      ],
    )
  }

  // Palm, the raised thenar pad, and a thumb opposing the curled fingers.
  const palm = xyz.length / 3
  loft(
    [
      [-5.2, -3, 9.4, 2.9, 2.6, 0.62, 1],
      [-3.6, -1.7, 7, 3.15, 2.76, 0.87, 0.25],
      [-3.05, -1, 5.35, 3.52, 2.61, 0.95],
      [-2.81, -0.5, 3.9, 3.76, 2.51, 1],
      [-2.87, -0.13, 2.1, 4.03, 2.27, 0.98],
      [-3.03, 0.12, 0.44, 4.21, 1.94, 0.98],
      [-3.12, 0.22, -0.95, 4.17, 1.59, 0.94],
      [-3.07, 0.27, -1.76, 3.76, 1.32, 0.84],
      [-2.86, 0.26, -2.42, 3.35, 0.97, 0.67],
      [-2.72, 0.25, -2.7, 3.08, 0.4, 0.5],
    ],
    skin,
    up,
    28,
    3.12,
    (a, s) => [1 + 0.028 * cos(a * 5 + 0.6 * s) + 0.019 * cos(a * 8 + s * 0.35), 0],
  )
  loft(
    [
      [-3.2, -0.71, 5.88, 2.74, 2.21, 1],
      [-2.13, 0.42, 4.89, 2.52, 2, 1],
      [-0.6, 1.32, 3.87, 2.19, 1.73, 1],
      [0.48, 2.44, 3.12, 1.72, 1.48, 1],
      [1.05, 3.07, 2.73, 1.47, 1.35, 0.96],
      [1.76, 3.22, 2.25, 1.29, 1.27, 0.92],
      [2.34, 3.28, 1.73, 1.24, 1.18, 0.86],
      [2.68, 3.24, 1.39, 1.25, 1.15, 0.98],
      [2.87, 3.18, 1.15, 1.21, 1.13, 0.95],
      [2.97, 3.1, 0.97, 1.12, 1.08, 0.78],
      [3.1, 3.03, 0.76, 1.16, 1.07, 0.98],
      [3.27, 2.84, 0.34, 1.14, 1.08, 1],
      [3.4, 2.63, -0.23, 1.08, 1.01, 0.91],
      [3.43, 2.58, -0.61, 0.87, 0.89, 0.8],
      [3.41, 2.53, -0.91, 0.54, 0.63, 0.68],
      [3.38, 2.52, -1.07, 0.12, 0.23, 0.42],
    ],
    skin,
    up,
    22,
    1.8,
  )
  const thumb = xyz.length / 3
  // Four different knuckle heights, finger pads under compression and a
  // rolled fingertip. The pinky ends well short of the other fingertips.
  for (const [i, y, r, l] of [
    [0, 3.25, 1.04, 0.94],
    [1, 1.05, 1.17, 1],
    [2, -1.03, 1.13, 0.98],
    [3, -2.94, 0.97, 0.86],
  ]) {
    const finger = [
      [-3.1, 0.22, 0.28, 1.11, 1.34, 0.68],
      [-3.02, 0.21, -1, 1.13, 1.24, 0.92],
      [-2.62, 0.14, -2.12, 1.09, 1.18, 1],
      [-1.91, 0.14, -2.79, 1.03, 1.09, 0.93],
      [-0.82, 0.11, -3.08, 0.94, 1, 0.82],
      [0.28, 0.08, -3.14, 0.95, 0.96, 0.95],
      [1.09, 0, -3, 0.98, 1.02, 1],
      [1.87, -0.07, -2.53, 0.95, 0.97, 0.97],
      [2.34, -0.14, -1.87, 0.94, 0.88, 0.95],
      [2.58, -0.24, -1.42, 0.89, 0.81, 0.7],
      [2.69, -0.25, -1.2, 0.91, 0.88, 0.94],
      [2.76, -0.24, -0.86, 0.94, 0.93, 0.94],
      [2.65, -0.25, -0.3, 0.88, 0.88, 0.9],
      [2.53, -0.23, -0.14, 0.78, 0.8, 0.71],
      [2.48, -0.22, 0.01, 0.81, 0.81, 0.91],
      [2.31, -0.21, 0.48, 0.85, 0.86, 0.98],
      [2.07, -0.24, 1.03, 0.84, 0.82, 0.98],
      [1.78, -0.23, 1.46, 0.72, 0.72, 0.9],
      [1.5, -0.21, 1.8, 0.5, 0.47, 0.74],
      [1.38, -0.2, 1.96, 0.18, 0.12, 0.52],
    ]
    loft(
      finger.map(([x, h, z, a, b, f], k) => [
        x * l,
        y + 0.09 + h + (k / 19) * i * 0.17,
        z * l - i * 0.04 + (k > 11 ? (l - 1) * 0.41 * (k - 11) : 0),
        r * a,
        r * b,
        f * (i === 0 && k > 8 ? 0.52 : 0.98),
      ]),
      skin,
    )
    if (i !== 0)
      loft(
        [
          [2.13 * l, y - 0.13 + i * 0.16, 1.97 * l, 0.15, 0.04, 0.54],
          [2.32 * l, y - 0.14 + i * 0.16, 1.85 * l, 0.54, 0.09, 0.95],
          [2.72 * l, y - 0.14 + i * 0.16, 1.44 * l, 0.6, 0.15, 1],
          [2.98 * l, y - 0.15 + i * 0.16, 1.04 * l, 0.54, 0.13, 0.94],
          [3.1 * l, y - 0.15 + i * 0.16, 0.84 * l, 0.18, 0.06, 0.58],
        ],
        nail,
        up,
        12,
      )
  }
  // A rib-knit inner cuff and an oilskin sleeve with turned seams.
  function sleeve(rows, kind) {
    loft(
      rows.map(([s, r, shade]) => [
        ...wrist.clone().addScaledVector(forearm, s).toArray(),
        r,
        r * 0.96,
        shade,
        1,
      ]),
      kind,
      up,
      40,
      4.8,
      (a, s) => {
        const bulk = Math.min(1, s * 0.075)
        return [
          1 +
            bulk *
              (0.058 * sin(6 * a + s * 0.63) + 0.031 * cos(9 * a - s * 0.78) + 0.036 * sin(4 * a + s * 0.33)),
          0.12 * sin(4 * a) + bulk * 0.43 * cos(3 * a + s * 0.5),
        ]
      },
    )
  }
  sleeve(
    [
      [-0.26, 2.88, 0.21],
      [-0.18, 3.1, 0.81],
      [0.05, 3.4, 1.15],
      [0.31, 3.52, 0.93],
      [1.5, 3.62, 1],
      [2, 3.67, 0.91],
      [3.5, 3.6, 0.36],
    ],
    knit,
  )
  sleeve(
    [
      [1.77, 3.48, 0.3],
      [1.88, 3.98, 0.79],
      [2.1, 4.22, 1.08],
      [2.29, 4.27, 1.08],
      [2.43, 4.24, 0.7],
      [2.55, 4.28, 1],
      [4.65, 4.61, 1],
      [4.91, 4.58, 0.6],
      [5.11, 4.61, 1],
      [5.41, 4.68, 0.83],
      [5.55, 4.38, 0.36],
      [5.76, 4.44, 0.49],
      [6.19, 4.98, 0.92],
      [7.06, 5.37, 1.17],
      [7.65, 5.29, 0.92],
      [8.3, 4.61, 0.63],
      [9.3, 4.71, 0.75],
      [10.41, 5.81, 1.12],
      [11.29, 5.82, 0.98],
      [12.35, 5.23, 0.88],
      [13.14, 4.78, 0.56],
      [13.86, 5.15, 0.91],
      [15.26, 6.15, 1.1],
      [16.87, 6.26, 0.89],
      [18.28, 5.52, 0.72],
      [21.6, 6.38, 0.95],
      [25.3, 6.15, 0.87],
      [32.2, 6.31, 0.77],
      [48, 6.39, 0.51],
    ],
    canvas,
  )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('finish', new T.Float32BufferAttribute(finish, 4))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const normal = geo.attributes.normal
  for (const [a, b] of seam) {
    const m = vec().fromBufferAttribute(normal, a).add(vec().fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, m.x, m.y, m.z)
    normal.setXYZ(b, m.x, m.y, m.z)
  }
  // Smooth the transition between the heel of the hand and the ball
  // of the thumb. Texture coordinates continue across the same patch.
  for (let i = palm; i < thumb; i++) {
    const { x, y, z } = vec().fromBufferAttribute(geo.attributes.position, i)
    const f = T.MathUtils.smoothstep(z, 1.95, 3.8) * (1 - T.MathUtils.smoothstep(x, 0.28, 2.31))
    const m = vec().fromBufferAttribute(normal, i)
    const knuckle = vec((x + 2.1) * 1.11, y + 0.56, 0.43 * (z - 2.2)).normalize()
    m.lerp(knuckle, f).normalize()
    normal.setXYZ(i, m.x, m.y, m.z)
    geo.attributes.uv.setXY(i, x - 0.63 * z, y - 0.14 * z)
  }
  const [x, y] = curve.at(-1)
  geo.userData.claw = bend.clone().multiplyScalar(x)
  geo.userData.claw.y = y
  return geo
}
