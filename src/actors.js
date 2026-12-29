import * as T from 'three'

// The atlas is shared by all players and ghosts. Faces occupy the first row,
// jackets and the wedding phoenix the second, skin, canvas and silk the third.
const atlasURL = new URL('./actors/people.webp', import.meta.url).href
let atlas,
  refs = 0
const { PI, sin, cos, abs, exp, pow, min, max } = Math
const TAU = 2 * PI
const { lerp, smoothstep, clamp } = T.MathUtils
const vec = (x, y, z) => new T.Vector3(x, y, z)
const tint = (rgb, factor) => rgb.map((c) => c * factor)
const white = [1, 1, 1],
  hair = [0.022, 0.019, 0.018],
  soot = [0.09, 0.087, 0.08],
  brass = [2.25, 1.34, 0.45]
const silk = [1.7, 1.22, 1.18],
  cold = [1.52, 1.63, 1.67],
  skin = [1.85, 1.07, 0.77]
const panel = (a) => abs(((a / PI + 2.5) % 2) - 1)
const bell = (x) => exp(-x * x)
const sides = [-1, 1]

// All the cloth, skin, hair and fittings of a person are one indexed, skinned
// draw. Work in local coordinates at the resting joints, then bind together.
class Figure {
  constructor() {
    this.bones = []
    this.pos = []
    this.idx = []
    this.colors = []
    this.uv = []
    this.joints = []
    this.weights = []
    this.seams = []
  }

  bone(parent, x, y, z) {
    const b = new T.Bone()
    b.position.set(x, y, z)
    b.rest = b.position.clone()
    b.idInRig = this.bones.length
    this.bones.push(b)
    if (parent) {
      parent.add(b)
      b.rest.add(parent.rest)
    }
    return b
  }

  vertex(b, tile, rgb, p) {
    const { x, y, z, u, v, light = 1, other = b, weight = 0 } = p
    this.pos.push(x + b.rest.x, y + b.rest.y, z + b.rest.z)
    this.joints.push(b.idInRig, other.idInRig, 0, 0)
    this.weights.push(1 - weight, weight, 0, 0)
    this.colors.push(rgb[0] * light, rgb[1] * light, rgb[2] * light)
    this.uv.push(
      ((tile % 3) + 0.017 + 0.966 * clamp(u, 0, 1)) / 3,
      1 - (Math.floor(tile / 3) + 0.017 + 0.966 * clamp(v, 0, 1)) / 3,
    )
  }

  // A loft through elliptical sections, ordered crown to hem. A section is
  // [height, half-width, half-depth, depth offset, sideways offset, shading].
  loft(b, tile, rgb, n, rows, sculpt, start = -PI, sweep = TAU) {
    for (let j = 0; j < rows.length; j++) {
      const [y, rx, rz = rx, cz = 0, cx = 0, light = 1] = rows[j]
      const k = this.pos.length / 3
      if (sweep === TAU) this.seams.push(k, k + n)
      for (let i = 0; i <= n; i++) {
        const a = start + (sweep * i) / n
        const p = {
          x: cx + rx * sin(a),
          y,
          z: cz - rz * cos(a),
          light,
          u: 1 - i / n,
          v: j / (rows.length - 1),
        }
        if (sculpt) sculpt(p, a, j)
        this.vertex(b, tile, rgb, p)
        if (i && j) this.idx.push(k + i - n - 2, k + i - n - 1, k + i, k + i - n - 2, k + i, k + i - 1)
      }
    }
  }

  // Sweep a tapered strand, seam or finger along its centreline.
  strand(b, tile, rgb, points, n = 5, shade) {
    const path = points.map(([x, y, z]) => vec(x, y, z))
    let axis = vec(1, 0, 0),
      across = vec()
    this.loft(b, tile, rgb, n, points, (p, a, j) => {
      if (a === -PI) {
        const along = path[min(path.length - 1, j + 1)]
          .clone()
          .sub(path[max(0, j - 1)])
          .normalize()
        if (abs(along.dot(axis)) > 0.99) axis = abs(along.y) < 0.85 ? vec(0, 1, 0) : vec(0, 0, 1)
        axis.addScaledVector(along, -axis.dot(along)).normalize()
        across.crossVectors(along, axis)
      }
      const r = points[j][3]
      const q = path[j]
        .clone()
        .addScaledVector(axis, r * sin(a))
        .addScaledVector(across, -r * cos(a))
      p.x = q.x
      p.y = q.y
      p.z = q.z
      p.light = points[j][4] ?? 1
      if (shade) shade(p, a, j)
    })
  }

  form(b, tile, rgb, x, y, z, w, h, d, n = 10, rows = 6) {
    this.loft(
      b,
      tile,
      rgb,
      n,
      Array.from({ length: rows + 1 }, (_, i) => {
        const a = (PI * i) / rows
        return [y + h * cos(a), w * sin(a), d * sin(a), z, x]
      }),
    )
  }

  bind(material) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
    geo.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    geo.setIndex(this.idx)
    geo.computeVertexNormals()
    const normals = geo.getAttribute('normal')
    for (let i = 0; i < this.seams.length; i += 2) {
      const a = this.seams[i],
        b = this.seams[i + 1]
      const n = vec().fromBufferAttribute(normals, a).add(vec().fromBufferAttribute(normals, b)).normalize()
      normals.setXYZ(a, n.x, n.y, n.z)
      normals.setXYZ(b, n.x, n.y, n.z)
    }
    const mesh = new T.SkinnedMesh(geo, material)
    mesh.add(this.bones[0])
    mesh.bind(new T.Skeleton(this.bones))
    mesh.boundingSphere = new T.Sphere(vec(0, 0.9, 0), 1.72)
    return mesh
  }
}

function head(g, b, dead, variant) {
  const woman = variant % 2 === 1,
    sideSkin = dead ? cold : skin
  const width = dead ? 1.05 : woman ? 0.965 : 1.025
  // Skull sections in millimetres. The eye sockets, cheeks, nose, mouth
  // and brow have separate relief so that a moving torch reveals the profile.
  const sections = [
    [239, 1, 5, 4],
    [234, 36, 44, 6],
    [223, 59, 70, 7],
    [207, 73, 86, 8],
    [186, 80, 96, 8],
    [165, 81, 101, 8],
    [152, 80, 102, 8],
    [144, 79, 102, 8],
    [135, 78, 100, 8],
    [128, 78, 98, 8],
    [123, 78, 97, 8],
    [118, 78, 98, 8],
    [111, 79, 100, 8],
    [105, 79, 101, 8],
    [97, 77, 100, 7],
    [88, 75, 99, 7],
    [80, 73, 98, 7],
    [74, 71, 97, 7],
    [69, 70, 96, 7],
    [65, 69, 96, 7],
    [58, 67, 95, 7],
    [51, 65, 94, 7],
    [45, 62, 94, 7],
    [40, 60, 93, 7],
    [35, 57, 93, 7],
    [29, 52, 93, 6],
    [22, 46, 92, 3],
    [17, 39, 89, 0],
    [11, 30, 85, 0],
    [7, 19, 75, -3],
    [5, 1, 45, -20],
  ]
  const rows = sections.map(([y, x, d, z]) => {
    const trim = min(d - 1, (1 - smoothstep(y, 4, 94)) * 72)
    return [
      (dead && y < 81 ? y - (81 - y) * 0.41 : y) * 0.001,
      x * width * 0.001,
      (d - trim) * 0.001,
      (z - trim) * 0.001,
    ]
  })
  const tile = dead ? 0 : woman ? 2 : 1
  const relief = (p, a, j) => {
    const h = sections[j][0],
      x = p.x * 1000
    const center = abs(x)
    const nose =
      bell(x / 10) * (0.012 * bell((h - 99) / 27) + 0.021 * bell((h - 78) / 11)) +
      0.009 * bell((center - 11) / 6) * bell((h - 73) / 6)
    const eye =
      bell((center - 32) / 18) *
      (0.009 * bell((h - 143) / 9) - 0.008 * bell((h - 123) / 10) + 0.008 * bell((h - 101) / 10))
    const lips = dead
      ? -0.021 * pow(bell(x / 25) * bell((h - 40) / 24), 0.76)
      : 0.006 * bell(x / 21) * (bell((h - 49) / 4) + bell((h - 40) / 5))
    const temple = dead ? 0.012 * bell((center - 49) / 16) * bell((h - 65) / 20) : 0
    p.z =
      rows[j][3] -
      rows[j][2] * pow(max(0, cos(a)), 0.62) -
      (nose + eye + lips - temple + 0.005 * bell(x / 22) * bell((h - 19) / 7)) * cos(a)
    const cheek = smoothstep(abs(a), 0.63, PI / 2)
    const horizontal = x / (dead ? 170 : 154)
    const angular =
      Math.sign(a) * (0.331 + (0.144 * (abs(a) - 0.63)) / 0.94) * (0.46 + 0.54 * smoothstep(h, 9, 91))
    p.u = (dead ? 0.517 : woman ? 0.53 : 0.51) - lerp(horizontal, angular, cheek)
    p.light *= 1 - 0.22 * smoothstep(center, 54, 79)
    p.v = dead
      ? h <= 123
        ? 0.142 + (123 - h) * (h < 76 ? 0.00684 : 0.0062)
        : (0.142 * (165 - h)) / 42
      : (woman ? 0.265 : 0.255) + (123 - h) * (h <= 123 ? 0.00637 : 0.00405)
    if (h > 144) p.light *= max(0.31, 1 - (h - 144) * 0.024)
    if (h < 12) p.light *= 0.54
  }
  const brow = dead ? 5 : 4
  g.loft(
    b,
    tile,
    tint(white, dead ? 1.47 : 1.33),
    28,
    rows.slice(brow),
    (p, a, j) => relief(p, a, j + brow),
    -PI / 2,
    PI,
  )
  // The face scan stops above the eyebrows. Continue the skull in skin,
  // wrapping back from the temple to the ear and then under the nape.
  g.loft(
    b,
    6,
    tint(sideSkin, 0.45),
    28,
    rows.slice(0, brow + 1),
    (p, a) => {
      p.z = 0.008 - (0.008 - p.z) * pow(max(0.001, cos(a)), -0.38)
      p.light *= 0.73 + 0.27 * p.v
    },
    -PI / 2,
    PI,
  )
  g.loft(
    b,
    6,
    tint(sideSkin, 0.85),
    12,
    rows,
    (p, a) => {
      p.light *= 0.87 - 0.5 * smoothstep(p.v, 0.5, 0.94)
    },
    PI / 2,
    PI,
  )
  for (const s of sides) {
    g.form(b, 6, tint(sideSkin, 0.77), s * 0.078 * width, 0.097, 0.002, 0.014, 0.031, 0.018, 8, 5)
    g.strand(
      b,
      6,
      sideSkin,
      [
        [s * 0.078, 0.12, -0.008, 0.004],
        [s * 0.088, 0.118, -0.01, 0.005],
        [s * 0.09, 0.096, -0.012, 0.004],
        [s * 0.083, 0.077, -0.009, 0.003],
      ],
      5,
    )
  }

  // Damp hair cap and flyaways. A worker has stringy thinning black hair.
  const cap = dead ? [0.092, 0.096, 0.084] : [0.039, 0.035, 0.031]
  const long = woman && !dead
  const fringe = dead ? 0.045 : 0.058
  g.loft(
    b,
    7,
    cap,
    36,
    [
      [0.249, 0.001, 0.001],
      [0.244, 0.032, 0.049],
      [0.238, 0.055, 0.068],
      [0.225, 0.073, 0.086],
      [0.207, 0.082, 0.098],
      [0.179, 0.089, 0.107],
      [0.15, 0.089, 0.11],
      [0.117, 0.086, 0.11],
      [0.088, 0.081, 0.105],
    ],
    (p, a, j) => {
      const front = max(0, cos(a))
      p.z += 0.005
      const f = p.v
      const curl = sin(a * 17 + f * 4) * 0.003 + 0.003 * cos(a * 9 + f * 2.1)
      p.x += curl * sin(a) + sin(variant * 2 + 0.4) * 0.009 * sin(f * PI)
      p.z -= curl * cos(a)
      p.y +=
        f * f * ((0.031 + fringe) * pow(front, 0.64) - 0.036 * max(0, -cos(a)) + 0.006 * sin(6 * a + variant))
      p.light = 0.77 + 0.31 * sin(12 * a + p.v * 1.4) + 0.17 * sin(7 * a)
    },
  )
  const locks = long ? 48 : 39
  for (let i = 0; i < locks; i++) {
    const a = (TAU * i) / locks + 0.075 * sin(i * 41)
    const front = max(0, cos(a))
    const neckline = long ? 0.413 : 0.143
    const length = dead
      ? 0.147 + 0.079 * abs(sin(14 * i)) - 0.102 * front + 0.031 * sin(i * 31)
      : neckline - (neckline - 0.074) * min(1, 1.46 * pow(front, 2)) + 0.04 * sin(311 * i)
    const r = dead ? 0.0028 + 0.0018 * sin(7 * i) : 0.0057 + 0.002 * sin(31 * i)
    const path = Array.from({ length: 7 }, (_, j) => {
      const f = j / 6,
        t = a + 0.14 * sin(i) * f + (variant === 0 ? 0.38 : 0.08) * f
      const radius = 0.64 + 0.42 * sin((min(1, f * (long ? 2.9 : 1.86)) * PI) / 2)
      const back = long && cos(a) < 0.65
      return [
        (0.086 * radius + 0.003 * sin(i + j)) * sin(t),
        0.223 - length * f,
        0.005 - 0.111 * radius * cos(t) + (back ? 0.038 * f : 0),
        r * (j === 6 ? 0.014 : 1 - f * 0.71),
      ]
    })
    g.strand(b, 7, i % 5 === 0 ? tint(cap, 1.4) : cap, path, 4)
  }
  if (!dead && variant === 2) {
    // Old thin wire spectacles.
    for (const s of sides) {
      const frame = Array.from({ length: 15 }, (_, i) => {
        const a = (TAU * i) / 14
        return [s * (0.034 + 0.028 * cos(a)), 0.121 + 0.019 * sin(a), -0.104 + 0.009 * cos(a), 0.00175]
      })
      g.strand(b, 7, soot, frame, 4)
      g.strand(
        b,
        7,
        soot,
        [
          [0.062 * s, 0.125, -0.095, 0.0016],
          [0.082 * s, 0.126, -0.026, 0.0016],
          [0.084 * s, 0.121, 0.011, 0.0014],
        ],
        4,
      )
    }
    g.strand(
      b,
      7,
      soot,
      [
        [-0.006, 0.122, -0.107, 0.002],
        [0, 0.125, -0.109, 0.002],
        [0.006, 0.122, -0.107, 0.002],
      ],
      4,
    )
  }
  if (!dead && variant === 3) {
    // Faded wool field cap.
    g.loft(
      b,
      7,
      [0.2, 0.21, 0.21],
      22,
      [
        [0.263, 0.005],
        [0.254, 0.055, 0.077],
        [0.23, 0.088, 0.113],
        [0.18, 0.097, 0.123],
        [0.175, 0.094, 0.124],
        [0.174, 0.098, 0.126],
        [0.146, 0.096, 0.119],
        [0.142, 0.09, 0.115],
      ],
      (p, a) => {
        p.y += 0.021 * cos(a)
        p.z += 0.006
        p.light *= 0.86 + 0.14 * sin(42 * a)
      },
    )
  }
}

const jackets = [
  [1.13, 0.88, 0.58],
  [0.55, 0.83, 1.16],
  [0.61, 0.84, 0.53],
  [1.08, 0.4, 0.35],
]
const overalls = [0.387, 0.503, 0.486],
  leather = [0.18, 0.115, 0.085]

function coat(g, hip, spine, dead, variant) {
  const jacket = dead ? [1.34, 1.39, 1.43] : jackets[variant]
  const shirt = dead ? overalls : jacket
  const shape = [
    [0.366, 0.039, 0.045, -0.005, 0, 0.15],
    [0.358, 0.133, 0.099, 0.004, 0, 0.52],
    [0.336, 0.197, 0.12, 0.012],
    [0.298, 0.218, 0.128, 0.011],
    [0.258, 0.218, 0.135, 0.008],
    [0.21, 0.21, 0.138, 0],
    [0.181, 0.206, 0.134, -0.002],
    [0.124, 0.189, 0.125, 0],
    [0.062, 0.171, 0.122, 0.003],
    [0.007, 0.167, 0.125, 0.003],
    [-0.016, 0.177, 0.129, -0.003],
    [-0.037, 0.168, 0.121, 0.003],
    [-0.079, 0.172, 0.128, 0.003],
    [-0.105, 0.182, 0.13, 0.002],
    [-0.13, 0.188, 0.129, 0.004],
    [-0.159, 0.199, 0.138, 0.003],
    [-0.184, 0.204, 0.147, 0.003, 0, 0.84],
    [-0.24, 0.208, 0.151, 0.003, 0, 0.85],
    [-0.263, 0.206, 0.151, 0.003, 0, 0.76],
  ]
  for (const front of [true, false]) {
    g.loft(
      spine,
      front ? (dead ? 3 : 4) : 7,
      front ? jacket : shirt,
      20,
      shape,
      (p, a, j) => {
        const f = p.v
        const r = sin(a * 7 + f * 2) * 0.008 + 0.004 * sin(f * 26 + a * 9) + 0.003 * sin(a * 11 + f * 13)
        p.x += (dead ? 1.35 : 1) * sin(a) * r
        p.z -= cos(a) * r + (variant % 2 === 1 && !dead ? 0.012 * bell((p.y - 0.206) / 0.085) : 0)
        const c = cos(a)
        p.z -= (Math.sign(c) * pow(abs(c), 0.667) - c) * 0.137 * smoothstep(j, 9, 15)
        if (dead && j > 14)
          p.y -= pow((j - 14) / 4, 3) * (0.037 * sin(a * 17) + 0.023 * cos(a * 7) + 0.04 * sin(a * 3))
        p.v = (0.366 - p.y) / 0.62
        p.light *= (1 + 24 * r) * (0.51 + 0.49 * abs(cos(a)) ** 0.4)
        p.other = hip
        p.weight = smoothstep(-p.y, -0.04, 0.22)
      },
      front ? -PI / 2 : PI / 2,
      PI,
    )
  }
  const neckColor = dead ? [0.52, 0.61, 0.58] : [0.89, 0.56, 0.43]
  g.loft(spine, 6, neckColor, 14, [
    [0.446, 0.046, 0.046, -0.008],
    [0.41, 0.051, 0.051, -0.008],
    [0.369, 0.06, 0.059, -0.006],
    [0.347, 0.069, 0.071],
  ])
  // Raised collar, throat and lapels.
  g.loft(
    spine,
    7,
    tint(soot, 0.82),
    20,
    [
      [0.373, 0.065, 0.065, -0.006],
      [0.362, 0.082, 0.086],
      [0.351, 0.098, 0.095],
    ],
    (p, a) => {
      p.y -= 0.027 * pow(max(0, cos(a)), 3)
    },
  )
  g.loft(
    spine,
    7,
    tint(shirt, 0.72),
    24,
    [
      [0.395, 0.082, 0.097],
      [0.392, 0.094, 0.102],
      [0.374, 0.099, 0.102],
      [0.353, 0.108, 0.109],
      [0.327, 0.134, 0.113],
    ],
    (p, a, j) => {
      p.y -= 0.05 * pow(max(0, cos(a)), 3)
      p.z -= 0.006 * cos(a)
      p.v = 0.72 + p.v * 0.16
      p.light *= 0.82 + 0.16 * sin(9 * a)
    },
    0.38,
    TAU - 0.76,
  )
  for (const s of sides) {
    g.strand(
      spine,
      7,
      tint(shirt, 0.78),
      [
        [0.094 * s, 0.387, 0.017, 0.005],
        [0.073 * s, 0.378, -0.064, 0.006],
        [0.04 * s, 0.347, -0.104, 0.007],
        [0.081 * s, 0.31, -0.115, 0.007],
        [0.087 * s, 0.295, -0.116, 0.003],
      ],
      5,
    )
  }

  if (dead) {
    // waterlogged torn strips at waist
    for (let i = 0; i < 13; i++) {
      const a = (TAU * i) / 13
      const x = 0.174 * sin(a),
        z = -0.126 * cos(a),
        l = 0.05 + 0.073 * abs(sin(i * 41))
      g.strand(
        hip,
        7,
        tint(shirt, 0.62),
        [
          [x, -0.003, z, 0.014],
          [x * 1.05, -0.061, z * 1.08, 0.012],
          [x * 1.06 - 0.01, -0.066 - l * 0.43, z * 1.09, 0.007],
          [x * 1.04 - 0.01, -0.074 - l, z * 1.07, 0],
        ],
        4,
      )
    }
  } else {
    // Cross-body canvas field satchel.
    const strap = (p, a, j) => {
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
        [0.129, -0.101, 0.105, 0.022],
        [0.18, -0.206, 0.086, 0.02],
      ].map(([x, y, z, d]) => [x, y, z * (back ? 1.06 : -1), d])
      g.strand(spine, 7, leather, points, 6, (p, a, j) => {
        strap(p, a, j)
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
    g.form(spine, 7, tint(brass, 0.63), -0.067, 0.208, -0.156, 0.021, 0.019, 0.006, 8, 4)
  }
}

function legs(g, hip, s, dead) {
  const leg = g.bone(hip, s * 0.087, 0, 0)
  const shin = g.bone(leg, 0, -0.43, 0)
  const foot = g.bone(shin, 0, -0.41, 0)
  const pants = dead ? [0.132, 0.165, 0.19] : [0.175, 0.205, 0.23]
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
  g.loft(leg, 7, pants, 15, shape, (p, a, j) => {
    const r = sin(a * 8 - j * 0.93) * 0.004 + 0.002 * sin(a * 5 + j * 2)
    p.x += r * sin(a)
    p.y += 0.009 * sin(a * 3 + j * 0.63) + 0.006 * cos(a - j * 0.91)
    p.z -= r * cos(a)
    p.light *= (0.53 + smoothstep(j, 1, 7) * 0.41 + 24 * r) * (1 - 0.41 * smoothstep(j, 18, 22))
    p.other = shin
    p.weight = smoothstep(-p.y, 0.347, 0.51)
  })
  g.loft(foot, 7, [0.082, 0.071, 0.061], 14, [
    [0.071, 0.051, 0.062, 0.01],
    [0.027, 0.056, 0.069, 0.005],
    [0.003, 0.059, 0.079, -0.004],
    [-0.012, 0.063, 0.119, -0.049],
    [-0.018, 0.065, 0.133, -0.064],
    [-0.034, 0.067, 0.138, -0.068],
    [-0.049, 0.068, 0.139, -0.068],
    [-0.051, 0.071, 0.141, -0.067, 0, 0.58],
    [-0.071, 0.07, 0.14, -0.067, 0, 0.34],
    [-0.072, 0.004, 0.004, -0.067],
  ])
  for (let j = 0; j < 3; j++) {
    const z = -0.063 - 0.017 * j
    const y = 0.018 - 0.01 * j
    g.strand(
      foot,
      7,
      soot,
      [
        [-0.04, y - 0.012, z, 0.003],
        [0, y, z - 0.003, 0.0035],
        [0.04, y - 0.012, z, 0.003],
      ],
      4,
    )
  }
  return { leg, shin, foot }
}

function arm(g, spine, s, dead, bride, variant) {
  const arm = g.bone(spine, (bride ? 0.181 : 0.186) * s, 0.296, 0)
  const fore = g.bone(arm, 0.012 * s, dead ? -0.407 : -0.315, 0.003)
  const hand = g.bone(fore, 0, dead ? -0.403 : -0.266, 0)
  const color = bride ? silk : dead ? overalls : jackets[variant]
  const folds = (p, a, j) => {
    const drop = (0.006 * cos(a * 4 - j) + 0.006 * sin(9 * a + j * 0.66)) * smoothstep(j, -1, 4)
    p.x += sin(a) * drop + 0.012 * s * p.v
    p.z -= cos(a) * drop
    p.y += 0.009 * sin(a * 2 + j * 0.85) * smoothstep(j, 1, 4)
    p.light *= (0.86 + 22 * drop) * (0.75 + 0.25 * s * sin(a))
    p.other = fore
    p.weight = smoothstep(-p.y, 0.253, 0.38)
    if (bride) {
      p.u = panel(a)
      p.v = j < 11 ? p.v * 0.89 : p.v
    }
  }
  const rows = [
    [0.055, 0.001, 0.001],
    [0.045, 0.047, 0.061],
    [0.019, 0.072, 0.087],
    [0, 0.078, 0.094],
    [-0.032, 0.083, 0.096],
    [-0.086, 0.08, 0.09],
    [-0.144, 0.076, 0.085],
    [-0.196, 0.069, 0.077],
    [-0.226, 0.073, 0.082],
    [-0.242, 0.066, 0.073],
  ]
  if (dead) {
    rows.push([-0.267, 0.076, 0.081], [-0.307, 0.067, 0.076], [-0.371, 0.072, 0.081])
    g.loft(arm, 7, color, 18, rows, (p, a, j) => {
      folds(p, a, j)
      p.weight = 0
      if (j > 10) p.y += sin(a * 5) * 0.014 + (j - 10) * 0.031 * sin(7 * a + 0.32)
    })
    for (let i = 0; i < 6; i++) {
      const a = (TAU * i) / 6 + 0.23
      const x = 0.069 * sin(a),
        z = -0.073 * cos(a)
      const y = -0.337 - 0.031 * sin(i * 12)
      g.strand(
        arm,
        7,
        color,
        [
          [x, y + 0.01, z, 0.014],
          [x * 1.12, y - 0.042, z * 1.04, 0.009],
          [x * 1.09 - 0.01, y - 0.099 - 0.045 * sin(i * 8), z * 1.04, 0.001],
        ],
        5,
      )
    }
    g.loft(
      arm,
      6,
      tint(cold, 0.79),
      14,
      [
        [-0.232, 0.045, 0.05],
        [-0.31, 0.054, 0.058],
        [-0.367, 0.045, 0.05],
        [-0.401, 0.044, 0.05, 0.007],
        [-0.424, 0.05, 0.057, 0.004],
        [-0.472, 0.054, 0.067, 0.002],
        [-0.536, 0.049, 0.055, 0],
        [-0.638, 0.039, 0.041, 0],
        [-0.718, 0.031, 0.034, 0],
        [-0.763, 0.033, 0.034],
        [-0.81, 0.031, 0.034],
      ],
      (p, a) => {
        p.x += 0.012 * s + 0.0032 * sin(a * 6) * sin(a)
        p.z -= 0.0032 * cos(a * 6) * cos(a)
        p.other = fore
        p.weight = smoothstep(-p.y, 0.354, 0.46)
        p.light *= 0.76 + 0.22 * p.v + 0.11 * sin(a * 6)
      },
    )
  } else {
    rows.push(
      [-0.269, 0.074, 0.084],
      [-0.303, 0.069, 0.073],
      [-0.32, 0.074, 0.081],
      [-0.34, 0.064, 0.073],
      [-0.357, 0.068, 0.077],
      [-0.381, 0.068, 0.071],
      [-0.422, 0.066, 0.07],
      [-0.478, 0.059, 0.066],
      [-0.517, 0.06, 0.061],
      [-0.533, 0.065, 0.067],
      [-0.542, 0.049, 0.051],
      [-0.568, 0.046, 0.051],
      [-0.581, 0.046, 0.051, 0, 0, 0.64],
      [-0.583, 0.022, 0.026],
    )
    if (bride) {
      for (let j = 0; j < rows.length; j++) {
        const flare = 1.04 + smoothstep(j, 11, 21) * 1.03
        rows[j][1] *= flare
        rows[j][2] *= flare
      }
    }
    g.loft(arm, bride ? 8 : 7, color, bride ? 20 : 14, rows, (p, a, j) => {
      folds(p, a, j)
      if (bride) {
        p.z += 0.046 * smoothstep(j, 10, 20)
        if (j > 21) p.light *= 0.37
      }
    })
  }
  fingers(g, hand, s, dead, bride)
  return { arm, fore, hand }
}

function fingers(g, b, s, dead, bride) {
  const color = dead ? tint(cold, 0.71) : bride ? [2.19, 2.14, 2.08] : skin
  const grip = !dead && !bride && s === 1
  const scale = dead ? 1.24 : bride ? 0.94 : 1
  g.loft(
    b,
    6,
    color,
    10,
    [
      [0.021, 0.025, 0.034],
      [0, 0.027, 0.034],
      [-0.018, 0.025, 0.034],
      [-0.053, 0.024, 0.044],
      [-0.082, 0.021, 0.044],
      [-0.099, 0.015, 0.039, 0, 0, 0.79],
      [-0.106, 0.002, 0.02],
    ],
    (p, a) => {
      p.x *= scale
      p.y *= scale
      p.z *= scale
      p.light *= 0.82 + 0.13 * sin(7 * a)
    },
  )
  for (let k = 0; k < 4; k++) {
    const l = [0.079, 0.09, 0.083, 0.066][k] * (dead ? 1.32 : bride ? 1.46 : 1)
    const z = (k - 1.5) * 0.021
    const fang = dead || bride
    const curl = grip ? 2.3 : fang ? 0.72 : 0.86
    const path = Array.from({ length: 7 }, (_, j) => {
      const f = j / 6
      const bend = curl * f - 0.19 + (fang ? 0.32 * (k - 1.75) * s : 0)
      const length = l * f
      const r = (0.012 - k * 0.0004) * (1 - 0.31 * f) * (j === 6 ? 0.24 : 1)
      return [
        s * (0.004 - sin(bend) * length) * scale,
        (-0.088 - cos(bend) * length) * scale,
        (z * (1 + (fang ? 0.69 : 0.16) * f) + 0.005 * sin(k) * f) * scale,
        r * scale,
        0.91 - (fang ? 0.66 : 0.3) * f,
      ]
    })
    g.strand(b, 6, color, path, 6)
    if (fang) {
      const [x, y, z] = path[6]
      g.strand(
        b,
        7,
        [0.095, 0.068, 0.05],
        [
          [path[5][0] + s * 0.006, path[5][1], path[5][2], 0.004],
          [x + s * 0.004, y, z, 0.005],
          [x - s * 0.012, y - 0.02, z, 0.0001],
        ],
        4,
      )
    }
  }
  g.strand(
    b,
    6,
    color,
    [
      [-s * 0.004, -0.016, -0.024, 0.018],
      [-s * 0.016, -0.042, -0.043, 0.017],
      [-s * 0.027, -0.062, -0.053, 0.014],
      [-s * 0.039, -0.084, -0.049, 0.012],
      [-s * 0.042, -0.094, grip ? -0.022 : -0.05, 0.003],
    ].map((row) => row.map((v) => v * scale)),
    7,
  )
  if (grip) {
    // Forearm points forwards when in use. The flashlight runs down the local Y axis.
    const x = -0.042
    g.loft(
      b,
      7,
      [0.099, 0.113, 0.119],
      16,
      [
        [0.043, 0.019],
        [0.04, 0.025],
        [0.028, 0.025],
        [0.025, 0.021],
        [-0.125, 0.021],
        [-0.126, 0.024],
        [-0.142, 0.024],
        [-0.16, 0.036],
        [-0.198, 0.036],
        [-0.203, 0.039],
        [-0.21, 0.039],
        [-0.214, 0.034],
      ],
      (p, a, j) => {
        p.x += x
        p.light *= j === 6 ? 2.6 : 1
      },
    )
    g.loft(
      b,
      7,
      brass,
      16,
      [
        [-0.132, 0.026],
        [-0.139, 0.026],
      ],
      (p) => {
        p.x += x
      },
    )
  }
}

function weddingRobe(g, hip, spine, b) {
  const train = g.bone(hip, 0, -0.079, 0.06)
  const veil = g.bone(b, 0, 0.18, 0)
  const tresses = g.bone(b, 0, -0.12, 0.01)

  g.loft(
    spine,
    5,
    silk,
    28,
    [
      [0.367, 0.09, 0.091],
      [0.347, 0.167, 0.098],
      [0.313, 0.218, 0.118],
      [0.276, 0.218, 0.121],
      [0.228, 0.201, 0.141, -0.013],
      [0.201, 0.196, 0.142, -0.014],
      [0.162, 0.176, 0.13, -0.009],
      [0.136, 0.158, 0.117, -0.004],
      [0.082, 0.147, 0.107],
      [0.058, 0.142, 0.102],
      [0.04, 0.154, 0.11],
      [0, 0.146, 0.107],
      [-0.073, 0.17, 0.122],
      [-0.137, 0.199, 0.133],
      [-0.219, 0.211, 0.158],
      [-0.285, 0.203, 0.166],
    ],
    (p, a, j) => {
      p.u = panel(a)
      const drape = sin(a * 8 - j * 0.32) * 0.007
      p.x += sin(a) * drape
      p.z -= cos(a) * drape
      p.light = (0.79 + drape * 25) * (0.48 + 0.52 * abs(cos(a)))
      p.other = hip
      p.weight = smoothstep(-p.y, -0.04, 0.21)
    },
  )

  g.loft(
    spine,
    8,
    [1.13, 0.84, 0.85],
    30,
    [
      [0.094, 0.151, 0.12],
      [0.082, 0.159, 0.123],
      [0.022, 0.161, 0.121],
      [0.012, 0.156, 0.114],
    ],
    (p, a) => {
      p.y += 0.015 * sin(a)
      p.v = 0.69 + p.v * 0.31
      p.u = panel(a)
    },
  )
  for (const s of sides) {
    g.strand(
      spine,
      7,
      tint(brass, 0.9),
      Array.from({ length: 27 }, (_, i) => {
        const a = (TAU * i) / 26
        return [0.161 * sin(a), 0.051 + s * 0.035 + 0.015 * sin(a), -0.124 * cos(a), 0.0032]
      }),
      4,
    )
    g.strand(
      spine,
      8,
      silk,
      [
        [0, 0.061, -0.124, 0.018],
        [0.034 * s, 0.01, -0.143, 0.021],
        [0.041 * s, -0.101, -0.146, 0.019],
        [0.073 * s, -0.257, -0.197, 0.015],
        [0.098 * s, -0.376, -0.198, 0.005],
      ],
      6,
      (p, a, j) => {
        p.other = hip
        p.weight = smoothstep(j, 0, 3)
      },
    )
    g.form(spine, 7, brass, s * 0.031, 0.044, -0.143, 0.011, 0.012, 0.01, 7, 4)
  }
  g.form(spine, 7, brass, 0, 0.061, -0.127, 0.029, 0.031, 0.012, 10, 4)

  // Radial pleats widen and open towards the floor. The lower mesh follows
  // a second joint so its motion trails the hips when the ghost surges.
  g.loft(
    hip,
    5,
    tint(silk, 1.12),
    54,
    Array.from({ length: 21 }, (_, j) => {
      const f = j / 20
      return [0.183 - f * 0.993, 0.153 + 0.19 * pow(f, 0.68), 0.119 + 0.207 * f, 0.079 * f * f]
    }),
    (p, a, j) => {
      const f = p.v
      p.u = panel(a)
      const ripple = sin(13 * a + f * 0.71) + 0.62 * sin(17 * a - f * 0.86) + 0.32 * sin(7 * a + f * 6)
      p.x += sin(a) * (0.007 + f * 0.027) * ripple
      p.z -= cos(a) * (0.009 + f * 0.023) * ripple
      p.y += pow(f, 4) * (0.042 * sin(8 * a) + 0.035 * cos(13 * a) + 0.016 * sin(19 * a))
      if (j === 20) p.y -= 0.055 * abs(sin(4 * a)) + min(0.02, 0.04 * sin(a * 29))
      p.light = (0.79 + 0.23 * ripple) * (0.65 + 0.35 * abs(cos(a))) * (1 - 0.69 * pow(f, 5))
      p.other = train
      p.weight = smoothstep(f, 0.12, 0.96)
    },
  )
  for (let i = 0; i < 22; i++) {
    const a = (TAU * i) / 22
    const x = 0.257 * sin(a),
      z = 0.036 - 0.247 * cos(a)
    g.strand(
      train,
      8,
      tint(silk, 0.56),
      [
        [x, -0.564, z, 0.021],
        [x * 1.03, -0.67, z * 1.08, 0.02],
        [x * 1.13, -0.74, z * 1.07, 0.017],
        [x * 1.14 - 0.01, -0.81 - 0.076 * sin(i * 7), z * 1.18, 0.001],
      ],
      4,
    )
  }

  // Separate ribbons of wet hair below the veil are attached to the head.
  g.form(b, 7, hair, 0, 0.091, 0, 0.089, 0.151, 0.114, 18, 9)
  for (let i = 0; i < 62; i++) {
    const a = (i * TAU) / 62
    const x = (0.052 + 0.074 * abs(sin(a))) * Math.sign(sin(a)),
      z = -0.17 * Math.sign(cos(a)) * pow(abs(cos(a)), 0.48)
    const l = 0.39 + 0.21 * abs(sin(i * 13)) + 0.063 * abs(sin(a))
    const r = 0.008 + 0.0035 * cos(i * 14)
    const points = Array.from({ length: 8 }, (_, j) => {
      const f = j / 7
      const drop = smoothstep(j, 0.3, 3)
      return [
        x * (0.78 + 0.27 * drop) + 0.008 * sin(i * 21 + f * 9),
        -0.076 - l * f,
        z * (0.66 + 0.43 * drop) + 0.005 * cos(i * 5 + f * 7) - 0.056 * f,
        r * (j === 7 ? 0.01 : 1.16 - 0.81 * f),
      ]
    })
    g.strand(b, 7, tint(hair, 1 + abs(sin(i * 5))), points, 4, (p, a, j) => {
      p.other = tresses
      p.weight = smoothstep(j, 1, 6)
    })
  }

  const border = (a) => -0.171 + 0.045 * cos(4 * a) + 0.008 * sin(15 * a)
  const fold = (a) => 0.016 * sin(a * 10 + 0.4) + 0.011 * cos(15 * a) + 0.006 * sin(21 * a)
  g.loft(
    b,
    8,
    tint(silk, 1.33),
    48,
    [
      [0.263, 0.002, 0.003],
      [0.26, 0.038, 0.044],
      [0.254, 0.069, 0.067],
      [0.242, 0.093, 0.09],
      [0.216, 0.111, 0.121],
      [0.184, 0.123, 0.136],
      [0.138, 0.136, 0.143, -0.012],
      [0.08, 0.152, 0.152, -0.019],
      [0.029, 0.168, 0.166, -0.016],
      [-0.031, 0.182, 0.172, -0.014],
      [-0.084, 0.19, 0.184, -0.01],
      [-0.127, 0.202, 0.191, -0.009],
      [-0.158, 0.215, 0.195, -0.006],
      [-0.17, 0.217, 0.197, -0.005],
    ],
    (p, a, j) => {
      const f = p.v
      const drape = fold(a + 0.025 * f)
      p.x += sin(a) * drape * f
      p.z -= cos(a) * drape * f
      p.y += pow(f, 3) * (border(a) + 0.17)
      p.u = panel(a)
      p.light = (0.88 + 15 * drape) * (0.65 + 0.35 * abs(cos(a))) * (1 - 0.18 * pow(f, 3))
      p.other = veil
      p.weight = smoothstep(j, 5, 13) * 0.76
    },
  )
  // Frayed silk and strands of gold thread on the veil edge.
  for (let i = 0; i < 46; i++) {
    const a = (TAU * i) / 46
    const x = (0.216 + fold(a + 0.025)) * sin(a),
      z = -(0.196 + fold(a + 0.025)) * cos(a) - 0.005
    const y = border(a)
    const len = 0.042 + 0.033 * sin(i * 13) + 0.04 * abs(sin(i * 47))
    g.strand(
      b,
      i % 4 ? 8 : 7,
      i % 4 ? silk : brass,
      [
        [x, y + 0.004, z, 0.005],
        [x, y - len * 0.6, z - 0.003, 0.003],
        [x + 0.005, y - len, z - 0.009, 0.0002],
      ],
      4,
      (p) => {
        p.other = veil
        p.weight = 0.76
      },
    )
  }
  return { train, veil, tresses }
}

function step(side, pose, height, run, limp, fallen, kneel) {
  const { leg, shin, foot } = pose
  const swing = max(0, sin(run))
  // Interpolate ankle targets, then solve the two leg segments. A linear
  // blend of joint angles would put the boots below the floor during a fall.
  const bend = max(fallen, kneel)
  const reach = (limp ? 0.19 : 0.306) * cos(run) * pose.amount
  const lift = (limp ? 0.055 : 0.103) * swing ** 1.35 * pose.amount
  const dy = lerp(height - 0.073 - lift, fallen ? 0.038 : side === 1 ? 0.345 : 0.206, bend)
  const dz = lerp(
    reach + side * (1 - pose.amount) * 0.043,
    fallen ? (side === 1 ? -0.57 : -0.814) : side === 1 ? -0.55 : 0.12,
    bend,
  )
  const flex = Math.acos(clamp((dy * dy + dz * dz - 0.43 * 0.43 - 0.41 * 0.41) / (0.86 * 0.41), -1, 1))
  const hip = Math.atan2(-dz, dy) + Math.atan2(0.41 * sin(flex), 0.43 + 0.41 * cos(flex))
  const toe = swing * (0.1 + 0.25 * cos(run)) * pose.amount
  const soleAngle = fallen ? 0.29 : side === 1 ? 0 : -1.26
  leg.rotation.set(hip - 1.58 * fallen, -0.06 * side, side * (0.059 + 0.2 * fallen))
  shin.rotation.x = -flex
  foot.rotation.x = flex - hip + lerp(-toe, soleAngle, bend)
}

function shadowDisk() {
  const geometry = new T.RingGeometry(0.001, 0.53, 20, 4)
  geometry.rotateX(-PI / 2)
  const pos = geometry.getAttribute('position')
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i))
    colors.push(0.002, 0.003, 0.003, 0.97 * max(0, 1 - r / 0.53) ** 1.13)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  )
  mesh.position.y = 0.008
  mesh.scale.z = 1.18
  return mesh
}

export function createActor(type, variant = 0) {
  const dead = type === 'drowned',
    bride = type === 'bride',
    ally = type === 'ally'
  variant = variant & 3
  const g = new Figure()
  const hip = g.bone(null, 0, 0.91, 0)
  const spine = g.bone(hip, 0, 0.23, 0)
  const skull = g.bone(spine, 0, 0.393, -0.032)
  const arms = sides.map((s) => arm(g, spine, s, dead, bride, variant))
  const lower = bride ? null : sides.map((s) => legs(g, hip, s, dead))
  let gown
  if (bride) gown = weddingRobe(g, hip, spine, skull)
  else {
    head(g, skull, dead, variant)
    coat(g, hip, spine, dead, variant)
  }
  if (!atlas) {
    atlas = new T.TextureLoader().load(atlasURL)
    atlas.colorSpace = T.SRGBColorSpace
    atlas.anisotropy = 2
  }
  refs++
  const mat = new T.MeshPhongMaterial({
    map: atlas,
    vertexColors: true,
    side: T.DoubleSide,
    specular: dead ? 0x4b504c : bride ? 0x3e2d24 : 0x302d28,
    shininess: dead ? 57 : 43,
    specularMap: atlas,
    bumpMap: atlas,
    bumpScale: dead ? 0.012 : 0.009,
  })
  const root = new T.Group()
  const body = g.bind(mat)
  const shadow = shadowDisk()
  root.add(body, shadow)

  let lens, glints
  if (dead) {
    // A low glint in the eye sockets remains visible outside the beam.
    const vertices = [],
      colors = [],
      indices = []
    for (const s of sides) {
      const offset = vertices.length / 3
      vertices.push(0.036 * s, 0.124, -0.0795)
      colors.push(0.34, 0.396, 0.389)
      for (let i = 0; i < 12; i++) {
        const a = (TAU * i) / 12
        vertices.push(s * (0.036 + cos(a) * 0.013), 0.124 + sin(a) * 0.008, -0.079 + 0.009 * cos(a))
        colors.push(0, 0, 0)
        indices.push(offset, offset + i + 1, offset + ((i + 1) % 12) + 1)
      }
    }
    const glow = new T.BufferGeometry()
    glow.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    glow.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    glow.setIndex(indices)
    glints = new T.Mesh(
      glow,
      new T.MeshBasicMaterial({
        vertexColors: true,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        forceSinglePass: true,
      }),
    )
    skull.add(glints)
  }
  if (ally) {
    const reflector = new T.RingGeometry(0.0001, 0.085, 20, 8)
    const pos = reflector.getAttribute('position'),
      colors = []
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i))
      const intensity = r < 0.033 ? 1 : 0.18 * (1 - smoothstep(r, 0.033, 0.084))
      colors.push(1, 0.862, 0.647, intensity)
    }
    reflector.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
    lens = new T.Mesh(
      reflector,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    lens.position.set(-0.042, -0.216, 0)
    lens.rotation.x = PI / 2
    arms[1].hand.add(lens)
  }

  let phase = variant * 1.7,
    moving = 0,
    low = 0,
    disposed = false
  function update(
    dt,
    { time = 0, speed = 0, attack = 0, hit = 0, dying = 0, down = false, torch = false, pitch = 0 } = {},
  ) {
    const t = time + variant * 1.113
    const kick = clamp(hit, 0, 1)
    mat.emissive.setRGB(kick * 0.068, kick * 0.007, kick * 0.003)
    const recoil = kick * (1 - dying)
    const reach = sin(PI * pow(clamp(attack, 0, 1), 1.1)) ** 2
    const prep = sin(PI * min(1, attack * 3.4))
    const breathe = sin(2.7 * t)
    if (bride) {
      const twitch = sin(31 * t) * pow(max(0, sin(2.9 * t)), 13)
      hip.position.set(0.032 * sin(1.51 * t), 1.029 + 0.037 * sin(t * 2) - 0.041 * reach, -0.139 * reach)
      spine.rotation.set(-0.025 - 0.19 * reach + 0.08 * recoil, 0.11 * sin(t * 1.6), 0.048 * sin(t * 0.89))
      skull.rotation.set(
        -0.067 - 0.082 * sin(t * 1.42) + 0.23 * reach,
        0.21 * sin(t * 0.83) + 0.11 * twitch,
        -0.19 + 0.11 * sin(1.49 * t) + 0.27 * twitch - 0.37 * reach,
      )
      gown.veil.rotation.set(
        -0.065 - 0.057 * cos(1.7 * t) - 0.21 * reach,
        0.09 * sin(t * 2),
        0.12 * sin(t * 1.4),
      )
      gown.train.rotation.set(
        -0.078 - 0.08 * speed + 0.08 * sin(t * 2),
        0.095 * sin(t * 1.1),
        -0.084 * sin(1.51 * t),
      )
      gown.tresses.rotation.set(
        -0.038 - 0.15 * reach,
        0.056 * sin(t),
        0.23 - 0.12 * sin(1.47 * t) + 0.31 * reach,
      )
      shadow.scale.set(1.42, 1, 1.58)
      for (let i = 0; i < 2; i++) {
        const s = sides[i],
          { arm, fore, hand } = arms[i]
        const lift = (0.45 + 0.37 * sin(t * 1.27 + s)) * (s === 1 ? 1 : 0.5)
        arm.rotation.set(
          0.08 + lift * 0.4 + reach * 1.36 - 0.29 * prep,
          0.22 * s,
          s * (0.21 + lift * 0.24 + 0.32 * prep + 0.07 * reach),
        )
        fore.rotation.set(
          0.19 + lift * 0.75 + reach * (0.14 - lift * 0.55),
          -s * 0.32,
          -s * (0.12 + 0.17 * lift),
        )
        hand.rotation.set(
          0.22 + 0.31 * sin(2 * t + s) + 0.43 * reach + 0.41 * twitch,
          -s * 0.75 + sin(t * 1.8 + s) * 0.33,
          s * (0.42 - 0.69 * reach),
        )
      }
      return
    }
    if (dt > 0) {
      moving = lerp(moving, min(1, speed / 1.25), 1 - exp(-dt * 10))
      low = lerp(low, ally && down ? 1 : 0, 1 - exp(-dt * 8))
      phase += dt * min(13, speed * (dead ? 6.2 : 4.83))
    }
    const fall = smoothstep(dying, 0.01, 0.82)
    hip.rotation.x = 1.58 * fall
    if (glints) glints.material.opacity = (0.28 + 0.39 * reach) * (1 - fall)
    const alive = 1 - max(fall, low)
    const walk = moving * alive
    const limp = dead ? sin(phase + 0.34) : 0
    const h = 0.903 - (dead ? 0.034 : 0) - (0.031 + 0.029 * cos(phase * 2)) * walk + 0.014 * limp * walk
    hip.position.set(
      0.046 * sin(phase) * walk + 0.019 * breathe * (dead ? alive : 0.2),
      lerp(lerp(h, 0.42, low), 0.134, fall),
      0.016 * limp - 0.117 * reach + 0.042 * fall,
    )
    shadow.scale.set(1 + fall * 0.31, 1, 1.18 + fall * 1.08)
    if (dead) {
      const jerk = sin(t * 18) * pow(max(0, sin(t * 2.25)), 6)
      spine.rotation.set(
        lerp(
          -0.311 - 0.061 * breathe - 0.14 * limp * walk - 0.25 * reach + 0.22 * prep + 0.44 * recoil,
          0.005,
          fall,
        ),
        0.19 * cos(phase) * walk + 0.26 * reach - 0.15 * prep,
        lerp(0.128 + 0.051 * sin(t * 1.34) + 0.067 * limp * walk, -0.078, fall),
      )
      skull.rotation.set(
        lerp(0.104 + 0.091 * sin(t * 3.1) + 0.18 * jerk + 0.42 * recoil + 0.42 * reach, 0.25, fall),
        lerp(-0.14 + 0.16 * sin(t * 1.47) + 0.25 * jerk, 0.52, fall),
        lerp(-0.42 + 0.09 * sin(t * 1.81) + 0.21 * jerk + 0.54 * reach - 0.15 * recoil, -0.22, fall),
      )
    } else {
      spine.rotation.set(
        lerp(-0.078 - 0.011 * breathe - 0.056 * walk + 0.22 * recoil + 0.27 * pitch, -0.52, low),
        0.126 * cos(phase) * walk,
        0.025 * sin(phase) * walk + 0.11 * low,
      )
      skull.rotation.set(
        0.048 - 0.41 * low + 0.03 * sin(2.44 * t) + pitch * 0.68,
        -0.066 * cos(phase) * walk,
        0.14 * low - 0.13 * recoil,
      )
      lens.visible = torch && !down
    }
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        { arm, fore, hand } = arms[i]
      lower[i].amount = walk
      step(s, lower[i], h, phase + i * PI, dead && i === 0, fall, low)
      const swing = cos(phase + i * PI) * walk
      if (dead) {
        arm.rotation.set(
          lerp(
            0.236 +
              0.31 * swing +
              0.16 * sin(2 * t + s) +
              reach * (1.54 + 0.12 * s) -
              0.28 * prep -
              0.18 * recoil,
            -0.27,
            fall,
          ),
          s * (0.22 - 0.31 * reach) * alive,
          s * lerp(0.196 + 0.05 * sin(3 * t + s) + 0.27 * prep + 0.033 * reach, 0.86 + 0.135 * s, fall),
        )
        fore.rotation.set(
          lerp(0.16 + 0.099 * sin(t * 2.5 + s) + 0.29 * reach, 0.24, fall),
          0.026 * s,
          -s * 0.09,
        )
        hand.rotation.set(
          0.18 + 0.1 * sin(4.1 * t + s) * alive + 0.3 * reach,
          -0.36 * s,
          0.18 * sin(4.8 * t + s) * alive,
        )
      } else {
        const holding = s === 1
        arm.rotation.set(
          lerp(holding ? 0.29 + 0.052 * swing + 0.26 * pitch : 0.38 * swing, 0.44, low),
          0,
          s * ((holding ? 0.22 : 0.166) + low * 0.08),
        )
        fore.rotation.set(
          lerp(holding ? 1.34 + 0.41 * pitch - 0.034 * swing : 0.29 + 0.22 * walk, 0.71, low),
          0,
          holding ? -0.09 : 0.063,
        )
        hand.rotation.set(holding ? 0.04 : 0.059, 0, -s * 0.08)
      }
    }
  }
  update(0)
  function dispose() {
    if (disposed) return
    disposed = true
    root.removeFromParent()
    body.skeleton.dispose()
    for (const mesh of [body, shadow, lens, glints])
      if (mesh) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    if (--refs === 0) {
      atlas.dispose()
      atlas = undefined
    }
  }
  return { root, update, dispose }
}
