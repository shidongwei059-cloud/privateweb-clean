import * as T from 'three'
import { Figure, skinTemplate, sides, sin, cos, max, min, clamp, PI, exp, lerp, smoothstep } from './rig.js'
import { usherHead } from './usher-face.js'
import { uniform } from './usher-uniform.js'
import { trousers, sleeveAndHand } from './usher-limbs.js'
import { step } from './wardrobe.js'
import { grasp } from './grasp.js'
import { ticketPunch } from './usher-punch.js'
import { finish } from './usher-finish.js'
export { warmUsher } from './usher-finish.js'

let template
export function rememberUsher(data) {
  template = data
}

function build() {
  const g = new Figure(template)
  const hip = g.bone(null, 0, 1.045, 0)
  const spine = g.bone(hip, 0, 0.245, 0)
  const skull = g.bone(spine, 0, 0.48, -0.053)
  const head = usherHead(g, skull)
  const arms = sides.map((s) => sleeveAndHand(g, spine, s))
  uniform(g, hip, spine, skull, arms)
  const lower = sides.map((s) => trousers(g, hip, s))
  const punch = ticketPunch(g, spine)
  return { g, hip, spine, skull, head, arms, lower, punch }
}

export function prepareUsher() {
  const data = template ? structuredClone(template) : skinTemplate(build().g.geometry())
  const arrays = [data.index, ...Object.values(data.fields).map(([a]) => a)]
  return { data, transfer: arrays.map((a) => a.buffer) }
}

function floorShadow() {
  const geo = new T.RingGeometry(0.001, 0.54, 20, 6)
  geo.rotateX(-PI / 2)
  const pos = geo.getAttribute('position')
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i))
    colors.push(0.002, 0.003, 0.003, 0.94 * max(0, 1 - r / 0.54) ** 1.28)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const disk = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  )
  disk.position.y = 0.008
  disk.scale.z = 1.13
  return disk
}

export function createUsher() {
  const { g, hip, spine, skull, head, arms, lower, punch } = build()
  const { mat, response, arrest, bite } = finish()
  const root = new T.Group()
  const body = g.bind(mat)
  const geo = body.geometry
  template ??= skinTemplate(geo)
  const full = geo.drawRange.count
  const shadow = floorShadow()
  root.add(body, shadow)
  let far = false,
    disposed = false
  function detail(distance, pixels) {
    const next = distance > max(2.04, pixels * 0.00368) + (far ? -0.16 : 0.16)
    if (next === far) return
    far = next
    geo.setDrawRange(far ? full : 0, far ? geo.index.count - full : full)
  }
  let phase = 0,
    moving = 0,
    held,
    lastTime,
    escaped = -Infinity
  function update(
    dt,
    {
      time = 0,
      speed = 0,
      attack = 0,
      hit = 0,
      dying = 0,
      fear = 0,
      snap = 0,
      gazeX = 0,
      gazeY = 0,
      rise = 0,
      brace = 0,
      frozen = 0,
      enraged = 0,
      stunned = 0,
    } = {},
  ) {
    const fall = smoothstep(dying, 0.012, 0.83)
    const alive = 1 - fall
    const stop = frozen > 0 && !dying && !stunned && !enraged
    if (!enraged) escaped = -Infinity
    else if (held) escaped = time
    // Keep the exact stride and breathing phase from the intercepted frame.
    // Only the jaw, ticket stubs, finger tips and tendons fight the beam.
    if (stop) held ??= { time: lastTime ?? time, gazeX, gazeY }
    else {
      held = null
      if (dt > 0) {
        lastTime = time
        moving = lerp(moving, min(1, speed / 1.36), 1 - exp(-dt * 13))
        phase += dt * min(15.4, (speed * 4.92) / max(0.62, moving))
      }
    }
    const t = held?.time ?? time
    const inhale = sin(t * 2.32)
    const current = sin(time * 39.7) + 0.33 * sin(time * 17.55)
    // On breakout the pursuer has a short wind-up before its first
    // running step. Pull the shoulders back and snap the ticket ends out.
    const gap = time - escaped
    const recoil =
      smoothstep(gap, 0, 0.113) * (1 - smoothstep(gap, 0.179, 0.519)) * enraged * (1 - fear) * (1 - hit)
    const tremor = stop
      ? 0.028 + 1.02 * smoothstep(frozen, 0.41, 0.99) ** 2
      : 0.048 + 0.64 * max(0, sin(time * 2.49)) ** 19 + 0.53 * recoil
    const spasm = current * tremor * alive
    const flinch = hit * alive
    const rush = enraged * alive
    const prep = smoothstep(attack, 0, 0.155) * (1 - smoothstep(attack, 0.19, 0.395))
    const lunge = max(fear, smoothstep(attack, 0.174, 0.476) * (1 - smoothstep(attack, 0.607, 0.947)))
    const limp = stunned * alive * (1 - flinch)
    const watch = max(lunge, rush, limp)
    arrest.value = max(smoothstep(frozen, 0.53, 0.98), enraged * (1 - smoothstep(gap, 0, 0.338)))
    bite.value = max(fear, 0.33 * rush + 0.18 * recoil, 0.18 * lunge)
    const walk = moving * alive * (1 - 0.93 * lunge)
    const advance = cos(phase) * walk
    const open = clamp(
      0.039 +
        0.041 * inhale +
        0.041 * spasm +
        0.21 * frozen ** 3 +
        0.47 * rush +
        0.46 * recoil +
        1.02 * lunge -
        0.11 * prep +
        0.27 * flinch +
        0.094 * limp,
      0,
      1,
    )
    mat.emissive.setRGB(0.068 * flinch, 0.009 * flinch, 0.004 * flinch)
    head({ time: t, open, spasm, snap, freeze: frozen, recoil })
    punch(t, phase, walk, lunge, spasm, open)
    const base =
      1.046 -
      (0.032 + 0.029 * cos(2 * phase)) * walk -
      0.27 * rise -
      0.094 * brace -
      0.08 * lunge -
      0.04 * rush -
      0.147 * limp
    hip.rotation.x = 1.58 * fall
    hip.position.set(
      0.033 * sin(phase) * walk + 0.013 * inhale,
      lerp(base, 0.14, fall),
      0.015 * advance - 0.091 * lunge,
    )
    shadow.scale.set(1 + 0.28 * fall, 1, 1.13 + 0.31 * walk + 1.16 * fall)
    spine.rotation.set(
      lerp(
        -0.101 -
          0.028 * inhale -
          0.071 * walk -
          0.26 * lunge +
          0.171 * prep -
          0.27 * rush +
          0.43 * recoil +
          0.44 * flinch -
          0.74 * rise -
          0.4 * brace -
          0.31 * limp,
        0,
        fall,
      ),
      0.152 * advance - 0.087 + 0.176 * lunge - 0.22 * prep,
      lerp(-0.076 + 0.054 * sin(phase + 0.26) * walk + 0.013 * spasm - 0.036 * inhale, 0.041, fall),
    )
    const dart = smoothstep(sin(t * 0.97 + 0.69), 0.62, 0.736)
    const glance = 0.12 * sin(t * 1.66) + 0.33 * dart - 0.034 * spasm
    const cock = 0.414 + 0.081 * sin(t * 2.53) - 0.77 * dart + 0.29 * prep
    skull.position.set(
      0.009 * inhale + 0.011 * spasm,
      0.457 + 0.019 * inhale + 0.021 * lunge,
      -0.062 - 0.046 * watch + 0.022 * flinch,
    )
    skull.rotation.set(
      lerp(
        -spine.rotation.x +
          (held?.gazeY ?? gazeY) -
          0.058 +
          0.034 * inhale +
          0.052 * spasm +
          0.47 * flinch -
          0.81 * limp +
          0.48 * recoil,
        0.13,
        fall,
      ),
      lerp(
        -spine.rotation.y - 0.88 * (held?.gazeX ?? gazeX) + glance * (1 - watch) - 0.31 * flinch,
        0.25,
        fall,
      ),
      lerp(
        lerp(cock, -0.168 + 0.07 * sin(19 * t), watch) -
          0.28 * flinch +
          0.24 * limp +
          0.19 * spasm +
          0.5 * snap -
          0.32 * recoil,
        -0.26,
        fall,
      ),
      'YXZ',
    )
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        { arm, fore, hand, flex } = arms[i]
      flex({ time: t, attack, dying, hit, fear, speed })
      lower[i].amount = walk
      step(s, lower[i], base, phase + i * PI, false, fall, 0)
      // The bare hand stays out for a ticket. The other arm follows the
      // walk, well behind the elbow, with an inward twist at the wrist.
      const ask = i ? 0 : 1 - watch
      const swing = (i ? -1 : 1) * advance
      const pump = 0.22 + 0.51 * rush
      arm.rotation.set(
        lerp(
          0.061 -
            0.11 * ask +
            pump * swing +
            0.045 * sin(t * 1.69 + s) +
            1.66 * lunge -
            0.25 * prep +
            0.21 * flinch +
            0.4 * limp -
            s * 0.37 * recoil,
          -0.25,
          fall,
        ),
        s * (0.09 + 0.08 * ask - 0.14 * lunge + 0.33 * recoil),
        s *
          lerp(
            0.176 +
              0.082 * ask +
              0.031 * inhale +
              0.012 * spasm +
              0.31 * prep +
              0.16 * lunge +
              (0.74 - s * 0.23) * recoil,
            0.85 + 0.14 * s,
            fall,
          ),
      )
      fore.rotation.set(
        lerp(
          0.12 +
            ask * (1.3 + 0.17 * sin(t * 1.65)) +
            0.46 * rush +
            (0.84 + s * 0.51) * recoil +
            0.083 * walk +
            0.16 * lunge +
            0.051 * spasm,
          0.31,
          fall,
        ),
        0.12 * ask - 0.09 * s,
        -s * (0.081 + 0.065 * ask),
      )
      hand.rotation.set(
        0.12 + 0.11 * ask + 0.063 * sin(3.2 * t + s) + 0.08 * spasm - 0.58 * s * recoil,
        -0.36 * s + 1.03 * ask + 0.13 * sin(2.6 * t + s),
        s * (-0.22 + 0.33 * limp + 0.13 * sin(t * 1.55 + s) + 0.13 * spasm),
      )
      // A sequential beckoning curl travels from index to little finger.
      for (let j = 0; j < 4; j++) {
        const finger = hand.children[j]
        const curl = ask * max(0, sin(t * 3.34 - 0.46 * j)) ** 4
        finger.rotation.z -= s * (0.32 * curl + 0.067 * spasm)
        finger.children[0].rotation.z -= s * (0.48 * curl + 0.105 * spasm)
      }
    }
    grasp(skull, arms, time, fear, snap, false)
  }
  update(0)
  function dispose() {
    if (disposed) return
    disposed = true
    root.removeFromParent()
    body.skeleton.dispose()
    for (const mesh of [body, shadow]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  return { root, body, skull, shadow, response, detail, update, dispose }
}
