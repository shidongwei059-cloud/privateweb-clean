import { PI, TAU, sin, cos, abs, pow, max, smoothstep, panel, sides, silk, brass, tint } from './rig.js'

const gold = tint(brass, 0.81)
const cord = tint(silk, 1.48)

function bodice(g, spine, hip) {
  g.loft(
    spine,
    5,
    silk,
    36,
    [
      [0.373, 0.071, 0.084],
      [0.361, 0.122, 0.093],
      [0.344, 0.176, 0.106],
      [0.313, 0.213, 0.118],
      [0.276, 0.214, 0.122],
      [0.228, 0.207, 0.142, -0.01],
      [0.201, 0.198, 0.142, -0.011],
      [0.162, 0.182, 0.13, -0.007],
      [0.136, 0.166, 0.118, -0.003],
      [0.115, 0.16, 0.116],
      [0.091, 0.149, 0.11],
      [0.058, 0.142, 0.102],
      [0.04, 0.149, 0.107],
      [0, 0.146, 0.107],
      [-0.048, 0.143, 0.111],
      [-0.092, 0.124, 0.102],
    ],
    (p, a, j) => {
      const drape = sin(a * 8 - j * 0.32) * 0.005 + cos(5 * a + j * 1.3) * 0.004
      p.x += sin(a) * drape
      p.z -= cos(a) * drape
      p.y += 0.006 * sin(2 * a - 0.37 * j)
      p.u = panel(a)
      p.v = (0.379 - p.y) * 2.05
      p.light = (0.77 + drape * 24) * (0.59 + 0.41 * abs(cos(a))) * (0.46 + 0.54 * smoothstep(j, 0, 4))
      p.gloss = 0.79
      p.other = hip
      p.weight = smoothstep(-p.y, -0.041, 0.11)
    },
  )
  // The collar frames the neck as the veil rises. The curved front closes
  // to one side with knotted silk frogs and tiny brass studs.
  g.loft(
    spine,
    8,
    silk,
    28,
    [
      [0.391, 0.07, 0.08, -0.013],
      [0.401, 0.075, 0.088, -0.014],
      [0.398, 0.079, 0.09, -0.015],
      [0.37, 0.086, 0.099, -0.01],
      [0.352, 0.114, 0.108],
      [0.337, 0.14, 0.11],
      [0.33, 0.135, 0.099],
    ],
    (p, a) => {
      p.y -= 0.021 * max(0, cos(a)) ** 2
      p.u = panel(a)
      p.v = 0.755 + 0.245 * p.v
      p.light = 0.72
    },
  )
  const lapel = [
    [0, 0.375, -0.106, 0.003],
    [0.009, 0.343, -0.112, 0.004],
    [0.036, 0.315, -0.123, 0.004],
    [0.087, 0.288, -0.12, 0.005],
    [0.135, 0.262, -0.106, 0.005],
    [0.164, 0.214, -0.108, 0.004],
    [0.162, 0.171, -0.076, 0.004],
  ]
  g.strand(spine, 8, cord, lapel, 5)
  for (const j of [1, 3, 5]) {
    const [x, y, z] = lapel[j]
    g.strand(
      spine,
      8,
      cord,
      [
        [x - 0.03, y - 0.009, z - 0.009, 0.003],
        [x - 0.015, y - 0.012, z - 0.012, 0.004],
        [x, y, z - 0.004, 0.005],
        [x + 0.018, y + 0.009, z + 0.01, 0.003],
      ],
      4,
    )
    g.form(spine, 7, gold, x, y, z - 0.006, 0.007, 0.007, 0.005, 7, 4, { gloss: 2.6 })
  }
}

function sash(g, spine, hip) {
  g.loft(
    spine,
    8,
    [1.28, 0.91, 0.89],
    36,
    [
      [0.099, 0.153, 0.119],
      [0.092, 0.164, 0.123],
      [0.08, 0.161, 0.124],
      [0.046, 0.158, 0.122],
      [0.016, 0.164, 0.124],
      [0.01, 0.161, 0.117],
    ],
    (p, a) => {
      p.y += 0.011 * sin(a)
      p.v = 0.68 + p.v * 0.32
      p.u = panel(a)
      p.light = 0.78 + 0.14 * sin(11 * a) + 0.08 * cos(9 * a)
    },
  )
  for (const s of sides) {
    g.strand(
      spine,
      7,
      gold,
      Array.from({ length: 33 }, (_, i) => {
        const a = (TAU * i) / 32
        return [0.164 * sin(a), 0.053 + s * 0.038 + 0.011 * sin(a), -0.125 * cos(a), 0.0023]
      }),
      4,
    )
    // Fold the ribbons flat against the skirt, with a short swing and
    // a frayed golden tassel at each tip. Both are weighted to the waist.
    const end = -0.286 - 0.027 * s
    const rows = [
      [0.051, 0.015, 0.006, -0.133, 0.018 * s],
      [0.014, 0.022, 0.007, -0.151, 0.036 * s],
      [-0.053, 0.021, 0.006, -0.169, 0.047 * s],
      [-0.13, 0.019, 0.004, -0.192, 0.061 * s],
      [-0.208, 0.021, 0.005, -0.219, 0.071 * s],
      [end, 0.017, 0.005, -0.232, 0.086 * s],
      [end - 0.031, 0.004, 0.003, -0.232, 0.092 * s],
    ]
    const bind = (p) => {
      p.other = hip
      p.weight = smoothstep(-p.y, 0, 0.173)
    }
    g.loft(spine, 8, cord, 8, rows, (p, a, j) => {
      p.u = 0.28 + 0.39 * panel(a)
      p.v = 0.24 + 0.56 * p.v
      p.z += sin(a) * 0.004 * sin(j * 2)
      bind(p)
    })
    for (let i = 0; i < 7; i++) {
      const a = (i * TAU) / 7
      g.strand(
        hip,
        i % 3 ? 8 : 7,
        i % 3 ? cord : gold,
        [
          [0.092 * s, 0.21 + end, -0.233, 0.004],
          [0.093 * s + 0.003 * sin(a), 0.183 + end, -0.233 + 0.003 * cos(a), 0.0024],
          [0.089 * s + 0.009 * sin(a), 0.108 + end + 0.021 * cos(a), -0.24 + 0.007 * cos(a), 0.0007],
        ],
        3,
      )
    }
    // A pair of knotted silk loops sits in front of the ribbon roots.
    g.strand(
      spine,
      8,
      cord,
      Array.from({ length: 16 }, (_, j) => {
        const a = (PI * j) / 15
        return [0.063 * sin(a) * s, 0.051 + 0.018 * sin(2 * a), -0.147 + 0.006 * cos(a), 0.0058]
      }),
      5,
    )
  }
  g.form(spine, 7, gold, 0, 0.053, -0.15, 0.019, 0.018, 0.01, 10, 5, { gloss: 3.73 })
  g.form(spine, 8, cord, 0, 0.053, -0.158, 0.011, 0.011, 0.006, 8, 4)
}

export function weddingDress(g, hip, spine) {
  const train = g.bone(hip, 0, -0.079, 0.06)
  if (g.template) return train
  bodice(g, spine, hip)
  sash(g, spine, hip)

  // Silk spreads into radial pleats below the belt. The heavy embroidered
  // hem trails the hips on a separate joint and sinks lower at the back.
  const edge = []
  const rows = Array.from({ length: 23 }, (_, j) => {
    const f = j / 22
    return [
      0.288 - f * 1.113,
      0.141 + 0.055 * smoothstep(f, 0, 0.23) + 0.153 * pow(f, 1.36),
      0.107 + 0.039 * smoothstep(f, 0, 0.21) + 0.183 * f,
      0.084 * f * f,
    ]
  })
  g.loft(hip, 5, tint(silk, 1.02), 68, rows, (p, a, j) => {
    const f = p.v
    const flow = a + 0.034 * sin(4 * a + f * 3) + 0.043 * f
    const ripple = sin(13 * flow) + 0.56 * sin(18 * flow - f * 1.7) + 0.34 * sin(7 * a + f * 5)
    const drop = -0.066 * max(-cos(a), 0) + 0.019 * sin(6 * a + 0.4) + 0.023 * cos(3 * a) + 0.012 * ripple
    p.x += sin(a) * (0.006 + f * 0.024) * ripple
    p.z -= cos(a) * (0.006 + f * 0.023) * ripple
    p.y += pow(f, 3.7) * drop
    p.u = panel(a)
    p.light = (0.73 + 0.22 * ripple) * (0.69 + 0.31 * abs(cos(a))) * (1 - 0.59 * pow(f, 5))
    p.gloss = 0.74 + 0.69 * pow(f, 5) + 0.14 * ripple
    p.other = f < 0.18 ? spine : train
    p.weight = f < 0.18 ? 1 - smoothstep(f, 0, 0.18) : smoothstep(f, 0.18, 0.97)
    if (j === 22) edge.push([p.x, p.y, p.z, 0.003])
  })
  g.strand(hip, 7, tint(gold, 0.46), edge, 4, (p) => {
    p.other = train
    p.weight = 1
  })

  // A dark, soaked underskirt peeks out between the pleats.
  g.loft(
    hip,
    8,
    tint(silk, 0.33),
    48,
    [
      [-0.546, 0.202, 0.176, 0.046],
      [-0.727, 0.225, 0.206, 0.064],
      [-0.826, 0.248, 0.214, 0.069],
      [-0.862, 0.269, 0.226, 0.072],
      [-0.868, 0.267, 0.224, 0.072],
    ],
    (p, a) => {
      const fluting = 0.013 * cos(11 * a) - 0.018 * sin(9 * a)
      p.x += sin(a) * fluting
      p.z -= cos(a) * fluting
      p.y += p.v * (fluting - 0.033 * max(-cos(a), 0))
      p.u = panel(a)
      p.v = 0.46 + 0.54 * p.v
      p.light = 0.42 + 7 * fluting
      p.other = train
      p.weight = 1
    },
  )
  for (let i = 0; i < 30; i++) {
    const [x, y, z] = edge[(23 * i) % 68]
    g.strand(
      hip,
      i % 4 ? 8 : 7,
      i % 4 ? silk : tint(gold, 0.52),
      [
        [x, y + 0.003, z, 0.0017],
        [x - 0.004, y - 0.022, z, 0.0012],
        [x + 0.003, y - 0.049 - 0.028 * sin(7 * i), z - 0.004, 0.0003],
      ],
      3,
      (p) => {
        p.other = train
        p.weight = 1
        p.light = 0.42
      },
    )
  }
  return train
}
