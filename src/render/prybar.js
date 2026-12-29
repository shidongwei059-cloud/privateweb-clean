import * as T from 'three'
import { pryDuration } from '../game/equipment.js'
import { forearm, prybarModel, wrist } from './prybar-model.js'
import { prybarMaterial } from './prybar-material.js'

const { sin, PI } = Math
const ease = (x) => T.MathUtils.smoothstep(x, 0, 1)
const pulse = (t, start, peak, end) =>
  ease((t - start) / (peak - start)) * (1 - ease((t - peak) / (end - peak)))
const age = (t, start) => (start >= 0 && t >= start ? t - start : Infinity)

export function prybar() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(58, 1, 2, 220)
  const material = prybarMaterial()
  const mesh = new T.Mesh(prybarModel(), material)
  const u = material.uniforms
  scene.add(mesh)
  const q = new T.Quaternion(),
    rotation = new T.Matrix4(),
    v = new T.Vector3()
  const elbow = new T.Vector3()
  const contact = new T.Vector3()
  let lastYaw = 0,
    lastPitch = 0,
    lagX = 0,
    lagY = 0,
    lastFrame = -Infinity

  function draw(renderer, state, p, settings = {}, motion = {}) {
    if (!state || !p || p.hidden || p.down || p.offline) return
    const time = state.time
    const prying = age(time, p.lastPry),
      bar = p.weapon === 'bar'
    if (!bar && prying >= pryDuration) return
    const swing = p.lastSwing < p.lastSwap ? Infinity : age(time, p.lastSwing)
    const swap = age(time, p.lastSwap)
    const reduced = settings.motion === false
    const scale = reduced ? 0.35 : 1
    const { sway = 0, bob = 0, flash = 0, haunt = 0, dt = 0.016 } = motion
    const { width, height } = renderer.domElement
    const aspect = width / height
    // Adaptive resolution changes the backing buffer during play. Use
    // the viewport width to keep the hand from jumping when this happens.
    const compact = aspect > 1 && ((globalThis.innerWidth ?? width) < 930 || aspect > 2.03)
    const zoom = Math.min(1, aspect / 1.38) * (compact ? 0.91 : 1)
    camera.aspect = aspect
    camera.zoom = zoom
    camera.updateProjectionMatrix()
    const d = 54
    const H = (2 * d * Math.tan((camera.fov * PI) / 360)) / zoom
    const W = H * aspect
    const walk = reduced ? 0 : sway
    const lift = reduced ? 0 : bob + 0.28 * sin(time * 1.72)
    const side = compact ? 0.25 : 0.195
    // A brief inertial lag when turning. Reset across cuts and menu pauses.
    const yaw = p.yaw ?? 0,
      pitch = p.pitch ?? 0
    const drag = Math.exp(-dt * 14)
    if (!reduced && time >= lastFrame && time - lastFrame < 0.12 && dt < 0.2) {
      lagX = T.MathUtils.clamp(lagX * drag + sin(yaw - lastYaw), -0.12, 0.12)
      lagY = T.MathUtils.clamp(lagY * drag + pitch - lastPitch, -0.12, 0.12)
    } else lagX = lagY = 0
    lastYaw = yaw
    lastPitch = pitch
    lastFrame = time
    mesh.position.set((side - 0.5) * W - walk * 0.86 + lagX * 7, -0.323 * H - lift * 0.51 - lagY * 5, -d)
    mesh.rotation.set(
      -0.36 + 0.027 * lift - 0.42 * lagY,
      0.035 * walk,
      -0.102 - 0.036 * walk - 0.51 * lagX,
      'ZXY',
    )
    const pull = pulse(swing, 0, 0.056, 0.115) * scale
    const strike = pulse(swing, 0.049, 0.158, 0.695) * scale
    const follow = pulse(swing, 0.101, 0.237, 0.57) * scale
    const use = ease(prying / 0.233) * (1 - ease((prying - 0.59) / 0.258)) * scale
    const lever = pulse(prying, 0.242, 0.525, 0.795) * scale
    const lower = !bar
      ? 1 - ease(prying / 0.127) + ease((prying - 0.687) / (pryDuration - 0.687))
      : (1 - ease(swap / 0.282)) * ease(Math.min(swing, prying) / 0.121)
    if (use > 0) {
      mesh.rotation.set(
        -0.36 - 0.29 * use + 0.48 * lever,
        -0.28 * use - 0.36 * lever,
        -0.102 - 0.61 * use - 0.21 * lever,
        'ZXY',
      )
      // Pin the claw to the board as the handle is levered back.
      contact.copy(mesh.geometry.userData.claw).applyQuaternion(mesh.quaternion)
      v.set(0.65, -0.35, -91).sub(contact)
      mesh.position.lerp(v, use)
    } else {
      mesh.rotation.x += 0.38 * pull - 0.37 * strike - 0.23 * follow
      mesh.rotation.y += 0.26 * pull - 0.36 * strike - 0.51 * follow
      mesh.rotation.z += 0.25 * pull - 0.79 * strike - 0.265 * follow
      mesh.position.lerp(v.set(-19, -12.1, -73), strike)
      mesh.position.x += W * (-0.115 * pull + 0.173 * follow)
      mesh.position.y += H * (0.024 * pull - 0.15 * follow)
      mesh.position.z += 5 * pull + 11 * follow
    }
    if (lower > 0) {
      mesh.position.y -= H * lower * (reduced ? 0.18 : 0.54)
      mesh.rotation.z += 0.32 * lower * scale
      mesh.rotation.x -= 0.73 * lower * scale
    }
    // Aim the sleeve toward the player's left elbow, keeping the grip
    // rigid while bending the incompressible cuff at the wrist.
    elbow.set(-0.446 * W, -(0.63 - 0.12 * strike) * H, -21)
    v.copy(elbow).sub(mesh.position).applyQuaternion(q.copy(mesh.quaternion).invert()).sub(wrist).normalize()
    q.setFromUnitVectors(forearm, v)
    u.elbow.value.setFromMatrix4(rotation.makeRotationFromQuaternion(q))
    const torch = p.torch === false ? 0 : 1
    u.light.value.set((0.46 + 0.54 * torch) * Math.sqrt(settings.brightness ?? 1), torch, flash)
    u.opacity.value = (1 - 0.91 * haunt) * (1 - (reduced ? 0.98 : 0.3) * lower)
    const old = renderer.autoClear
    renderer.autoClear = false
    try {
      renderer.clearDepth()
      renderer.render(scene, camera)
    } finally {
      renderer.autoClear = old
    }
    return true
  }
  return { draw }
}
