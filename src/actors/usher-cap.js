import { sides, sin, cos, max, smoothstep, PI, TAU, bell, tint } from './rig.js'
import { print } from './usher-finish.js'

const navy = [0.146, 0.27, 0.437]
const leather = [0.043, 0.037, 0.038]
const braid = [1.82, 1.1, 0.38]

// The ticket bundles flatten over the brow, bulge at the bridge, and
// double back past the ears. A ragged free end is rigged separately.
function blindfold(g, skull) {
  const windings = [
    // Ticket, start around skull, arc, vertical centre, slant, lift.
    [1, -3.37, 2.2, 0.136, -0.012, 0],
    [0, -1.37, 2.35, 0.132, -0.012, 0.001],
    [2, 0.86, 2.46, 0.131, -0.012, 0.0005],
    [1, 1.51, 2.02, 0.102, 0.01, 0.0028],
    [0, 3.42, 2.04, 0.099, 0.012, 0.0029],
    [2, -1.06, 2.65, 0.105, 0.012, 0.0034],
    [0, -2.54, 2.03, 0.123, 0.017, 0.0055],
    [1, 0.44, 2.18, 0.121, 0.013, 0.0062],
    [2, -1.54, 2.26, 0.129, 0.021, 0.007],
    [1, -0.28, 1.98, 0.109, -0.016, 0.01],
    [1, -1.99, 1.61, 0.114, -0.011, 0.0094],
    [0, -0.89, 1.78, 0.122, -0.013, 0.0128],
  ]
  for (const [id, start, sweep, height, slant, offset] of windings) {
    const n = offset > 0.011 ? 42 : 27
    g.loft(
      skull,
      9,
      tint([1.21, 1.14, 1.03], 0.36 + offset * 31),
      n,
      [
        [0, 1],
        [0.07, 1],
        [0.21, 1],
        [0.37, 1],
        [0.55, 1],
        [0.72, 1],
        [0.87, 1],
        [0.93, 1],
        [1, 1],
      ],
      (p, a) => {
        const t = p.y,
          w = p.u
        const fold = bell((w - 0.158) / 0.03) + 0.7 * bell((w - 0.81) / 0.03)
        const crease = 0.00068 * sin(27 * a + t * 3) + 0.00039 * sin(t * 7 - a * 41) + 0.0012 * fold
        const curl = 0.0025 * (2 * w - 1) ** 8 + 0.00079 * (2 * t - 1) ** 8
        const r = crease + curl + offset
        const y = height + 0.046 * (0.5 - t) + slant * sin(a) + 0.0018 * sin(a * 4 + t * 2 + start)
        const front = Math.atan2(sin(a), cos(a))
        p.y = y + 0.012 * bell(front / 0.46) * (1 - smoothstep(y, 0.085, 0.123))
        p.y -= 0.021 * smoothstep(y, 0.129, 0.18)
        p.x = (0.081 + r + 0.0094 * bell(cos(a) / 0.293)) * sin(a)
        p.z = 0.005 - (0.102 + r) * cos(a) - 0.014 * bell(front / 0.29) * (1 - smoothstep(y, 0.087, 0.135))
        p.light =
          (0.88 + 0.11 * sin(18 * a + t) + 114 * crease - 0.38 * smoothstep(y, 0.125, 0.154)) *
          (0.76 + 0.24 * cos(a))
        p.gloss = 0.59 + offset * 24 + 0.38 * fold
        p.v = t
        print(p, id)
      },
      start,
      sweep,
    )
  }
}

function stub(g, skull, s) {
  const paper = g.bone(skull, s * 0.077, 0.126, -0.025)
  g.loft(
    paper,
    9,
    [0.75, 0.68, 0.61],
    6,
    Array.from({ length: 15 }, (_, j) => [j / 14, 1]),
    (p) => {
      const f = p.y
      const bend = 0.014 * sin(f * 7.1) + 0.026 * f + 0.01 * smoothstep(f, 0, 0.21)
      const w = (p.u - 0.5) * 0.044
      p.x = s * (0.002 + bend + w * sin(f * 3.4) + 0.0012 * sin(f * 28))
      p.y = -(s > 0 ? 0.156 : 0.085) * f + 0.013 * w
      p.z = -0.001 + w * cos(f * 3.4) - 0.021 * f - 0.026 * sin(f * 4)
      p.other = skull
      p.weight = 1 - smoothstep(f, 0, 0.17)
      p.v = p.u
      p.u = s > 0 ? f : 1 - f * 0.73
      p.gloss = 0.66
      p.light = 0.82 + 0.16 * sin(f * 24)
      print(p, s > 0 ? 2 : 1)
    },
    0,
    1,
  )
  return paper
}

function cap(g, skull) {
  const seam = []
  // Crown gathered into a thick, rain-swollen welt. The front of the cap
  // is still high and stiff. One side of its top has collapsed inwards.
  g.loft(
    skull,
    7,
    navy,
    48,
    [
      [0.233, 0.001, 0.001, -0.014],
      [0.235, 0.034, 0.043, -0.014],
      [0.236, 0.074, 0.083, -0.01],
      [0.235, 0.096, 0.109, -0.005],
      [0.234, 0.103, 0.118, -0.004],
      [0.232, 0.107, 0.12, -0.004],
      [0.228, 0.11, 0.121, -0.004],
      [0.224, 0.111, 0.12, -0.004],
      [0.221, 0.109, 0.119, -0.004],
      [0.21, 0.101, 0.113, -0.004],
      [0.199, 0.095, 0.109, -0.002],
      [0.191, 0.088, 0.106, 0.001],
      [0.188, 0.085, 0.104, 0.002],
      [0.182, 0.084, 0.103, 0.003],
      [0.168, 0.084, 0.103, 0.003],
      [0.156, 0.083, 0.103, 0.004],
      [0.153, 0.086, 0.104, 0.004],
      [0.15, 0.084, 0.102, 0.005],
      [0.15, 0.073, 0.086, 0.005],
    ],
    (p, a, j) => {
      const shape = sin(a)
      const top = 1 - smoothstep(j, 7, 13)
      const dents = (0.008 * sin(a * 4 + 2.8) + 0.004 * sin(a * 8 + 0.3 * j)) * smoothstep(j, 1, 5)
      const crease = 0.0026 * sin(11 * a - 0.4 * j) * smoothstep(j, 1, 5) * (1 - smoothstep(j, 9, 13))
      p.x += top * 0.007 + shape * crease
      p.z -= cos(a) * crease
      p.y += p.x * 0.065 - 0.05 * p.z + top * (-0.15 * p.z - 0.136 * p.x + 0.64 * dents)
      if (j < 6) {
        p.u = 0.5 + p.x * 3.57
        p.v = 0.5 + p.z * 3.57
      } else p.v = 0.08 + 0.86 * p.v
      p.light =
        (0.88 + 56 * crease) * (0.69 + 0.31 * cos(a)) * (j === 8 ? 0.58 : j === 5 ? 1.38 : j > 11 ? 0.54 : 1)
      p.gloss = 0.71 + (j === 5 ? 0.46 : 0)
      if (j === 6) seam.push([p.x, p.y, p.z, 0.0017])
    },
  )
  g.strand(skull, 7, [0.38, 0.171, 0.076], seam, 4, (p) => {
    p.gloss = 1.07
  })
  const edge = [],
    stitch = []
  // Battered curved patent-leather visor with a rolled binding and a
  // muted second line of stitches, visible from a child's eye height.
  g.loft(
    skull,
    7,
    leather,
    36,
    [
      [0, 1],
      [0.18, 1],
      [0.45, 1],
      [0.75, 1],
      [0.91, 1],
      [0.99, 1],
      [1, 1],
      [0.98, 1],
      [0.89, 1],
      [0.53, 1],
      [0, 1],
    ],
    (p, a, j) => {
      const f = p.y,
        w = sin(a)
      const front = max(0, cos(a)) ** 0.55
      p.x = w * (0.081 + 0.019 * f)
      p.y = 0.158 + 0.011 * front + (0.001 - 0.021 * front) * f - 0.015 * w * w + 0.068 * p.x
      p.y -= j > 6 ? 0.005 : j === 6 ? 0.002 : 0
      p.z = -0.007 - 0.086 * cos(a) - front * 0.079 * f + 0.002 * w
      p.v = 0.15 + 0.66 * f
      p.u = 0.12 + 0.77 * p.u
      p.gloss = j >= 7 ? 0.92 : 2.34
      p.light = (0.84 + 0.35 * f) * (j >= 7 ? 0.71 : 1)
      if (j === 6) edge.push([p.x, p.y, p.z, 0.0021])
      if (j === 4) stitch.push([p.x, p.y + 0.0003, p.z, 0.00068])
    },
    -PI / 2,
    PI,
  )
  g.strand(skull, 7, [0.21, 0.16, 0.115], edge, 5, (p) => {
    p.gloss = 1.74
  })
  g.strand(skull, 7, [0.33, 0.26, 0.213], stitch, 3)
  for (const s of sides) {
    g.form(skull, 7, braid, s * 0.082, 0.165 + s * 0.005, -0.033, 0.006, 0.01, 0.008, 10, 6, { gloss: 3.1 })
    const cord = Array.from({ length: 95 }, (_, i) => {
      const a = -1.27 + (2.54 * i) / 94
      const x = 0.09 * sin(a)
      return [
        x,
        0.167 + 0.068 * x + s * 0.0019 + 0.00086 * sin(39 * a),
        -0.105 * cos(a) - 0.004 + s * 0.0016 * cos(39 * a),
        0.00272,
      ]
    })
    g.strand(skull, 7, tint(braid, 0.44 + 0.16 * s), cord, 5, (p) => {
      p.gloss = 1.94
    })
  }
  // Enamel reel pin with five vent holes and a corroded brass rim.
  g.form(skull, 7, [0.27, 0.062, 0.027], 0, 0.206, -0.119, 0.022, 0.023, 0.008, 18, 10, { gloss: 1.97 })
  const loop = Array.from({ length: 25 }, (_, i) => {
    const a = (i * TAU) / 24
    return [0.021 * sin(a), 0.206 + 0.022 * cos(a), -0.124 - 0.003 * cos(a), 0.0021]
  })
  g.strand(skull, 7, braid, loop, 6, (p) => {
    p.gloss = 3.1
  })
  g.form(skull, 7, braid, 0, 0.206, -0.126, 0.0155, 0.016, 0.0033, 16, 8, { gloss: 2.84 })
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    g.form(skull, 7, leather, 0.0097 * sin(a), 0.206 + 0.0097 * cos(a), -0.1284, 0.004, 0.004, 0.001, 8, 4)
  }
  g.form(skull, 7, leather, 0, 0.206, -0.129, 0.002, 0.002, 0.001, 7, 4)
  // Narrow strips of open sprockets run into the enamel nameplate.
  for (const s of sides) {
    const film = (t, edge) => {
      const x = 0.017 + 0.046 * t
      return [
        s * x,
        0.199 + 0.007 * t * t + 0.005 * edge,
        -0.01 - 0.113 * Math.sqrt(1 - (x / 0.098) ** 2),
        0.00114,
      ]
    }
    for (const edge of sides) {
      const wire = Array.from({ length: 15 }, (_, i) => film(i / 14, edge))
      g.strand(skull, 7, tint(braid, 0.69), wire, 5, (p) => {
        p.gloss = 2.52
      })
    }
    for (let i = 0; i <= 6; i++) g.strand(skull, 7, tint(braid, 0.55), [film(i / 6, -1), film(i / 6, 1)], 4)
  }
  g.loft(
    skull,
    9,
    [1.03, 0.88, 0.79],
    12,
    [
      [0.186, 1],
      [0.18, 1],
      [0.174, 1],
    ],
    (p) => {
      p.x *= 0.025
      p.z = -0.116 + 4.5 * p.x ** 2
      p.gloss = 2.19
      print(p, 5)
    },
    -PI / 2,
    PI,
  )
}

export function headwear(g, skull) {
  if (!g.template) {
    blindfold(g, skull)
    cap(g, skull)
  }
  const stubs = sides.map((s) => stub(g, skull, s))
  return (t, open, spasm, freeze, recoil) => {
    for (let i = 0; i < 2; i++) {
      const s = sides[i]
      stubs[i].rotation.set(
        0.19 * sin(3.7 * t + s) - 0.41 * open + 0.076 * spasm,
        s * 0.21 * sin(4 * t + s),
        s * (0.035 + 0.067 * cos(t * 4.1 + s) + 0.17 * open + 0.081 * freeze * spasm + 0.85 * recoil),
      )
    }
  }
}
