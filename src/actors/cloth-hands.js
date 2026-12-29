import { PI, sin, cos, abs, max, smoothstep, bell, tint, cold, skin, silk, brass } from './rig.js'

// The back of the resting hand faces out (+side X). The index finger and
// thumb are on the leading (-Z) side. Blend the first rows to the forearm,
// otherwise a flexed wrist opens a hole between the two pieces of skin.
export function fingers(g, hand, side, dead, bride) {
  const ghost = dead || bride
  const tone = dead ? tint(cold, 0.99) : bride ? [1.88, 1.94, 2.21] : skin
  const scale = dead ? 1.22 : bride ? 0.93 : 1
  if (!ghost && side === 1) {
    torchGrip(g, hand)
    return
  }

  const fore = hand.parent
  const upper = dead
    ? [
        [0.15, 0.05, 0.053],
        [0.073, 0.047, 0.049],
        [0.041, 0.043, 0.046],
        [0.022, 0.045, 0.047, 0.004],
        [0, 0.045, 0.052, 0.012],
        [-0.019, 0.046, 0.052, 0.009],
        [-0.048, 0.051, 0.06, 0.004],
        [-0.084, 0.052, 0.063],
        [-0.131, 0.049, 0.055, -0.004],
        [-0.182, 0.043, 0.047, -0.003],
        [-0.235, 0.037, 0.041],
        [-0.292, 0.031, 0.035],
        [-0.334, 0.03, 0.033],
      ]
    : [
        [-0.071, 0.038, 0.04],
        [-0.174, 0.03, 0.033],
        [-0.22, 0.025, 0.03],
      ]
  const palm = [
    [0.026, 0.023, 0.026],
    [0.009, 0.0245, 0.031],
    [-0.002, 0.024, 0.032],
    [-0.015, 0.022, 0.031],
    [-0.028, 0.025, 0.036, -0.002, -side * 0.002],
    [-0.042, 0.024, 0.041, -0.004, -side * 0.003],
    [-0.055, 0.022, 0.043, -0.003],
    [-0.07, 0.021, 0.043, -0.001],
    [-0.08, 0.02, 0.043, -0.001],
    [-0.088, 0.017, 0.041, -0.001],
    [-0.093, 0.011, 0.039, -0.001],
    [-0.096, 0.002, 0.032, -0.001],
  ]

  // Give the palm its own creases rather than stretching the forearm
  // texture across the base of the fingers in a close shot.
  const rows = upper.slice()
  for (const [i, row] of palm.entries()) {
    if (ghost && i) {
      const previous = palm[i - 1]
      rows.push(Array.from({ length: 5 }, (_, k) => ((row[k] ?? 0) + (previous[k] ?? 0)) / 2))
    }
    rows.push(row)
  }
  g.loft(fore, 6, tone, ghost ? 36 : 16, rows, (p, a, j) => {
    p.u = ghost ? p.u * (dead ? 0.85 : 0.54) : 0.16 + p.u * 0.25
    p.gloss = ghost ? 1.48 : 0.65
    j -= upper.length
    if (j < 0) {
      const f = 1 - p.y / hand.position.y
      // Taut extensor tendons run on the outside of the crooked forearm.
      const depth = (0.0026 * sin(a * 7 + f * 2) + 0.0018 * sin(a * 4 - f * 5)) * smoothstep(f, 0.04, 0.23)
      p.x += sin(a) * depth
      p.z -= cos(a) * depth
      p.v = 0.16 + f * 0.63
      p.light =
        (0.84 + 42 * depth) *
        (dead ? 1 - 0.42 * smoothstep(f, 0.92, 1.26) : 0.018 + 0.71 * smoothstep(-p.y, 0.132, 0.249))
      if (!dead) p.gloss *= smoothstep(-p.y, 0.188, 0.245)
      p.other = fore.parent
      p.weight = smoothstep(p.y, -0.058, 0.064)
      return
    }
    if (ghost) j *= 0.5
    const handShape = smoothstep(j, 1, 7)
    const back = side * sin(a)
    // A hollow palm, thumb pad, arch of the metacarpals and four ridges
    // under the skin. The knuckles step down towards the little finger.
    const ridges = -cos((PI * p.z) / 0.0106)
    const relief = handShape * ((ghost ? 0.0034 : 0.002) * ridges + 0.003 * cos(a))
    const thenar = bell((p.z + 0.024) / 0.019) * bell((p.y + 0.047) / 0.025)
    const crease = bell((p.y + 0.063 - 0.29 * p.z) / 0.004)
    p.y += handShape * (0.007 * cos(a) ** 2 - 0.006 * cos(a) - 0.002 * ridges)
    if (back > 0) {
      p.x += side * relief * smoothstep(back, 0, 0.48)
      p.light *= 0.84 + 44 * relief
    } else {
      const folds =
        crease +
        0.87 * bell((p.y + 0.077 + 0.18 * p.z) / 0.0024) +
        0.96 * bell((p.z + 0.002 + 9 * (p.y + 0.037) ** 2) / 0.003) * thenar
      p.x += side * (0.006 * handShape - 0.009 * thenar + 0.002 * folds) * back ** 2
      p.light *= 0.93 + 0.14 * thenar - 0.31 * folds
    }
    p.x *= scale
    p.y *= scale
    p.z *= scale
    p.y += hand.position.y
    p.light *= 1 - 0.28 * smoothstep(j, 8, 11)
    p.other = hand
    p.weight = smoothstep(j, 0, 4)
    p.v = ghost ? 0.16 + j * 0.041 : 0.34 + j * 0.019
  })

  if (bride) {
    // The inner layer gathers above the bangle, inside the bell sleeve.
    g.loft(
      fore,
      8,
      tint(silk, 0.77),
      16,
      [
        [-0.09, 0.046, 0.054],
        [-0.143, 0.045, 0.048],
        [-0.184, 0.038, 0.041],
        [-0.202, 0.041, 0.045],
        [-0.209, 0.032, 0.038],
        [-0.216, 0.033, 0.039],
        [-0.219, 0.022, 0.025],
      ],
      (p, a, j) => {
        const crease = 0.0025 * sin(6 * a - j)
        p.x += sin(a) * crease
        p.z -= cos(a) * crease
        p.light = 0.018 + (0.65 + 15 * crease) * smoothstep(j, 0, 5)
        p.gloss = 0.41 * smoothstep(j, 1, 5)
        p.v = 0.49 + 0.51 * p.v
      },
    )
    g.loft(
      fore,
      7,
      tint(brass, 0.73),
      20,
      [
        [-0.224, 0.026, 0.031],
        [-0.225, 0.029, 0.033],
        [-0.228, 0.03, 0.034],
        [-0.232, 0.028, 0.033],
        [-0.234, 0.025, 0.03],
      ],
      (p, a) => {
        p.gloss = 3.1
        p.y += 0.003 * sin(a)
      },
    )
  }

  const joints = []
  for (let i = 0; i < 5; i++) {
    const thumb = i === 4
    const length = [0.084, 0.094, 0.085, 0.068, 0.078][i] * (dead ? 1.41 : bride ? 1.16 : 1)
    const r = [0.0103, 0.0105, 0.0099, 0.0087, 0.0136][i] * scale
    const root = g.bone(
      hand,
      side * [0.005, 0.004, 0.001, -0.003, -0.009][i] * scale,
      -[0.084, 0.09, 0.087, 0.077, 0.033][i] * scale,
      [-0.032, -0.0105, 0.0105, 0.029, -0.025][i] * scale,
    )
    const joint = g.bone(root, 0, -0.46 * length, 0)
    joints.push({ root, joint })
    // Compress the skin over the finger joints. Bake the small final bend
    // and hook of the nail into the distal end, after the last joint.
    const last = ghost ? 0.31 + 0.09 * sin(i * 4 + side) : 0.23
    function tip(p) {
      const dist = max(0, -p.y - 0.73 * length)
      const angle = -side * last * smoothstep(-p.y / length, 0.68, 0.79)
      const dx = p.x
      p.x = dx * cos(angle) + dist * sin(angle)
      p.y += dx * sin(angle) + dist * (1 - cos(angle))
    }
    g.loft(
      root,
      6,
      tone,
      ghost ? 12 : 7,
      [
        [0.15, 0.56],
        [0.018, thumb ? 1.27 : 1.2],
        [-0.054, 1.13],
        [-0.125, 1.02],
        [-0.309, 0.8],
        [-0.394, 0.92],
        [-0.448, 1.06],
        [-0.492, 1.01],
        [-0.542, 0.84],
        [-0.662, 0.69],
        [-0.733, 0.81],
        [-0.792, 0.77],
        [-0.85, 0.71],
        [-0.924, 0.69],
        [-0.977, 0.51],
        [-1, 0.02],
      ],
      (p, a, j) => {
        const f = -p.y
        const knuckle = j === 6 || j === 10 || j === 2
        const crease = j === 3 || j === 7 || j === 11
        const web = ghost ? 1 - smoothstep(f, 0.018, 0.19) : 0
        p.x = r * (p.x * (1 + 0.23 * web) + side * (knuckle ? 0.13 : -0.05))
        p.y *= length
        p.z *= r * 0.94
        p.other = f < 0.25 ? hand : joint
        p.weight = f < 0.25 ? 1 - smoothstep(f, -0.064, 0.146) : smoothstep(f, 0.346, 0.579)
        p.light *=
          (crease ? 0.68 : knuckle ? 1.03 : 0.91) * (1 - (ghost ? 0.48 : 0.12) * smoothstep(f, 0.21, 1))
        p.gloss = ghost ? (knuckle ? 2.3 : 1.44) : 0.58
        p.u = ghost ? (0.12 + 0.57 * p.u + 0.085 * sin(i * 2.5)) * (dead ? 1 : 0.78) : 0.16 + 0.23 * p.u
        p.v = ghost ? 0.38 + f * 0.32 + i * 0.047 : 0.36 + 0.18 * f
        tip(p)
      },
    )
    // The plate has a raised cuticle, a dark under-edge and a chipped tip.
    // Keep the whole arc on the same bone as the fingertip.
    const nail = bride ? [1.19, 0.218, 0.132] : dead ? [0.287, 0.247, 0.211] : tint(skin, 1.23)
    const out = ghost ? (bride ? 0.033 : 0.022) + 0.009 * sin(i * 7 + side) : 0.001
    const rows = [
      [-0.823 * length, 0.53, 0.35, 0.46],
      [-0.85 * length, 0.72, 0.54, 0.84],
      [-0.924 * length, 0.69, 0.57, 1.14],
      [-0.992 * length, 0.58, 0.49, 0.73],
      [-length - 0.49 * out, 0.34, 0.42, 0.51],
      [-length - 0.89 * out, -0.09, 0.26, 0.84],
      [-length - out, -0.35, 0.04, 0.42],
    ]
    if (!ghost) rows.length = 4
    g.loft(
      joint,
      6,
      nail,
      5,
      rows,
      (p, a, j) => {
        const [y, elevation, width, shade] = rows[j]
        const lateral = sin(a)
        p.x = side * r * (elevation - 0.22 * lateral ** 2)
        p.z = width * r * lateral
        p.y = y + (j === 0 ? 0.006 * lateral ** 2 : ghost && j > 3 ? 0.0017 * sin(a * 5 + i) : 0)
        const chipped = ghost && j > 2 && sin(3 * a + 0.18 * j + i) < -0.61
        p.gloss = ghost ? (chipped ? 0.74 : 2.61) : 1.25
        p.u = 0.16 + p.u * 0.44
        p.v = 0.29 + p.v * 0.13
        p.light = shade * (1 - 0.64 * abs(lateral)) * (chipped ? 0.29 : 1)
        tip(p)
        p.y -= joint.position.y
      },
      -PI / 2,
      PI,
    )

    if (bride && i === 2 && side === -1) {
      g.loft(
        root,
        7,
        brass,
        10,
        [
          [-0.017, r * 1.13],
          [-0.018, r * 1.22],
          [-0.023, r * 1.22],
          [-0.024, r * 1.13],
        ],
        (p) => {
          p.gloss = 4.7
        },
      )
    }
  }

  return function flex({ time, attack, dying, hit, fear, speed }) {
    const active = ghost ? 1 - smoothstep(dying, 0, 0.86) : 0
    const effort = ghost ? 0 : 0.11 * smoothstep(speed, 0, 2.5)
    const alert = max(fear, smoothstep(attack, 0.06, 0.34) * (1 - smoothstep(attack, 0.59, 0.87)))
    for (let i = 0; i < joints.length; i++) {
      const { root, joint } = joints[i]
      const t = time * (dead ? 4.36 : 3.15) + side * 0.87 + 1.41 * i
      const twitch = sin(t) + 0.26 * sin(3.73 * t)
      const grab = smoothstep(attack + i * 0.021, 0.53, 0.74) * (1 - smoothstep(attack, 0.79, 1))
      const alarm = alert * (1 - grab)
      const fan = 0.29 + active * (0.54 + 0.86 * alarm - 0.61 * grab + 0.12 * twitch)
      const curl =
        0.28 + effort + 0.08 * i + active * (0.16 * twitch - 0.12 - 0.32 * alarm + 0.13 * hit + 0.77 * grab)
      if (i === 4) {
        // Keep the thumb opposed to the index when the other fingers close.
        const grip = active * grab
        root.rotation.set(
          0.5 + fan * 0.41 + 0.27 * grip,
          side * (1.21 - 0.35 * grip),
          -side * (0.36 + grip * 0.3),
          'ZXY',
        )
        joint.rotation.z = -side * (0.36 + active * (0.28 * grab + 0.21 * twitch))
      } else {
        root.rotation.set((1.5 - i) * 0.198 * fan, 0, -side * curl)
        joint.rotation.z =
          -side * (0.34 + 0.086 * i + active * (0.27 + 0.22 * twitch - 0.25 * alarm + 0.61 * grab))
      }
    }
  }
}

// The light runs down the local Y axis. A cylindrical grip puts the four
// curled fingers across that axis, with the opposing thumb on the switch.
function torchGrip(g, b) {
  const x = -0.042
  const shade = (p) => {
    p.u = 0.16 + 0.22 * p.u
    p.v = 0.34 + 0.18 * p.v
    p.gloss = 0.54
  }
  g.loft(
    b,
    6,
    skin,
    12,
    [
      [0.018, 0.023, 0.027],
      [-0.011, 0.024, 0.031],
      [-0.032, 0.024, 0.037, 0.003],
      [-0.052, 0.022, 0.038, 0.004],
      [-0.075, 0.02, 0.035, 0.008],
      [-0.092, 0.018, 0.032, 0.01],
      [-0.103, 0.013, 0.028, 0.013],
      [-0.108, 0.001, 0.019, 0.016],
    ],
    shade,
  )
  for (let i = 0; i < 4; i++) {
    const y = -0.096 + i * 0.02
    g.strand(
      b,
      6,
      skin,
      Array.from({ length: 15 }, (_, j) => {
        const cap = max(0, j - 11) * (PI / 6 - 0.003)
        const a = 0.47 + 0.28 * (j > 11 ? 11 : j) + 0.32 * sin(cap) - 0.075 * i
        const d = 0.031 - 0.00052 * i + 0.008 * max(0, 1 - j * 0.5)
        return [x + d * cos(a), y + 0.004 * sin(a), d * sin(a), (0.01065 - i * 0.00048) * cos(cap)]
      }),
      9,
      (p, a, j) => {
        shade(p)
        if (j === 3 || j === 6) p.light *= 0.71
      },
    )
    g.loft(
      b,
      6,
      tint(skin, 1.34),
      6,
      [
        [0.006, 0.002],
        [0.004, 0.007],
        [-0.004, 0.007],
        [-0.006, 0.002],
      ],
      (p) => {
        p.x = x - 0.0404 + 0.00095 * i + p.x * 0.33
        p.y += y
        p.z += -0.003 + 0.002 * i
        shade(p)
        p.gloss = 1.33
      },
    )
  }
  g.strand(
    b,
    6,
    skin,
    [
      [-0.006, -0.025, -0.014, 0.022],
      [-0.015, -0.054, -0.025, 0.018],
      [-0.026, -0.073, -0.031, 0.016],
      [-0.04, -0.091, -0.034, 0.014],
      [-0.046, -0.11, -0.03, 0.011],
      [-0.048, -0.115, -0.028, 0.002],
    ],
    8,
    shade,
  )
  g.loft(
    b,
    6,
    tint(skin, 1.34),
    7,
    [
      [-0.09, 0.003, 0.001],
      [-0.093, 0.007, 0.002],
      [-0.104, 0.007, 0.002],
      [-0.107, 0.004, 0.001],
    ],
    (p) => {
      p.x -= 0.044
      p.z += -0.047 - 0.33 * (p.y + 0.09)
      shade(p)
      p.gloss = 1.32
    },
  )
  g.loft(
    b,
    7,
    [0.099, 0.113, 0.119],
    16,
    [
      [0.043, 0.001],
      [0.043, 0.019],
      [0.04, 0.025],
      [0.028, 0.025],
      [0.025, 0.021],
      [-0.106, 0.021],
      [-0.109, 0.023],
      [-0.112, 0.023],
      [-0.115, 0.021],
      [-0.125, 0.021],
      [-0.126, 0.024],
      [-0.142, 0.024],
      [-0.16, 0.036],
      [-0.198, 0.036],
      [-0.203, 0.039],
      [-0.21, 0.039],
      [-0.214, 0.034],
      [-0.208, 0.032],
    ],
    (p, a, j) => {
      p.x += x
      p.light *= j === 11 ? 2.6 : 1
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
  g.form(b, 7, [1.35, 1.46, 1.51], x, -0.208, 0, 0.034, 0.003, 0.034, 14, 4, { gloss: 5.1 })
}
