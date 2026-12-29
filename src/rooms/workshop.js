import * as T from 'three'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const yawAxis = new T.Vector3(0, 1, 0)
const black = 0x232523,
  brass = 0xba9149,
  chrome = 0xb5b9ac,
  iron = 0x493d32
const slate = 0x525e58,
  green = 0x627c6d,
  cream = 0xede2b9

// Props are built in local coordinates, then emitted directly into the room batch.
export function corner(kit, x0, y0, z0, yaw = 0) {
  const frame = new T.Quaternion().setFromAxisAngle(yawAxis, yaw)
  const p = (x, y, z) => [x0 + x * cos(yaw) + z * sin(yaw), y0 + y, z0 + z * cos(yaw) - x * sin(yaw)]
  const q = (rot) =>
    rot ? frame.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(...rot))) : frame
  const b = (x, y, z, w, h, d, c, k, rot, v) => kit.box(...p(x, y, z), w, h, d, c, k, q(rot), v)
  const e = (x, y, z, w, h, d, c, k, rot, v) => kit.ell(...p(x, y, z), w, h, d, c, k, q(rot), v)
  const a = (g, pos, c, k, v = 0, rot, scale) => kit.add(g, p(...pos), c, k, v, q(rot), scale)
  const r = (start, end, ...args) => kit.rod(p(...start), p(...end), ...args)
  const wire = (pts, ...args) =>
    kit.wire(
      pts.map((pt) => p(...pt)),
      ...args,
    )
  const sign = (label, x, y, z, w, h, fg, bg, t) => kit.sign(label, ...p(x, y, z), w, h, yaw, fg, bg, t)
  const ring = (x, y, z, rad, gauge, c, k = 'polish', flat = false, n = 28) =>
    a(new T.TorusGeometry(rad, gauge, 5, n), [x, y, z], c, k, 0.7, flat ? [PI / 2, 0, 0] : undefined)
  const stool = (x, y, z, w, h, d, c, k = 'wood') => {
    for (const s of sides)
      for (const t of sides) {
        b(x + s * (w / 2 - 0.062), y + h / 2, z + t * (d / 2 - 0.062), 0.059, h, 0.059, c, k)
        b(x + s * (w / 2 - 0.062), y + 0.035, z + t * (d / 2 - 0.062), 0.063, 0.033, 0.063, iron, 'steel')
      }
  }
  const soft = (x, y, z, w, h, d, rad, c, k = 'paint', rot, v = 0.22) => {
    // Round the box edges while preserving flat faces and a clean highlight.
    const g = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
    const { position, normal } = g.attributes
    const dir = new T.Vector3(),
      base = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      dir.fromBufferAttribute(position, i)
      base.set(
        Math.sign(dir.x) * (w / 2 - rad),
        Math.sign(dir.y) * (h / 2 - rad),
        Math.sign(dir.z) * (d / 2 - rad),
      )
      dir.set(...dir.toArray().map((n) => (Math.abs(n) < 0.3 ? 0 : Math.sign(n))))
      dir.normalize()
      normal.setXYZ(i, ...dir.toArray())
      position.setXYZ(i, ...base.addScaledVector(dir, rad).toArray())
    }
    a(g, [x, y, z], c, k, v, rot)
  }
  const turn = (x, y, z, profile, c, k = 'paint', v = 0.4, n = 20) => {
    const path = profile.map(([r, h]) => new T.Vector2(r, h))
    a(new T.LatheGeometry(path, n), [x, y, z], c, k, v)
  }
  const nest = (x, y, z, turn = 0) => corner(kit, ...p(x, y, z), yaw + turn)
  const part = (name, draw, pivot) => kit.articulate(name, draw, pivot && p(...pivot))
  return { p, b, e, a, r, wire, sign, ring, stool, soft, turn, nest, part }
}

export function sheet(columns, rows, mapping) {
  const geo = new T.PlaneGeometry(1, 1, columns, rows)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...mapping(pos.getX(i) + 0.5, pos.getY(i) + 0.5))
  geo.computeVertexNormals()
  return geo
}

export function institution(kit, layout, type, height) {
  const g = corner(kit, 0, 0, 0)
  const { b, nest, r } = g
  const [l, t, w, f] = layout.bounds
  const zMid = (t + f) / 2,
    depth = f - t
  const wash = type === 'laundry'
  const stack = type === 'archive'
  b(
    0,
    -0.07,
    zMid,
    w * 2 + 0.28,
    0.14,
    depth + 0.28,
    wash ? 0x82ac9b : stack ? 0xba9c7b : 0xb6b5a4,
    stack ? 'floor' : 'tile',
  )
  b(0, height + 0.08, zMid, w * 2 + 0.29, 0.16, depth + 0.29, stack ? 0xb09471 : 0xa8b4a8, 'plaster')
  for (const s of sides) {
    const wall = wash ? 0xa9b7ae : stack ? 0xe3c6ad : 0xd5d4bb
    b(s * (w + 0.082), height / 2, zMid, 0.164, height, depth + 0.328, wall, 'wall')
    b(0, height / 2, zMid + s * (depth / 2 + 0.082), w * 2, height, 0.164, wall, 'wall')
    for (const [y, h, thick, c, k] of [
      [0.073, 0.146, 0.077, stack ? iron : slate, 'steel'],
      [height - 0.092, 0.187, 0.167, wall, 'plaster'],
      ...(wash
        ? [
            [0.822, 1.619, 0.062, 0x67978c, 'tile'],
            [1.641, 0.064, 0.098, slate, 'steel'],
          ]
        : []),
    ]) {
      b(s * w, y, zMid, thick, h, depth, c, k)
      b(0, y, zMid + (s * depth) / 2, 2 * w, h, thick, c, k)
    }
    // Exposed electrical conduit and compression joints.
    r([w * s - 0.161 * s, height - 0.278, t], [w * s - 0.161 * s, height - 0.278, f], 0.022, slate, 'steel')
    r(
      [l, height - 0.278, zMid + s * (depth / 2 - 0.154)],
      [w, height - 0.278, zMid + s * (depth / 2 - 0.154)],
      0.022,
      slate,
      'steel',
    )
    for (let i = 0; i < 7; i++)
      b(w * s - 0.078 * s, height - 0.278, t + 0.557 + 1.312 * i, 0.206, 0.066, 0.069, slate, 'steel')
    kit.shadow(w * s, zMid, 1.161, depth * 1.77, 0.66)
    kit.shadow(0, zMid + (s * depth) / 2, 3.2 * w, 0.973, 0.76)
  }
  for (const [x, z, sx, sz] of layout.blocks) kit.shadow(x, z, sx * 1.68, sz * 1.69, 0.926)
  entry(nest(0, 0, f, PI), type)
  return g
}

function entry(g, type) {
  const { b, sign, r, wire } = g
  const steel = type !== 'archive'
  const frame = steel ? slate : iron,
    body = steel ? 0x687f6f : 0x986c48
  const k = steel ? 'steel' : 'wood'
  b(0, 1.153, 0.074, 1.223, 2.306, 0.081, body, k)
  b(0, 1.749, 0.115, 0.978, 0.672, 0.056, frame, k)
  b(0, 1.746, 0.144, 0.874, 0.562, 0.024, 0x687e7d, 'glass')
  for (const s of sides) {
    b(s * 0.641, 1.184, 0.082, 0.093, 2.378, 0.179, frame, k)
    b(s * 0.709, 1.192, 0.088, 0.028, 2.397, 0.126, body, k)
    for (const t of sides) b(s * (0.246 + t * 0.094), 1.747, 0.164, 0.024, 0.592, 0.032, frame, k)
    for (const y of [0.343, 0.758, 1.174]) {
      b(s * 0.245, y, 0.126, 0.431, 0.331, 0.027, frame, k)
      b(s * 0.245, y, 0.144, 0.394, 0.297, 0.023, body, k)
    }
  }
  b(0, 2.339, 0.092, 1.444, 0.132, 0.152, frame, k)
  b(0, 0.02, 0.107, 1.166, 0.041, 0.109, black)
  b(0, 0.027, 0.166, 1.114, 0.012, 0.014, 0xffae5c, 'light')
  b(0, 2.567, 0.081, 0.632, 0.254, 0.137, 0x303f38, 'steel')
  sign('安 全 出 口', 0, 2.564, 0.154, 0.583, 0.214, '#bfebbc', '#175d40')
  b(0.479, 0.997, 0.145, 0.111, 0.215, 0.043, brass, 'steel')
  r([0.482, 1.038, 0.177], [0.482, 1.038, 0.228], 0.024, chrome, 'polish')
  r([0.482, 1.038, 0.229], [0.314, 1.038, 0.229], 0.021, chrome, 'polish')
  b(-0.941, 1.323, 0.077, 0.158, 0.17, 0.094, cream, 'steel')
  b(-0.941, 1.32, 0.134, 0.086, 0.127, 0.033, cream, 'paint', [0.146, 0, 0])
  wire(
    [
      [-0.941, 1.368, 0.077],
      [-0.941, 2.571, 0.077],
      [-0.928, 2.62, 0.088],
      [-0.359, 2.62, 0.088],
    ],
    0.013,
    slate,
    'steel',
  )
}

export function rainWindow(g, width, low, high, broken = false) {
  const { b, r, a } = g
  const mid = (low + high) / 2,
    h = high - low
  a(new T.PlaneGeometry(width, h), [0, mid, 0.051], 0xc8e1fa, 'window')
  for (const s of sides) {
    b(width * 0.5 * s, mid, 0.092, 0.102, h + 0.107, 0.194, 0x495048, 'steel')
    b(0, mid + (s * h) / 2, 0.104, width + 0.081, 0.071, 0.171, slate, 'steel')
  }
  b(0, low - 0.076, 0.128, width + 0.242, 0.109, 0.294, 0xb5b8a1, 'plaster')
  const bays = Math.max(4, Math.round(width / 0.371))
  for (let i = 1; i < bays; i++) {
    const x = width * (i / bays - 0.5)
    b(x, mid, 0.102, i % 3 ? 0.031 : 0.07, h, 0.069, 0x48584f, 'steel')
    b(x + 0.009, mid, 0.138, 0.007, h, 0.011, 0x897b65, 'polish')
  }
  for (let i = 1; i <= 2; i++) b(0, low + (h * i) / 3, 0.107, width, 0.047, 0.082, 0x433e38, 'steel')
  if (broken) {
    // A star impact fractures one pane, with a second hairline around its core.
    const center = [(width / bays) * 0.371, mid + 0.061, 0.053]
    const pt = (d, t) => [center[0] + d * cos(t), center[1] + d * sin(t), 0.054]
    const fractures = []
    for (let i = 0; i < 11; i++) {
      const angle = (i * 2 * PI) / 11
      const elbow = pt(0.065 + 0.031 * sin(i * 3), angle)
      const tip = pt(0.128 + 0.052 * sin(i * 2), angle + 0.146 * cos(i))
      fractures.push(elbow)
      r(center, elbow, 0.0021, 0xa5c8d9, 'light', 0.0017, 0.4, 4)
      r(elbow, tip, 0.0019, 0x6a95b5, 'light', 0.0006, 0.4, 4)
    }
    for (let i = 0; i < 11; i++)
      r(fractures[i], fractures[(i + 1) % 11], 0.0015, 0xaccaeb, 'light', 0.0009, 0.3, 4)
    a(new T.CircleGeometry(0.036, 9), center, 0x080914, 'paint', 0, [0, 0, 0.09], [1.27, 0.96, 1])
  }
}

export function fluorescent({ b, r, wire }, drop, glow) {
  for (const s of sides) {
    r([s * 0.597, drop, 0], [s * 0.597, 0.014, 0], 0.009, slate, 'steel')
    b(s * 0.72, -0.021, 0, 0.063, 0.146, 0.239, 0x858677, 'steel')
    r([-0.719, -0.046, s * 0.061], [0.719, -0.046, s * 0.061], 0.032, glow, 'light', 0.032, 0.15, 12)
  }
  b(0, 0.061, 0, 1.536, 0.088, 0.213, green, 'steel')
  b(0, 0.025, 0, 1.593, 0.021, 0.309, 0xbec3b0, 'steel')
  wire(
    [
      [0.618, drop, 0],
      [0.655, 0.228, 0.03],
      [0.731, 0.115, 0.082],
      [0.512, 0.074, 0.083],
    ],
    0.008,
    black,
  )
}

export function locker(g, width, count, depth) {
  const { b, r, sign, wire } = g
  const dx = width / count,
    d = depth * 0.5
  const h = 2.177
  b(0, h / 2 + 0.092, -0.013, width, h, depth - 0.035, 0x465850, 'steel')
  b(0, 0.092, 0, width - 0.133, 0.184, depth - 0.117, 0x363b36, 'steel')
  b(0, h + 0.112, 0, width + 0.05, 0.071, depth + 0.017, slate, 'steel')
  for (let i = 0; i < count; i++) {
    const x = dx * (i - (count - 1) / 2)
    b(x, 1.18, d - 0.023, dx - 0.031, h - 0.076, 0.051, i % 2 ? 0x7b9987 : 0x698774, 'steel')
    b(x, 1.195, d + 0.004, dx - 0.114, h - 0.257, 0.024, i % 2 ? 0x607d71 : 0x7e9989, 'steel')
    for (const s of sides)
      for (let j = 0; j < 6; j++) {
        const y = 1.16 + (j * 0.036 + 0.626) * s
        b(x, y, d + 0.02, dx * 0.563, 0.019, 0.021, 0x212d29)
        b(x, y + 0.009, d + 0.027, dx * 0.583, 0.012, 0.031, green, 'steel', [0.14, 0, 0])
      }
    b(x, 1.607, d + 0.025, 0.179, 0.097, 0.026, slate, 'steel')
    sign(String(17 + i), x, 1.607, d + 0.043, 0.144, 0.069, '#37291e', '#c5b78b')
    const hx = x - dx * 0.292
    b(hx, 1.171, d + 0.02, 0.066, 0.214, 0.024, slate, 'steel')
    wire(
      [
        [hx, 1.229, d + 0.033],
        [hx, 1.222, d + 0.071],
        [hx, 1.109, d + 0.071],
        [hx, 1.104, d + 0.037],
      ],
      0.012,
      chrome,
      'polish',
    )
    r([hx, 1.032, d], [hx, 1.032, d + 0.043], 0.024, brass, 'polish')
    for (const s of sides)
      b(x + dx * 0.458, 1.147 + s * 0.779, d + 0.016, 0.049, 0.125, 0.038, 0x646a5d, 'steel')
  }
}

export function filing({ b, sign }, width, height, depth, nx, ny) {
  const dw = (width - 0.112) / nx,
    dh = (height - 0.147) / ny
  b(0, height / 2, -0.035, width, height - 0.058, depth - 0.094, slate, 'steel')
  b(0, height - 0.021, 0, width, 0.042, depth, 0x868d7a, 'steel')
  b(0, 0.067, 0, width - 0.072, 0.134, depth - 0.123, 0x3c443f, 'steel')
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < ny; j++) {
      const x = (i - (nx - 1) / 2) * dw,
        y = 0.089 + dh * (j + 0.5)
      const z = depth / 2 + ((i + 5 * j) % 17 === 8 ? 0.087 : 0)
      if (z > depth / 2) b(x, y, z - 0.093, dw - 0.064, dh - 0.048, 0.176, 0x3e493f, 'steel')
      b(x, y, z - 0.044, dw - 0.016, dh - 0.017, 0.078, (i + j) % 3 ? 0x989f89 : 0x7f907a, 'steel')
      b(x, y + dh * 0.154, z, 0.164, 0.077, 0.014, chrome, 'steel')
      sign(String(110 + ny * i + j), x, y + dh * 0.154, z + 0.011, 0.135, 0.048, '#292926', '#c5b99a')
      b(x, y - dh * 0.164, z, 0.175, 0.04, 0.018, 0x424943, 'steel')
      b(x, y - dh * 0.131, z + 0.024, 0.15, 0.021, 0.039, chrome, 'polish')
    }
}

export function files({ b }, w, d, n) {
  for (let i = 0; i < n; i++) {
    const rot = [0, 0.113 * sin(i * 7), 0]
    const x = 0.015 * sin(i),
      z = 0.023 * cos(i * 4),
      y = i * 0.044
    const c = i % 3 ? 0xbd9765 : 0x8c663b
    b(x, y + 0.021, z, w - 0.021, 0.039, d - 0.016, 0xb9af91, 'paper', rot)
    b(x, y + 0.042, z, w, 0.005, d, c, 'paper', rot)
    b(x, y + 0.021, z + d / 2 - 0.005, w, 0.043, 0.01, c, 'paper', rot)
  }
}

export function radio(g, w, tune = false) {
  const { b, r, ring, soft, sign } = g
  const d = 0.149
  soft(0, 0.24, 0, w, 0.475, d * 2, 0.029, 0x544d3d, 'steel')
  b(0, 0.247, d, w - 0.05, 0.408, 0.043, 0x262a25)
  b(0, 0.389, d + 0.023, w - 0.078, 0.101, 0.018, 0x73674e, 'polish')
  b(0, 0.386, d + 0.04, w - 0.126, 0.068, 0.017, 0x101816, 'glass')
  const ticks = 42
  for (let i = 0; i < ticks; i++)
    b((i / (ticks - 1) - 0.5) * (w - 0.17), 0.385, d + 0.05, 0.005, i % 4 ? 0.019 : 0.041, 0.004, cream)
  g.part(tune && 'pointer', () => b(0.075, 0.385, d + 0.054, 0.008, 0.057, 0.006, 0xff763e, 'light'))
  for (const s of sides) {
    const x = s * (w / 2 - 0.161)
    r([x, 0.193, d + 0.011], [x, 0.193, d + 0.039], 0.122, 0x101311, 'steel', 0.122, 0.37, 24)
    ring(x, 0.193, d + 0.04, 0.12, 0.007, 0x8c8869, 'polish')
    for (let j = -6; j <= 6; j++) {
      const half = Math.sqrt(0.119 ** 2 - (j * 0.017) ** 2)
      b(x, 0.193 + j * 0.017, d + 0.048, 2 * half, 0.008, 0.012, slate, 'steel')
    }
    b(0.278 * s, 0.533, 0, 0.035, 0.141, 0.047, black)
    r([x, 0.476, 0], [x, 0.509, 0], 0.033, black, 'polish')
  }
  b(0, 0.603, 0, 0.59, 0.04, 0.049, black)
  r([-0.21, 0.469, -0.088], [-0.485, 0.985, -0.091], 0.009, chrome, 'polish', 0.003)
  b(0, 0.209, d + 0.031, 0.277, 0.196, 0.038, slate, 'steel')
  b(0, 0.214, d + 0.054, 0.246, 0.121, 0.017, 0x202321)
  b(0, 0.218, d + 0.067, 0.201, 0.068, 0.014, 0xb29872)
  for (const s of sides) r([s * 0.058, 0.22, d + 0.076], [s * 0.058, 0.22, d + 0.086], 0.023, 0x222423, 'steel')
  sign('录 音', 0, 0.149, d + 0.064, 0.127, 0.038, '#e7d2a6', 'transparent')
  for (let i = -2; i <= 2; i++)
    g.part(tune && i === -2 && 'record', () =>
      b(0.045 * i, 0.079, d + 0.043, 0.033, 0.034, 0.051, i === -2 ? 0xa9291e : cream),
    )
}
