import * as T from 'three'
import { build } from '../scene.js'
import { materials } from '../materials.js'
import { weather } from '../storm.js'
import { createActor } from '../actors.js'
import { interior } from './interior.js'
import { upcoming, suggestedRoom } from './upcoming.js'
import { mist } from './atmosphere.js'
import { collectibles } from './objects.js'
import { combatEffects } from './effects.js'
import { cameraTape } from './monitor.js'
import { wetSteps } from './haunting.js'
import { rooms, layouts, clamp, dist, wrap } from '../game/world.js'

const lookDir = new T.Vector3()
const point = new T.Vector3()
const smooth = (m) => 1 - Math.exp(-m)
const mix = (a, b, t) => a + (b - a) * t
const profiles = { high: 2.72, low: 0.56, auto: 1.91 }
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0

// Bound another player's beam by room dividers without rendering three shadow maps.
function teamTorch(a, u) {
  const i = u.teamCount.value++
  const origin = u.teamOrigins.value[i],
    beam = u.teamBeams.value[i]
  const pitch = a.pitch - 0.033
  const cp = Math.cos(pitch)
  const dx = -Math.sin(a.yaw) * cp,
    dz = -Math.cos(a.yaw) * cp
  const dy = Math.sin(pitch)
  origin.set(a.x, 1.464, a.z)
  let range = 12
  const ix = 1 / (dx || 1e-8),
    iz = 1 / (dz || 1e-8)
  for (const o of layouts[a.room].solids) {
    if (!o.high) continue
    const l = (o.a - a.x) * ix,
      r = (o.c - a.x) * ix,
      b = (o.b - a.z) * iz,
      t = (o.d - a.z) * iz
    const entry = Math.max(Math.min(l, r), Math.min(b, t), 0)
    if (entry < range && entry <= Math.min(Math.max(l, r), Math.max(b, t))) range = entry + 0.17
  }
  beam.set(dx, dy, dz, range)
}

// Mesh lights affect dynamic actors and pickups. The architecture uses its own
// world-space illumination, including the same animated handheld beam.
function cast() {
  const root = new T.Group()
  const diffuse = new T.AmbientLight(0xbcd5ee, 0.62)
  const rim = new T.DirectionalLight(0xc7edff, 1.71)
  const beam = new T.SpotLight(0xffe1ad, 8, 17, 0.58, 0.74, 1.06)
  const heat = new T.PointLight(0xff6c29, 0, 9, 1.1)
  root.add(diffuse, rim, rim.target, beam, beam.target, heat)
  const actors = new Map()
  function frame(scene, s, me, dt, u, low) {
    if (root.parent !== scene) scene.add(root)
    const pos = u.eye.value
    const warm = me.room === 'wedding' || me.room === 'home'
    diffuse.color.set(warm ? 0xffcbaf : 0xbcd5ee)
    diffuse.intensity = (warm ? 0.66 : 0.52) * u.fadeDark.value
    rim.position.copy(pos).add(point.set(-1, 1.95, -1))
    rim.target.position.copy(pos)
    rim.intensity = 0.4 + u.bulb.value * 1.41
    beam.position.copy(pos)
    beam.target.position.copy(pos).add(u.torchDir.value)
    beam.intensity = 7.4 * u.lightOn.value
    heat.position.copy(pos)
    heat.intensity = u.flareLight.value * 14
    const present = new Set()
    const t = s.time
    function show(a, ally) {
      const key = ally ? 'p' + a.id + '-' + a.variant : a.type + a.id
      if (a.room !== me.room || a.hidden || a.offline || (!ally && a.born > t)) return
      if (!ally && a.dead && t - a.dead > 1.47) return
      present.add(key)
      let actor = actors.get(key)
      if (!actor) {
        actor = createActor(ally ? 'ally' : a.type, a.variant ?? 0)
        root.add(actor.root)
        actors.set(key, actor)
        actor.root.position.set(a.x, 0, a.z)
        actor.root.rotation.y = a.yaw
      }
      const dying = a.dead ? clamp((t - a.dead) / 1.03, 0, 1) : 0
      const hit = ally ? a.lastHit : a.hit
      const speed = smooth(dt * 16)
      const pos = actor.root.position
      if (dist(pos, a) > 1.7) pos.set(a.x, 0, a.z)
      pos.x = mix(pos.x, a.x, speed)
      pos.z = mix(pos.z, a.z, speed)
      pos.y = 0
      if (a.dead) {
        pos.y = a.type === 'bride' ? -2.72 * dying ** 2 : -0.89 * clamp((t - a.dead - 0.9) / 0.7, 0, 1) ** 2
      } else if (!ally) pos.y = -1.84 * (1 - clamp((t - a.born) * 2.1, 0, 1)) ** 3
      actor.root.rotation.y += wrap(a.yaw - actor.root.rotation.y) * speed
      actor.root.visible = !ally || dist(me, a) > 0.45
      actor.update(dt, {
        time: t,
        speed: a.speed,
        attack: a.strike ? clamp((t - a.strike) / 0.64, 0, 1) : 0,
        hit: clamp(1 - (t - hit) * 2.47, 0, 1),
        dying,
        down: !!a.down,
        torch: !!a.torch,
        pitch: a.pitch || 0,
      })
    }
    for (const a of Object.values(s.players)) if (a.id !== me.id) show(a, true)
    for (const e of s.enemies) show(e, false)
    for (const [key, obj] of actors)
      if (!present.has(key)) {
        obj.dispose()
        actors.delete(key)
      }
  }
  function clear() {
    root.removeFromParent()
    for (const actor of actors.values()) actor.dispose()
    actors.clear()
  }
  return { frame, root, clear }
}

export async function stage(canvas, settings, audio) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const camera = new T.PerspectiveCamera(64, 1, 0.038, 104)
  const mirrorCam = new T.PerspectiveCamera()
  const reflection = new T.WebGLRenderTarget(480, 270)
  const mats = await materials(),
    u = mats.uniforms
  const hall = new T.Scene()
  const { figure, floor } = build(hall, mats)
  const storm = weather(hall, u)
  const bodies = cast()
  const fx = combatEffects()
  const drops = collectibles(u.relics.value)
  const surfaces = hall.children.filter((c) => c.material === mats.surface)
  const hallway = {
    scene: hall,
    floor,
    quality(simple) {
      floor.material = simple ? mats.quickFloor : mats.floor
      for (const part of surfaces) part.material = simple ? mats.quick : mats.surface
    },
  }
  const gl = renderer.getContext()
  const ext = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !!ext && /SwiftShader|llvmpipe|software rasterizer/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  const monitor = cameraTape(renderer, u, software)
  const footprints = wetSteps()
  const models = upcoming()
  let ref = hallway,
    roomName = 'hall',
    instance = null
  let lo = false,
    megapixels = 0,
    activeWidth = 0,
    activeHeight = 0
  const qualityOverride = new URLSearchParams(location.search).get('quality')
  let userQuality,
    adaptive = touch ? 1.12 : 1.92,
    slowFrames = 0,
    goodFrames = 0
  let idle = 0,
    prevYaw = -99,
    prevPitch = 0,
    changed = true,
    lastEvent = -1,
    waiting = null
  const priorPos = new T.Vector3()
  let time = 0,
    lightning = 5.1,
    thunder = 0,
    stepPhase = 0,
    gait = 0,
    fovGain = 0,
    accum = 0
  const baseFov = () => (innerWidth / innerHeight < 1 ? 88 : innerWidth / innerHeight > 1.96 ? 59 : 65)
  function resize(simple) {
    lo = simple
    const w = innerWidth,
      h = innerHeight
    activeWidth = w
    activeHeight = h
    const auto = userQuality === 'auto'
    megapixels = auto ? adaptive : profiles[userQuality] || 1.6
    if (software && userQuality !== 'high') megapixels = lo ? 0.17 : 1.34
    const scale = Math.min(1.6, Math.max(1, devicePixelRatio), Math.sqrt((megapixels * 1e6) / (w * h)))
    const x = Math.max(1, Math.round(w * scale)),
      y = Math.max(1, Math.round(h * scale))
    renderer.setSize(x, y, false)
    camera.aspect = w / h
    camera.fov = baseFov() + fovGain
    camera.updateProjectionMatrix()
    if (!simple) reflection.setSize(Math.ceil(x * 0.36), Math.ceil(y * 0.36))
    u.viewport.value = y
    storm.lines.geometry.setDrawRange(0, simple ? 9600 : touch ? 29000 : 45000)
    ref.quality(simple)
  }
  function load(next) {
    if (next === roomName) return
    if (roomName === 'home') monitor.clear()
    if (next === 'hall') ref = hallway
    else {
      if (instance?.id !== next) {
        instance?.mist.dispose()
        instance?.dispose()
        const room = interior(next, rooms[next], u, models.take(next))
        instance = { ...room, id: next, mist: mist(room, next, u) }
      }
      ref = instance
    }
    roomName = next
    ref.quality(lo)
    changed = true
    priorPos.set(0, 100, 0)
  }
  function adapt(playing, dt, busy) {
    const old = userQuality
    userQuality = Object.hasOwn(profiles, qualityOverride) ? qualityOverride : settings.quality
    const moved =
      priorPos.distanceToSquared(camera.position) > 0.000027 ||
      Math.abs(prevYaw - camera.rotation.y) + Math.abs(prevPitch - camera.rotation.x) > 0.00085
    idle = playing && (moved || busy) ? 0 : idle + dt
    priorPos.copy(camera.position)
    prevYaw = camera.rotation.y
    prevPitch = camera.rotation.x
    if (!software && playing && userQuality === 'auto') {
      if (dt > 0.04) slowFrames += dt > 0.25 ? 12 : dt > 0.12 ? 5 : 1
      else if (dt < 0.026) {
        slowFrames = Math.max(0, slowFrames - 1)
        goodFrames++
      }
      if (slowFrames > 26) {
        adaptive = Math.max(0.45, adaptive * 0.72)
        slowFrames = goodFrames = 0
      }
      if (goodFrames > 350) {
        adaptive = Math.min(touch ? 1.57 : 2.53, adaptive * 1.16)
        goodFrames = slowFrames = 0
      }
    }
    const simple =
      userQuality === 'low' || (userQuality === 'auto' && (software ? playing && idle < 0.98 : adaptive < 0.51))
    if (
      activeWidth !== innerWidth ||
      activeHeight !== innerHeight ||
      simple !== lo ||
      old !== userQuality ||
      (userQuality === 'auto' && !software && adaptive !== megapixels)
    )
      resize(simple)
  }
  function illuminate(s, me, dt, playing, menu) {
    const reduced = settings.flashes === false || settings.motion === false
    const t = s?.time ?? 0,
      echo = s?.echo
    const age = echo && echo.room === roomName ? t - echo.start : 999
    const pulse = age < 0.67 && ['surge', 'lights', 'visitor', 'curtain', 'siren'].includes(echo?.key)
    const flicker = pulse ? (age > 0.122 && age < 0.25 ? 0.84 : 0.055) : 1
    if (time > lightning) {
      lightning = time + 11 + Math.random() * 21
      thunder = time + 1.35
      u.flash.value = reduced ? 0.09 : 0.84
    }
    if (thunder && time > thunder) {
      if (roomName === 'hall' && !menu) audio.thunder()
      thunder = 0
    }
    u.flash.value *= Math.exp(-dt * (reduced ? 2 : 5.6))
    const dim = age < 2.46 && ['lights', 'surge', 'siren', 'curtain'].includes(echo?.key)
    u.fadeDark.value = dim && !reduced ? 0.43 : 1
    u.bulb.value = (reduced ? 1 : flicker) * (0.99 + 0.01 * Math.sin(time * 27))
    u.omen.value = age < 1.62 ? 1 : 0
    const visit = echo?.key === 'visitor' && age < 1.3
    u.advance.value =
      visit && !reduced ? Math.min(4.4, Math.max(0, me.z + 15.82)) * T.MathUtils.smoothstep(age, 0.21, 1.07) : 0
    u.wrongDoor.value = echo?.key === 'numbers' && age < 4.5 ? 1 : 0
    const press = roomName === 'ward' && ['curtain', 'ward-omen'].includes(echo?.key)
    u.pressure.value = press && !reduced && age < 2.4 ? Math.sin(Math.PI * Math.sqrt(age / 2.4)) ** 2 : 0
    u.exposure.value = settings.brightness
    u.clock.value = time
    u.eye.value.copy(camera.position)
    const offset = menu ? 0.5 : 0
    lookDir
      .set(0.022 + offset, -0.033, -1)
      .normalize()
      .applyQuaternion(camera.quaternion)
    u.torchDir.value.lerp(lookDir, changed ? 1 : smooth(dt * 20)).normalize()
    u.lightOn.value = menu ? 0.83 : me.torch && !me.hidden && !me.down ? 1 : 0
    u.teamCount.value = 0
    let muzzle = 0
    for (const a of Object.values(s?.players || {})) {
      if (a.room !== roomName || a.offline || a.hidden) continue
      if (a.lastFire >= 0) muzzle = Math.max(muzzle, Math.exp(-Math.max(0, t - a.lastFire) * 12))
      if (a.id !== me.id && a.torch && !a.down) teamTorch(a, u)
    }
    u.flareLight.value = muzzle * (reduced ? 0.33 : 1)
    storm.tubes.opacity = u.bulb.value * 0.56
    figure.visible = menu || !s.flags.evisitor || visit
  }
  function drawMirror() {
    const pos = camera.position
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix)
    mirrorCam.position.set(pos.x, -pos.y, pos.z)
    mirrorCam.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z, 'YXZ')
    mirrorCam.updateMatrixWorld()
    u.mirrorVP.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse)
    ref.floor.visible = false
    storm.lines.visible = false
    u.mirror.value = null
    renderer.setRenderTarget(reflection)
    renderer.render(ref.scene, mirrorCam)
    renderer.setRenderTarget(null)
    storm.lines.visible = true
    ref.floor.visible = true
    u.mirror.value = reflection.texture
  }
  function frame(state, p, dt, options, playing, menu, frozen = false) {
    const next = menu ? 'hall' : p.room
    load(next)
    if (next === 'hall' && (menu || playing)) {
      const id = suggestedRoom(state, p, options)
      models.plan(id === instance?.id ? '' : id)
    }
    if (frozen && !changed && activeWidth === innerWidth && activeHeight === innerHeight) return false
    // Cap render rate in menus and while the game is paused. The simulation
    // and input clocks are independent of this presentation policy.
    accum += dt
    const busy =
      playing &&
      software &&
      (state.enemies.some((m) => m.room === next) ||
        state.time - p.lastFire < 1.32 ||
        (state.team && Object.values(state.players).some((a) => a.room === next && a.speed > 0.01)))
    const resting =
      playing &&
      software &&
      !lo &&
      !busy &&
      p.speed < 0.01 &&
      state.seq === lastEvent &&
      dist(p, camera.position) < 0.005 &&
      Math.abs(prevYaw - p.yaw) + Math.abs(prevPitch - p.pitch) < 0.003
    const limit = !playing
      ? software
        ? menu
          ? 1.15
          : 0.38
        : menu
          ? touch
            ? 22
            : 30
          : 12
      : resting
        ? 1.6
        : 60
    if (
      !changed &&
      accum < 1 / limit - 0.001 &&
      activeWidth === innerWidth &&
      activeHeight === innerHeight &&
      userQuality === (Object.hasOwn(profiles, qualityOverride) ? qualityOverride : settings.quality) &&
      settings.brightness === u.exposure.value
    )
      return false
    // A software WebGL driver can queue seconds of costly work. While its one
    // outstanding frame finishes, keep servicing input, networking and the UI.
    if (waiting) {
      const status = gl.clientWaitSync(waiting, 0, 0)
      if (!changed && status === gl.TIMEOUT_EXPIRED) return false
      gl.deleteSync(waiting)
      waiting = null
    }
    lastEvent = state?.seq ?? -1
    dt = Math.min(0.75, accum)
    accum = 0
    time += dt
    const motion = settings.motion
    const moving = playing ? p.speed : 0
    const lastStep = Math.floor(stepPhase / Math.PI)
    stepPhase += (moving * Math.min(0.2, dt) * Math.PI) / (moving > 2.38 ? 0.91 : 0.71)
    if (playing && lastStep !== Math.floor(stepPhase / Math.PI)) audio.step(moving > 2.38)
    gait = mix(gait, Math.min(1.25, moving * 0.53), smooth(dt * 12))
    const sway = motion ? Math.sin(stepPhase) * gait : 0
    const bob = motion ? Math.sin(stepPhase * 2) * gait : 0
    const low = p?.down ? 0.7 : p?.hidden ? 1.28 : 1.575
    const shake = motion && p ? clamp(1 - (state.time - p.lastHit) * 2.1, 0, 1) : 0
    const drift = motion ? 1 : 0
    if (menu) {
      camera.position.set(0.07 + 0.062 * Math.sin(time * 0.24) * drift, 1.53, -0.14)
      camera.rotation.set(
        -0.138 + drift * Math.sin(time * 0.182) * 0.008,
        0.009 + drift * 0.021 * Math.sin(0.18 * time),
        0,
        'YXZ',
      )
    } else {
      const follow = state.team && !changed && dist(camera.position, p) < 1.32 ? smooth(dt * 31) : 1
      camera.position.set(
        mix(camera.position.x, p.x, follow),
        low + bob * 0.016 + Math.sin(time * 1.72) * 0.0027 * drift,
        mix(camera.position.z, p.z, follow),
      )
      camera.rotation.set(
        p.pitch + bob * 0.002 + 0.017 * shake * Math.sin(time * 44),
        p.yaw,
        0.004 * sway + 0.027 * shake * Math.cos(time * 15),
        'YXZ',
      )
    }
    const f = mix(fovGain, playing && motion && moving > 2.6 ? 4 : 0, smooth(dt * 7))
    if (Math.abs(f - fovGain) > 0.016) {
      fovGain = f
      camera.fov = baseFov() + f
      camera.updateProjectionMatrix()
    }
    adapt(playing, dt, busy)
    illuminate(state, p, dt, playing, menu)
    footprints(ref.scene, roomName, state)
    if (!menu) ref.mechanisms?.(state, p, settings)
    ref.mist?.update(lo, time, u.bulb.value)
    if (menu) {
      bodies.clear()
      fx.clear()
      drops(hall, [], time)
    } else {
      bodies.frame(ref.scene, state, p, dt, u, lo)
      fx.frame(ref.scene, state, p, u, lo, dt, settings)
      drops(ref.scene, options, time)
      if (roomName === 'home') monitor.update(ref.scene, state, p, lo)
    }
    if (ref.floor && !lo) drawMirror()
    renderer.render(ref.scene, camera)
    if (software) {
      waiting = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
    changed = false
    return { sway, bob: bob + 0.28 * drift * Math.sin(time * 1.72), muzzle: u.flareLight.value }
  }
  function project(world) {
    point.set(world.x, world.y, world.z).project(camera)
    return {
      x: point.x * 0.5 + 0.5,
      y: 0.5 - point.y * 0.5,
      visible: point.z > 0 && point.z < 1 && Math.abs(point.x) < 1 && Math.abs(point.y) < 1,
    }
  }
  canvas.addEventListener('webglcontextlost', () => {
    waiting = null
  })
  return {
    frame,
    project,
    load,
    software,
    refresh() {
      changed = true
    },
    capture(s, p) {
      if (roomName === 'home') monitor.capture(ref.scene, s, p)
    },
    get still() {
      return monitor.still
    },
  }
}
