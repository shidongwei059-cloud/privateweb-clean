import * as T from 'three'
import { forearm, wrist } from './prybar-model.js'

const { sin, cos, PI, min, max } = Math
const { smoothstep } = T.MathUtils
const vec = (x, y, z) => new T.Vector3(x, y, z)
const X = vec(1, 0, 0),
  Y = vec(0, 1, 0),
  Z = vec(0, 0, 1)
const enamel = 0,
  steel = 1,
  dark = 2,
  brass = 3,
  rubber = 4,
  skin = 5,
  knit = 7,
  canvas = 8,
  shell = 9
export const hinge = vec(0, 4.46, -7.16)
export const hammer = vec(0, 6.59, 2.42)
export const breech = vec(0, 7.71, -2.13)
export const muzzle = vec(0, breech.y, -19.61)

// The hand and prop share one draw. The last two vertex attributes control
// articulation and surface shading. Each moving part has a rigid pivot except
// the wrist, where the weights blend into the oilskin sleeve.
export function flareModel() {
  const position = [],
    normal = [],
    uv = [],
    finish = [],
    index = [],
    coarse = []
  let joint = 0
  function vertex(p, n, s, t, kind, ao, edge = 0, weight = 0) {
    position.push(p.x, p.y, p.z)
    normal.push(n.x, n.y, n.z)
    uv.push(s, t)
    finish.push(kind, ao, edge, weight || joint)
  }
  // Two index ranges share all vertex data and the same material.
  // Small buffers skip alternate radial slices and tiny bevel steps.
  function join(n, previous = 1) {
    const j = position.length / 3 - n - 1
    for (let i = j; i < j + n; i++) {
      const a = i - n - 1
      index.push(a, a + 1, i, i, a + 1, i + 1)
    }
    // Preserve the thin wall and lip of the cartridge at both levels.
    const step = n === 1 || joint === 5 ? 1 : 2
    if (previous)
      for (let i = j; i < j + n; i += step) {
        const a = i - (n + 1) * previous
        coarse.push(a, a + step, i, i, a + step, i + step)
      }
  }
  // Rounded sheet edges and flat caps. Use the same planar projection
  // right over a bevel so that a nick in the paint follows the metal.
  function plate(kind, x, w, path, r = 0.1, shade = 1) {
    const outline = path.map(([y, z]) => new T.Vector2(y, z))
    if (T.ShapeUtils.isClockWise(outline)) outline.reverse()
    const n = outline.length
    const tangents = outline.map((p, i) => outline[(i + 1) % n].clone().sub(p).normalize())
    const edges = tangents.map((t, i) => {
      const b = t
        .clone()
        .add(tangents[(i + n - 1) % n])
        .normalize()
      return { d: vec(0, b.y, -b.x), scale: 1 / max(0.22, t.dot(b)) }
    })
    const caps = T.ShapeUtils.triangulateShape(outline, [])
    for (const side of [-1, 1]) {
      const start = position.length / 3
      outline.forEach((p, i) => {
        const { d, scale } = edges[i]
        const v = vec(x + w * side, p.x, p.y).addScaledVector(d, -r * scale)
        vertex(v, vec(side), v.z, v.y, kind, shade)
      })
      for (const dst of [index, coarse])
        for (const [a, b, c] of caps)
          dst.push(start + a, start + (side > 0 ? b : c), start + (side > 0 ? c : b))
    }
    // Separate bevel strip for each section keeps hard corners straight.
    for (let i = 0; i < n; i++) {
      const t = tangents[i]
      for (let k = 0; k <= 5; k++) {
        const a = [-PI / 2, -0.76, 0, 0, 0.76, PI / 2][k]
        const inset = r * (1 - cos(a))
        const axis = (k < 3 ? -1 : 1) * (w - r) + r * sin(a)
        const m = vec(sin(a), t.y * cos(a), -t.x * cos(a))
        for (const j of [i, (i + 1) % n]) {
          const { d, scale } = edges[j],
            p = outline[j]
          const v = vec(x + axis, p.x, p.y).addScaledVector(d, -inset * scale)
          const cap = Math.abs(a) > 1.2
          vertex(
            v,
            m,
            cap ? v.z : axis,
            cap ? v.y : p.dot(t),
            kind,
            shade,
            k === 0 || k === 5 ? 0.29 : k === 2 || k === 3 ? 0.23 : 0.87,
          )
        }
        if (k) join(1, [0, 0, 2, 1, 0, 2][k])
      }
    }
  }
  // Turn a profile along either axis. The row data include cavity
  // shading and edge wear, and can turn back to form a hollow bore.
  function turned(kind, origin, axis, rows, n = 24) {
    const along = axis === Z ? X : Y,
      across = axis === Z ? Y : Z
    const radius = max(...rows.map((r) => r[1]))
    let s = 0
    const tangent = (i) => {
      const a = rows[i],
        b = rows[i + 1]
      return new T.Vector2(b[0] - a[0], b[1] - a[1]).normalize()
    }
    rows.forEach(([z, r, shade = 1, wear = 0], i) => {
      const m = tangent(max(0, i - 1))
        .add(tangent(min(i, rows.length - 2)))
        .normalize()
      if (i) s += Math.hypot(z - rows[i - 1][0], r - rows[i - 1][1])
      for (let j = 0; j <= n; j++) {
        const a = (2 * PI * j) / n
        const radial = along.clone().multiplyScalar(cos(a)).addScaledVector(across, sin(a))
        const v = origin.clone().addScaledVector(axis, z).addScaledVector(radial, r)
        const normal = radial.multiplyScalar(m.x).addScaledVector(axis, -m.y)
        if (Math.abs(m.y) > 0.77) vertex(v, normal, v.y, axis === Z ? v.x : v.z, kind, shade, wear)
        else vertex(v, normal, a * radius, axis === Z ? v.z : s, kind, shade, wear)
      }
      if (i) join(n)
    })
  }
  // Elliptic sections swept along the tendons, with the short axis
  // perpendicular to the palm. Average unit chords across the sections
  // to preserve highlights on the tightly compressed pads.
  function loft(kind, rows, n = 16, size = 1, detail, tip = 0) {
    const centres = rows.map(([x, y, z]) => vec(x, y, z))
    let t = 0
    const rings = rows.map((r, i) => {
      const o = centres[i],
        prev = centres[max(0, i - 1)],
        next = centres[min(rows.length - 1, i + 1)]
      const d = next.clone().sub(prev).normalize()
      const b = d.clone().cross(Y).normalize(),
        a = b.clone().cross(d)
      t += o.distanceTo(prev)
      const ring = []
      for (let j = 0; j < n; j++) {
        const theta = (2 * PI * j) / n
        const [f, g] = detail?.(theta, t) || [1, 0]
        const p = o
          .clone()
          .addScaledVector(a, cos(theta) * r[3] * f)
          .addScaledVector(b, sin(theta) * r[4] * f)
          .addScaledVector(d, g)
        if (tip > 0) {
          // The thenar pad is compressed against the rear of the grip.
          // Give the heel of the thumb more volume than its distal joint.
          const pad =
            smoothstep(p.z, 1.3, 3.32) *
            (1 - smoothstep(p.z, 4.94, 6.9)) *
            smoothstep(p.x, -0.3, 2.45) *
            (1 - smoothstep(p.y, 1.62, 3.68))
          p.y -= 0.9 * pad
          p.x += 0.68 * pad
          p.z += 0.41 * pad
        }
        ring.push(p)
      }
      return { ring, t }
    })
    rings.forEach(({ ring, t }, i) => {
      const [, , , , , shade = 1, weight = 0] = rows[i]
      for (let j = 0; j <= n; j++) {
        const h = j % n,
          p = ring[h]
        const m = ring[(h + 1) % n].clone().sub(ring[(h + n - 1) % n])
        const before = p
          .clone()
          .sub(rings[max(0, i - 1)].ring[h])
          .normalize()
        const after = rings[min(i + 1, rings.length - 1)].ring[h].clone().sub(p).normalize()
        m.cross(before.add(after)).normalize()
        // Trace the cuticle on the pad itself so the nail cannot
        // detach from the finger when seen edge-on.
        const theta = (2 * PI * j) / n
        let mask = -1
        if (tip) {
          const across = (Math.sin(theta) * Math.sign(tip) - 1) * -4.65
          mask = 1 - Math.sqrt(across + ((i - Math.abs(tip)) / 1.98) ** 2)
        }
        const occlusion = tip < 0 ? 0.5 + 0.5 * smoothstep(Math.abs(sin(theta)), 0, 0.69) : 1
        vertex(p, m, size * theta, t, kind, shade * occlusion, mask, weight)
      }
      if (i) join(n)
    })
  }

  // Socket, cheek plates and worn bakelite grip.
  const grip = [
    [-5.6, 3.35],
    [-5.93, 3.2],
    [-6.02, 2.67],
    [-5.92, -0.9],
    [-5.61, -1.45],
    [-1.2, -1.96],
    [3.41, -2.78],
    [4.2, 1.6],
    [3.25, 2.18],
    [-1.9, 2.63],
  ]
  plate(dark, 0, 1.24, grip, 0.19)
  for (const s of [-1, 1]) {
    plate(
      rubber,
      s * 1.32,
      0.39,
      [
        [-5.36, 2.8],
        [-5.54, 2.36],
        [-5.38, -0.75],
        [-5.17, -1.13],
        [1.54, -2.2],
        [3.65, -1.93],
        [3.55, 1.25],
        [2.21, 1.75],
        [-2.6, 2.36],
      ],
      0.21,
      0.88,
    )
  }
  plate(
    enamel,
    0,
    1.46,
    [
      [3.75, 2.03],
      [2.63, -2.43],
      [3.29, -2.98],
      [3.61, -3.4],
      [3.62, -7.18],
      [3.82, -7.82],
      [4.5, -8.02],
      [4.97, -7.82],
      [5.12, -7.24],
      [5.05, -2.01],
      [7.14, -1.95],
      [7.2, 1.87],
      [6.55, 3.25],
      [5.49, 3.53],
      [4.74, 3.22],
    ],
    0.14,
  )
  plate(
    dark,
    0,
    1.34,
    [
      [6.45, 1.45],
      [5.91, -1.88],
      [9.55, -1.84],
      [9.76, -1.64],
      [9.75, 0.02],
      [9.51, 0.23],
      [7.6, 0.4],
    ],
    0.12,
    0.79,
  )
  for (const side of [-1, 1]) {
    plate(
      enamel,
      side * 1.24,
      0.35,
      [
        [5.47, 2.68],
        [5.28, 1.76],
        [5.56, -1.92],
        [9.25, -1.95],
        [9.43, -1.74],
        [9.44, -0.03],
        [9.25, 0.31],
        [8.53, 0.41],
        [8.02, 1.91],
        [7.65, 2.74],
        [7.15, 3.14],
        [6.55, 3.35],
        [5.86, 3.16],
      ],
      0.1,
    )
  }
  // Rounded trigger guard with a swept undercut.
  plate(
    enamel,
    0,
    0.57,
    [
      [3.95, -7.76],
      [3.15, -7.74],
      [1.88, -7.47],
      [1.22, -6.85],
      [0.83, -6.07],
      [0.76, -5.17],
      [1.27, -3.47],
      [1.98, -2.31],
      [2.91, -2.26],
      [2.45, -2.74],
      [1.69, -3.66],
      [1.14, -5.18],
      [1.24, -5.92],
      [1.57, -6.62],
      [2.12, -7.04],
      [3.27, -7.33],
      [4.21, -7.31],
    ],
    0.085,
    0.8,
  )
  function rivet(x, y, z, r, kind = steel) {
    const o = vec(x, y, z)
    turned(
      dark,
      o,
      X,
      [
        [-0.045, 0, 0.28],
        [-0.04, r * 1.23, 0.48],
        [0.041, r * 1.2, 0.42],
        [0.052, 0, 0.34],
      ],
      16,
    )
    turned(
      kind,
      o,
      X,
      [
        [0, r, 0.74],
        [0.104, r, 0.9, 0.4],
        [0.188, r * 0.82, 1, 0.68],
        [0.231, r * 0.51],
        [0.242, 0],
      ],
      16,
    )
  }
  rivet(1.45, hinge.y, hinge.z, 0.53)
  rivet(1.6, hammer.y, hammer.z, 0.385, dark)
  rivet(1.48, 4.59, -1.74, 0.32)
  rivet(1.71, -4.53, 1.31, 0.33, dark)
  joint = 3
  plate(
    dark,
    0,
    0.64,
    [
      [6.12, 2.64],
      [6.05, 1.57],
      [7.61, 0.62],
      [8.9, 0.39],
      [9.16, 0.63],
      [9.35, 1.13],
      [9.91, 1.51],
      [10.27, 2.06],
      [10.31, 3.25],
      [10.03, 3.53],
      [9.64, 3.51],
      [9.34, 2.97],
      [9.01, 2.74],
      [8.51, 2.79],
      [7.48, 3.43],
      [6.74, 3.56],
    ],
    0.13,
  )
  for (let i = 0; i < 5; i++) {
    const z = 2.19 + i * 0.226
    plate(
      steel,
      0,
      0.54,
      [
        [10.24, z],
        [10.35, z],
        [10.36, z + 0.12],
        [10.24, z + 0.12],
      ],
      0.033,
      0.77,
    )
  }
  joint = 4
  plate(
    steel,
    0,
    0.34,
    [
      [4.35, -3.93],
      [3.06, -3.53],
      [2.51, -3.7],
      [2.18, -3.98],
      [1.93, -4.35],
      [1.91, -4.57],
      [2.16, -4.43],
      [2.43, -4.14],
      [2.91, -4],
      [3.9, -4.38],
    ],
    0.063,
    0.7,
  )

  // Pressed collar, tapered body and raised sight. Turn the profile
  // back through itself at both ends so the chamber reads as hollow.
  joint = 2
  const axis = vec(0, breech.y, 0)
  turned(
    enamel,
    axis,
    Z,
    [
      [-19.5, 2.28, 0.83, 0.37],
      [-19.43, 2.38, 1, 0.72],
      [-19.28, 2.4, 1, 0.26],
      [-18.5, 2.38],
      [-14.52, 2.32, 0.95],
      [-14.23, 2.31, 0.6, 0.23],
      [-12.69, 2.3, 0.53, 0.24],
      [-12.41, 2.3],
      [-9.92, 2.31],
      [-5.25, 2.34],
      [-3.1, 2.37, 0.92],
      [-2.87, 2.37, 0.54],
      [-2.82, 2.48, 0.9, 0.55],
      [-2.73, 2.53, 1, 0.55],
      [-2.47, 2.53],
      [-2.36, 2.46, 0.84, 0.66],
      [-2.29, 2.13, 0.41, 0.64],
    ],
    32,
  )
  turned(
    steel,
    axis,
    Z,
    [
      [-10.29, 1.72, 0.062],
      [-18.96, 1.72, 0.19],
      [-19.58, 1.75, 0.59],
      [-19.67, 1.85, 0.95, 0.56],
      [-19.67, 2.18, 1, 0.27],
      [-19.57, 2.33, 1, 0.76],
      [-19.44, 2.36, 0.85],
      [-19.42, 2.26, 0.61],
    ],
    32,
  )
  turned(
    steel,
    axis,
    Z,
    [
      [-14.38, 2.28, 0.51],
      [-14.3, 2.44, 0.83, 0.44],
      [-14.2, 2.52, 1, 0.79],
      [-14.02, 2.52],
      [-12.94, 2.52],
      [-12.83, 2.49, 1, 0.67],
      [-12.75, 2.4, 0.8],
      [-12.72, 2.29, 0.54],
    ],
    32,
  )
  turned(
    steel,
    axis,
    Z,
    [
      [-2.35, 2.37, 0.63],
      [-2.23, 2.46, 1, 0.51],
      [-2.15, 2.37, 1, 0.75],
      [-2.12, 2.11, 0.88],
      [-2.14, 1.87, 0.73, 0.5],
      [-2.22, 1.75, 0.39],
      [-2.54, 1.72, 0.21],
      [-10.7, 1.72, 0.08],
    ],
    32,
  )
  plate(
    dark,
    0,
    0.215,
    [
      [9.96, -17.02],
      [10.53, -17.59],
      [10.77, -17.68],
      [10.75, -18.24],
      [10.64, -18.39],
      [9.89, -18.54],
    ],
    0.07,
  )
  plate(
    dark,
    0,
    0.78,
    [
      [5.7, -8.53],
      [4.35, -7.38],
      [4.18, -7.01],
      [4.44, -6.54],
      [5.78, -4.32],
    ],
    0.085,
    0.59,
  )

  joint = 0
  // Hand, thumb web and finger pads in a left-handed grip. The thumb
  // rests just below the hammer. The index finger curls into the guard.
  const palm = position.length / 3
  loft(
    skin,
    [
      [-5.3, -3.35, 9.65, 2.64, 2.51, 0.41, 1],
      [-3.72, -1.9, 7.26, 3.19, 2.69, 0.78, 0.43],
      [-3.24, -0.95, 5.62, 3.93, 2.76, 0.93],
      [-2.82, -0.39, 3.95, 4.14, 2.52, 0.98],
      [-2.68, -0.28, 2.28, 4.17, 2.34, 0.94],
      [-2.92, -0.31, 0.54, 4.22, 1.91, 0.94],
      [-3.1, -0.26, -0.83, 4.08, 1.56, 0.83],
      [-3.09, -0.16, -1.74, 3.81, 1.32, 0.78],
      [-2.87, -0.22, -2.33, 3.28, 0.74, 0.79],
      [-2.72, -0.26, -2.57, 3.04, 0.1, 0.52],
    ],
    24,
    3,
    (a, s) => [1 + 0.034 * cos(a * 4 + 0.44 * s) + 0.022 * cos(a * 7 + s * 0.21), 0],
  )
  loft(
    skin,
    [
      [-3.21, -0.93, 6.05, 2.61, 2.02, 0.86],
      [-1.95, -0.28, 5.52, 2.67, 2.25, 0.98],
      [-0.45, 0.82, 4.84, 2.64, 2.08, 1],
      [0.61, 1.95, 4.07, 2.38, 1.96, 1],
      [1.4, 2.84, 3.33, 2.01, 1.74, 0.97],
      [2.11, 3.48, 2.69, 1.7, 1.53, 0.96],
      [2.47, 3.68, 2.13, 1.47, 1.32, 0.98],
      [2.71, 3.73, 1.41, 1.35, 1.23, 1],
      [2.89, 3.61, 0.87, 1.24, 1.16, 0.99],
      [2.91, 3.54, 0.66, 1.14, 1.1, 0.87],
      [2.96, 3.46, 0.57, 1.11, 1.09, 0.81],
      [3.02, 3.39, 0.45, 1.14, 1.12, 0.97],
      [3.08, 3.07, 0.13, 1.17, 1.1, 0.98],
      [3.08, 2.75, -0.09, 1.14, 1.09, 0.96],
      [3.02, 2.42, -0.37, 1.09, 1.03, 0.91],
      [2.94, 2.17, -0.59, 0.95, 0.9, 0.82],
      [2.86, 2.02, -0.83, 0.74, 0.72, 0.71],
      [2.8, 1.93, -1.07, 0.42, 0.42, 0.57],
      [2.78, 1.87, -1.21, 0.03, 0.04, 0.41],
    ],
    24,
    1.52,
    null,
    14.24,
  )
  const end = position.length / 3
  for (let i = palm; i < end; i++) {
    const v = vec().fromArray(position, 3 * i)
    const { x, y, z } = v
    const m = vec().fromArray(normal, 3 * i)
    // Continue the tendon highlights over both swept volumes.
    const b = smoothstep(z, 2.92, 4.98) * (1 - smoothstep(x, -0.44, 1.42))
    const curve = vec((x + 1.93) * 0.93, y - 0.14, (z - 2.61) * 0.61).normalize()
    m.lerp(curve, b)
      .normalize()
      .toArray(normal, 3 * i)
    uv[2 * i] = x - 0.54 * z
    uv[2 * i + 1] = y + 0.19 * x - 0.22 * z
  }
  joint = 6
  loft(
    skin,
    [
      [-3.03, 2.68, 0.21, 1, 1.24, 0.71],
      [-3.06, 2.74, -1.28, 1.09, 1.36, 0.92],
      [-2.84, 2.75, -2.82, 1.03, 1.16, 0.98],
      [-2.51, 2.65, -3.93, 0.98, 1.03, 0.87],
      [-2.02, 2.67, -4.62, 0.94, 1, 0.94],
      [-1.32, 2.7, -4.87, 0.91, 0.84, 0.87],
      [-0.72, 2.63, -4.91, 0.83, 0.8, 0.63],
      [-0.45, 2.61, -4.94, 0.79, 0.81, 0.88],
      [0.27, 2.6, -4.81, 0.77, 0.76, 0.75],
      [0.78, 2.68, -4.75, 0.57, 0.56, 0.71],
      [0.99, 2.7, -4.69, 0.18, 0.22, 0.58],
      [1.02, 2.71, -4.61, 0.02, 0.03, 0.41],
    ],
    16,
  )
  joint = 0
  for (const [y, h, size] of [
    [0.65, 1.07, 1],
    [-1.4, 1.02, 0.974],
    [-3.31, 0.91, 0.91],
  ]) {
    const finger = [
      [-3.14, 0.27, 0.04, 1.17, 1.29, 0.56],
      [-3.06, 0.23, -1.07, 1.21, 1.25, 0.89],
      [-2.58, 0.14, -2.14, 1.09, 1.14, 0.96],
      [-1.84, 0.05, -2.82, 0.98, 1.05, 1],
      [-0.76, 0.03, -3.14, 0.96, 0.96, 0.91],
      [0.18, 0.01, -3.12, 0.94, 0.92, 0.94],
      [0.87, -0.06, -3.03, 0.97, 0.94, 1],
      [1.58, -0.14, -2.76, 0.93, 0.96, 0.99],
      [2.12, -0.15, -2.35, 0.93, 0.92, 0.97],
      [2.45, -0.14, -1.8, 0.91, 0.88, 0.87],
      [2.57, -0.15, -1.58, 0.88, 0.86, 0.74],
      [2.66, -0.13, -1.33, 0.92, 0.89, 0.93],
      [2.71, -0.12, -0.79, 0.94, 0.91, 0.97],
      [2.68, -0.09, -0.38, 0.89, 0.85, 0.86],
      [2.64, -0.08, -0.18, 0.78, 0.79, 0.73],
      [2.61, -0.07, -0.06, 0.81, 0.82, 0.89],
      [2.49, -0.04, 0.42, 0.83, 0.85, 0.97],
      [2.31, -0.03, 0.89, 0.79, 0.79, 0.94],
      [2.12, 0.03, 1.26, 0.7, 0.69, 0.91],
      [1.86, 0.06, 1.51, 0.53, 0.55, 0.84],
      [1.63, 0.08, 1.64, 0.31, 0.32, 0.66],
      [1.52, 0.07, 1.7, 0.03, 0.04, 0.51],
    ]
    loft(
      skin,
      finger.map(([x, k, z, a, b, ao], i) => [
        x * size,
        y + k - y * 0.068,
        z * size - 0.15 * y + (size - 1) * max(0, z + 1) * 3,
        h * a * (1 + 0.21 * smoothstep(i, 10, 16)),
        h * b * 1.07,
        ao,
      ]),
      20,
      1,
      (theta) => [1 + 0.072 * sin(2 * theta) ** 2, 0],
      -17.55,
    )
  }
  // Ribbed undercuff, double stitching and folds at the elbow. The
  // wrist and forearm axes match the prybar hand across swaps.
  function sleeve(kind, rows) {
    loft(
      kind,
      rows.map(([s, r, ao]) => [...wrist.clone().addScaledVector(forearm, s).toArray(), r, r * 0.96, ao, 1]),
      32,
      4.8,
      (a, s) => {
        const bulk = min(1, s * 0.082)
        return [
          1 +
            bulk *
              (0.069 * sin(6 * a + s * 0.63) + 0.029 * cos(9 * a - s * 0.78) + 0.039 * sin(4 * a + s * 0.33)),
          0.1 * sin(4 * a) + bulk * 0.51 * cos(3 * a + s * 0.5),
        ]
      },
    )
  }
  sleeve(knit, [
    [-0.26, 2.75, 0.27],
    [-0.18, 3.15, 0.76],
    [0.06, 3.42, 1.18],
    [0.31, 3.53, 0.96],
    [1.13, 3.61, 1],
    [1.84, 3.66, 0.81],
    [3, 3.63, 0.38],
  ])
  sleeve(canvas, [
    [1.76, 3.34, 0.23],
    [1.89, 3.98, 0.81],
    [2.07, 4.24, 1.19],
    [2.24, 4.27, 1.06],
    [2.46, 4.24, 0.68],
    [2.66, 4.32, 1],
    [4.7, 4.61, 0.99],
    [4.91, 4.58, 0.59],
    [5.12, 4.61, 1.02],
    [5.41, 4.68, 0.85],
    [5.55, 4.38, 0.35],
    [5.76, 4.44, 0.46],
    [6.2, 4.98, 0.91],
    [7.06, 5.37, 1.18],
    [7.65, 5.29, 0.9],
    [8.3, 4.61, 0.63],
    [9.31, 4.71, 0.75],
    [10.42, 5.81, 1.09],
    [11.36, 5.78, 0.98],
    [12.35, 5.23, 0.89],
    [13.3, 4.78, 0.53],
    [14.1, 5.15, 0.89],
    [15.26, 6.15, 1.09],
    [16.87, 6.26, 0.87],
    [18.28, 5.52, 0.68],
    [21.61, 6.38, 0.97],
    [25.3, 6.15, 0.87],
    [32.2, 6.31, 0.77],
    [48, 6.39, 0.51],
  ])

  // A hollow spent signal cartridge. Its triangles can be omitted
  // without a second draw when the chamber is closed or empty.
  const casing = index.length,
    simpleCasing = coarse.length
  joint = 5
  turned(
    shell,
    axis,
    Z,
    [
      [-3.11, 0, 0.072],
      [-3.11, 1.38, 0.08],
      [-6.31, 1.39, 0.26],
      [-6.43, 1.54, 0.73, 0.37],
      [-6.34, 1.62, 1, 0.61],
      [-4.23, 1.62],
      [-3.17, 1.62, 0.65],
    ],
    16,
  )
  turned(
    brass,
    axis,
    Z,
    [
      [-3.4, 1.59, 0.54],
      [-3.36, 1.68, 1, 0.6],
      [-2.39, 1.68],
      [-2.29, 1.83, 1, 0.41],
      [-2.14, 1.86, 0.98, 0.47],
      [-2.1, 1.73, 1],
      [-2.09, 0.68, 0.92],
      [-2.18, 0.6, 0.42],
      [-2.12, 0.49, 0.7],
      [-2.12, 0.24, 0.98, 0.34],
      [-2.21, 0.15, 0.31],
      [-2.24, 0, 0.35],
    ],
    20,
  )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('finish', new T.Float32BufferAttribute(finish, 4))
  geo.setIndex(index.concat(coarse))
  geo.userData.detailed = { start: 0, arm: casing, total: index.length }
  geo.userData.simple = { start: index.length, arm: simpleCasing, total: coarse.length }
  return geo
}
