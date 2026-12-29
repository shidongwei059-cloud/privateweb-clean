import * as T from 'three'
import { figure, rememberSkin, skinId } from './actors/model.js'
import { step } from './actors/wardrobe.js'
import { skinTemplate, PI, sin, cos, exp, pow, min, max, lerp, smoothstep, clamp, sides } from './actors/rig.js'
import { appearance } from './actors/material.js'
import { grasp } from './actors/grasp.js'

const restNeck = new T.Quaternion()

function shadowDisk() {
  const geometry = new T.RingGeometry(0.001, 0.53, 20, 4)
  geometry.rotateX(-PI / 2)
  const pos = geometry.getAttribute('position')
  const colors = []
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getZ(i))
    colors.push(0.002, 0.003, 0.003, 0.97 * max(0, 1 - r / 0.53) ** 1.13)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  )
  mesh.position.y = 0.008
  mesh.scale.z = 1.18
  return mesh
}

export function createActor(type, variant = 0, security = false) {
  const dead = type === 'drowned',
    bride = type === 'bride',
    ally = type === 'ally'
  variant = variant & 3
  const { g, hip, spine, skull, neck, arms, lower, gown, facePose, beltPose, pose, seat } = figure(
    type,
    variant,
  )
  const { mat, response } = appearance(type, security)
  const root = new T.Group()
  const body = g.bind(mat)
  const geo = body.geometry
  if (!g.template) rememberSkin(skinId(type, variant), skinTemplate(geo))
  const full = geo.drawRange.count
  let far = false
  function detail(distance, pixels) {
    const threshold = Math.max(1.94, pixels * 0.00368)
    const next = distance > threshold + (far ? -0.16 : 0.16)
    if (next === far) return
    far = next
    geo.setDrawRange(far ? full : 0, far ? geo.index.count - full : full)
  }
  const shadow = shadowDisk()
  root.add(body, shadow)

  let lens
  if (ally) {
    const reflector = new T.RingGeometry(0.0001, 0.085, 20, 8)
    const pos = reflector.getAttribute('position'),
      colors = []
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getY(i))
      const intensity = r < 0.033 ? 1 : 0.18 * (1 - smoothstep(r, 0.033, 0.084))
      colors.push(1, 0.862, 0.647, intensity)
    }
    reflector.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
    lens = new T.Mesh(
      reflector,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    lens.position.set(-0.042, -0.216, 0)
    lens.rotation.x = PI / 2
    arms[1].hand.add(lens)
  }

  let phase = variant * 1.7,
    moving = 0,
    low = 0,
    disposed = false
  function update(
    dt,
    {
      time = 0,
      speed = 0,
      attack = 0,
      hit = 0,
      dying = 0,
      down = false,
      torch = false,
      pitch = 0,
      fear = 0,
      gazeX = 0,
      gazeY = 0,
      veil = 0,
      rise = 0,
      snap = 0,
      brace = 0,
      backwards = 0,
      vault = 0,
    } = {},
  ) {
    for (const limb of arms) limb.flex?.({ time, attack, hit, dying, fear, down, speed })
    const t = time + variant * 1.113
    const kick = clamp(hit, 0, 1)
    mat.emissive.setRGB(kick * 0.068, kick * 0.007, kick * 0.003)
    const recoil = kick * (1 - dying)
    const reach = sin(PI * pow(clamp(attack, 0, 1), 1.1)) ** 2
    const prep = sin(PI * min(1, attack * 3.4))
    const breathe = sin(2.7 * t)
    if (pose) {
      pose({ time, attack, fear, snap, gazeX, gazeY })
      grasp(skull, arms, time, fear, snap, false, 0, true)
      return
    }
    if (bride) {
      const reveal = max(fear, veil, smoothstep(attack, 0.015, 0.39))
      skull.position.set(0.009 * sin(t * 2.4), 0.424 + 0.019 * reveal, -0.058 - 0.084 * reveal)
      skull.scale.set(1.06, 1.02, 1.015)
      body.morphTargetInfluences[0] = reveal
      const scream = smoothstep(reveal, 0.39, 0.97)
      gown.face(t, max(reach, 0.95 * scream), max(fear, 0.68 * reach))
      const twitch = sin(31 * t) * pow(max(0, sin(2.9 * t)), 13)
      hip.position.set(0.032 * sin(1.51 * t), 1.029 + 0.037 * sin(t * 2) - 0.041 * reach, -0.139 * reach)
      spine.rotation.set(-0.025 - 0.19 * reach + 0.08 * recoil, 0.11 * sin(t * 1.6), 0.048 * sin(t * 0.89))
      skull.rotation.set(
        -0.067 - 0.082 * sin(t * 1.42) + 0.23 * reach,
        0.21 * sin(t * 0.83) + 0.11 * twitch,
        -0.19 + 0.11 * sin(1.49 * t) + 0.27 * twitch - 0.37 * reach,
      )
      gown.veil.rotation.set(
        -0.065 - 0.057 * cos(1.7 * t) - 0.21 * reach,
        0.09 * sin(t * 2),
        0.12 * sin(t * 1.4),
      )
      gown.train.rotation.set(
        -0.078 - 0.08 * speed + 0.08 * sin(t * 2),
        0.095 * sin(t * 1.1),
        -0.084 * sin(1.51 * t),
      )
      gown.tresses.rotation.set(
        -0.038 - 0.15 * reach,
        0.056 * sin(t),
        0.23 - 0.12 * sin(1.47 * t) + 0.31 * reach,
      )
      spine.rotation.x -= 0.62 * rise
      skull.rotation.y = lerp(skull.rotation.y, -gazeX * 0.66 + 0.046 * twitch - spine.rotation.y, scream)
      skull.rotation.x = lerp(skull.rotation.x, gazeY * 0.87 + 0.038 * twitch - spine.rotation.x, scream)
      skull.rotation.z += 0.092 * scream + 0.54 * snap
      gown.veil.rotation.x *= 1 - reveal * 0.9
      gown.veil.rotation.z *= 1 - reveal * 0.69
      gown.tresses.rotation.z *= 1 - reveal * 0.79
      shadow.scale.set(1.42, 1, 1.58)
      for (let i = 0; i < 2; i++) {
        const s = sides[i],
          { arm, fore, hand } = arms[i]
        const lift = (0.45 + 0.37 * sin(t * 1.27 + s)) * (s === 1 ? 1 : 0.5)
        arm.rotation.set(
          0.08 + lift * 0.4 + reach * 1.36 - 0.29 * prep,
          0.22 * s,
          s * (0.21 + lift * 0.24 + 0.32 * prep + 0.07 * reach),
        )
        fore.rotation.set(
          0.19 + lift * 0.75 + reach * (0.14 - lift * 0.55),
          -s * 0.32,
          -s * (0.12 + 0.17 * lift),
        )
        hand.rotation.set(
          0.22 + 0.31 * sin(2 * t + s) + 0.43 * reach + 0.41 * twitch,
          -s * 0.75 + sin(t * 1.8 + s) * 0.33,
          s * (0.42 - 0.69 * reach),
        )
      }
      grasp(skull, arms, time, fear, snap, true)
      return
    }
    if (dt > 0) {
      moving = lerp(moving, min(1, speed / 1.25), 1 - exp(-dt * 10))
      low = lerp(low, ally && down ? 1 : 0, 1 - exp(-dt * 8))
      phase += dt * min(13, speed * (dead ? 6.2 : 4.83))
    }
    facePose?.({ dt, time, speed, attack, hit, dying, down, fear, gazeX, gazeY })
    const fall = smoothstep(dying, 0.01, 0.82)
    hip.rotation.x = 1.58 * fall
    const alive = 1 - max(fall, low)
    const walk = moving * alive
    beltPose?.(phase, walk, fall, reach)
    const limp = dead ? sin(phase + 0.34) : 0
    const h =
      0.903 -
      (dead ? 0.034 + rise * 0.252 + brace * 0.123 : 0) -
      (0.031 + 0.029 * cos(phase * 2)) * walk +
      0.014 * limp * walk
    hip.position.set(
      0.046 * sin(phase) * walk + 0.019 * breathe * (dead ? alive : 0.2),
      lerp(lerp(h, 0.42, low), 0.134, fall),
      0.016 * limp - 0.117 * reach + 0.042 * fall,
    )
    shadow.scale.set(1 + fall * 0.31, 1, 1.18 + fall * 1.08)
    if (dead) {
      const jerk = sin(t * 18) * pow(max(0, sin(t * 2.25)), 6)
      spine.rotation.set(
        lerp(
          -0.311 - 0.061 * breathe - 0.14 * limp * walk - 0.25 * reach + 0.22 * prep + 0.44 * recoil,
          0.005,
          fall,
        ),
        0.19 * cos(phase) * walk + 0.26 * reach - 0.15 * prep,
        lerp(0.128 + 0.051 * sin(t * 1.34) + 0.067 * limp * walk, -0.078, fall),
      )
      skull.rotation.set(
        lerp(0.104 + 0.091 * sin(t * 3.1) + 0.18 * jerk + 0.42 * recoil + 0.42 * reach, 0.25, fall),
        lerp(-0.14 + 0.16 * sin(t * 1.47) + 0.25 * jerk, 0.52, fall),
        lerp(-0.42 + 0.09 * sin(t * 1.81) + 0.21 * jerk + 0.54 * reach - 0.15 * recoil, -0.22, fall),
        'XYZ',
      )
      // Push off from behind the tea table. The torso crosses first,
      // with the legs trailing over its edge and the face fixed on prey.
      spine.rotation.x -= 0.83 * rise + 0.44 * brace + 0.96 * vault * (1 - 0.84 * fear)
      const lock = Math.max(fear, reach * 0.83, vault) * (1 - fall)
      skull.rotation.x = lerp(
        skull.rotation.x - 0.27 * rise,
        -spine.rotation.x + gazeY * 0.84 + 0.035 * jerk,
        lock,
      )
      skull.rotation.y = lerp(skull.rotation.y, -gazeX * 0.66 - spine.rotation.y + 0.068 * jerk, lock)
      skull.rotation.z = lerp(
        skull.rotation.z,
        -0.24 + 0.115 * jerk + 0.065 * sin(time * 26) + 0.43 * snap,
        lock,
      )
      skull.rotation.x += 0.74 * brace
      skull.rotation.z += 0.65 * brace
      skull.position.set(0, 0.393 + 0.047 * backwards, -0.032 + 0.065 * backwards)
      if (backwards) {
        spine.rotation.x = lerp(spine.rotation.x, -0.075, backwards)
        spine.rotation.y = -0.38 * backwards
        skull.rotation.set(
          lerp(skull.rotation.x, -0.067 + 0.036 * jerk, backwards),
          lerp(skull.rotation.y, -2.657, backwards),
          lerp(skull.rotation.z, 0.59, backwards),
          'YXZ',
        )
      }
      // Split extreme axial rotation across the cervical joints. Linear
      // blending a complete half-turn into the collar would pinch it shut.
      neck.position.copy(skull.position)
      neck.quaternion.copy(skull.quaternion)
      if (backwards) {
        neck.position.set(0.021 * backwards, 0.393 + 0.025 * backwards, -0.032 + 0.026 * backwards)
        neck.quaternion.slerp(restNeck, 0.5 * backwards)
      }
    } else {
      spine.rotation.set(
        lerp(-0.078 - 0.011 * breathe - 0.056 * walk + 0.22 * recoil + 0.27 * pitch, -0.52, low),
        0.126 * cos(phase) * walk,
        0.025 * sin(phase) * walk + 0.11 * low,
      )
      skull.rotation.set(
        0.048 - 0.41 * low + 0.03 * sin(2.44 * t) + pitch * 0.68,
        -0.066 * cos(phase) * walk,
        0.14 * low - 0.13 * recoil,
      )
      lens.visible = torch && !down
    }
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        { arm, fore, hand } = arms[i]
      lower[i].amount = walk
      step(s, lower[i], h, phase + i * PI, dead && i === 0, fall, low)
      const swing = cos(phase + i * PI) * walk
      if (dead) {
        arm.rotation.set(
          lerp(
            0.236 +
              0.31 * swing +
              0.16 * sin(2 * t + s) +
              reach * (1.54 + 0.12 * s) -
              0.28 * prep -
              0.18 * recoil,
            -0.27,
            fall,
          ),
          s * (0.22 - 0.31 * reach) * alive,
          s * lerp(0.196 + 0.05 * sin(3 * t + s) + 0.27 * prep + 0.033 * reach, 0.86 + 0.135 * s, fall),
        )
        fore.rotation.set(
          lerp(0.16 + 0.099 * sin(t * 2.5 + s) + 0.29 * reach, 0.24, fall),
          0.026 * s,
          -s * 0.09,
        )
        hand.rotation.set(
          0.18 + 0.1 * sin(4.1 * t + s) * alive + 0.3 * reach,
          -0.36 * s,
          0.18 * sin(4.8 * t + s) * alive,
        )
        arm.rotation.x += brace * (s * 0.93 + 0.14)
        fore.rotation.x += brace * 0.45
        if (vault) {
          lower[i].leg.rotateX((-1.52 + 0.12 * s) * vault)
          lower[i].shin.rotateX(-0.44 * vault)
        }
      } else {
        const holding = s === 1
        arm.rotation.set(
          lerp(holding ? 0.29 + 0.052 * swing + 0.26 * pitch : 0.38 * swing, 0.44, low),
          0,
          s * ((holding ? 0.22 : 0.166) + low * 0.08),
        )
        fore.rotation.set(
          lerp(holding ? 1.34 + 0.41 * pitch - 0.034 * swing : 0.29 + 0.22 * walk, 0.71, low),
          0,
          holding ? -0.09 : 0.063,
        )
        hand.rotation.set(holding ? 0.04 : 0.059, 0, -s * 0.08)
      }
    }
    if (dead) grasp(skull, arms, time, fear, snap, false, vault)
  }
  update(0)
  function dispose() {
    if (disposed) return
    disposed = true
    root.removeFromParent()
    body.skeleton.dispose()
    for (const mesh of [body, shadow, lens])
      if (mesh) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
  }
  return { root, update, detail, dispose, skull, response, shadow, body, seat }
}
