import * as T from 'three'
import { builder } from './kit.js'
import { labels } from './hatch-labels.js'
import { hatchMaterial } from './hatch-material.js'
import { pryDuration } from '../game/equipment.js'
import { layout } from '../rooms/zero.js'

const brass = 0xbf8849,
  gold = 0xdab47b,
  iron = 0x64594a,
  green = 0x52786a,
  edge = 0x799580,
  dark = 0x1a231f,
  rust = 0x82482c
const sides = [-1, 1]
const cracked = 0.058
const opened = 2.56
const knocks = [0.19, 0.55, 1.27]
const { PI, cos, sin } = Math
const { smoothstep } = T.MathUtils

function print(kit, key, x, y, z, w, h, rot) {
  const g = new T.PlaneGeometry(w, h)
  const [u, v, width, height] = labels[key]
  const tex = g.attributes.uv
  for (let i = 0; i < 4; i++) {
    tex.setXY(
      i,
      (u + 2 + tex.getX(i) * (width - 4)) / 1024,
      1 - (v + 2 + (1 - tex.getY(i)) * (height - 4)) / 768,
    )
  }
  kit.add(g, [x, y, z], 0xffffff, 'paint', -1, rot)
}
function bolt({ rod, box }, x, y, z, size = 0.015) {
  rod([x, y, z], [x, y, z + 0.01], size, 0xbca179, 'polish', size * 0.88, 0.44, 6)
  box(x, y, z + 0.011, size * 1.43, 0.003, 0.002, 0x3c281c, 'paint', [0, 0, sin(x * 38 + y * 26)])
}

function frame(kit) {
  const { box: b, rod: r, wire, ell } = kit
  b(0, 0, -0.024, 1.35, 0.772, 0.072, dark, 'steel')
  b(0, 0, 0.014, 1.21, 0.681, 0.025, 0x2d332e, 'steel')
  for (const s of sides) {
    b(0.614 * s, 0, 0.061, 0.093, 0.74, 0.219, green, 'steel')
    b(0, 0.342 * s, 0.061, 1.179, 0.07, 0.219, green, 'steel')
    b(0.651 * s, 0, 0.168, 0.014, 0.742, 0.02, iron, 'polish')
    b(0, 0.368 * s, 0.168, 1.292, 0.016, 0.02, brass, 'steel')
    b(0.563 * s, 0, 0.092, 0.018, 0.656, 0.161, 0x101819)
    b(0, 0.309 * s, 0.11, 1.124, 0.018, 0.132, 0x191813)
    for (const h of [-0.307, -0.16, 0.16, 0.307]) bolt(kit, 0.612 * s, h, 0.17, 0.02)
    // Both hinge pins are fixed to the projecting edge of the housing.
    const x = 0.352 * s
    b(x, -0.34, 0.184, 0.191, 0.077, 0.046, iron, 'steel')
    r([x - 0.096, -0.309, 0.213], [x + 0.096, -0.309, 0.213], 0.014, gold, 'polish')
    for (const k of sides)
      r([x + k * 0.048, -0.309, 0.213], [x + k * 0.084, -0.309, 0.213], 0.025, brass, 'steel')
  }
  // A clamped copper riser turns out of the bulkhead beside the fan.
  wire(
    [
      [-0.394, -0.498, -0.163],
      [-0.67, -0.498, 0.029],
      [-0.713, -0.41, 0.042],
      [-0.713, 0.042, 0.042],
      [-0.648, 0.116, 0.042],
      [-0.526, 0.116, 0.042],
    ],
    0.037,
    brass,
    'steel',
  )
  for (const h of [-0.349, -0.31, -0.111, 0.013]) {
    r([-0.713, h - 0.013, 0.042], [-0.713, h + 0.013, 0.042], 0.051, h < -0.25 ? iron : gold, 'steel')
  }
  r([0.607, 0, 0.166], [0.607, 0, 0.195], 0.056, 0x322e26, 'steel', 0.061, 0.42, 20)
  r([0.607, 0, 0.195], [0.607, 0, 0.21], 0.057, gold, 'polish', 0.053, 0.58, 20)
  ell(0.607, 0, 0.209, 0.045, 0.045, 0.027, 0x4f250e, 'light')
}

function lid(kit) {
  const { box: b, rod: r } = kit
  b(0, 0.309, -0.019, 1.14, 0.598, 0.046, iron, 'steel')
  b(0, 0.309, 0.005, 1.126, 0.585, 0.024, green, 'steel')
  print(kit, 'cover', 0, 0.309, 0.0184, 1.089, 0.556)
  // Back face reads upright when the lid folds down in front of the player.
  print(kit, 'lining', 0, 0.309, -0.043, 1.055, 0.526, [PI, 0, 0])
  for (const s of sides) {
    b(0, 0.309 + 0.286 * s, 0.02, 1.122, 0.012, 0.009, edge, 'steel')
    b(0.552 * s, 0.309, 0.02, 0.013, 0.569, 0.009, edge, 'steel')
    for (const h of [0.057, 0.557]) bolt(kit, 0.516 * s, h, 0.019)
    const x = 0.352 * s
    r([x - 0.046, 0, 0], [x + 0.046, 0, 0], 0.026, iron, 'steel')
    b(x, 0.042, 0.025, 0.088, 0.101, 0.015, brass, 'steel')
    bolt(kit, x, 0.068, 0.033)
    for (let i = 0; i < 4; i++) {
      const y = 0.245 + i * 0.042
      b(s < 0 ? -0.33 : 0.221, y, 0.021, 0.142, 0.026, 0.006, 0x0d1512)
      b(s < 0 ? -0.33 : 0.221, y + 0.012, 0.033, 0.155, 0.012, 0.03, green, 'steel', [0.31, 0, 0])
    }
  }
  // Rounded pry slot and worn lip of the drop handle.
  b(0, 0.339, 0.026, 0.257, 0.108, 0.015, rust, 'steel')
  b(0, 0.339, 0.035, 0.219, 0.056, 0.007, 0x120f0d)
  for (const s of sides) {
    r([0.112 * s, 0.339, 0.038], [0.112 * s, 0.339, 0.083], 0.019, brass, 'polish')
    bolt(kit, 0.111 * s, 0.339, 0.08)
  }
  r([-0.115, 0.339, 0.079], [0.115, 0.339, 0.079], 0.017, 0x7e5839, 'steel', 0.017, 0.21, 14)
  b(0, 0.377, 0.043, 0.192, 0.009, 0.012, 0x806234, 'polish', undefined, 1.5)
}

function inside(kit) {
  const { rod: r, box: b, add } = kit
  const x = -0.225,
    y = 0.038
  // A turned bell with a rolled lip, a dark throat and perforated grille.
  const profile = [
    [0.058, 0.032],
    [0.075, 0.071],
    [0.112, 0.095],
    [0.193, 0.132],
    [0.214, 0.143],
    [0.214, 0.155],
    [0.204, 0.159],
    [0.18, 0.137],
    [0.117, 0.115],
    [0.076, 0.088],
    [0.06, 0.08],
  ]
  add(
    new T.LatheGeometry(
      profile.map((a) => new T.Vector2(...a)),
      36,
    ),
    [x, y, 0],
    brass,
    'polish',
    1.1,
    [PI / 2, 0, 0],
  )
  for (const [radius, z, tube, color] of [
    [0.215, 0.15, 0.01, gold],
    [0.203, 0.148, 0.004, rust],
    [0.076, 0.093, 0.005, brass],
    [0.116, 0.116, 0.0034, 0x80512e],
    [0.123, 0.119, 0.0024, brass],
    [0.235, 0.04, 0.015, iron],
  ]) {
    add(new T.TorusGeometry(radius, tube, 6, 36), [x, y, z], color, 'polish', 0.63)
  }
  r([x, y, 0.026], [x, y, 0.036], 0.249, 0x2b201b, 'steel', 0.245, 0.43, 32)
  r([x, y, 0.039], [x, y, 0.084], 0.072, 0x8a663f, 'steel', 0.068, 0.51, 24)
  for (let i = 0; i < 19; i++) {
    const ang = ((PI * i) / 3) * (i < 7 ? 1 : 0.5),
      radius = i === 0 ? 0 : i < 7 ? 0.023 : 0.045
    const a = x + radius * cos(ang),
      h = y + radius * sin(ang)
    r([a, h, 0.084], [a, h, 0.086], 0.007, 0x0b0d0a, 'paint', 0.007, 0.005, 8)
  }
  for (const s of sides) for (const t of sides) bolt(kit, x + 0.198 * s, y + 0.187 * t, 0.026)
  b(x, -0.237, 0.086, 0.32, 0.089, 0.121, brass, 'steel')
  print(kit, 'plaque', x, -0.237, 0.148, 0.277, 0.078)
  for (const s of sides) bolt(kit, x + 0.145 * s, -0.237, 0.148, 0.009)
  // Carbon sheet clipped to the board with the lower edge kicked forward.
  b(0.286, 0.005, 0.05, 0.421, 0.537, 0.037, 0x684630, 'steel')
  b(0.29, -0.013, 0.071, 0.367, 0.48, 0.012, 0xab906a, 'paint', [0, 0, -0.039])
  print(kit, 'docket', 0.28, -0.022, 0.104, 0.348, 0.483, [-0.084, 0, 0.05])
  b(0.286, 0.248, 0.095, 0.187, 0.054, 0.041, iron, 'steel')
  r([0.195, 0.222, 0.111], [0.376, 0.222, 0.111], 0.013, brass, 'polish')
  for (const s of sides) bolt(kit, 0.286 + 0.067 * s, 0.255, 0.119, 0.011)
}

export function createHatch(scene) {
  const mat = hatchMaterial(scene)
  const root = new T.Group()
  root.name = '检修板'
  const [x, y, z] = layout.spots.panel
  root.position.set(x, y - 0.055, z - 0.06)
  scene.add(root)
  function batch(name, make) {
    const kit = builder()
    make(kit)
    const mesh = new T.Mesh(kit.finish().geometry.surface, mat)
    mesh.name = name
    root.add(mesh)
    return mesh
  }
  batch('东阀检修箱', frame)
  const cover = batch('铰链盖', lid)
  cover.position.set(0, -0.309, 0.213)
  const tube = batch('传声管', inside)
  const { pilot, glow, reply } = mat.uniforms
  function update(s, p, settings = {}) {
    const { callback, hatch, answered } = s.flags
    const motion = settings.motion !== false
    root.visible = s.mode !== 'challenge'
    let angle = hatch ? opened : 0
    if (motion && callback && !hatch) {
      for (const id in s.players) {
        const a = s.players[id]
        if (a.room !== p.room || a.pryTarget !== 'panel' || a.down || a.hidden || a.offline) continue
        const age = s.time - a.lastPry
        const t = age / pryDuration
        // The claw seats at .24 seconds and rolls back until the catch lets go.
        angle = cracked * smoothstep(t, 0.27, 0.52) + (opened - cracked) * smoothstep(t, 0.53, 0.986)
        break
      }
    }
    cover.rotation.x = angle
    tube.visible = angle > 0.006
    const live = motion && settings.flashes !== false
    const pulse = live ? 0.86 + 0.14 * sin(s.time * 3.92) : 1
    reply.value = 0
    if (answered) {
      pilot.value.set(0.19, 1, 0.63)
      if (live && s.events) {
        // Follow the three knocks in the sound cue. On re-entry the lamp
        // stays green, but never replay the knock animation.
        for (let i = s.events.length - 1; i >= 0; i--) {
          const e = s.events[i]
          const age = s.time - e.at
          if (age > 1.62 || e.at < p.entered) break
          if (e.type !== 'answer') continue
          for (const strike of knocks) {
            const dt = age - strike
            if (dt >= 0 && dt < 0.31) reply.value = Math.exp(-dt * 11)
          }
          break
        }
      }
    } else if (callback) pilot.value.set(1, 0.53, 0.078).multiplyScalar(pulse)
    else pilot.value.set(0.105, 0.036, 0.02)
    glow.value = callback && !hatch ? 0.37 : 0
  }
  update.dispose = () => {
    root.removeFromParent()
    for (const part of root.children) part.geometry.dispose()
    mat.uniforms.decals.value.dispose()
    mat.dispose()
  }
  return update
}
