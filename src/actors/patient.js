import { portrait } from './bride-face.js'
import { arm } from './wardrobe.js'
import { hairAndAccessories } from './head-hair.js'
import { sides, sin, cos, abs, max, PI, bell, tint, smoothstep, lerp } from './rig.js'

// Face landmarks in mm above the base of the skull. The eye sockets and
// smiling jaw have different proportions to the veiled woman's portrait.
function grin(x, h, p) {
  const r = abs(x)
  const eye = r - 31.6
  const lid = h - 123 - 0.085 * eye
  const iris = Math.hypot(eye / 13.9, lid / 7.46)
  const smile = 56 + 0.00835 * r * r + 0.047 * x
  const mouth = h - smile
  const lip = bell(r / 39) * (1 - smoothstep(r, 36, 45))
  const corner = bell((r - 42) / 6)
  // Keep the photographed eyes, nose and teeth off the curved temples.
  p.u = 0.499 - x / (126 + 33 * smoothstep(r, 43, 77))
  p.v =
    h >= 123
      ? 0.264 * max(0, (172 - h) / 49)
      : h > 56
        ? 0.264 + (123 - h) * 0.0078
        : 0.7866 + (56 - h) * 0.00307
  p.weight = lerp(1 - smoothstep(mouth, -6.6, 3.7), 0.68 * (1 - smoothstep(h, 43, 81)), smoothstep(r, 30, 49))
  p.gloss = 0.74
  let depth = -14 * bell(eye / 20) * bell((h - 124) / 16)
  depth += 8.2 * bell(eye / 22) * bell((h - 143 + 0.1 * eye) / 9)
  depth += 10.4 * bell(eye / 18) * bell((h - 103) / 11)
  depth -= 5.6 * bell((r - 53) / 11) * bell((h - 122) / 16)
  if (iris < 1.8) {
    const fluid = 1 - smoothstep(iris, 0.73, 1.1)
    depth += (1 - smoothstep(iris, 0.9, 1.4)) * 12.3 * Math.sqrt(max(0, 1 - (eye * eye + lid * lid) / 257))
    depth += 2.46 * bell((iris - 1.11) / 0.11) - 1.74 * bell((iris - 1.34) / 0.13)
    p.gloss = 0.76 + fluid * 1.9
    p.glow = 0.22 * fluid
  }
  // Expose the planes of the bridge and nostrils to moving light.
  depth += 11.1 * bell(x / 9.2) * bell((h - 108) / 32)
  depth += 20.3 * bell((x - 0.3) / 11.2) * bell((h - 88.5) / 11)
  depth += 13.8 * bell((r - 12.2) / 5.2) * bell((h - 85.6) / 6.2)
  depth -= 8.4 * bell((r - 10.5) / 4.25) * bell((h - 82.5) / 2.1)
  depth -= 3.3 * bell((r - 18.4 + 0.31 * (h - 83)) / 3.4) * bell((h - 82) / 9.4)
  depth += 7.4 * bell((r - 42) / 14) * bell((h - 84) / 11)
  depth -= 7.9 * bell((r - 45) / 13) * bell((h - 61) / 13)
  depth -= 3.8 * corner * bell((h - 72) / 7)
  depth += 5.8 * lip * bell((mouth - 8) / 3.6) + 6.6 * lip * bell((mouth + 8.3) / 3.1)
  depth -= 4.1 * lip * bell((mouth + 12.9) / 2.6)
  const teeth = lip * bell(mouth / 5.04)
  depth -= teeth * (5.8 - 1.27 * cos(1.17 * x + 0.5))
  if (teeth > 0.05) p.gloss = 1.52 + teeth * 2.4
  depth += 3.2 * bell(x / 22) * bell((h - 16) / 12)
  return depth
}

// A frayed paper blossom. The note by the ward screen mentions the nurse
// taking her own red flower apart and giving a piece to each patient.
function blossom(g, skull) {
  for (let k = 0; k < 14; k++) {
    const phi = 2.4 * k
    const len = k < 8 ? 0.037 : 0.026
    g.loft(skull, 7, [1.62, 0.012, 0.009], 6, Array(6).fill([0, 1]), (p, a, j) => {
      const t = j / 5,
        w = 0.013 * sin(a) * sin(PI * t * 0.87)
      const r = len * t + 0.002 * sin(phi * 7.1 + a) * t
      p.x = -0.071 + 0.75 * (r * cos(phi) - w * sin(phi))
      p.y = 0.152 + r * sin(phi) + w * cos(phi)
      p.z = -0.081 - 0.44 * (p.x + 0.071) - 0.013 * t * t + (k < 8 ? 0.008 : 0) + 0.0031 * cos(a)
      p.light = 0.35 + 0.65 * t + 0.21 * sin(a + phi)
      p.gloss = 0.67
      p.glow = 0.021
    })
  }
  g.form(skull, 7, [1.05, 0.16, 0.028], -0.071, 0.152, -0.089, 0.007, 0.008, 0.007)
}

// Tangled wet locks hang clear of the jaw, with a few individual strands
// across the forehead that trail the abrupt turn of the head.
function wisps(g, skull, hair) {
  for (const s of sides) {
    for (let i = 0; i < 26; i++) {
      const q = i / 25,
        wave = sin(151 * i + 53 * s),
        width = i < 9 ? 0.00078 : 0.00155 + 0.0021 * q
      const length = 0.203 + 0.203 * q + 0.066 * wave
      const path = Array.from({ length: 16 }, (_, j) => {
        const t = j / 15,
          k = smoothstep(t, 0, 0.39)
        const y = 0.232 - 0.034 * q + 0.007 * wave - t * length
        const radius =
          Math.sqrt(max(0, 1 - max(0, (y - 0.154) / 0.096) ** 2)) * (0.87 + 0.232 * smoothstep(t, 0, 0.164))
        const drift = 0.006 * sin(i * 0.49 + 12 * t + s) + 0.017 * wave * t
        const angle = 0.14 + q * 0.76 + 0.58 * k + 0.046 * wave
        const x = 0.082 * radius * sin(angle) + drift + 0.011 * t * t
        const z =
          0.005 - 0.113 * radius * cos(angle) + 0.004 * wave + 0.039 * t * t + 0.005 * sin(i * 0.79 - 13 * t)
        return [s * x, y, z, width * (1 - t * t * 0.995)]
      })
      g.strand(skull, 7, [0.059, 0.045, 0.039], path, 4, (p, a, j) => {
        p.other = hair
        p.weight = smoothstep(j, 4, 14)
        p.gloss = 0.54 + 0.51 * wave + 0.32 * sin(a)
      })
    }
  }
}

const cotton = [2.03, 2.67, 3.2]
function shift(g, hip, spine, skull, seat) {
  // The lower edge gathers into the duvet. Arms, breast, button placket
  // and neck are all weighted to the patient's own bones.
  g.loft(
    spine,
    7,
    cotton,
    48,
    [
      [0.36, 0.063, 0.059],
      [0.342, 0.14, 0.087],
      [0.317, 0.194, 0.109],
      [0.282, 0.208, 0.126],
      [0.243, 0.186, 0.143, -0.006],
      [0.201, 0.179, 0.162, -0.014],
      [0.138, 0.175, 0.155, -0.012],
      [0.087, 0.169, 0.134, -0.002],
      [0.025, 0.162, 0.128],
      [-0.044, 0.161, 0.135],
      [-0.119, 0.177, 0.141],
      [-0.154, 0.183, 0.157],
      [-0.201, 0.189, 0.161],
      [-0.241, 0.192, 0.16, 0.042],
      [-0.27, 0.207, 0.166, 0.116],
      [-0.286, 0.212, 0.188, 0.195],
      [-0.311, 0.221, 0.208, 0.283],
      [-0.343, 0.235, 0.211, 0.372],
      [-0.381, 0.229, 0.222, 0.418],
      [-0.426, 0.244, 0.235, 0.434],
      [-0.492, 0.262, 0.251, 0.444],
    ],
    (p, a, j) => {
      const f = sin(17 * a + 3 * p.y) + 0.78 * sin(6 * a - 9 * p.y)
      p.x += 0.006 * sin(a) * f
      p.z -= 0.006 * cos(a) * f
      const hem = smoothstep(j, 13, 20)
      p.y += hem * (0.019 * sin(8 * a) + 0.023 * cos(5 * a) - 0.034 * bell(sin(a) / 0.295))
      p.light = (0.85 + 0.107 * f) * (1 - 0.68 * hem)
      p.gloss = 0.6
      p.cotton = true
      if (j >= 13) {
        p.primary = hip
        p.other = seat
        p.weight = smoothstep(j, 13, 18)
      } else {
        p.other = hip
        p.weight = smoothstep(j, 7, 13)
      }
    },
  )
  g.loft(
    spine,
    6,
    [0.94, 1.04, 1.17],
    22,
    [
      [0.467, 0.041, 0.038],
      [0.432, 0.046, 0.047],
      [0.395, 0.047, 0.049],
      [0.368, 0.051, 0.059],
      [0.339, 0.079, 0.075],
      [0.322, 0.103, 0.083],
    ],
    (p) => {
      p.light = 0.53
      p.other = skull
      p.weight = smoothstep(p.y, 0.336, 0.418)
    },
  )
  for (const s of sides) {
    const strip = Array.from({ length: 10 }, (_, j) => {
      const t = j / 9
      return [
        s * (0.087 * (1 - t) + sin(t * PI) * 0.012),
        0.364 - t * 0.192,
        -0.058 - 0.111 * sin(t * PI * 0.54),
        0.012 - 0.005 * t,
      ]
    })
    g.strand(spine, 7, tint(cotton, 1.42), strip, 6)
  }
  g.strand(
    spine,
    7,
    tint(cotton, 1.05),
    [
      [0, 0.196, -0.18, 0.011],
      [0, 0.132, -0.171, 0.01],
      [0, 0.083, -0.137, 0.01],
      [0, 0.019, -0.135, 0.008],
    ],
    6,
  )
  for (const [y, z] of [
    [0.17, -0.189],
    [0.107, -0.166],
    [0.041, -0.143],
  ])
    g.form(spine, 7, [0.76, 0.77, 0.79], 0, y, z, 0.008, 0.008, 0.0038, 10, 5)
}

export function patientRig(g) {
  const hip = g.bone(null, 0, 0.953, 0)
  const spine = g.bone(hip, 0, 0.23, 0)
  const skull = g.bone(spine, 0, 0.414, -0.069)
  const seat = g.bone(hip, 0, -0.18, 0.415)
  const arms = sides.map((s) => arm(g, spine, s, true, false, 0, true))
  const jaw = g.bone(skull, 0, 0.098, -0.009)
  const hair = hairAndAccessories(g, skull, false, 1)
  if (!g.template) {
    shift(g, hip, spine, skull, seat)
    portrait(g, skull, jaw, [1.16, 1.42, 1.57], grin)
    wisps(g, skull, hair)
    blossom(g, skull)
  }

  function pose({ time, attack, fear, snap, gazeY, gazeX }) {
    const lift = smoothstep(attack, 0, 0.66)
    const tug = sin(34 * time) * sin(7 * time)
    hip.position.set(0, 1.026 + 0.126 * fear + 0.034 * sin(time * 3.2), -0.135 * lift)
    spine.rotation.set(-0.87 + 0.57 * lift - 0.78 * fear, 0.043 * tug, 0.08 - 0.18 * lift)
    skull.rotation.set(
      -spine.rotation.x + gazeY - 0.63 * (1 - lift) + 0.041 * tug,
      gazeX - 0.13 * (1 - lift) + 0.032 * tug,
      -0.42 + 0.68 * lift - 0.74 * snap + 0.075 * tug,
      'YXZ',
    )
    skull.scale.set(1.05, 1.01, 1.01)
    hair.rotation.set(-0.17 * lift - 0.26 * fear, 0.054 * tug, -0.21 + 0.37 * snap)
    jaw.rotation.set(0.023 - 0.086 * fear + 0.03 * tug, 0.008 * tug, -0.045 * snap)
  }
  return { g, hip, spine, skull, arms, pose, seat }
}
