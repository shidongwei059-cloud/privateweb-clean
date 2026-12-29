import * as T from 'three'
import { pryDuration } from '../game/equipment.js'
import { forearm, wrist } from './prybar-model.js'
import { flareModel, hinge, hammer, breech } from './flare-model.js'
import { flareMaterial } from './flare-material.js'
import { flareSmoke } from './flare-smoke.js'

const { sin, exp, PI, min, max } = Math
const { smoothstep, clamp } = T.MathUtils
const pulse = (t, start, peak, end) => smoothstep(t, start, peak) * (1 - smoothstep(t, peak, end))
const age = (t, start) => (start >= 0 && t >= start ? t - start : Infinity)
function pivot(m, o, angle) {
  m.makeRotationX(angle)
  const a = m.elements
  a[13] = o.y * (1 - a[5]) - o.z * a[9]
  a[14] = o.z * (1 - a[10]) - o.y * a[6]
  return m
}

export function flareHand() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(47, 1, 2, 200)
  const material = flareMaterial(),
    u = material.uniforms
  const geometry = flareModel()
  const arm = new T.Mesh(geometry, material)
  scene.add(arm)
  const v = new T.Vector3(),
    q = new T.Quaternion(),
    rotation = new T.Matrix4()
  const finger = new T.Vector3(0, 4.05, -4.07)
  const rest = new T.Object3D(),
    released = new T.Object3D()
  const smoke = flareSmoke(scene, arm, rest, released)
  // A shared wrist pose also provides deterministic launch points for
  // the muzzle smoke, sparks and spent case when frames are skipped.
  function pose(target, reload, recoil) {
    const { x, y, z } = rest.position,
      r = rest.rotation
    target.position.set(
      x + 6.81 * reload - 1.41 * recoil,
      y + 5.19 * reload + 0.89 * recoil,
      z + 4.3 * reload + 3.6 * recoil,
    )
    target.rotation.set(
      r.x + 0.36 * recoil + 0.032 * reload,
      r.y + 0.071 * recoil - 0.51 * reload,
      r.z + 0.093 * recoil - 0.41 * reload,
      'YXZ',
    )
  }
  // A shifted frustum keeps the left-hand perspective on a portrait
  // crop, without forcing the weapon to pitch or stretch at the edges.
  const d = 72
  const h = 2 * d * Math.tan((camera.fov * PI) / 360),
    w = (h * 16) / 9
  const baseX = -0.323 * w,
    baseY = -0.383 * h
  let lastTime = -Infinity,
    yaw = 0,
    pitch = 0,
    lagX = 0,
    lagY = 0
  function draw(renderer, state, p, settings = {}, motion = {}) {
    if (
      !state ||
      !p ||
      p.hidden ||
      p.down ||
      p.offline ||
      p.weapon !== 'gun' ||
      p.pryTarget ||
      p.room === 'refuge'
    )
      return
    const t = state.time
    const pry = age(t, p.lastPry)
    if (pry < pryDuration) return
    const { dt = 0.016, sway = 0, bob = 0, flash = 0, haunt = 0, isTouch = false } = motion
    const reduced = settings.motion === false
    const quiet = reduced || settings.flashes === false
    // Follow game time, including the shorter challenge cycles. Swapping
    // cancels the animation only. The simulation still owns the cooldown.
    const attack = p.lastFire < p.lastSwap || p.lastFire < p.lastPry ? Infinity : age(t, p.lastFire)
    const cooldown = p.nextShot > p.lastFire ? p.nextShot - p.lastFire : 1.58
    const progress = attack / cooldown
    const raise = min(age(t, p.lastSwap), pry - pryDuration)
    const lower = attack === Infinity ? 1 - smoothstep(raise, 0, 0.256) : 0
    const reload = smoothstep(progress, 0.116, 0.336) * (1 - smoothstep(progress, 0.718, 0.983))
    const dip = smoothstep(progress, 0.43, 0.574) * (1 - smoothstep(progress, 0.699, 0.819))
    const recoil = pulse(attack, 0, 0.063, 0.264)
    const recover = pulse(progress, 0.78, 0.852, 0.997)
    const open = reduced ? 0 : smoothstep(progress, 0.203, 0.337) * (1 - smoothstep(progress, 0.733, 0.828))
    const cocked = p.ammo !== 0 ? smoothstep(progress, 0.668, 0.812) : 0
    pivot(u.barrel.value, hinge, -open * 1.05)
    pivot(u.hammer.value, hammer, -0.41 + 0.49 * cocked)
    pivot(u.trigger.value, finger, -0.235 * (1 - smoothstep(attack, 0.136, 0.292)))
    const { width, height } = renderer.domElement
    const aspect = width / height
    const portrait = 1 - smoothstep(aspect, 0.8, 1.28),
      compact = isTouch ? 1 : smoothstep(aspect, 1.96, 2.2)
    const side = (0.177 + 0.021 * compact) * (1 - portrait) + 0.243 * portrait
    const low = (0.383 - 0.065 * compact) * (1 - portrait) + (0.5 - 0.29 * aspect) * portrait
    const H = h / min(1, aspect / (1.55 - 0.53 * portrait)),
      W = H * aspect
    camera.setViewOffset(w, h, w / 2 + baseX - W * side, h / 2 - baseY - H * (0.5 + low), W, H)
    const walk = reduced ? 0 : sway
    const lift = reduced ? 0 : bob + 0.28 * sin(t * 1.72)
    const nextYaw = p.yaw ?? 0,
      nextPitch = p.pitch ?? 0
    const drag = exp(-dt * 15)
    if (!reduced && dt < 0.2 && t >= lastTime && t - lastTime < 0.12) {
      lagX = clamp(lagX * drag + sin(nextYaw - yaw), -0.12, 0.12)
      lagY = clamp(lagY * drag + nextPitch - pitch, -0.12, 0.12)
    } else lagX = lagY = 0
    lastTime = t
    yaw = nextYaw
    pitch = nextPitch
    rest.position.set(baseX - walk * 0.78 + lagX * 8, baseY - lift * 0.56 - lagY * 5, -d)
    rest.rotation.set(
      0.009 + 0.023 * lift - 0.46 * lagY,
      -0.143 + 0.032 * walk,
      0.014 - 0.033 * walk - 0.57 * lagX,
      'YXZ',
    )
    const travel = H * (0.5 - low) + 21.4
    if (!reduced) {
      pose(arm, reload, recoil)
      arm.position.x += 1.6 * recover
      arm.position.y -= travel * (dip + lower) + 0.82 * recover
      arm.position.z += 1.17 * dip
      arm.rotation.x -= 0.2 * dip + 0.091 * recover + 0.54 * lower
      arm.rotation.y += -0.12 * dip + 0.107 * lower
      arm.rotation.z += 0.21 * recover + 0.37 * lower
      if (progress < 0.3) pose(released, 0, 1)
    } else {
      pose(arm, 0, 0)
      arm.rotation.x += 0.042 * recoil - 0.053 * reload
    }
    const shell = u.shell.value
    shell.copy(u.barrel.value)
    const flight = attack - 0.35 * cooldown
    const spent = progress < 0.72
    // Evaluate the launch pose even on a skipped frame. Work in view
    // space until the spent case is gone, so lowering the hand or
    // snapping the barrel shut cannot pull it along with the chamber.
    if (open > 0 && flight > 0 && spent) {
      pose(released, 1, 0)
      released.updateMatrix()
      arm.updateMatrix()
      shell.premultiply(released.matrix)
      const roll = max(0, flight - 0.034)
      const a = shell.elements
      const speed = (flight * 88) / max(0.3, a[9])
      a[12] += a[8] * speed - roll * 68
      a[13] += a[9] * speed - 490 * flight * flight
      a[14] += a[10] * speed
      v.set(0, breech.y, breech.z - 2.1).applyMatrix4(shell)
      shell.premultiply(pivot(rotation, v, -roll * 16))
      shell.premultiply(rotation.copy(arm.matrix).invert())
    }
    const visible = open > 0 && (spent || p.ammo !== 0)
    const simple = motion.lo || height < 450
    const range = simple ? geometry.userData.simple : geometry.userData.detailed
    geometry.setDrawRange(range.start, visible ? range.total : range.arm)
    // Anchor the sleeve to the left elbow as the wrist cants over.
    v.set(-0.456 * W, -0.674 * H, -21)
    v.sub(arm.position).applyQuaternion(q.copy(arm.quaternion).invert()).sub(wrist).normalize()
    q.setFromUnitVectors(forearm, v)
    u.elbow.value.setFromMatrix4(rotation.makeRotationFromQuaternion(q))
    const torch = p.torch === false ? 0 : 1
    const heat = quiet ? 0 : exp(-attack * 13)
    u.light.value.set(
      (0.45 + 0.55 * torch) * Math.sqrt(settings.brightness ?? 1),
      torch,
      quiet ? min(0.09, flash) : flash,
      heat,
    )
    u.opacity.value = (1 - 0.91 * haunt) * (1 - (reduced ? 0.98 : 0.12) * lower)
    smoke(attack, flight, progress, quiet, reduced, simple, ((p.lastFire ?? 0) * 0.618) % 1)
    const old = renderer.autoClear
    renderer.autoClear = false
    try {
      renderer.clearDepth()
      renderer.render(scene, camera)
      return true
    } finally {
      renderer.autoClear = old
    }
  }
  return { draw }
}
