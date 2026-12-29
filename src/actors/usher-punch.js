import { sin, cos, PI, TAU, tint, sides } from './rig.js'
import { brass } from './usher-uniform.js'

const steel = [0.87, 1.09, 1.26]
const horn = [0.29, 0.15, 0.081]
const metal = (p) => {
  p.gloss = 3.65
}

// A hand punch hangs handles up from a twisted lanyard at the collar.
// The movable handle and pin pivot together around the fixed die.
export function ticketPunch(g, spine) {
  const strap = g.bone(spine, -0.069, 0.238, -0.152)
  const lever = g.bone(strap, 0, -0.111, 0)
  if (!g.template) {
    for (const s of sides) {
      const cord = Array.from({ length: 23 }, (_, j) => {
        const t = j / 22
        return [
          -0.088 + 0.019 * t - 0.014 * sin(PI * t) + s * 0.0015 * sin(47 * t),
          0.379 - 0.14 * t,
          -0.073 - 0.079 * t - 0.014 * sin(PI * t) + s * 0.0017 * cos(47 * t),
          0.00255,
        ]
      })
      g.strand(spine, 7, s > 0 ? [0.98, 0.59, 0.21] : [0.52, 0.23, 0.12], cord, 5)
    }
    g.form(spine, 7, brass, -0.089, 0.37, -0.082, 0.009, 0.006, 0.005, 9, 6, { gloss: 2.45 })
    const ring = Array.from({ length: 21 }, (_, i) => [
      0.013 * sin((TAU * i) / 20),
      0.013 * cos((TAU * i) / 20) - 0.01,
      0,
      0.00214,
    ])
    g.strand(strap, 7, brass, ring, 5, metal)
    for (const s of sides) {
      const bone = s < 0 ? strap : lever
      const dy = s < 0 ? -0.111 : 0
      const handle = [
        [0.013, 0.098, 0.005],
        [0.02, 0.096, 0.0085],
        [0.024, 0.088, 0.009],
        [0.026, 0.071, 0.008],
        [0.025, 0.051, 0.007],
        [0.02, 0.03, 0.0071],
        [0.015, 0.018, 0.0078],
        [0.004, 0.006, 0.009],
        [0, 0, 0.009],
      ].map(([x, y, r]) => [s * x, y + dy, s * 0.004, r])
      g.strand(bone, 7, steel, handle, 8, metal)
      g.strand(
        bone,
        7,
        horn,
        handle.slice(1, 6).map(([x, y, z, r]) => [x, y, z, r * 1.21]),
        8,
        (p) => {
          p.gloss = 1.83
        },
      )
      for (const j of [1, 5]) {
        const [x, y, z] = handle[j]
        g.form(bone, 7, brass, x, y, z - 0.01, 0.0031, 0.0031, 0.0021, 7, 4, { gloss: 3.02 })
      }
      const cheek = (
        s < 0
          ? [
              [0, 0.006, 0.009],
              [-0.005, -0.009, 0.011],
              [-0.016, -0.021, 0.009],
              [-0.018, -0.034, 0.008],
              [-0.018, -0.054, 0.0081],
              [-0.014, -0.06, 0.008],
              [-0.003, -0.06, 0.007],
              [0.007, -0.06, 0.007],
              [0.014, -0.06, 0.006],
            ]
          : [
              [0, 0.006, 0.009],
              [0.009, -0.008, 0.01],
              [0.013, -0.019, 0.008],
              [0.01, -0.029, 0.007],
              [0.003, -0.033, 0.006],
              [-0.011, -0.033, 0.006],
              [-0.014, -0.033, 0.0054],
            ]
      ).map(([x, y, r]) => [x, y + dy, s * 0.001, r])
      g.strand(bone, 7, tint(steel, 1.29), cheek, 8, metal)
    }
    g.form(strap, 7, steel, 0, -0.111, 0, 0.014, 0.014, 0.012, 15, 7, { gloss: 2.46 })
    g.form(strap, 7, brass, 0, -0.111, -0.012, 0.007, 0.007, 0.0021, 10, 6, { gloss: 3.21 })
    g.strand(
      lever,
      7,
      tint(brass, 1.22),
      [
        [0.004, -0.033, 0, 0.0042],
        [0.004, -0.047, 0, 0.0035],
      ],
      8,
      metal,
    )
    g.strand(
      strap,
      7,
      brass,
      [
        [-0.019, -0.021, -0.01, 0.003],
        [-0.013, -0.015, -0.008, 0.003],
        [-0.011, -0.012, -0.002, 0.003],
      ],
      5,
      metal,
    )
    g.form(strap, 7, brass, 0.004, -0.166, -0.001, 0.006, 0.003, 0.006, 10, 5, { gloss: 2.77 })
    const spring = Array.from({ length: 33 }, (_, i) => {
      const t = i / 32
      return [-0.018 + 0.036 * t, -0.07 + 0.004 * sin(7 * TAU * t), 0.004 * cos(7 * TAU * t), 0.00139]
    })
    g.strand(strap, 7, tint(steel, 0.77), spring, 4, metal)
  }
  return (t, stride, walk, charge, jerk, open) => {
    strap.rotation.set(
      0.12 + 0.067 * sin(t * 1.42) + 0.11 * walk * sin(stride) + 0.52 * charge,
      0.11 + 0.16 * sin(2.1 * t),
      -0.14 + 0.078 * sin(t * 2.39) + 0.27 * walk * cos(stride) + 0.046 * jerk,
    )
    lever.rotation.z = 0.052 + 0.068 * sin(3.72 * t) - 0.084 * open + 0.056 * jerk
  }
}
