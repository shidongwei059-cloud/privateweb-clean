import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bicycle, umbrella } from './props.js'
import { S } from './materials.js'

const pi = Math.PI,
  vec = (...p) => new T.Vector3(...p),
  up = vec(0, 1, 0)
const white = 0xffffff
export function build(scene, materials) {
  const obstacles = []
  const block = (x, z, w, d) => obstacles.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2])
  let seed = 994
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  // Static geometry is transformed once, then batched by area.
  let parts = []
  function bake(g, matrix, color, kind, value) {
    g.applyMatrix4(matrix)
    const count = g.attributes.position.count
    const c = new T.Color(color).convertLinearToSRGB()
    const a = new Float32Array(count * 3),
      b = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      c.toArray(a, i * 3)
      b[i * 2] = kind
      b[i * 2 + 1] = value
    }
    g.setAttribute('tint', new T.BufferAttribute(a, 3))
    g.setAttribute('info', new T.BufferAttribute(b, 2))
    return g
  }
  function flush() {
    if (!parts.length) return
    const merged = mergeGeometries(parts)
    const mesh = new T.Mesh(merged, materials.surface)
    scene.add(mesh)
    parts = []
    return mesh
  }
  function add(g, pos, color = white, kind = 0, value = 0, rot = [0, 0, 0], scale = [1, 1, 1]) {
    const q = rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot))
    const m = new T.Matrix4().compose(vec(...pos), q, vec(...scale))
    parts.push(bake(g, m, color, kind, value))
  }
  function box(x, y, z, w, h, d, color, kind = 0, rot = [0, 0, 0], value = 0) {
    add(new T.BoxGeometry(w, h, d), [x, y, z], color, kind, value, rot)
  }
  function ell(x, y, z, w, h, d, color, kind = 0, r = [0, 0, 0], value = 0.22) {
    add(new T.SphereGeometry(1, 14, 10), [x, y, z], color, kind, value, r, [w, h, d])
  }
  function rod(a, b, r, color, kind = 0, r2 = r, shininess = 0.45, segments = 10) {
    const axis = vec(...b).sub(vec(...a))
    const start = vec(...a)
    const mid = start.addScaledVector(axis, 0.5)
    const q = new T.Quaternion().setFromUnitVectors(up, axis.clone().normalize())
    add(new T.CylinderGeometry(r2, r, axis.length(), segments), mid.toArray(), color, kind, shininess, q)
  }
  function wire(points, r, color, kind = 0) {
    const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    add(new T.TubeGeometry(path, points.length * 3, r, 5, false), [0, 0, 0], color, kind, 0.32)
  }
  function sign(id, x, y, z, w, h, ang = 0, turn = -pi / 2) {
    add(new T.PlaneGeometry(w, h), [x, y, z], white, S.ink, id, [0, turn, ang, 'YXZ'])
  }
  function model(m, x, z, yaw = 0) {
    m.position.set(x, 0, z)
    m.rotation.y = yaw
    m.updateMatrixWorld()
    m.traverse((child) => {
      if (!child.isMesh) return
      parts.push(
        bake(child.geometry.clone(), child.matrixWorld, child.material.color, 0, child.material.metalness),
      )
    })
    flush()
  }
  const floor = new T.Mesh(
    bake(
      new T.PlaneGeometry(2.64, 24.6),
      new T.Matrix4().makeRotationX(-pi / 2).setPosition(0, 0, -6.6),
      white,
      S.ground,
      0,
    ),
    materials.floor,
  )
  scene.add(floor)
  // Main structure; keep the warm doorway genuinely recessed.
  box(1.39, 1.5, -11.24, 0.22, 3, 15.2, white, S.wall)
  box(1.39, 1.5, 1.6, 0.22, 3, 8.34, white, S.wall)
  box(1.39, 2.62, -3.105, 0.22, 0.76, 1.08, white, S.wall)
  box(0.05, 3.09, -6.6, 3.22, 0.18, 24.7, 0xbcb9b6, S.masonry)
  box(-1.36, 0.46, -6.6, 0.22, 0.92, 24.65, 0xb8b6ad, S.masonry)
  box(-1.36, 0.95, -6.6, 0.29, 0.071, 24.65, 0x999995, S.wet)
  box(0.05, -0.14, -6.6, 3, 0.27, 24.7, 0x777878, S.masonry)
  for (const z of [-18.92, 5.78]) {
    box(0.02, 1.5, z, 2.97, 3, 0.24, white, S.wall)
    const s = z > 0 ? -1 : 1
    box(0.12, 1.12, z + 0.13 * s, 1.5, 2.24, 0.06, 0x332f29)
    for (const side of [-1, 1]) {
      const x = 0.12 + side * 0.35
      box(x, 1.09, z + 0.17 * s, 0.69, 2.17, 0.051, 0x658076, S.steel)
      box(x, 1.62, z + 0.205 * s, 0.46, 0.65, 0.03, 0x66888b, S.glass)
      for (let i = -1; i <= 1; i++)
        box(x + i * 0.13, 1.62, z + 0.228 * s, 0.018, 0.65, 0.012, 0x454542, S.steel)
      box(x, 1.13, z + 0.22 * s, 0.48, 0.08, 0.035, 0xafa899, S.steel)
    }
    sign(13, -0.94, 1.68, z + 0.124 * s, 0.28, 0.34, 0, z > 0 ? pi : 0)
    box(0.12, 2.53, z + 0.14 * s, 0.39, 0.123, 0.05, 0x4f766a, S.light)
  }
  const metal = 0x51493e
  for (let i = 0; i < 7; i++) {
    const z = 5 - i * 4
    box(-1.305, 1.49, z, 0.32, 3, 0.35, 0xebdfcf, S.masonry)
    box(-1.305, 1.13, z, 0.352, 0.08, 0.37, 0xaca89f, S.masonry)
    box(0, 2.935, z, 2.74, 0.13, 0.22, 0x9d9386, S.masonry)
    rod([-1.47, -3, z - 0.24], [-1.47, 5, z - 0.24], 0.045, 0x59534b, S.steel)
    for (const y of [0.15, 1.45, 2.43])
      rod([-1.47, y, z - 0.24], [-1.47, y + 0.065, z - 0.24], 0.056, 0x645547, S.steel)
    for (let j = 0; j < 4; j++) {
      const p = [1.14 - j * 0.046, 2.69 + j * 0.039, z]
      wire([p, [p[0] - 0.035, p[1] - 0.106 * random(), z - 1.65], [p[0], p[1], z - 4]], 0.014, 0x221f19)
    }
    box(1.17, 2.78, z, 0.23, 0.037, 0.053, metal, S.steel)
  }
  for (const x of [-0.89, -0.755]) {
    rod([x, 2.835, -18.8], [x, 2.835, 5.65], 0.05, metal, S.steel)
    for (let z = 4; z > -19; z -= 2.5) rod([x, 2.835, z], [x, 2.835, z + 0.075], 0.066, 0x665545, S.steel)
  }
  for (let z of [1, -7, -15]) {
    for (const x of [-0.38, 0.38]) rod([x, 2.64, z], [x, 3, z], 0.011, 0x383935)
    box(0, 2.715, z, 1.19, 0.071, 0.17, 0x5d6359, S.steel)
    rod([-0.49, 2.655, z], [0.49, 2.655, z], 0.033, 0xcaffea, S.light, 0.033, 1)
    for (let s of [-1, 1]) box(0.517 * s, 2.67, z, 0.05, 0.11, 0.116, 0x91958c, S.steel)
  }
  flush()

  function meters(z) {
    for (let j = 0; j < 2; j++) {
      const f = z + j * 0.235
      box(1.21, 2.056, f, 0.144, 0.316, 0.201, 0x80786e, S.steel)
      box(1.214, 1.869, f, 0.076, 0.051, 0.152, 0x534e42, S.steel)
      box(1.13, 2.08, f, 0.025, 0.21, 0.17, 0x403931, S.steel)
      sign(12, 1.115, 2.08, f, 0.136, 0.16)
      for (let a of [-1, 1]) {
        wire(
          [
            [1.21, 2.16, f + a * 0.047],
            [1.22, 2.35, f + a * 0.047],
            [1.265, 2.54, f + a * 0.064],
            [1.175, 2.69, f + a * 0.094],
          ],
          0.012,
          0x292521,
        )
        rod([1.226, 1.91, f + a * 0.052], [1.226, 1.788, f + a * 0.052], 0.014, 0x483c31)
      }
      wire(
        [
          [1.22, 1.86, f],
          [1.235, 1.81, f],
          [1.24, 1.772, f + 0.1],
          [1.24, 1.772, z + 0.47],
          [1.24, 2.54, z + 0.54],
        ],
        0.018,
        0x897d69,
        S.steel,
      )
    }
  }
  function grille(anchor, yaw, width, paint) {
    const pt = (d, y, offset = 0) => [
      anchor[0] - d * Math.sin(yaw) - offset * Math.cos(yaw),
      y,
      anchor[1] - d * Math.cos(yaw) + offset * Math.sin(yaw),
    ]
    const bar = (d, y, l, h, w = 0.028) => box(...pt(d, y), w, h, l, paint, S.steel, [0, yaw, 0])
    for (const y of [0.068, 2.18, 0.77, 1.24]) bar(width / 2, y, width + 0.046, 0.045, 0.046)
    for (let i = 0; i <= 9; i++) {
      let d = (width * i) / 9
      bar(d, 1.12, i === 0 || i === 9 ? 0.043 : 0.017, 2.12)
      if (i < 9) {
        for (const y of [0.39, 1.71]) {
          for (const k of [-1, 1]) {
            const a = k === 1 ? d : d + width / 9
            rod(
              pt(a, y - 0.236, 0.016),
              pt(a + (k * width) / 9, y + 0.213, 0.016),
              0.007,
              paint,
              S.steel,
              0.007,
              0,
              5,
            )
          }
        }
      }
    }
    bar(width / 2, 1, width, 0.444, 0.023)
    const lock = width - 0.081
    bar(lock, 1.003, 0.09, 0.21, 0.082)
    rod(pt(lock, 0.95, 0.095), pt(lock, 1.082, 0.095), 0.012, 0x9b8558)
    for (const y of [0.96, 1.076]) rod(pt(lock, y, 0.03), pt(lock, y, 0.095), 0.011, 0x645037)
  }
  for (let i = 2; i <= 7; i++) {
    const z = -3.1 + 4 * (4 - i),
      main = i === 4
    const frame = 0x573828
    for (const s of [-1, 1]) {
      box(1.235, 1.125, z + s * 0.55, 0.15, 2.25, 0.067, 0x664e3d, S.wood)
      box(1.19, 2.48, z + s * 0.535, 0.094, 0.39, 0.04, metal, S.steel)
    }
    box(1.227, 2.238, z, 0.16, 0.075, 1.16, frame, S.wood)
    box(1.24, 2.452, z, 0.045, 0.36, 1.06, 0x414947, S.glass)
    for (let j = -4; j <= 4; j++) box(1.193, 2.45, z + j * 0.107, 0.056, 0.39, 0.02, metal, S.steel)
    box(1.178, 2.65, z, 0.06, 0.043, 1.09, metal, S.steel)
    const cx = main ? 1.345 : 1.25
    box(cx, 1.12, main ? z + 0.024 : z, 0.054, 2.2, main ? 0.975 : 1.04, i % 2 ? 0x9a7d6d : 0xd0aa86, S.wood)
    box(cx - 0.032, 1.16, z, 0.018, 1.86, 0.76, 0xad8d78, S.wood)
    rod([cx - 0.054, 1.5, z], [cx - 0.076, 1.5, z], 0.019, 0xb69968)
    ell(cx - 0.092, 0.94, z - 0.378, 0.042, 0.042, 0.042, 0x564526, S.paint, [0, 0, 0], 0.9)
    if (main) {
      box(1.6, 1.1, z, 0.1, 2.25, 1.12, 0xffc16d, S.light)
      box(1.345, 0.009, z, 0.113, 0.011, 1.03, 0xffc076, S.light)
      grille([1.17, z - 0.49], 2.25, 0.86, 0x42634e)
      for (let j = 0; j < 7; j++) block(1.17 - j * 0.11, z - 0.49 + j * 0.09, 0.124, 0.122)
    } else {
      grille([1.166, z + 0.49], 0, 0.99, i % 3 ? 0x774031 : 0x516161)
      if (i % 2 === 0) sign(11, 1.147, 1.52, z, 0.29, 0.29, -pi / 4)
    }
    box(1.255, 1.766, z + 0.978, 0.043, 0.173, 0.299, 0x3e3326)
    sign(i, 1.227, 1.766, z + 0.978, 0.29, 0.164)
    if (i !== 3 && i !== 6) {
      sign(8, 1.273, 1.47, z + 1.307, 0.296, 0.296, pi / 4)
      sign(9, 1.271, 1.395, z + 1.68, 0.112, 0.47, 0.014)
      sign(10, 1.271, 1.49, z - 0.76, 0.121, 0.61, -0.019)
    } else {
      sign(15, 1.27, 1.54, z + 1.44, 0.36, 0.48, 0.13)
      sign(14, 1.269, 1.37, z + 1.74, 0.2, 0.31, -0.07)
    }
    meters(z + 1.36)
    // Dark clerestory panes protected by welded bars.
    const w = z - 1.42
    box(1.23, 1.61, w, 0.11, 1.27, 0.95, 0x504235, S.wood)
    box(1.174, 1.62, w, 0.02, 1.11, 0.864, 0x3d4a4f, S.glass)
    for (let j = -3; j < 4; j++) box(1.116, 1.61, w + j * 0.122, 0.02, 1.214, 0.018, metal, S.steel)
    for (let y of [1.05, 1.38, 2.16]) box(1.109, y, w, 0.035, 0.031, 0.904, metal, S.steel)
    flush()
  }
  model(bicycle(), -0.94, -1.49, 0.043)
  block(-0.94, -1.5, 0.46, 1.86)
  model(umbrella(), -0.815, -3.08, -0.25)
  block(-0.91, -3.13, 0.33, 0.28)
  model(umbrella(), -1.005, -3.21, -0.55)

  // Small clues and ordinary objects at eye level and below.
  function slipper(x, z, yaw) {
    ell(x, 0.025, z, 0.052, 0.022, 0.134, 0xc49b76, 0, [0, yaw, 0])
    ell(x, 0.04, z, 0.049, 0.013, 0.131, 0x655448, 0, [0, yaw, 0])
    for (let i = -1; i <= 1; i++) {
      const dz = -0.067 + i * 0.023
      const geo = new T.CylinderGeometry(0.054, 0.054, 0.024, 12, 1, true, 0, pi)
      geo.rotateY(-pi / 2)
      geo.rotateX(-pi / 2)
      add(
        geo,
        [x + Math.sin(yaw) * dz, 0.046, z + Math.cos(yaw) * dz],
        i === 0 ? 0xc3b699 : 0x586879,
        S.paint,
        0.3,
        [0, yaw, 0],
      )
    }
  }
  slipper(0.96, -2.26, 1.18)
  slipper(0.815, -2.05, -1.9)
  function stool(x, z) {
    box(x, 0.441, z, 0.39, 0.049, 0.36, 0xaf9669, S.wood)
    for (const a of [-1, 1]) {
      for (const b of [-1, 1]) box(x + a * 0.145, 0.217, z + b * 0.137, 0.044, 0.43, 0.044, 0xa28361, S.wood)
      box(x + a * 0.145, 0.18, z, 0.043, 0.042, 0.302, 0x988363, S.wood)
      box(x, 0.126, z + a * 0.14, 0.33, 0.042, 0.042, 0x988363, S.wood)
    }
    block(x, z, 0.38, 0.36)
  }
  for (let [x, z] of [
    [-0.99, -5.55],
    [-0.98, -7.1],
    [-0.95, 3.95],
    [-0.93, -14.1],
    [0.96, 2.1],
  ])
    stool(x, z)
  for (let [x, z] of [
    [-1, -5.55],
    [-0.99, -14.1],
  ]) {
    rod([x, 0.47, z], [x, 0.571, z], 0.092, 0xdbd2ba, 0, 0.17, 0.8, 26)
    add(new T.TorusGeometry(0.168, 0.007, 6, 32), [x, 0.571, z], 0x4a516a, 0, 0.51, [pi / 2, 0, 0])
    rod([x, 0.574, z], [x, 0.575, z], 0.157, 0xa69b80, 0, 0.157, 0.55, 26)
  }
  // Flower pot and aspidistra leaves.
  for (const z of [-4.6, -10.2, 2.56, -13.1]) {
    const x = -1.31
    rod([x, 0.98, z], [x, 1.23, z], 0.089, 0xa35e36, 0, 0.143, 0.08, 18)
    rod([x, 1.19, z], [x, 1.246, z], 0.154, 0x965839, 0, 0.154, 0.14, 18)
    rod([x, 1.246, z], [x, 1.25, z], 0.137, 0x251d17, 0, 0.137)
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4,
        r = 0.07 + random() * 0.27,
        b = 1.35 + random() * 0.34
      const pos = vec(x + r * Math.cos(a), b, z + r * Math.sin(a))
      rod([x, 1.21, z], pos.toArray(), 0.006, 0x485733)
      const q = new T.Quaternion().setFromUnitVectors(
        up,
        vec(Math.cos(a), random() - 0.54, Math.sin(a)).normalize(),
      )
      const geo = new T.SphereGeometry(1, 6, 4)
      const pv = geo.attributes.position
      for (let k = 0; k < pv.count; k++) {
        const y = pv.getY(k)
        pv.setX(k, pv.getX(k) * (1 - y * y * 0.82))
        pv.setZ(k, pv.getZ(k) * 0.11 + 0.52 * y * y)
      }
      geo.computeVertexNormals()
      add(geo, pos.toArray(), j % 3 === 0 ? 0x455728 : 0x526430, S.paint, 0.36, q, [0.065, 0.253, 0.12])
    }
  }
  function hanging(z, h, c) {
    wire(
      [
        [-1.16, 2.67, z + 0.03],
        [-1.14, 2.73, z],
        [-1.127, 2.7, z - 0.04],
        [-1.127, 2.6, z],
        [-1.12, 2.47, z - 0.26],
        [-1.12, 2.47, z + 0.26],
        [-1.127, 2.6, z],
      ],
      0.009,
      0x554537,
    )
    // Creased hollow fabric; taper the shoulders around a wire hanger.
    const geo = new T.CylinderGeometry(0.21, 0.24, 1, 36, 10, 0)
    const pv = geo.attributes.position
    for (let j = 0; j < pv.count; j++) {
      const u = pv.getX(j),
        v = pv.getY(j),
        w = pv.getZ(j)
      const fold = 0.022 * Math.sin(65 * w + 5 * u + v) + 0.027 * Math.sin(30 * w + v * 3)
      pv.setXYZ(
        j,
        u * 0.255 + fold + 0.03 * v,
        v * h - Math.max(v - 0.33, 0) * 3.15 * Math.abs(w) - 0.063 + 0.013 * Math.sin(u * 38 + w * 21),
        w * (0.84 + fold),
      )
    }
    geo.computeVertexNormals()
    add(geo, [-1.08, 2.55 - h / 2, z], c, S.paint, 0.18, [0, z === -3 ? 0.62 : 0.25, 0])
    if (z === -3) {
      for (const dir of [-1, 1]) {
        const s = new T.CylinderGeometry(0.075, 0.059, 0.61, 13, 5)
        const ps = s.attributes.position
        for (let i = 0; i < ps.count; i++) ps.setX(i, ps.getX(i) * (0.69 + 0.21 * Math.sin(63 * ps.getY(i))))
        s.computeVertexNormals()
        add(s, [-1.08 + 0.128 * dir, 2.11, z + 0.187 * dir], c, S.paint, 0.39, [dir * -0.21, 0.62, dir * 0.13])
        rod(
          [-1.08 + 0.165 * dir, 1.81, z + 0.245 * dir],
          [-1.08 + 0.165 * dir, 1.835, z + 0.245 * dir],
          0.059,
          0x555552,
        )
      }
    }
  }
  for (const z of [-3.0, -7.4, -8.03, -8.72, 1.2]) {
    hanging(
      z,
      z === -3 ? 0.92 : 0.72 + random() * 0.48,
      z === -3 ? 0xb8b7af : z === -8.03 ? 0x413a35 : 0x837166,
    )
  }
  rod([-1.14, 2.73, -18.67], [-1.14, 2.73, 5.68], 0.012, metal)
  // Service boxes and scrap near the ends.
  for (const [x, z] of [
    [-1.005, -11.35],
    [-0.971, -3.83],
    [-0.96, 4.82],
    [-0.93, -15.2],
  ]) {
    box(x, 0.26, z, 0.44, 0.52, 0.62, 0xba9063, S.wood)
    for (const k of [-1, 1]) {
      box(x, 0.265, z + k * 0.262, 0.46, 0.54, 0.037, 0x5b5140, S.steel)
    }
    block(x, z, 0.46, 0.62)
  }
  flush()
  // Distant human silhouette; it leaves when the fluorescent ballast fails.
  const person = 0x171914
  ell(-0.073, 1.589, -16.9, 0.104, 0.154, 0.118, person, S.ghost, [-0.36, 0.14, 0.53])
  // Soggy fringe, the twisted hem of an old work coat and dangling fingers.
  for (let j = 0; j < 17; j++) {
    const dx = 0.098 * Math.cos(j * 1.91)
    const h = 0.084 + 0.119 * Math.abs(Math.sin(j * 5.3))
    rod(
      [-0.109 + dx, 1.648, -16.875],
      [dx - 0.12, 1.642 - h, -16.788 + 0.24 * dx],
      0.013,
      person,
      S.ghost,
      0.002,
    )
  }
  ell(0, 1.37, -17, 0.223, 0.133, 0.118, person, S.ghost, [0, 0, 0.087])
  rod([0, 0.84, -17], [0, 1.4, -17], 0.154, person, S.ghost, 0.193)
  rod([0.013, 0.694, -16.98], [0, 1.09, -17], 0.193, person, S.ghost, 0.17)
  for (let j = 0; j < 15; j++) {
    const t = (j * 2 * pi) / 15
    const x = Math.sin(t),
      z = Math.cos(t)
    rod(
      [0.16 * x, 0.92, -17 + 0.16 * z],
      [0.019 + 0.185 * x, 0.651 + 0.053 * Math.cos(4.1 * j), -16.972 + 0.183 * z],
      0.02,
      person,
      S.ghost,
      0.014,
    )
  }
  rod([0, 1.42, -17], [0, 1.6, -17], 0.07, person, S.ghost)
  for (const a of [-1, 1]) {
    ell(0.16 * a, 1.35, -17, 0.084, 0.133, 0.117, person, S.ghost)
    rod([a * 0.186, 1.365, -17], [a * 0.247, 1.05, -17.04], 0.068, person, S.ghost, 0.046)
    const wrist = 0.703 + 0.043 * a
    rod([a * 0.247, 1.08, -17.04], [a * 0.228, wrist, -16.946], 0.052, person, S.ghost, 0.044)
    ell(0.24 * a, wrist - 0.052, -16.94, 0.031, 0.061, 0.042, person, S.ghost)
    for (let j = 0; j < 5; j++) {
      rod(
        [0.24 * a, wrist - 0.081, -16.978 + j * 0.016],
        [(0.244 + 0.009 * j) * a, wrist - 0.178 + 0.009 * Math.abs(j - 2), -17 + j * 0.027],
        0.01,
        person,
        S.ghost,
        0.004,
      )
    }
    rod([a * 0.067, 0.92, -17], [a * 0.109, 0.093, -17 + 0.073 * a], 0.087, person, S.ghost, 0.066)
    ell(0.108 * a, 0.043, -16.93 + 0.073 * a, 0.064, 0.049, 0.119, person, S.ghost)
  }
  const figure = flush()
  // Courtyard across the railing, behind the rain curtain.
  for (let j = 0; j < 5; j++) {
    for (let l = 0; l < 2; l++) {
      const z = 18 - j * 16
      const side = new T.PlaneGeometry(16, l === 1 ? 9.82 : 12)
      if (l === 1)
        for (let k = 1; k < side.attributes.uv.array.length; k += 2)
          side.attributes.uv.array[k] = 0.004 + side.attributes.uv.array[k] * 0.734
      if (j % 2 === 0)
        side.attributes.uv.array.forEach((e, k, a) => {
          if (k % 2 === 0) a[k] = 1 - e
        })
      add(side, [-13, -13.75 + 10.91 * l, z], white, S.building, 0, [0, pi / 2, 0])
    }
    box(-12.99, 2.1, 18 - j * 16, 0.49, 0.22, 16.02, 0x444e56, S.masonry)
    for (let y = -10.75; y < 2.1; y += 3) {
      box(-12.873, y, 18 - j * 16, 0.29, 0.094, 16, 0x57606c, S.wet)
    }
    for (let k = 0; k < 3; k++) {
      const z = 11.3 - j * 16 + k * 5.36
      box(-12.92, -6.85, z, 0.16, 17.8, 0.16, 0x42403d, S.steel)
      if (j !== 0 || k !== 1) {
        const h = 0.38 + random() * 1.61
        box(-13.8, 2.085 + h / 2, z, 1.78, h, 3.3, 0x697888, S.masonry)
        box(-13.8, 2.12 + h, z, 2.16, 0.136, 3.54, 0x455362, S.masonry)
        for (let l = 0; l < 4; l++) box(-12.884, 2.04 + h - l * 0.053, z + 0.71, 0.08, 0.034, 0.78, 0x202631)
        const chimney = 2.12 + h
        rod([-13.75, chimney, z - 0.66], [-13.75, chimney + 0.68, z - 0.66], 0.13, 0x505669, S.steel)
        rod(
          [-13.75, chimney + 0.71, z - 0.66],
          [-13.75, chimney + 0.83, z - 0.66],
          0.23,
          0x363944,
          S.steel,
          0.106,
        )
        for (const a of [-0.91, -0.49])
          rod([-13, chimney, z + a], [-13, chimney + 0.59, z + a], 0.028, 0x323945)
        for (let r = 0; r < 3; r++)
          rod([-13, chimney + r * 0.18, z - 0.91], [-13, chimney + r * 0.18, z - 0.49], 0.021, 0x323945)
        rod([-13, 2.12, z + 1.8], [-13, 5.52, z + 1.8], 0.036, 0x494754)
        for (let a = 0; a < 4; a++)
          rod([-13, 5.42 - 0.29 * a, z + 1.21], [-13, 5.42 - 0.29 * a, z + 2.42], 0.023, 0x343942)
      }
    }
  }
  for (let j = 0; j < 4; j++) {
    const a = 2.7 + j * 0.63
    wire(
      [
        [-12.9, a + 0.07, -16 + j * 0.1],
        [-7, a - 0.64, -12 + j * 0.2],
        [-1.5, a, -7 + j * 0.14],
      ],
      0.011,
      0x1f2023,
    )
  }
  for (const s of [-1, 1]) {
    const z = s === 1 ? 11 : -24
    box(-6.5, 3.88, z, 16, 0.16, 0.4, 0x444d58, S.masonry)
    for (let y of [-6, 2])
      add(new T.PlaneGeometry(16, 8), [-6.5, y - 2.15, z], white, S.building, 0, [0, s === 1 ? pi : 0, 0])
  }
  box(-7, -10.49, -6.5, 15, 0.17, 36, 0x4b4a47, S.wet)
  for (let y of [-9, -6, -3, 3, 6, 9]) {
    box(-0.97, y - 0.13, -6.6, 1.34, 0.29, 25, 0x807f83, S.masonry)
    box(-1.46, y + 0.46, -6.6, 0.25, 0.92, 24.65, 0x737677, S.masonry)
  }
  flush()
  return { obstacles, floor, figure }
}
