import * as T from 'three'
import { build } from '../scene.js'
import { materials } from '../materials.js'
import { weather } from '../storm.js'
import { cast } from './cast.js'
import { frights } from './frights.js'
import { warmFaces, warmWard } from '../actors/material.js'
import { hasSkin, skinId } from '../actors/model.js'
import { mirrorView } from './dressing-mirror.js'
import { createLinen } from './linen.js'
import { spatialCue } from '../ui/foley.js'
import { createPlayhouse } from './playhouse.js'
import { createScreening } from './screening.js'
import { interior } from './interior.js'
import { upcoming, suggestedRoom } from './upcoming.js'
import { mist } from './atmosphere.js'
import { collectibles } from './objects.js'
import { thrownWashers } from './washer.js'
import { combatEffects } from './effects.js'
import { prybar } from './prybar.js'
import { flareHand } from './flare-hand.js'
import { banquet } from './banquet.js'
import { createHatch } from './hatch.js'
import { childHeight } from '../game/memory.js'
import { floodWater, clipBelowWater } from './flood.js'
import { createRescuer } from './rescuer.js'
import { keepsakes } from './keepsakes.js'
import { cameraTape } from './monitor.js'
import { wetSteps } from './haunting.js'
import { procession } from './procession.js'
import { mirrorUpdates } from './reflections.js'
import { silhouettes } from './shadows.js'
import { rooms, layouts, clamp, dist } from '../game/world.js'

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

export async function stage(canvas, settings, audio) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  const camera = new T.PerspectiveCamera(64, 1, 0.038, 104)
  const witnessed = new Set()
  let listener
  const linenSound = (name, source, level) => spatialCue(audio, name, listener, source, level)
  const weapon = prybar()
  const pistol = flareHand()
  const mirrorCam = new T.PerspectiveCamera()
  const mirror = mirrorUpdates(touch)
  const reflection = new T.WebGLRenderTarget(480, 270)
  const mats = await materials(),
    u = mats.uniforms
  const hall = new T.Scene()
  const { figure, floor } = build(hall, mats)
  const storm = weather(hall, u)
  const fright = frights(audio)
  const bodies = cast(fright)
  const washers = thrownWashers()
  let peer = -1,
    photoPending = false
  // Submit the same skinned shader and light count used during play.
  // Compilation can overlap the lobby or reading the photograph. No extra
  // scene is drawn and we never wait for a shader in the animation loop.
  function prime(actor) {
    if (!actor) return
    const texture = actor.body.material.map
    if (texture.image?.width) renderer.initTexture(texture)
    renderer.compile(actor.root, camera, bodies.root)
  }
  const shadows = silhouettes(renderer, u, touch)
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
  // Firefox already exposes software rendering through RENDERER. Only
  // consult the optional extension on browsers that mask it behind a label.
  const label = gl.getParameter(gl.RENDERER)
  const ext = /^(WebKit WebGL|WebGL|Mozilla)$/i.test(label) && gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : label
  const swift = /SwiftShader/i.test(gpu)
  const software = swift || /llvmpipe|software rasterizer/i.test(gpu)
  warmFaces()
  const monitor = cameraTape(renderer, u, software)
  const footprints = wetSteps()
  const pass = procession(hall, u)
  const models = upcoming()
  const roomPrograms = new Map()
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
    // Avoid an expensive second shader compilation when a software tab
    // briefly stops moving. UI and interaction labels always stay native.
    if (swift) megapixels = lo ? (userQuality === 'low' ? 0.112 : 0.179) : 0.34
    else if (software && userQuality !== 'high') megapixels = lo ? 0.17 : 0.74
    const scale = Math.min(1.6, Math.max(1, devicePixelRatio), Math.sqrt((megapixels * 1e6) / (w * h)))
    const x = Math.max(1, Math.round(w * scale)),
      y = Math.max(1, Math.round(h * scale))
    renderer.setSize(x, y, false)
    camera.aspect = w / h
    camera.fov = baseFov() + fovGain
    camera.updateProjectionMatrix()
    if (!simple) reflection.setSize(Math.ceil(x * 0.36), Math.ceil(y * 0.36))
    mirror.reset()
    u.viewport.value = y
    storm.quality(simple, touch)
    ref.quality(simple)
  }
  function load(next) {
    if (next === roomName) return
    washers.clear()
    if (roomName === 'laundry') instance?.linen?.dispose()
    if (next === 'ward' && settings.frights) warmWard()
    if (roomName === 'home') monitor.clear()
    if (next === 'hall') ref = hallway
    else {
      if (instance?.id !== next) {
        instance?.cinematic?.dispose()
        instance?.hatch?.dispose()
        instance?.banquet?.dispose()
        instance?.water?.dispose()
        instance?.rescuer?.dispose()
        instance?.keepsakes?.dispose()
        instance?.mist.dispose()
        instance?.dispose()
        const room = interior(next, rooms[next], u, models.take(next), roomPrograms)
        instance = { ...room, id: next, mist: mist(room, next, u) }
        if (next === 'laundry') instance.linen = createLinen(room.scene, u, room, linenSound, witnessed)
        if (next === 'cinema') instance.cinematic = createScreening(room.scene, u)
        if (['foyer', 'booth', 'wings'].includes(next))
          instance.cinematic = createPlayhouse(next, room.scene, u, room)
        if (next === 'zero') instance.hatch = createHatch(room.scene)
        if (next === 'wedding') instance.banquet = banquet(room.scene, u)
        if (next === 'refuge') {
          instance.water = floodWater(room.scene, u, room.layout)
          instance.rescuer = createRescuer(room.scene, u)
          instance.keepsakes = keepsakes(room.scene, u)
        }
      }
      ref = instance
    }
    roomName = next
    mirror.reset()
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
        adaptive = Math.max(touch ? 0.315 : 0.4, adaptive * 0.72)
        slowFrames = goodFrames = 0
      }
      if (goodFrames > 350) {
        adaptive = Math.min(touch ? 1.57 : 2.53, adaptive * 1.16)
        goodFrames = slowFrames = 0
      }
    }
    const simple =
      userQuality === 'low' ||
      (userQuality === 'auto' && (software ? swift || (playing && idle < 1.5) : adaptive < 0.51))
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
    if (roomName === 'refuge') u.lightOn.value = 0
    u.teamCount.value = 0
    let muzzle = 0
    for (const a of Object.values(s?.players || {})) {
      if (a.room !== roomName || a.offline || a.hidden || roomName === 'refuge') continue
      if (a.lastFire >= 0) muzzle = Math.max(muzzle, Math.exp(-Math.max(0, t - a.lastFire) * 12))
      if (a.id !== me.id && a.torch && !a.down) teamTorch(a, u)
    }
    u.flareLight.value = muzzle * (reduced ? 0.33 : 1)
    storm.tubes.opacity = u.bulb.value * 0.56
    figure.visible = menu || !s.flags.evisitor
  }
  function drawMirror() {
    const pos = camera.position
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix)
    const level = ref.water?.mesh.position.y ?? 0
    mirrorCam.position.set(pos.x, 2 * level - pos.y, pos.z)
    mirrorCam.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z, 'YXZ')
    mirrorCam.updateMatrixWorld()
    if (ref.water) {
      ref.water.mesh.visible = false
      clipBelowWater(mirrorCam, level)
    }
    u.mirrorVP.value.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse)
    ref.floor.visible = false
    storm.lines.visible = false
    u.mirror.value = null
    renderer.setRenderTarget(reflection)
    renderer.render(ref.scene, mirrorCam)
    renderer.setRenderTarget(null)
    storm.lines.visible = true
    ref.floor.visible = true
    if (ref.water) ref.water.mesh.visible = true
    u.mirror.value = reflection.texture
  }
  function frame(state, p, dt, options, playing, menu, frozen = false) {
    const next = menu ? 'hall' : p.room
    listener = p
    load(next)
    if (menu && peer >= 0 && hasSkin(skinId('ally', peer))) {
      prime(bodies.standby(peer))
      peer = -1
    }
    if (photoPending) {
      if (!menu && next === 'home') prime(bodies.preparePhoto())
      photoPending = false
    }
    if (state?.team && changed) models.cast(state.players)
    if (!menu && state.mode === 'film') models.usher()
    if ((next === 'hall' || state?.mode === 'film') && (menu || playing)) {
      const id = suggestedRoom(state, p, options)
      models.plan(id === instance?.id ? '' : id)
    }
    if (next === 'zero' && state.flags.callback && !state.flags.remembered) models.plan('refuge')
    if (next === 'refuge') models.plan('zero')
    if (frozen && !changed && activeWidth === innerWidth && activeHeight === innerHeight) return false
    // Cap render rate in menus and while the game is paused. The simulation
    // and input clocks are independent of this presentation policy.
    accum += dt
    const busy =
      playing &&
      (fright.active ||
        (next === 'laundry' && instance?.linen?.active) ||
        (next === 'cinema' && state.flags.projected) ||
        (next === 'booth' && state.flags.projected) ||
        (next === 'wedding' && state.time - (state.feastAt ?? -10) < 6) ||
        (next === 'refuge' && (p.climbing !== undefined || state.time - (state.petalAt ?? -10) < 4)) ||
        state.enemies.some((m) => m.room === next) ||
        (next === 'hall' && state.echo?.key === 'visitor' && state.time - state.echo.start < 1.46) ||
        (next === 'hall' &&
          state.flags.eprocession &&
          state.events.some((e) => e.key === 'procession' && state.time - e.at < 6.55)) ||
        state.time < p.nextShot ||
        state.time - (p.toss?.at ?? -10) < 3.5 ||
        state.time - Math.max(p.lastSwing ?? -10, p.lastSwap ?? -10, p.lastPry ?? -10) < 1.06 ||
        (state.team &&
          Object.values(state.players).some(
            (a) =>
              a.room === next &&
              (a.speed > 0.01 ||
                state.time - (a.toss?.at ?? -10) < 3.5 ||
                state.time - Math.max(a.lastSwing ?? -10, a.lastPry ?? -10, a.lastSwap ?? -10, a.lastFire) <
                  1.1),
          )))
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
          ? swift
            ? 0.43
            : 1.15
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
    const haunt = fright.track(state, p, dt, playing, settings.frights)
    const moving = playing ? p.speed : 0
    const lastStep = Math.floor(stepPhase / Math.PI)
    stepPhase += (moving * Math.min(0.2, dt) * Math.PI) / (moving > 2.38 ? 0.91 : 0.71)
    if (playing && lastStep !== Math.floor(stepPhase / Math.PI)) audio.step(moving > 2.38, p)
    gait = mix(gait, Math.min(1.25, moving * 0.53), smooth(dt * 12))
    const sway = motion ? Math.sin(stepPhase) * gait : 0
    const bob = motion ? Math.sin(stepPhase * 2) * gait : 0
    const low = next === 'refuge' ? childHeight : p?.down ? 0.7 : p?.hidden ? 1.28 : 1.575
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
      if (next === 'refuge' && p.climbing !== undefined) {
        const t = state.time - p.climbing
        const rise = T.MathUtils.smoothstep(t, 0.24, 1.48)
        const reach = T.MathUtils.smoothstep(t, 1.16, 3.16)
        const face = T.MathUtils.smoothstep(t, 0, 1.1)
        // Two steps onto the wooden crate, then the short reach across the sill.
        // Reduced motion keeps the child's eye still and cuts to the hand.
        if (motion) {
          camera.position.set(
            mix(p.x, 0.5, face),
            childHeight + 0.38 * rise - 0.08 * Math.sin(rise * Math.PI),
            mix(p.z, -4.34, face) - 0.78 * reach,
          )
          camera.rotation.set(
            mix(p.pitch, 0.09, face) - 0.17 * reach,
            p.yaw * (1 - face),
            -0.026 * Math.sin(Math.PI * rise),
            'YXZ',
          )
        } else if (t > 1.27) {
          camera.position.set(0.5, 1.5, -4.84)
          camera.rotation.set(0, 0, 0, 'YXZ')
        }
      }
    }
    const f = mix(fovGain, playing && motion && moving > 2.6 ? 4 : 0, smooth(dt * 7))
    if (Math.abs(f - fovGain) > 0.016) {
      fovGain = f
      camera.fov = baseFov() + f
      camera.updateProjectionMatrix()
    }
    adapt(playing, dt, busy)
    illuminate(state, p, dt, playing, menu)
    u.drape.value = haunt?.drape ?? 0
    if (haunt) {
      const dim = settings.flashes ? 0.71 : 0.28
      u.fadeDark.value *= 1 - dim * haunt.darkness
      u.bulb.value *= 1 - dim * 0.76 * haunt.darkness
      if (motion) camera.rotation.z += 0.021 * haunt.tremor * Math.sin(time * 41)
    }
    if (next === 'hall') pass(menu ? null : state, motion)
    footprints(ref.scene, roomName, state)
    if (!menu) ref.mechanisms?.(state, p, settings)
    ref.mist?.update(lo, time, u.bulb.value)
    if (menu) {
      washers.clear()
      bodies.clear()
      shadows.reset()
      fx.clear()
      drops(hall, [], time)
    } else {
      bodies.frame(ref.scene, state, p, dt, u, settings, haunt, playing)
      shadows.draw(ref.scene, bodies.actors(), time, !lo && !haunt)
      fx.frame(ref.scene, state, p, u, lo, dt, settings)
      washers.draw(ref.scene, state, p, settings)
      drops(ref.scene, options, time)
      ref.cinematic?.(state, p, settings, lo)
      ref.linen?.update(state, p, settings, lo, playing ? dt : 0)
      if (roomName === 'home') monitor.update(ref.scene, state, p, lo)
      if (roomName === 'wedding') instance.banquet(state, p, settings, lo)
      if (roomName === 'zero') instance.hatch(state, p, settings)
      if (roomName === 'refuge') {
        instance.water.update(state, p, settings, lo)
        instance.rescuer(state, p, settings, camera, dt)
        instance.keepsakes(state, settings)
      }
    }
    if (ref.floor && !lo && mirror.needed(time, camera, u, idle > 0.45 && !busy)) drawMirror()
    renderer.render(ref.scene, camera)
    let held = ''
    if (!menu && next !== 'refuge') {
      const pose = { sway, bob, dt, lo, flash: u.flash.value, haunt: haunt?.presence ?? 0, isTouch: touch }
      if (pistol.draw(renderer, state, p, settings, pose)) held = 'gun'
      else if (weapon.draw(renderer, state, p, settings, pose)) held = 'bar'
    }
    if (canvas.dataset.weapon !== held) canvas.dataset.weapon = held
    if (software) {
      waiting = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
    changed = false
    return {
      fear: haunt?.presence ?? 0,
      whisper: haunt?.whisper,
      sway,
      bob: bob + 0.28 * drift * Math.sin(time * 1.72),
      muzzle: u.flareLight.value,
    }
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
    mirror.reset()
    shadows.reset()
    waiting = null
  })
  return {
    frame,
    reflection(canvas, enabled) {
      return mirrorView(renderer, instance, canvas, enabled, software)
    },
    prepareParty(room) {
      peer = room ? room.roster.findIndex((p) => p.id !== room.id) : -1
      if (peer < 0) bodies.standby()
      if (room) models.cast(room.roster)
    },
    resetFrights() {
      peer = -1
      photoPending = false
      witnessed.clear()
      instance?.linen?.dispose()
      fright.reset()
      bodies.clear()
    },
    photo() {
      if (settings.frights) {
        fright.photo()
        photoPending = true
      }
    },
    repel(s, p, id) {
      if (settings.frights) fright.repel(s, p, id)
    },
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
