import { bridalFace } from './bride-face.js'
import { PI, sin, cos, abs, pow, TAU, smoothstep, tint, brass, silk, panel } from './rig.js'

export function veilAndHair(g, b) {
  const veil = g.bone(b, 0, 0.18, 0)
  const tresses = g.bone(b, 0, -0.12, 0.01)

  const face = bridalFace(g, b, tresses)
  // The centre of the embroidered border catches first. The corners stay
  // weighted over the shoulders, gathering long wet folds along the temples.
  function lift(a, y, tail = 0) {
    const turn = Math.atan2(sin(a), cos(a))
    const part = 1 - smoothstep(abs(turn - 0.041), 0.295, 1.1)
    const t = smoothstep(0.213 - y, 0, 0.383)
    const curl = sin((0.214 - y) * 66 + 0.4 * sin(a * 12))
    const end = 0.182 + 0.021 * (1 - t) + 0.012 * sin(11 * a) + 0.006 * curl
    return [
      part * t * (0.056 * sin(a * 4.32) + 0.009),
      part * (end - y - tail * 0.46) * smoothstep(0.211 - y, 0, 0.069),
      part *
        (0.012 * curl - 0.014 * (1 - t) + t * (0.049 + 0.017 * cos(a * 12))) *
        smoothstep(0.232 - y, 0, 0.091),
    ]
  }

  const border = (a) => -0.171 + 0.045 * cos(4 * a) + 0.008 * sin(15 * a)
  const fold = (a) => 0.016 * sin(a * 10 + 0.4) + 0.011 * cos(15 * a) + 0.006 * sin(21 * a)
  g.loft(
    b,
    8,
    tint(silk, 0.91),
    84,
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
      p.lift = lift(a, p.y)
      p.gloss = 1.34
      p.other = veil
      p.weight = smoothstep(j, 5, 13) * 0.76
    },
  )
  // A narrow stitched hem, with strands of gold bullion thread and
  // knotted beads. Leave the centre frayed away, clear of the eyes.
  function edge(a) {
    const x = (0.217 + fold(a + 0.025)) * sin(a)
    const y = border(a)
    const z = -(0.197 + fold(a + 0.025)) * cos(a) - 0.005
    return [x, y, z]
  }
  for (const lip of [0, 0.006]) {
    const borderPath = Array.from({ length: 85 }, (_, i) => {
      const a = -PI + (TAU * i) / 84
      const [x, y, z] = edge(a)
      return [x, y + lip, z, 0.00165]
    })
    g.strand(b, 7, tint(brass, 0.61), borderPath, 4, (p, angle, j) => {
      const a = -PI + (TAU * j) / 84
      p.gloss = 2.2
      p.other = veil
      p.weight = 0.76
      p.lift = lift(a, border(a))
    })
  }
  for (let i = 0; i < 81; i++) {
    const a = -PI + (TAU * i) / 81
    const [x, y, z] = edge(a)
    const len =
      (0.036 + 0.014 * sin(i * 13) + 0.039 * abs(sin(i * 47))) * (0.07 + 0.93 * smoothstep(abs(a), 0.31, 0.97))
    const thick = i % 5 ? 0.00114 : 0.0025
    const hue = i % 4 === 0 ? brass : i % 4 === 1 ? tint(brass, 0.31) : silk
    const lock = Array.from({ length: 6 }, (_, j) => {
      const f = j / 5
      const w = sin(i * 7 + 3 * f)
      return [
        x + len * f * (0.14 * w + 0.2 * sin(a)),
        y + 0.001 - len * f,
        z + len * f * 0.097 * w,
        thick * (j === 5 ? 0.1 : 1 - 0.53 * f),
      ]
    })
    g.strand(b, i % 4 < 2 ? 7 : 8, hue, lock, 3, (p) => {
      p.other = veil
      p.weight = 0.76
      p.lift = lift(a, y, p.y - y)
      p.gloss = 1.68
    })
  }
  return { veil, tresses, face }
}
