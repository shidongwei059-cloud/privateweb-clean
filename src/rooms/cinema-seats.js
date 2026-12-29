import * as T from 'three'
import { corner, sheet } from './workshop.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const brass = 0xc39656,
  iron = 0x3f423b,
  black = 0x2b2823,
  oak = 0x955939
const velvet = [0xba3025, 0xac271f, 0xa42423, 0xb12b25, 0x991e1d]

// Contours follow the rounded shoulders and curved top of the bentwood back.
// Each successive ring of the upholstery turns over the welt to the frame.
function panel(width, height, depth, arch, bow) {
  const contour = [
    [1, 0],
    [1, 0.77],
    [0.96, 0.94],
    [0.84, 1],
    [0, 1],
    [-0.84, 1],
    [-0.96, 0.94],
    [-1, 0.77],
    [-1, -0.86],
    [-0.92, -1],
    [0.92, -1],
    [1, -0.86],
  ]
  const rings = [
    [0.89, -1],
    [1, -0.49],
    [1, 0.5],
    [0.93, 1],
  ]
  const vertices = [0, 0, -depth * 0.605],
    triangles = []
  const n = contour.length,
    cap = n * rings.length + 1
  for (const [i, [sc, z]] of rings.entries()) {
    for (const [j, [nx, ny]] of contour.entries()) {
      const x = nx * sc,
        y = ny * sc
      vertices.push(
        x * width * 0.5,
        y * height * 0.5 - arch * x * x * Math.max(0, y),
        depth * 0.5 * z - bow * x * x,
      )
      const a = i * n + j + 1,
        b = i * n + 1 + ((j + 1) % n)
      if (!i) triangles.push(0, b, a)
      else triangles.push(a - n, b - n, a, a, b - n, b)
      if (i === rings.length - 1) triangles.push(a, b, cap)
    }
  }
  vertices.push(0, 0, depth * 0.554)
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  shape.setIndex(triangles)
  shape.computeVertexNormals()
  return shape
}

function chair(g, models, row, col, side) {
  const { a, b, sign } = g
  const index = row * 37 + col * 5 + side
  const red = velvet[Math.abs(row * 3 + col * 3 + side) % velvet.length]
  const tilt = 0.117 + 0.018 * sin(index)
  const rot = [tilt, 0, 0]
  a(models.back, [0, 0.716, 0.176], index % 4 === 0 ? 0x723f2a : oak, 'wood', 0.31, rot)
  a(models.pad, [0, 0.738, 0.115], red, 'linen', 0.26, rot)
  // The band of velvet returns over the shoulders, leaving a lacquered rail below.
  a(models.cover, [0, 0.912, 0.226], red, 'linen', 0.3, rot)
  b(0, 0.876, 0.254, 0.134, 0.074, 0.01, brass, 'steel', rot)
  sign(String(col * 2 + (side > 0 ? 2 : 1)), 0, 0.876, 0.265, 0.101, 0.059, '#2e2111', '#edd3a1')
  for (const s of sides) {
    b(0.056 * s, 0.876, 0.261, 0.008, 0.008, 0.005, 0x4c3b23, 'steel')
    b(0.249 * s, 0.491, 0.12, 0.022, 0.242, 0.059, iron, 'steel', rot)
  }
  // Worn springs leave several seats down. Number four opens on cue.
  const special = row === 6 && col === 1 && side > 0
  const open = index % 4 === 1
  const angle = special ? 1.238 : open ? 0.028 : index % 9 === 0 ? 0.76 : 1.24 + 0.031 * cos(index)
  const y = 0.389 + 0.199 * sin(angle),
    z = 0.061 - 0.199 * cos(angle)
  const seatRot = [PI / 2 + angle, 0, 0]
  g.part(
    special ? 'seat74' : null,
    () => {
      a(models.seat, [0, y, z], red, 'linen', 0.17, seatRot)
      b(0, y - 0.047 * cos(angle), z - 0.047 * sin(angle), 0.454, 0.023, 0.358, 0x734632, 'wood', [angle, 0, 0])
    },
    [0, 0.389, 0.061],
  )
  b(0, 0.328, 0.081, 0.583, 0.041, 0.046, black, 'steel')
}

function arm(g, exterior, row, side) {
  const { b, r, nest } = g
  b(0, 0.292, 0.011, 0.048, 0.552, 0.116, iron, 'steel', [0.09, 0, 0])
  b(0, 0.022, -0.01, 0.093, 0.044, 0.312, 0x463d2d, 'steel')
  b(0, 0.542, 0.022, 0.057, 0.057, 0.403, iron, 'steel', [-0.09, 0, 0])
  b(0, 0.603, 0.0, 0.082, 0.067, 0.476, oak, 'wood', [-0.08, 0, 0])
  b(0, 0.587, -0.241, 0.07, 0.047, 0.032, 0xb27448, 'wood', [0.41, 0, 0])
  b(0, 0.447, 0.135, 0.046, 0.243, 0.041, iron, 'steel', [0.44, 0, 0])
  if (!exterior) return
  // Cast end cap, exposed hinge and recessed step light.
  const end = nest(0, 0, 0, (side * PI) / 2)
  end.b(0, 0.388, 0.02, 0.275, 0.334, 0.031, 0x69432f, 'wood')
  end.b(0, 0.427, 0.041, 0.262, 0.136, 0.017, 0xa17946, 'steel')
  end.sign(row + 1 + '排', 0, 0.427, 0.053, 0.232, 0.111, '#f7d49a', '#68231b')
  end.r([-0.079, 0.289, 0.041], [-0.079, 0.289, 0.075], 0.034, brass, 'polish', 0.028, 0.43, 8)
  end.r([-0.079, 0.289, 0.075], [-0.079, 0.289, 0.08], 0.016, black, 'steel', 0.016, 0.4, 6)
  end.b(0.028, 0.135, 0.038, 0.179, 0.103, 0.035, iron, 'steel')
  end.b(0.028, 0.135, 0.059, 0.131, 0.061, 0.011, row === 3 && side > 0 ? 0x432611 : 0xf68c3d, 'light')
  end.b(0.028, 0.169, 0.062, 0.164, 0.014, 0.04, 0x7f5d41, 'steel')
  for (const s of sides) r([0, 0.043, s * 0.105], [0, 0.053, s * 0.105], 0.012, brass, 'steel', 0.012, 0.4, 6)
}

// A single strip folds over the rolled top. Both fringed ends remain visible,
// including from the path in front of the seat.
function keepsake(g) {
  const { a, r, wire } = g
  const path = new T.CatmullRomCurve3(
    [
      [-0.067, 0.84, 0.002],
      [-0.091, 0.89, 0.012],
      [-0.102, 0.962, 0.024],
      [-0.112, 1.077, 0.11],
      [-0.114, 1.082, 0.211],
      [-0.111, 1.049, 0.285],
      [-0.118, 0.906, 0.302],
      [-0.122, 0.733, 0.268],
      [-0.108, 0.539, 0.235],
      [-0.072, 0.437, 0.245],
    ].map((p) => new T.Vector3(...p)),
  )
  const folds = (u, v, d = 0) => {
    const q = path.getPointAt(v)
    const t = path.getTangentAt(v)
    const x = 2 * u - 1
    const h = d + 0.009 * sin(14 * x + v * 12) + 0.013 * cos(8 * x + v * 3) + 0.004 * sin(27 * x - 11 * v)
    return [
      q.x + 0.124 * x * (1 + 0.11 * cos(v * 8)),
      q.y + t.z * h + x * 0.017 * cos(6 * v),
      q.z - t.y * h + x * 0.012 * sin(10 * v),
    ]
  }
  const yellow = 0xe4a11e
  a(sheet(22, 44, folds), [0, 0, 0], yellow, 'linen')
  for (const s of [0, 1]) {
    a(
      sheet(1, 44, (u, v) => folds(0.012 + s * 0.962 + u * 0.012, v, 0.002)),
      [0, 0, 0],
      0xffcc57,
      'linen',
    )
    for (const i of [0, 1, 2]) {
      a(
        sheet(22, 1, (u, v) => folds(u, Math.abs(s - (0.029 + i * 0.012 + v * 0.005)), 0.002)),
        [0, 0, 0],
        i === 0 ? 0x9f3b22 : 0xebb85a,
        'linen',
      )
    }
    for (let i = 0; i < 20; i++) {
      const [x, y, z] = folds(0.026 + i * 0.05, s)
      const h = 0.074 + 0.025 * cos(i * 13)
      const drift = 0.014 * sin(i * 9)
      r(
        [x, y + 0.005, z],
        [x + drift, y - h, z + 0.011],
        0.0042,
        i % 3 ? yellow : 0xeeb33d,
        'linen',
        0.0023,
        0.13,
        4,
      )
    }
  }
  // Half-punched paper ticket, still pinned to the scarf. The price and seat
  // are printed on the stub. The variable showtime is written on the reverse.
  const stub = g.nest(-0.039, 0.908, 0.335)
  const cream = 0xb99968,
    ink = 0x6d1809
  stub.b(0, 0, 0, 0.274, 0.158, 0.005, cream, 'paper')
  for (const s of sides) {
    stub.b(0, s * 0.073, 0.003, 0.259, 0.002, 0.001, ink)
    stub.b(0.129 * s, 0, 0.003, 0.002, 0.146, 0.001, ink)
  }
  for (let i = -6; i <= 6; i++) stub.b(0.081, i * 0.011, 0.003, 0.002, 0.007, 0.002, 0x51301f)
  stub.r([-0.117, 0.058, -0.068], [-0.117, 0.058, 0.006], 0.0027, brass, 'steel')
  stub.e(-0.117, 0.058, 0.008, 0.008, 0.008, 0.005, 0xa43118, 'polish')
  // Lin Wan's five-point darn is sewn onto a crease near the fringe.
  const through = (x, y) => folds(0.621 + x * 0.195, 0.876 + y * 0.038, 0.006)
  for (let j = 0; j < 5; j++) {
    const t = (2 * PI * j) / 5
    const tip = through(sin(t), -cos(t))
    for (const k of [-1, 0, 1]) {
      const foot = through(0.23 * k * cos(t), 0.23 * k * sin(t))
      r(foot, tip, 0.0061, k ? 0x8e2c1b : 0xc9381b, 'linen', 0.001, 0.21, 4)
    }
  }
  wire(
    [
      [-0.134, 0.893, 0.294],
      [-0.168, 0.904, 0.311],
      [-0.152, 0.965, 0.334],
      [-0.154, 0.941, 0.306],
    ],
    0.0027,
    brass,
    'steel',
  )
}

export function auditorium(kit, rows) {
  const models = {
    back: panel(0.546, 0.66, 0.047, 0.041, 0.03),
    pad: panel(0.494, 0.572, 0.116, 0.043, 0.033),
    cover: panel(0.523, 0.269, 0.054, 0.048, 0.024),
    seat: panel(0.482, 0.393, 0.093, 0.016, 0.009),
  }
  for (const [i, z] of rows.entries())
    for (const side of sides) {
      const { nest } = corner(kit, 2.85 * side, 0, z)
      for (let j = 0; j < 6; j++) {
        const g = nest(side * (j - 2.5) * 0.6, 0, 0)
        chair(g, models, i, j, side)
        if (i === 6 && j === 1 && side > 0) keepsake(g)
      }
      for (let j = -3; j <= 3; j++) arm(nest(j * 0.6, 0, 0), Math.abs(j) === 3, i, Math.sign(j))
    }
}
