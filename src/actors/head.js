import {
  PI,
  sin,
  cos,
  abs,
  pow,
  min,
  max,
  lerp,
  smoothstep,
  clamp,
  tint,
  white,
  cold,
  skin,
  bell,
  sides,
} from './rig.js'
import { hairAndAccessories } from './head-hair.js'
import { throat } from './head-jaw.js'

// The sculpt uses millimetres and landmarks measured in the 418px portraits.
// Figure.vertex already insets every tile by 1.7%.
const uv = (pixel) => (pixel / 418 - 0.017) / 0.966
const eyeX = 32,
  eyeY = 123,
  radius = 20
const profile = [
  // Height, width, depth to forehead / cheek / chin, ear plane, nape.
  [237, 0.1, -8, 8, 8],
  [230, 21, 22, 8, 36],
  [214, 48, 57, 8, 72],
  [190, 72, 82, 8, 99],
  [164, 78, 92, 8, 109],
  [146, 77, 94, 8, 110],
  [134, 76, 91, 8, 108],
  [124, 76, 89, 7, 106],
  [113, 77, 90, 6, 103],
  [104, 77, 92, 5, 98],
  [90, 74, 90, 4, 88],
  [77, 71, 89, 4, 72],
  [66, 69, 91, 2, 54],
  [53, 67, 90, 1, 33],
  [39, 63, 87, -4, 14],
  [30, 58, 86, -12, 2],
  [21, 49, 89, -22, -4],
  [14, 40, 87, -37, -13],
  [9, 31, 82, -49, -26],
  [5, 20, 77, -59, -44],
  [3, 0.1, 66, -66, -66],
]
const columns = [
  0, 3.5, 7, 10, 13, 16, 19, 22.3, 25.5, 29, 32, 35, 38.5, 42, 45, 48, 52, 56, 60, 64, 68, 71.5, 74.5, 76.75,
  77.75, 78,
]
// Keep both apertures tied to these columns as the skull narrows below the cheeks.
const eyeStart = columns.indexOf(16),
  eyeEnd = columns.indexOf(48),
  mouthEdge = columns.indexOf(25.5)
const upperFace = [
  237, 230, 214, 190, 178, 164, 155, 148, 142, 137, 133, 130, 128, 123, 118, 116, 113, 109, 104, 98, 92, 87, 83,
  80, 77, 74, 71, 68, 65,
]
const chin = [62, 59, 57, 54, 49, 46, 43, 40, 36, 32, 28, 24, 20, 17, 14, 11, 9, 6, 4, 3]
const slackJaw = [62, 59, 57, 53, 47, 41, 34, 27, 20, 13, 7, 3, 0, -3, -7, -11, -15, -19, -22, -24, -25]

function section(h) {
  const i = max(
    1,
    profile.findIndex((row) => row[0] <= h),
  )
  const a = profile[i - 1],
    c = profile[i]
  return a.map((v, j) => lerp(v, c[j], (h - a[0]) / (c[0] - a[0])))
}

// Eyes have their own spherical surface under an actual opening in the
// portrait. Leave the photographed eyelid in place when the iris turns.
function eyes(g, b, tile, depth) {
  return sides.map((s) => {
    const globe = g.bone(b, (s * eyeX) / 1000, eyeY / 1000, (radius - depth) / 1000)
    const upper = g.bone(b, ...globe.position.toArray())
    const lower = g.bone(b, ...globe.position.toArray())
    const dead = tile === 0
    const cx = (s > 0 ? [125, 125, 133] : [300, 300, 305])[tile]
    const cy = [66, 110, 118][tile]
    const rings = [0, 1.9, 3.7, 5.1, 5.85, 6.6, 9, 12, 16, 18.5, 19.94]
    g.loft(
      globe,
      tile,
      tint(white, 1.35),
      24,
      rings.map(() => [0, 1]),
      (p, a, j) => {
        const r = rings[j]
        p.x = (r * sin(a)) / 1000
        p.y = (-r * cos(a)) / 1000
        p.z = -Math.sqrt(radius * radius - r * r) / 1000
        const dx = -sin(a),
          dy = cos(a)
        if (dead) {
          p.u = uv(cx + dx * r * 1.23)
          p.v = uv(cy + dy * min(10, r) * 0.93)
          p.light =
            (0.32 + 0.67 * smoothstep(r, 0, 5) - 0.74 * smoothstep(r, 5, 16)) *
            (0.88 - (0.07 * dy * r) / 10 - 0.35 * smoothstep(-dy * r, 2, 9))
          p.glow = 0.42 * (1 - smoothstep(r, 5, 12))
          if (j === 2 && abs(a - PI * 0.75) < 0.01) {
            p.glow = 1.9
            p.light *= 1.36
          }
        } else {
          p.u = uv(cx + dx * min(28, 2.52 * r))
          p.v = uv(cy + dy * min(10.4, 1.84 * r))
          p.light =
            0.87 - 0.36 * bell((r - 5.85) / 0.8) + 0.35 * smoothstep(r, 6, 10) - 0.82 * smoothstep(r, 8, 15)
        }
        p.gloss = dead ? 1.36 : 0.71
      },
    )
    return { globe, upper, lower }
  })
}

// Vertical landmarks on the three scans: brows, eyes, nose and mouth.
function portraitHeight(tile, h) {
  if (h > 140) return [35, 75, 83][tile] - (h - 140) * (tile === 0 ? 1.47 : 1.4)
  if (tile !== 0) return (tile === 2 ? 118 : 110) + (eyeY - h) * (h >= eyeY ? 2.08 : 2.61)
  if (h >= eyeY) return 66 - (h - eyeY) * 1.81
  if (h >= 65) return 66 + (eyeY - h) * 2.08
  if (h >= 0) return 186 + (65 - h) * 2.45
  return 345 - h * 2.52
}

function sculpt(p, dead, h, base, side, s) {
  const x = abs(p.x)
  const nose =
    bell(x / 9.4) * (12 * bell((h - 100) / 31) + 19 * bell((h - 80) / 10)) +
    10 * bell((x - 13) / 6) * bell((h - 76) / 6) -
    3.3 * bell((x - 10) / 3.5) * bell((h - 72) / 3)
  const brow = bell((x - 31) / 21) * (6 * bell((h - 143) / 8) - 2 * bell((h - eyeY) / 12))
  const cheekbone = 6 * bell((x - 44) / 18) * bell((h - 103) / 12)
  const hollow = (dead ? 15 : 5) * bell((x - 49) / 17) * bell((h - 69) / 21)
  const furrow = bell((x - 20 - (72 - h) * 0.37) / 3.4) * bell((h - 54) / 19)
  const lips = dead
    ? 0
    : bell(x / 22) * (6 * bell((h - 50) / 4) + 6.5 * bell((h - 40) / 5) - 2 * bell((h - 45) / 2))
  const chin = 3 * bell(x / 20) * bell((base - 19) / 9)
  p.z -= (nose + brow + cheekbone - hollow - (dead ? 5 : 2) * furrow + lips + chin) * (1 - side)
  p.light *=
    1 -
    (dead ? 0.31 : 0.09) * bell((x - 51) / 10) * bell((h - 70) / 29) -
    0.19 * furrow -
    0.16 * bell((h - 70) / 3) * bell(x / 17)
  if (dead) p.gloss += 1.7 * bell((x - 37 - s * 3) / 7) * bell((h - 91) / 22)
}

// The lids hug the cornea. Only the middle of each lid gets the full
// blink rotation, so both corners remain attached to the face.
function shapeLid(p, dead, eye, eyeDepth, h, k, s) {
  const x = abs(p.x)
  const f = (columns[k] - 16) / 32,
    arch = pow(max(0, sin(PI * f)), 0.69)
  const upper = h > eyeY
  const open = upper ? (dead ? 7.7 : 5.3) : dead ? 5.5 : 4.1
  const dy = h - eyeY
  const lid = 1 - smoothstep(abs(dy), 5, 14)
  const offset = (f - 0.5) * 4.16 - 0.48
  const height = arch * (open + (dead ? 0.82 * s : 0)) * (1 + Math.sign(dy) * (0.5 - f) * 0.22) * Math.sign(dy)
  p.y += lid * (offset + height - Math.sign(dy) * min(5, abs(dy)))
  p.v -= (p.y - h) * (dead ? 1.86 : 2.32)
  p.u -= s * (f - 0.5) * lid * 6
  const sphere = Math.sqrt(max(0, radius ** 2 - (x - eyeX) ** 2 - (p.y - eyeY) ** 2))
  const fold = 0.43 * bell((abs(dy) - 7) / 2)
  p.z = lerp(p.z, radius - eyeDepth - sphere - 1.18 - fold, lid)
  const rim = bell((abs(dy) - 5) / 1.5)
  p.light *= 1 - (upper ? 0.58 : 0.19) * rim
  p.gloss += 0.21 * rim
  p.other = upper ? eye.upper : eye.lower
  p.weight = arch * lid
}

// Round the aperture, pull its corners askew and carry the scan with it.
function snarl(p, h, base, amount, side, s) {
  const x = abs(p.x)
  const mouth = smoothstep(67 - h, 0, 14) * smoothstep(h, -18, 1)
  const pull = (h * 0.36 - 9) * smoothstep(x, 4, 30) * (1 - side) * mouth
  p.y -= pull
  const lip = bell((x - 27) / 4) * bell((h - 29) / 23) + bell(x / 24) * (bell((h - 59) / 4) + bell((h + 3) / 6))
  const skew = (1.5 * sin(h * 0.14) - 1.6 * smoothstep(37 - h, 0, 44)) * bell(x / 34)
  const taper = 0.27 * bell((h - 58) / 10) + 0.22 * bell(h / 11)
  p.x += (skew - s * x * taper * bell((x - 21) / 15)) * (1 - side) * smoothstep(base, 3, 12)
  p.u = lerp(p.u, 216 - p.x * 2.44, 1 - smoothstep(amount, 0.34, 0.56))
  p.v += 2.37 * pull
  p.z -= (5 * lip - 4 * smoothstep(64 - h, 0, 75)) * (1 - side) * smoothstep(base, 3, 13)
  p.light *= 1 - 0.48 * lip
  p.gloss += 1.12 * lip
}

export function head(g, b, dead, variant = 0) {
  const woman = !dead && variant % 2 === 1
  const tile = dead ? 0 : woman ? 2 : 1
  const width = dead ? 1.03 : woman ? 0.963 : 1
  const eyeDepth = dead ? 78 : 85
  const sockets = eyes(g, b, tile, eyeDepth)
  const jaw = g.bone(b, 0, 0.069, -0.014)
  if (g.template) return expression(sockets, jaw, hairAndAccessories(g, b, dead, variant), dead, variant)
  const rows = upperFace.concat(dead ? slackJaw : chin)
  const portrait = tint(white, dead ? 1.68 : 1.32)
  const sideSkin = dead ? tint(cold, 0.82) : skin
  const mouthTop = rows.indexOf(57),
    mouthBottom = rows.indexOf(0)
  const last = columns.length - 1
  const sideTint = tint(sideSkin, dead ? 0.48 : 0.62)
  const faces = []
  rows.forEach((h, j) => {
    // The worker’s jaw hangs 28 mm lower than the living profile.
    const base = dead && h < 57 ? 21 + (h < 0 ? h * 0.72 : (h * 36) / 57) : h
    const [, rx, d, cz, nape] = section(base)
    const scale = rx / 78
    const yPhoto = portraitHeight(tile, h)
    const cx = dead ? 212 + 4 * smoothstep(eyeY - h, 0, 58) : woman ? 221 : 214
    const backOffset = dead ? (base - h) * 0.62 * smoothstep(base, 3, 23) : 0
    const chinWidth = dead ? 1 - 0.065 * smoothstep(65 - h, 0, 52) : 1
    const jawWeight = dead ? clamp((57 - h) / 57, 0, 1) : smoothstep(57 - h, 0, 15)
    const line = []
    const lowerFace = 1 - smoothstep(h, 42, 117)
    const forehead = smoothstep(h, dead ? 149 : 169, dead ? 162 : 185)
    const texelsPerMM = dead ? 2.54 : 2.69 * lerp(0.86, 1, smoothstep(base, 10, 40))

    for (let i = -last; i <= last; i++) {
      const k = abs(i),
        s = i < 0 ? -1 : 1
      const amount = columns[k] / 78
      const q = columns[k] * lerp(min(1, rx / (dead ? 54 : 61)), scale, amount ** 2)
      const side = smoothstep(amount, 0.63, 1)
      // Below the cheekbone the photo runs out sooner. Change over to
      // side-projected skin before reaching its dark background.
      const blend = max(
        forehead,
        smoothstep(amount, (dead ? 0.66 : 0.65) - 0.12 * lowerFace, 0.89 - 0.12 * lowerFace),
      )
      const x = q * lerp(1, width * chinWidth, smoothstep(amount, 0.46, 1))
      const weight = jawWeight * (1 - 0.45 * side * smoothstep(base, 3, 23))
      const p = {
        x: s * x,
        y: h + backOffset * side,
        z: cz - (d + cz) * pow(max(0, 1 - (q / rx) ** 2), 0.35),
        index: -1,
        u: cx - s * q * texelsPerMM,
        v: yPhoto,
        light: 1 - 0.27 * side,
        blend,
        other: jaw,
        weight,
        gloss: dead ? 1.35 : 0.88,
      }
      if (h < 184 && k !== last) sculpt(p, dead, h, base, side, s)
      if (h >= 109 && h <= 137 && k >= eyeStart && k <= eyeEnd) {
        shapeLid(p, dead, sockets[s > 0 ? 1 : 0], eyeDepth, h, k, s)
      }
      if (k === eyeEnd + 1 && h >= 116 && h <= 130) p.z = min(p.z, 11.2 - eyeDepth)
      if (dead && h < 68) snarl(p, h, base, amount, side, s)
      if (h > 145) p.light *= 0.29 + 0.71 * (1 - smoothstep(h, 145, 180))
      p.light *= 0.49 + 0.51 * smoothstep(base, 4, 16)
      p.u = uv(p.u)
      p.v = uv(abs(p.v - 8) + 8)
      p.x /= 1000
      p.y /= 1000
      p.z /= 1000
      // Keeping the boundary vertices lets the wet rims reuse the exact
      // same positions and skin weights as the surrounding portrait.
      const inEye = h === eyeY && k > eyeStart && k < eyeEnd
      const inMouth = dead && j > mouthTop && j < mouthBottom && k < mouthEdge
      if (!inEye && !inMouth) {
        p.index = g.pos.length / 3
        const color =
          blend === 0 ? portrait : blend === 1 ? sideTint : portrait.map((c, i) => lerp(c, sideTint[i], blend))
        g.vertex(b, tile, color, p)
      }
      line.push(p)
      if (i > -last && j) {
        const above = faces[j - 1].line
        const left = above[i + last - 1].index,
          right = above[i + last].index
        const here = p.index,
          prev = line.at(-2).index
        if (min(left, right, here, prev) >= 0) g.idx.push(left, right, here, left, here, prev)
      }
    }
    faces.push({ line, cz, nape, h: h + backOffset })
  })
  // Preserve the eye and jaw openings, and every row of the seam with
  // the nape. At a distance the intermediate cheek columns are subpixel.
  const columnsFar = faces[0].line
    .map((_, i) => i)
    .filter((i) => {
      const k = abs(i - last)
      return k === last || k === eyeStart || k === eyeEnd || k === mouthEdge || k % 3 === 0
    })
  for (let j = 1; j < faces.length; j++) {
    const a = faces[j - 1].line,
      b = faces[j].line
    for (let i = 1; i < columnsFar.length; i++) {
      const l = columnsFar[i - 1],
        r = columnsFar[i]
      const x = a[l].index,
        y = a[r].index,
        z = b[r].index,
        w = b[l].index
      if (min(x, y, z, w) >= 0) g.distant.push(x, y, z, x, z, w)
    }
  }
  // The nape and the underside of the jaw share their silhouette and
  // skinning weights with the portrait.
  g.loft(
    b,
    6,
    sideTint,
    12,
    faces.map(() => [0, 1]),
    (p, a, j) => {
      const { line, cz, nape, h } = faces[j]
      const edge = line[0]
      p.x = -edge.x * sin(a)
      p.y = h / 1000
      p.z = (cz - (nape - cz) * cos(a)) / 1000
      p.light *= 0.87 - 0.43 * smoothstep(p.v, 0.54, 0.97)
      p.blend = 1
      p.other = jaw
      p.weight = edge.weight
      if (a === PI / 2 || a === PI * 1.5)
        g.seams.push(g.pos.length / 3, a === PI / 2 ? line.at(-1).index : edge.index)
    },
    PI / 2,
    PI,
  )
  // The lash line and tear meniscus use the same bones as their lid edges.
  const span = eyeEnd - eyeStart
  for (const s of sides)
    for (const upper of [true, false]) {
      const row = faces[rows.indexOf(upper ? 128 : 118)]
      const color = upper ? [0.11, 0.055, 0.042] : dead ? [0.47, 0.22, 0.15] : [1.17, 0.49, 0.37]
      g.loft(
        b,
        6,
        color,
        span,
        Array(3).fill([0, 1]),
        (p, a, j) => {
          const i = Math.round((1 - p.u) * span)
          const edge = row.line[last + s * (eyeStart + i)]
          const narrow = (i === 0 ? 0.0015 : i === span ? -0.00075 : 0) * j
          p.x = edge.x + narrow * s
          p.y = edge.y + (upper ? -1 : 1) * edge.weight * (j === 0 ? -0.00024 : 0.00041)
          p.z = edge.z + (j === 2 ? 0.002 : -0.00023)
          p.other = edge.other
          p.weight = edge.weight
          p.light = j === 0 ? 0.45 : 0.76
          p.gloss = upper ? 0.29 : 0.83
        },
        0,
        PI,
      )
    }
  if (dead)
    throat(
      g,
      b,
      jaw,
      faces
        .slice(mouthTop, mouthBottom + 1)
        .map((row) => row.line.slice(last - mouthEdge, last + mouthEdge + 1)),
    )
  for (const s of sides) {
    // Outer helix, antihelix and the shadow of the concha.
    const helix = [
      [0.79, 69, 0.36],
      [1, 81, 0.63],
      [0.96, 88, 0.85],
      [0.82, 89, 1],
      [0.72, 85, 0.52],
      [0.62, 82, 0.56],
      [0.44, 85, 0.73],
      [0.29, 82, 0.53],
      [0.14, 81, 0.23],
      [0, 80, 0.14],
    ]
    g.loft(b, 6, tint(sideSkin, 0.89), 14, helix, (p, a, j) => {
      const [r, x, light] = helix[j]
      const dz = 16 * r * s * sin(a) * (1 + 0.14 * cos(a)) + 5 * r * cos(a)
      p.x = (s * (76 * width + 0.75 * (x - 76) + 0.65 * dz)) / 1000
      p.y = 0.098 + 0.031 * r * cos(a)
      p.z = (2 + 0.75 * dz - 0.65 * (x - 76)) / 1000
      p.u = 0.39 + 0.13 * r * s * sin(a) + 0.007 * (x - 80)
      p.v = 0.32 + 0.24 * r * cos(a)
      p.light = light * (0.91 + 0.17 * s * sin(a))
      p.gloss = 0.62
    })
  }
  const locks = hairAndAccessories(g, b, dead, variant)
  return expression(sockets, jaw, locks, dead, variant)
}

function expression(sockets, jaw, locks, dead, variant) {
  return ({
    time = 0,
    speed = 0,
    attack = 0,
    hit = 0,
    dying = 0,
    down = false,
    fear = 0,
    gazeX = 0,
    gazeY = 0,
  }) => {
    const t = time + variant * 1.723
    const running = min(1, speed * 0.57)
    const breath = sin(t * 3)
    const blink = dead
      ? 0.17 * hit + 0.59 * smoothstep(dying, 0, 0.57) - 0.047 * fear
      : max(down ? 1 : 0, hit, bell((((t + 1.12) % 4.32) - 2.16) / 0.064))
    const shock = sin(attack * 2 * PI) * sin(attack * PI)
    const sway = 0.015 * breath + 0.032 * running * sin(t * 8) + 0.059 * shock
    locks.rotation.set(-sway - 0.07 * hit, -0.06 * gazeX, 0.028 * cos(t * 2) + 0.08 * shock)
    for (const { globe, upper, lower } of sockets) {
      const drift = dead ? 0.06 * Math.sign(globe.position.x) * (1 - fear) : 0
      globe.rotation.set(
        0.67 * clamp(gazeY, -0.3, 0.3) + 0.018 * cos(3 * t) + drift,
        -0.67 * clamp(gazeX, -0.45, 0.45) - 0.022 * sin(1.8 * t) - drift,
        0,
      )
      upper.rotation.x = -0.453 * blink
      lower.rotation.x = 0.115 * blink
    }
    if (dead) {
      // Wind up and then slide the lower teeth across the upper row on
      // impact. Translation keeps the hinge from retreating into the neck.
      const stretch = smoothstep(attack, 0, 0.37) * (1 - smoothstep(attack, 0.42, 0.6))
      const snap = smoothstep(attack, 0.47, 0.62) * (1 - smoothstep(attack, 0.68, 0.92))
      const rattle = sin(43 * t) * pow(max(0, sin(2.8 * t)), 7)
      const open =
        (0.038 * breath + 0.025 * rattle + 0.093 * fear + 0.21 * stretch - 0.38 * snap - 0.055 * hit) *
        (1 - dying)

      jaw.rotation.set(
        -open,
        (0.041 * sin(2 * t) + 0.037 * rattle - 0.074 * stretch + 0.082 * snap) * (1 - dying),
        -0.053 - 0.05 * stretch,
      )
      jaw.position.z = -0.014 - 0.053 * open
    } else {
      jaw.rotation.x = -(0.004 + 0.012 * running) * (1 + breath) - 0.017 * hit
    }
  }
}
