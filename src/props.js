import * as THREE from 'three'

const PI = Math.PI
const vec = (x, y, z) => new THREE.Vector3(x, y, z)
const up = vec(0, 1, 0)
const sides = [-1, 1]

function workshop(name) {
  const group = new THREE.Group()
  group.name = name
  const materials = new Map()
  function finish(color, metalness = 0.8, roughness = 0.38) {
    const key = [color, metalness, roughness].join()
    if (!materials.has(key)) {
      materials.set(key, new THREE.MeshStandardMaterial({ color, metalness, roughness }))
    }
    return materials.get(key)
  }
  function part(geometry, material, position = [0, 0, 0]) {
    const object = new THREE.Mesh(geometry, material)
    object.position.set(...position)
    group.add(object)
    return object
  }
  function rod(a, b, radius, material, n = 8, endRadius = radius, open = false) {
    const from = vec(...a)
    const axis = vec(...b).sub(from)
    const geometry = new THREE.CylinderGeometry(endRadius, radius, axis.length(), n, 1, open)
    const object = part(geometry, material, from.addScaledVector(axis, 0.5).toArray())
    object.quaternion.setFromUnitVectors(up, axis.normalize())
    return object
  }
  function tube(points, radius, material, steps, n = 8, closed = false) {
    const path = new THREE.CatmullRomCurve3(
      points.map((p) => vec(...p)),
      closed,
    )
    return part(new THREE.TubeGeometry(path, steps, radius, n, closed), material)
  }
  function box(position, size, material) {
    return part(new THREE.BoxGeometry(...size), material, position)
  }
  function oval(position, size, material, n = 10, rows = 6) {
    const mesh = part(new THREE.SphereGeometry(1, n, rows), material, position)
    mesh.scale.set(...size)
    return mesh
  }
  return { group, finish, part, rod, tube, box, oval }
}

export function bicycle() {
  const { group, finish, part, rod, tube, box, oval } = workshop('Roadster')
  const enamel = finish(0x242829, 0.48, 0.33)
  const rubber = finish(0x242220, 0, 0.87)
  const grip = finish(0x201f1c, 0, 0.45)
  const leather = finish(0x2e2724, 0, 0.3)
  const steel = finish(0x706b60)
  const chrome = finish(0xb0aca1)
  const spoke = finish(0x797975)
  const iron = finish(0x433931)
  const worn = finish(0x675141, 0.52)
  const brass = finish(0xb49158, 0.7)
  const rust = [0x884e2f, 0x673925, 0x55362a, 0x986342].map((c) => finish(c, 0.18, 0.85))
  let seed = 1144
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296

  const axle = 0.35
  const polar = (x, z, radius, angle) => [x, axle + radius * Math.sin(angle), z + radius * Math.cos(angle)]
  function wheelRing(z, radius, width, mat, segments = 6, x = 0) {
    const geo = new THREE.TorusGeometry(radius, width, segments, 60)
    geo.rotateY(-PI / 2)
    part(geo, mat, [x, axle, z])
  }
  for (const z of [-0.555, 0.555]) {
    const rear = z > 0
    wheelRing(z, 0.327, 0.023, rubber, 10)
    wheelRing(z, 0.306, 0.011, steel)
    rod([-0.069, axle, z], [0.069, axle, z], 0.014, steel, 12)
    for (const s of sides) {
      wheelRing(z, 0.313, 0.0032, iron, 4, s * 0.017)
      wheelRing(z, 0.305, 0.0028, chrome, 4, s * 0.011)
      rod([s * 0.026, axle, z], [s * 0.036, axle, z], 0.03, steel, 12)
      rod([s * 0.058, axle, z], [s * 0.074, axle, z], 0.012, chrome, 6)
      rod([s * 0.074, axle, z], [s * 0.078, axle, z], 0.006, iron)
    }
    for (let i = 0; i < 36; ++i) {
      const angle = (i * PI) / 18
      const offset = (i % 2 ? 1 : -1) * 0.032
      const tangent = (i % 4 < 2 ? 1 : -1) * 0.96
      rod(
        polar(offset, z, 0.024, angle + tangent),
        polar(0, z, 0.3, angle),
        0.00145,
        i % 9 === 0 ? worn : spoke,
        4,
        0.00145,
        true,
      )
    }
    rod([0, 0.622, z], [0, 0.65, z], 0.004, iron, 6)

    // Pressed steel mudguards with a shallow crown, rolled edges and patches of oxidation.
    const begin = rear ? -0.09 : -0.2
    const end = rear ? 2.86 : 2.38
    const section = new THREE.PlaneGeometry(1, 1, 8, 36)
    const pos = section.attributes.position
    const crown = (x) => 0.37 - 0.016 * (x / 0.031) ** 2
    for (let i = 0; i < pos.count; ++i) {
      const x = pos.getX(i) * 0.062
      const angle = begin + (end - begin) * (0.5 + pos.getY(i))
      pos.setXYZ(i, ...polar(x, z, crown(x), angle))
    }
    section.computeVertexNormals()
    part(section, rear ? finish(0x958f82) : enamel)
    const arc = (x, r) => Array.from({ length: 12 }, (_, i) => polar(x, z, r, begin + (i / 11) * (end - begin)))
    for (const s of sides) {
      tube(arc(s * 0.031, 0.354), 0.0025, iron, 28, 4)
      rod([s * 0.053, axle, z], polar(s * 0.029, z, 0.36, rear ? 0.42 : 0.27), 0.003, steel, 5)
    }
    for (let i = 0; i < (rear ? 66 : 24); ++i) {
      const angle = begin + 0.03 + rand() * (end - begin - 0.06)
      const x = (rand() - 0.5) * 0.052
      const flake = box(
        polar(x, z, crown(x) - 0.00015, angle),
        [0.002 + rand() * 0.007, 0.002, 0.002 + rand() ** 3 * 0.024],
        rust[i % 4],
      )
      flake.rotation.set(PI / 2 - angle, (rand() - 0.5) * 1.1, -Math.atan(33 * x), 'XZY')
    }
  }
  const tail = polar(0, 0.555, 0.374, 0.24)
  rod(tail, polar(0, 0.555, 0.385, 0.24), 0.027, iron, 14)
  rod(polar(0, 0.555, 0.385, 0.24), polar(0, 0.555, 0.392, 0.24), 0.023, finish(0xa02116, 0.1), 14, 0.021)

  // Lugged step-through frame and curved fork blades.
  const crank = [0, 0.283, 0.1]
  const lug = [0, 0.793, 0.209]
  const head = [0, 0.764, -0.425]
  const stem = [0, 0.93, -0.368]
  rod(crank, lug, 0.018, enamel, 10)
  rod(lug, [0, 0.88, 0.228], 0.013, chrome)
  rod([0, 0.769, 0.204], [0, 0.799, 0.21], 0.023, iron)
  rod([-0.031, 0.787, 0.229], [0.031, 0.787, 0.229], 0.007, steel, 6)
  rod(head, stem, 0.023, enamel, 12)
  const headpoint = (t) => [0, head[1] + 0.166 * t, head[2] + 0.057 * t]
  for (const t of [0, 0.12, 0.88, 1]) {
    rod(headpoint(t - 0.037), headpoint(t + 0.037), 0.026, t === 0 || t === 1 ? steel : brass, 12)
  }
  oval([0, 0.853, -0.417], [0.012, 0.026, 0.005], brass).rotation.x = 0.331
  tube([crank, [0, 0.328, -0.04], [0, 0.43, -0.148], [0, 0.789, -0.416]], 0.02, enamel, 16, 10)
  tube(
    [
      [0, 0.486, 0.143],
      [0, 0.476, 0.02],
      [0, 0.531, -0.108],
      [0, 0.899, -0.379],
    ],
    0.016,
    enamel,
    16,
  )
  rod([0, 0.496, -0.197], [0, 0.55, -0.125], 0.01, enamel)
  rod([0, 0.71, -0.357], [0, 0.723, -0.367], 0.021, brass)
  rod([0, 0.813, -0.316], [0, 0.824, -0.324], 0.017, brass)
  rod([-0.051, 0.743, -0.432], [0.051, 0.743, -0.432], 0.021, enamel, 10)
  rod([0, 0.738, -0.434], head, 0.019, steel)
  for (const s of sides) {
    const back = [s * 0.05, axle, 0.555]
    tube(
      [
        [s * 0.039, 0.743, -0.432],
        [s * 0.047, 0.52, -0.5],
        [s * 0.05, 0.406, -0.523],
        [s * 0.05, axle, -0.555],
      ],
      0.013,
      enamel,
      10,
    )
    tube([back, [s * 0.044, 0.704, 0.264], [s * 0.016, 0.785, 0.21]], 0.009, enamel, 8)
    tube([back, [s * 0.044, 0.304, 0.234], [s * 0.021, 0.283, 0.1]], 0.011, enamel, 8)
    rod([s * 0.043, 0.703, -0.444], [s * 0.043, 0.717, -0.44], 0.014, chrome)
  }

  // Chain enclosure, crank and rubber block pedals.
  rod([-0.084, 0.283, 0.1], [0.088, 0.283, 0.1], 0.023, steel, 12)
  for (const [y, z, r] of [
    [0.283, 0.1, 0.105],
    [axle, 0.555, 0.049],
  ]) {
    rod([0.055, y, z], [0.08, y, z], r, enamel, 28)
    rod([0.08, y, z], [0.083, y, z], r * 0.83, iron, 28)
    rod([0.083, y, z], [0.085, y, z], r * 0.77, enamel, 28)
  }
  box([0.068, 0.37, 0.324], [0.031, 0.034, 0.47], enamel).rotation.x = -0.022
  box([0.068, 0.25, 0.339], [0.03, 0.026, 0.44], iron).rotation.x = -0.26
  rod([0.084, 0.373, 0.115], [0.084, 0.382, 0.543], 0.002, worn, 5)
  for (const s of sides) {
    const y = 0.283 - s * 0.149
    const z = 0.1 + s * 0.078
    rod([s * 0.096, 0.283, 0.1], [s * 0.096, y, z], 0.013, steel, 8, 0.01)
    rod([s * 0.077, 0.283, 0.1], [s * 0.108, 0.283, 0.1], 0.017, iron, 6)
    rod([s * 0.096, y, z], [s * 0.206, y, z], 0.007, chrome)
    for (const k of sides) {
      box([s * 0.156, y, z + k * 0.026], [0.084, 0.023, 0.018], rubber)
      box([s * 0.156, y, z + k * 0.036], [0.055, 0.011, 0.003], finish(0x99541e, 0.2))
      box([s * 0.156 + k * 0.046, y, z], [0.008, 0.019, 0.078], steel)
    }
  }
  // Cargo rack, braces and sprung saddle.
  for (const s of sides) {
    const foot = [s * 0.055, axle, 0.555]
    for (const z of [0.407, 0.727]) rod(foot, [s * 0.065, 0.76, z], 0.0055, iron)
    rod([s * 0.013, 0.79, 0.213], [s * 0.065, 0.76, 0.409], 0.0045, worn)
    rod([s * 0.065, 0.76, 0.363], [s * 0.065, 0.76, 0.754], 0.007, worn)
    rod([s * 0.025, 0.76, 0.363], [s * 0.025, 0.76, 0.754], 0.0045, iron)
    rod([s * 0.063, 0.76, 0.742], [s * 0.063, 0.76, 0.762], 0.008, rust[1])
    rod([0, 0.848, 0.22], [s * 0.062, 0.842, 0.292], 0.008, iron)
    rod([s * 0.022, 0.849, 0.22], [s * 0.022, 0.887, 0.125], 0.005, steel)
    const coil = Array.from({ length: 33 }, (_, i) => [
      s * 0.062 + 0.019 * Math.cos((i * PI) / 4),
      0.842 + 0.0015 * i,
      0.292 + 0.019 * Math.sin((i * PI) / 4),
    ])
    tube(coil, 0.0036, iron, 40, 5)
  }
  for (let i = 0; i < 6; i++) {
    const z = 0.363 + i * 0.078
    rod([-0.067, 0.76, z], [0.067, 0.76, z], i % 5 === 0 ? 0.007 : 0.004, i % 2 ? worn : iron)
  }
  oval([0, 0.907, 0.257], [0.11, 0.044, 0.101], leather, 20, 10)
  oval([0, 0.91, 0.158], [0.058, 0.032, 0.093], leather, 16, 8).rotation.x = 0.07
  oval([0, 0.889, 0.26], [0.106, 0.021, 0.097], grip, 16)
  for (let i = -3; i <= 3; ++i) {
    oval(
      [0.109 * Math.sin(i * 0.46), 0.9, 0.257 + 0.101 * Math.cos(i * 0.46)],
      [0.0045, 0.0045, 0.0045],
      steel,
      6,
      4,
    )
  }

  // Swept bars with a thumb bell, ribbed grips, levers and cable loops.
  tube([stem, [0, 1.034, -0.333], [0, 1.053, -0.344], [0, 1.061, -0.404]], 0.014, chrome, 12)
  rod([-0.024, 1.061, -0.404], [0.024, 1.061, -0.404], 0.02, steel, 12)
  for (const s of sides) {
    tube(
      [
        [0, 1.061, -0.404],
        [s * 0.098, 1.065, -0.401],
        [s * 0.163, 1.105, -0.391],
        [s * 0.218, 1.132, -0.345],
        [s * 0.249, 1.134, -0.275],
      ],
      0.0115,
      chrome,
      14,
    )
    const handle = (t) => [s * (0.231 + t * 0.036), 1.134 - t * 0.008, -0.32 + t * 0.103]
    rod(handle(0), handle(1), 0.016, grip, 12)
    for (let i = 0; i < 9; ++i) {
      rod(handle(i / 9), handle((i + 0.48) / 9), i ? 0.017 : 0.019, rubber, 10, 0.017, true)
    }
    rod(handle(-0.1), handle(0), 0.016, steel, 10)
    tube([handle(-0.06), [s * 0.201, 1.103, -0.308], [s * 0.228, 1.085, -0.225]], 0.005, steel, 8, 6)
    tube(
      [
        [s * 0.216, 1.108, -0.322],
        [s * 0.126, 1.042, -0.407],
        [-s * 0.054, 0.98, -0.449],
        [s * 0.029, 0.838, -0.395],
        [s * 0.039, 0.749, -0.433],
      ],
      0.0026,
      grip,
      18,
      5,
    )
  }
  rod([-0.177, 1.111, -0.386], [-0.177, 1.139, -0.386], 0.01, iron)
  oval([-0.177, 1.143, -0.386], [0.029, 0.018, 0.029], chrome, 14)
  box([-0.199, 1.133, -0.363], [0.014, 0.008, 0.026], grip)

  // Tapered wire basket. Diagonals are clipped against each trapezoidal face.
  const corner = (u, v, t) => [u * (0.142 + t * 0.041), 0.739 + t * 0.248, -0.693 + v * (0.104 + t * 0.038)]
  for (const s of sides) {
    rod([s * 0.053, axle, -0.555], corner(s, 0, 0), 0.0045, iron)
    rod([s * 0.015, 0.882, -0.388], corner(s * 0.55, 1, 0.56), 0.006, iron)
    for (const k of sides) rod(corner(s, k, 0), corner(s, k, 1), 0.004, iron)
    for (const side of [true, false]) {
      const pt = (q, t) => (side ? corner(s, 2 * q - 1, t) : corner(2 * q - 1, s, t))
      for (const t of [0, 0.88, 1]) rod(pt(0, t), pt(1, t), t === 1 ? 0.005 : 0.0035, iron)
      const count = side ? 11 : 15
      for (const sign of sides) {
        for (let i = -6; i < count; ++i) {
          const start = Math.max(0, -i / 7)
          const end = Math.min(1, (count - i) / 7)
          const at = (t) => pt(sign > 0 ? (i + 7 * t) / count : 1 - (i + 7 * t) / count, t)
          rod(at(start), at(end), 0.00155, i % 9 ? iron : worn, 4, 0.00155, true)
        }
      }
    }
  }
  box([0, 0.74, -0.693], [0.284, 0.005, 0.208], iron)
  const paper = finish(0xaaa18e, 0, 1)
  for (let i = 0; i < 4; ++i) {
    const scrap = part(new THREE.IcosahedronGeometry(1, 0), paper, [
      0.058 - 0.027 * i,
      0.786,
      -0.683 + 0.02 * (i % 2),
    ])
    scrap.rotation.set(rand(), rand(), rand())
    scrap.scale.set(0.048, 0.045, 0.058)
    scrap.geometry.setIndex(Array.from({ length: 60 }, (_, j) => j))
  }
  return group
}

export function umbrella() {
  const { group, finish, part, rod, tube, oval } = workshop('Claret umbrella')
  const wood = finish(0x48231a, 0, 0.26)
  const cap = finish(0x281e19, 0.27)
  const brass = finish(0x9c7642, 0.74)
  const shaft = finish(0x433b36)
  const fabric = finish(0x942333, 0, 0.58)
  const lining = finish(0x581b26, 0, 0.74)
  const welt = finish(0x641722, 0, 0.68)

  rod([0, 0, 0], [0, 0.095, 0], 0.0045, shaft, 10, 0.008)
  rod([0, 0, 0], [0, 0.015, 0], 0.0055, cap)
  rod([0, 0.084, 0], [0, 0.824, 0], 0.007, shaft, 10)
  rod([0, 0.079, 0], [0, 0.099, 0], 0.011, cap, 12, 0.014)
  rod([0, 0.084, 0], [0, 0.088, 0], 0.0119, brass, 12)
  rod([0, 0.725, 0], [0, 0.748, 0], 0.0115, cap, 10, 0.009)
  rod([0, 0.802, 0], [0, 0.851, 0], 0.0115, wood, 12)
  rod([0, 0.798, 0], [0, 0.816, 0], 0.0119, cap, 12)
  rod([0, 0.813, 0], [0, 0.818, 0], 0.0121, brass, 12)
  const hook = []
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * PI * 1.13
    hook.push([0.038 * (Math.cos(a) - 1), 0.85 + 0.038 * Math.sin(a), 0])
  }
  tube(hook, 0.0115, wood, 24, 10)
  oval(hook.at(-1), [0.012, 0.012, 0.012], cap)

  // Each rib pulls one high point into the hem. The fabric between ribs
  // twists slightly around the ferrule and sags towards the outside.
  const ribs = 10
  const sections = 8
  const radius = [0.032, 0.039, 0.063, 0.076, 0.064, 0.043, 0.03, 0.025]
  const drop = [0, 0.021, 0.044, 0.07, 0.061, 0.045, 0.032, 0.019]
  function fold(i, t, inset = 0) {
    const j = i % sections
    const a = (2 * PI * i) / (ribs * sections) + 0.48 * t + 0.028 * Math.sin(7 * t + (i * PI) / 8)
    const r =
      0.011 +
      (radius[j] - 0.011) * t ** 1.13 +
      0.003 * Math.sin(12 * t + 1.8 * i) * t +
      0.003 * t * Math.sin(a * 3) -
      inset
    const y = 0.091 + 0.632 * t - (drop[j] + 0.008 * Math.cos(a * 3)) * t ** 4
    return [r * Math.sin(a), y, r * Math.cos(a)]
  }
  for (const inside of [false, true]) {
    const surface = new THREE.PlaneGeometry(1, 1, ribs * sections, 12)
    const pos = surface.attributes.position
    for (let index = 0; index < pos.count; ++index) {
      const i = index % (ribs * sections + 1)
      const t = 1 - Math.floor(index / (ribs * sections + 1)) / 12
      pos.setXYZ(index, ...fold(inside ? ribs * sections - i : i, t, inside ? 0.0012 : 0))
    }
    surface.computeVertexNormals()
    part(surface, inside ? lining : fabric)
  }
  tube(
    Array.from({ length: ribs * sections }, (_, i) => fold(i, 1)),
    0.0017,
    welt,
    120,
    5,
    true,
  )
  for (let i = 0; i < ribs * sections; i += sections) {
    const [x, y, z] = fold(i, 1)
    rod([x, y - 0.018, z], [x, y + 0.025, z], 0.0031, cap, 6, 0.0027)
    rod([x, y + 0.013, z], [x, y + 0.017, z], 0.0032, shaft, 6)
    const seam = Array.from({ length: 13 }, (_, j) => fold(i + 3, j / 12))
    tube(seam, 0.00125, welt, 12, 4)
  }
  return group
}
