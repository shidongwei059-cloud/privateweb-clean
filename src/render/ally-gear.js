import * as T from 'three'
import { pryDuration } from '../game/equipment.js'

const { PI, sin, cos, hypot } = Math
const { smoothstep, clamp } = T.MathUtils
const pulse = (age, start, peak, end) => smoothstep(age, start, peak) * (1 - smoothstep(age, peak, end))

// Centimetres, in a fist with the thumb up. Both silhouettes share one
// vertex buffer and use the same room lights as the investigator.
function equipment() {
  const positions = [],
    colors = [],
    index = [],
    uv = []
  const paint = 0xb23a21,
    chipped = 0x862917,
    iron = 0x687582,
    black = 0x292927,
    brass = 0xb28955
  const tone = new T.Color()
  function section(rows, n = 8, offset = 0) {
    // Profiles follow the centreline in the YZ plane. Width is measured
    // across the hand. A zero radius closes the end of a tube.
    const start = positions.length / 3
    rows.forEach(([y, z, w, h, colour, x = 0], i) => {
      const before = rows[Math.max(0, i - 1)],
        after = rows[Math.min(rows.length - 1, i + 1)]
      const dy = after[0] - before[0],
        dz = after[1] - before[1]
      const length = hypot(dy, dz) || 1
      tone.setHex(colour)
      for (let j = 0; j < n; j++) {
        const a = (2 * PI * j) / n + offset
        const u = w * cos(a),
          v = (h * sin(a)) / length
        const shade = 6.03 + 0.92 * cos(i * 3.62 + j * 1.73)
        // Sample the weathered cloth patch already resident for this ally.
        uv.push(0.47 + 0.106 * cos(a + 0.71), 0.063 + (i / (rows.length - 1)) * 0.219)
        positions.push(x + u, y + v * dz, z - v * dy)
        colors.push(tone.r * shade, tone.g * shade, tone.b * shade)
        if (i) {
          const a = start + (i - 1) * n + j,
            b = start + (i - 1) * n + ((j + 1) % n)
          index.push(a, b, a + n, a + n, b, b + n)
        }
      }
    })
  }
  function barrel(y, rows) {
    section(
      rows.map(([z, r, c]) => [y, z, r, r, c]),
      14,
    )
  }
  function block(y, z, width, height, length, c) {
    const w = width * 0.707,
      d = length * 0.707,
      h = height * 0.5
    section(
      [
        [y - h, z, 0, 0, c],
        [y - h, z, w, d, c],
        [y + h, z, w, d, c],
        [y + h, z, 0, 0, c],
      ],
      4,
      PI * 0.25,
    )
  }
  // Flare pistol with a hollow muzzle, locking band, hammer, trigger guard
  // and sloping black grips.
  section([
    [-6.8, 1.5, 0, 0, black],
    [-6.8, 1.5, 1.65, 2.51, black],
    [-5.95, 1.4, 1.68, 2.48, iron],
    [-5.7, 1.34, 1.48, 2.18, black],
    [3.1, -0.27, 1.43, 2.02, black],
    [4.7, -0.6, 1.56, 2.14, chipped],
  ])
  block(5.52, -2.09, 3.78, 2.4, 10.7, chipped)
  block(7.4, 2.53, 3.35, 4.61, 2.05, iron)
  block(10.36, 3.41, 1.37, 2.11, 1.52, black)
  block(10.82, -16.8, 0.74, 1.66, 1.12, black)
  section(
    [
      [4.8, -7, 0.34, 0.34, black],
      [1.94, -6.86, 0.34, 0.34, black],
      [1.24, -6.21, 0.33, 0.33, black],
      [0.84, -2.04, 0.32, 0.32, black],
    ],
    6,
  )
  section(
    [
      [4.61, -3.73, 0.32, 0.29, iron],
      [3.4, -3.53, 0.31, 0.31, iron],
      [2.51, -3.87, 0.28, 0.32, iron],
    ],
    6,
  )
  barrel(7.79, [
    [1.95, 0, black],
    [1.92, 3.01, iron],
    [1.68, 3.37, chipped],
    [-0.42, 3.37, paint],
    [-0.61, 3.1, paint],
    [-9.8, 3.08, paint],
    [-10.04, 3.28, brass],
    [-11.53, 3.28, brass],
    [-11.81, 3.05, paint],
    [-18.24, 3.01, chipped],
    [-18.68, 3.12, iron],
    [-19.11, 3.11, iron],
    [-19.16, 2.22, black],
    [-18.89, 2.22, 0x070707],
    [-12, 2.22, 0x040404],
    [-11.9, 0, 0x020202],
  ])
  const gun = index.length
  // The same worn red octagonal shaft, taped grip and split claw as in
  // first person. A thin dark return distinguishes the two steel teeth.
  section([
    [-16, -0.41, 0, 0, iron],
    [-15.9, -0.41, 1.6, 0.24, iron],
    [-12, 0, 1.32, 1.24, iron],
    [-10, 0, 1.47, 1.51, 0x534233],
    [-7.4, 0, 1.59, 1.59, 0x998567],
    [4.8, 0, 1.55, 1.56, 0x645240],
    [7.6, 0, 1.59, 1.61, 0x9b8266],
    [7.85, 0, 1.38, 1.36, black],
    [8, 0, 1.29, 1.29, paint],
    [27, 0, 1.3, 1.3, paint],
    [29, 0, 1.32, 1.32, chipped],
    [30.4, -0.09, 1.33, 1.33, iron],
    [32.7, -1.05, 1.4, 1.37, iron],
    [33.87, -3.35, 1.5, 1.26, iron],
    [33.73, -5.48, 1.62, 1.18, iron],
    [32.7, -7.57, 1.75, 0.95, iron],
    [31.06, -8.61, 1.92, 0.7, iron],
    [30.92, -8.69, 0.16, 0.19, black],
  ])
  for (const side of [-1, 1])
    section(
      [
        [31.58, -8.43, 1.09, 0.69, iron, side * 0.86],
        [30.4, -8.98, 0.86, 0.47, iron, side * 1.1],
        [28, -10.3, 0.63, 0.19, 0xa6b6c5, side * 1.48],
        [27.96, -10.4, 0, 0, iron, side * 1.48],
      ],
      6,
    )
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  geo.scale(0.01, 0.01, 0.01)
  return { geo, gun }
}

export function createAllyGear(actor) {
  // Only the free hand has five articulated fingers. The other hand and
  // torch are one baked skin. Never insert or reorder skeleton joints.
  const hand = actor.body.skeleton.bones.find((b) => b.children.filter((c) => c.isBone).length === 5)
  const fore = hand.parent,
    arm = fore.parent
  const fingers = hand.children.filter((c) => c.isBone)
  const { geo, gun } = equipment()
  const mesh = new T.Mesh(
    geo,
    new T.MeshPhongMaterial({
      vertexColors: true,
      map: actor.body.material.map,
      specular: 0x292a2f,
      shininess: 32,
    }),
  )
  mesh.position.set(0.035, -0.071, 0)
  mesh.visible = false
  hand.add(mesh)
  // The actor owns its skin material and releases it when leaving the cast.
  actor.body.material.addEventListener('dispose', dispose)
  function update(p, state, settings = {}) {
    mesh.visible = !(p.offline || p.hidden || p.down)
    if (!mesh.visible) return
    const t = state.time
    const pry = t - p.lastPry
    const prying = pry >= 0 && pry < pryDuration
    const bar = p.weapon === 'bar' || prying
    geo.setDrawRange(bar ? gun : 0, bar ? geo.index.count - gun : gun)
    mesh.rotation.set(-PI / 2, bar ? 0.59 : 0, 0)
    const pitch = clamp(p.pitch || 0, -0.81, 0.83)
    const motion = settings.motion === false ? 0.37 : 1
    const swap = p.lastSwap ?? -10
    const swing = bar && !prying && p.lastSwing >= 0 && p.lastSwing >= swap ? t - p.lastSwing : 10
    const shot = !bar && p.lastFire >= 0 && p.lastFire >= swap ? t - p.lastFire : 10
    const lift = motion * pulse(swing, 0, 0.063, 0.13)
    const strike = motion * pulse(swing, 0.052, 0.151, 0.682)
    const fall = motion * pulse(swing, 0.123, 0.25, 0.581)
    const recoil = motion * pulse(shot, 0, 0.065, 0.34)
    const aim = motion * pulse(shot, 0, 0.041, 0.49)
    const push = prying ? motion * pulse(pry, 0, 0.267, 0.82) : 0
    const change = swap >= 0 ? motion * (1 - smoothstep(t - swap, 0, 0.254)) : 0
    // actor.update supplies the stride and resets the bones every frame.
    // Extend the elbow through the hit while turning the wrist over.
    const walk = arm.rotation.x
    arm.rotation.set(
      0.37 +
        0.29 * pitch +
        0.19 * walk +
        0.48 * lift +
        0.77 * strike -
        0.24 * fall +
        0.51 * push +
        0.64 * aim -
        0.49 * change,
      0,
      -0.18 - 0.19 * lift - 0.12 * strike,
    )
    fore.rotation.set(
      0.97 +
        0.34 * pitch -
        0.07 * walk +
        0.26 * lift -
        0.68 * strike -
        0.33 * push -
        0.39 * aim +
        0.14 * recoil,
      0,
      0.11,
    )
    hand.rotation.set(
      0.055 + 0.11 * pitch - 0.16 * Number(bar) - 0.96 * strike - 0.14 * fall + 0.24 * recoil - 0.22 * push,
      0,
      0.08,
    )
    for (let i = 0; i < 4; i++) {
      const f = fingers[i]
      f.rotation.set((1.5 - i) * 0.028, 0, 1.1 + 0.036 * i)
      f.children[0].rotation.z = 1.24 + 0.048 * i
    }
    if (!bar) {
      fingers[0].rotation.x = 0.21
      fingers[0].rotation.z = 0.93
      fingers[0].children[0].rotation.z = 1.09 + 0.22 * recoil
    }
    fingers[4].rotation.set(0.05, -1.13, 0.918, 'ZXY')
    fingers[4].children[0].rotation.z = 0.95
  }
  function dispose() {
    if (!mesh.parent) return
    actor.body.material.removeEventListener('dispose', dispose)
    mesh.removeFromParent()
    geo.dispose()
    mesh.material.dispose()
  }
  return { update, dispose }
}
