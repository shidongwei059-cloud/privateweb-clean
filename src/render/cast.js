import * as T from 'three'
import { createUsher } from '../actors/usher.js'
import { createActor } from '../actors.js'
import { createAllyGear } from './ally-gear.js'
import { clamp, dist, bearing, wrap, clear } from '../game/world.js'
import { strikePose } from './frights.js'

const aim = new T.Vector3()
const point = new T.Vector3()
const { sin, cos, exp } = Math
const { lerp, smoothstep } = T.MathUtils

// Move the whole articulated figure, using a point on the nose bridge as
// the contact point. A tilted head, bent spine and hanging veil don't have
// the same offsets from the pelvis. Keep the contact shadow on the floor.
function reach(actor, x, y, z, amount = 1) {
  aim.set(x, y, z)
  actor.root.worldToLocal(aim)
  point.set(0, 0.096, -0.091)
  actor.skull.localToWorld(point)
  actor.root.worldToLocal(point)
  actor.body.position.subVectors(aim, point).multiplyScalar(amount)
}

// Mesh lights affect characters and pickups. The architecture uses its own
// world-space illumination, including the same animated handheld beam.
export function cast(frights) {
  const root = new T.Group()
  const diffuse = new T.AmbientLight(0xbcd5ee, 0.62)
  const rim = new T.DirectionalLight(0xc7edff, 1.71)
  const beam = new T.SpotLight(0xffe1ad, 8, 17, 0.58, 0.74, 1.06)
  const heat = new T.PointLight(0xff6c29, 0, 9, 1.1)
  root.add(diffuse, rim, rim.target, beam, beam.target, heat)
  const actors = new Map()
  // One real teammate can be prepared off-scene while the lobby is open.
  // Keep it out of the live cast so the menu cannot render or dispose it.
  let reserve = null
  function standby(variant) {
    if (reserve?.variant === variant) return
    reserve?.model.dispose()
    reserve = null
    if (variant === undefined) return
    const model = createActor('ally', variant)
    reserve = { variant, model }
    return model
  }
  function get(key, type, variant = 0) {
    let model = actors.get(key)
    if (!model) {
      if (type === 'ally' && reserve?.variant === variant) {
        model = reserve.model
        reserve = null
      } else model = type === 'usher' ? createUsher() : createActor(type, variant)
      model.root.visible = false
      root.add(model.root)
      actors.set(key, model)
    }
    return model
  }
  function frame(scene, s, me, dt, u, settings, haunt, playing) {
    if (root.parent !== scene) scene.add(root)
    const pos = u.eye.value
    const warm = me.room === 'wedding' || me.room === 'home'
    diffuse.color.set(haunt ? 0xa7c7ef : warm ? 0xffcbaf : 0xbcd5ee)
    diffuse.intensity = (warm ? 0.66 : 0.52) * u.fadeDark.value
    rim.position.copy(pos).add(point.set(-1, 1.95, -1))
    rim.target.position.copy(pos)
    rim.intensity = 0.4 + u.bulb.value * 1.41
    beam.position.copy(pos)
    beam.target.position.copy(pos).add(u.torchDir.value)
    beam.color.set(haunt ? 0xe5edf0 : 0xffe1ad)
    beam.intensity = 7.4 * u.lightOn.value
    heat.position.copy(pos)
    heat.intensity = u.flareLight.value * 14
    if (haunt) {
      // A cold sidelight reveals a wet cheek even with the flashlight off.
      heat.position.add(point.set(0.129 * Math.cos(me.yaw), -0.064, -0.129 * Math.sin(me.yaw)))
      heat.color.set(0xc4dafc)
      heat.intensity = (me.torch ? 0.44 : 1.85) * haunt.fear
      if (haunt.type === 'patient') heat.intensity += 0.94 * haunt.fear + 0.37 * haunt.drape
    } else heat.color.set(0xff6c29)
    const present = new Set()
    const t = s.time
    // Switch the far silhouette to an articulated actor as the corridor
    // lamps fail. Its shoes still face the lift when the neck turns.
    const visitor = me.room === 'hall' && s.echo?.key === 'visitor' ? s.echo : null
    if (visitor && t - visitor.start < 1.46 && !haunt) {
      const age = t - visitor.start
      const actor = get('visitor', 'drowned')
      const advance = settings.frights ? smoothstep(age, 0.249, 0.65) : 0
      const z = lerp(-17, clamp(visitor.z - 2.49, -17, -10.9), advance)
      actor.root.position.set(0.14 * advance, 0, z)
      actor.detail(dist(me, actor.root.position), u.viewport.value)
      actor.root.visible = dist(me, actor.root.position) > 0.49
      actor.root.rotation.y = -0.114
      actor.response.set(
        (0.15 + 0.58 * advance) * (1 - smoothstep(age, 1.082, 1.287)),
        smoothstep(age, 1.123, 1.367),
      )
      actor.shadow.material.opacity = 1 - smoothstep(age, 1.02, 1.32)
      actor.update(dt, { time: t, speed: 0, backwards: smoothstep(age, 0.36, 0.71) })
      present.add('visitor')
    }
    if (haunt) {
      const key = haunt.id ? haunt.type + haunt.id : haunt.type === 'patient' ? 'patient' : 'photo'
      const actor = get(key, haunt.type)
      present.add(key)
      actor.root.visible = true
      actor.root.position.set(haunt.x, 0, haunt.z)
      actor.root.rotation.y = haunt.yaw
      actor.detail(0, u.viewport.value)
      actor.body.position.set(0, 0, 0)
      actor.shadow.visible = false
      actor.response.set(haunt.light, haunt.dissolve)
      actor.update(dt, {
        time: t,
        attack: haunt.attack,
        fear: haunt.fear,
        veil: haunt.veil,
        gazeY: haunt.pitch,
        snap: haunt.snap,
        vault: haunt.vault,
      })
      reach(actor, haunt.x, haunt.y, haunt.z)
      if (actor.seat) {
        // Keep both knees on the mattress as she leans over the rail.
        const seat = actor.seat
        seat.position.copy(seat.parent.worldToLocal(point.set(1.818, 0.781, 1.98)))
        seat.rotation.y = Math.PI / 2 - haunt.yaw
      }
    } else if (me.room === 'home' && frights.active && actors.has('photo')) {
      actors.get('photo').root.visible = false
      present.add('photo')
    } else if (me.room === 'ward' && frights.active) {
      get('patient', 'patient').root.visible = false
      present.add('patient')
    }
    const closeEnabled = settings.frights && playing && !me.hidden && !me.down && !haunt
    function show(a, ally) {
      const key = ally ? 'p' + a.id + '-' + a.variant : a.type + a.id
      if (a.room !== me.room || a.hidden || a.offline) return
      if (!ally && (a.id === frights.departed || (a.dead && t - a.dead > 1.47))) return
      present.add(key)
      const actor = get(key, ally ? 'ally' : a.type, a.variant ?? 0)
      // Build the bones during the warning sound, ahead of the first step.
      if (!ally && a.born > t) {
        actor.root.visible = false
        return
      }
      const dying = a.dead ? clamp((t - a.dead) / 1.03, 0, 1) : 0
      const hit = ally ? a.lastHit : a.hit
      const speed = 1 - exp(-dt * 16)
      const pos = actor.root.position
      if (!actor.root.visible || dist(pos, a) > 1.7) {
        pos.set(a.x, 0, a.z)
        actor.root.rotation.y = a.yaw
      }
      pos.x = lerp(pos.x, a.x, speed)
      pos.z = lerp(pos.z, a.z, speed)
      pos.y = 0
      const d = dist(me, a)
      actor.detail(d, u.viewport.value)
      const ghost = a.type === 'bride'
      const birth = ally ? 1 : smoothstep(t - a.born, 0, 0.62)
      if (a.dead) {
        pos.y = ghost ? -2.72 * dying ** 2 : -0.89 * clamp((t - a.dead - 0.9) / 0.7, 0, 1) ** 2
      }
      // The torso unfolds out of shadow instead of emerging through flooring.
      actor.response.set(ally ? 1 : 0.068 + 0.932 * birth, ally ? 0 : 1 - smoothstep(t - a.born, 0, 0.19))
      actor.body.position.set(0, 0, 0)
      actor.root.rotation.y += wrap(a.yaw - actor.root.rotation.y) * speed
      actor.root.visible = !ally || d > 0.45
      let attack = 0,
        contact = 0,
        focusX = 0,
        focusY = 0
      if (!ally && !a.dead) {
        const isPrey = me.id === a.prey
        if (a.strike && actor.strike !== a.strike) {
          actor.strike = a.strike
          actor.landed = false
          if (isPrey) frights.lunge(t, a, me, closeEnabled)
        }
        if (a.hit > actor.strike || (!a.strike && t - actor.strike < 0.58)) actor.strike = undefined
        if (actor.strike) {
          const age = t - actor.strike
          const pose = strikePose(age, d)
          attack = pose.attack
          if (isPrey && closeEnabled && pose.contact && clear(a.room, me, a)) {
            contact = pose.contact
            if (!actor.landed && age >= 0.42 && age < 0.7) {
              actor.landed = true
              frights.land(t, a, me, true)
            }
          }
        }
        focusX = clamp(wrap(actor.root.rotation.y - bearing(a, me)), -0.42, 0.42)
        focusY =
          a.type === 'usher'
            ? Math.atan2(-0.26, Math.max(d, 0.82)) * (1 - contact) + contact * clamp(-me.pitch, -0.32, 0.32)
            : Math.atan2(ghost ? -0.21 : 0.048, Math.max(d, 0.43))
      }
      actor.update(dt, {
        time: t,
        speed: a.speed,
        frozen: a.frozen || 0,
        stunned: a.stun > t && !(a.temper > t) ? 1 : 0,
        enraged: a.temper > t ? 1 : 0,
        attack,
        hit: clamp(1 - (t - hit) * 2.47, 0, 1),
        dying,
        down: !!a.down,
        torch: !!a.torch,
        pitch: a.pitch || 0,
        fear: contact,
        gazeX: focusX,
        gazeY: focusY,
        rise: 1 - birth,
        brace:
          a.rush && !a.dead
            ? smoothstep(t - a.rush.start, 0, 0.172) * (1 - smoothstep(t - a.rush.at, -0.068, 0.21))
            : 0,
        veil: ghost ? Math.max(smoothstep(a.light, 0.09, 0.97) * 0.64, 1 - smoothstep(d, 1.46, 3.6)) : 0,
      })
      if (ally) (actor.gear ??= createAllyGear(actor)).update(a, s, settings)
      if (!ally && !a.dead && d > 0) {
        // Don't let a player walk the near plane through a jaw during a
        // windup. Backing away from a strike still evades it.
        const yaw = bearing(me, a)
        const r = ghost ? 0.318 : 0.289
        const keep = 1 - smoothstep(d, 0.48, 0.88)
        if (contact > 0 || keep > 0) {
          const height = 1.567 + (ghost ? 0.044 : -0.026) + clamp(me.pitch, -0.36, 0.24) * r
          reach(actor, me.x - sin(yaw) * r, height, me.z - cos(yaw) * r, Math.max(contact, keep))
        }
      }
    }
    // Each investigator sees the rescue through the same child's eyes.
    if (me.room !== 'refuge') for (const a of Object.values(s.players)) if (a.id !== me.id) show(a, true)
    if (reserve) standby()
    for (const e of s.enemies) show(e, false)
    for (const [key, obj] of actors)
      if (!present.has(key)) {
        obj.dispose()
        actors.delete(key)
      }
  }
  function clearAll() {
    root.removeFromParent()
    for (const actor of actors.values()) actor.dispose()
    actors.clear()
  }
  return {
    frame,
    root,
    standby,
    clear: clearAll,
    preparePhoto: () => get('photo', 'drowned'),
    actors: () => actors.values(),
  }
}
