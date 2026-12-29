import * as T from 'three'
import { finishIndex } from './kit.js'

const { smoothstep, lerp } = T.MathUtils
const { PI, sin } = Math
const x = new T.Vector3(1, 0, 0),
  y = new T.Vector3(0, 1, 0),
  z = new T.Vector3(0, 0, 1)
const green = [0.34, 1, 0.71],
  dark = [0.37, 0.105, 0.074]
const sides = [-1, 1]

// The flags are authoritative across re-entry, co-op and checkpoint loads.
// Recent actions animate only for players who were there when they happened.
function elapsed(s, p, key, motion) {
  if (!s.flags[key]) return -1
  if (motion)
    for (let i = s.events.length - 1; i >= 0; i--) {
      const event = s.events[i]
      if (event.at < p.entered || s.time - event.at > 2) break
      if ((event.type === 'success' && event.room === key) || (event.type === 'valve' && event.key === key))
        return s.time - event.at
    }
  return Infinity
}

function changed(attribute, start, count) {
  attribute.addUpdateRange(start * attribute.itemSize, count * attribute.itemSize)
  attribute.needsUpdate = true
}

// Reapply rigid poses to the authored vertices, never to the last frame's
// output. Only the moving ranges need a rest copy or a GPU buffer update.
export function actuators(geometry, joints) {
  const v = new T.Vector3(),
    rotation = new T.Quaternion()
  function move(name, axis, amount) {
    const joint = joints[name]
    if ((joint.pose ?? 0) === amount) return
    joint.pose = amount
    const pivot = joint.pivot
    if (pivot) rotation.setFromAxisAngle(axis, amount)
    for (const range of joint.ranges) {
      const { group, start, count } = range
      const { position, normal } = geometry[group].attributes
      const first = start * 3,
        end = first + count * 3
      const points = (range.points ??= position.array.slice(first, end))
      const normals = pivot && (range.normals ??= normal.array.slice(first, end))
      for (let i = first; i < end; i += 3) {
        v.fromArray(points, i - first)
        if (pivot) v.sub(pivot).applyQuaternion(rotation).add(pivot)
        else v.addScaledVector(axis, amount)
        v.toArray(position.array, i)
        if (pivot)
          v.fromArray(normals, i - first)
            .applyQuaternion(rotation)
            .toArray(normal.array, i)
      }
      changed(position, start, count)
      if (pivot) changed(normal, start, count)
    }
  }

  // A lamp is a single lens with a uniform tint and finish. Use the original
  // warning colour unless a dark, unpowered lens is explicitly requested.
  function lamp(name, on, off) {
    const joint = joints[name]
    if (joint.on === on) return
    joint.on = on
    const { group, start, count } = joint.ranges[0]
    const { tint, info } = geometry[group].attributes
    joint.rest ??= [tint.getX(start), tint.getY(start), tint.getZ(start)]
    const rgb = on ? green : off || joint.rest
    const kind = finishIndex.get(off && !on ? 'polish' : 'light')
    for (let i = start; i < start + count; i++) {
      tint.setXYZ(i, rgb[0], rgb[1], rgb[2])
      info.setX(i, kind)
    }
    changed(tint, start, count)
    changed(info, start, count)
  }
  return { move, lamp }
}

export function mechanisms(id, geometry, joints, u) {
  const { move, lamp } = actuators(geometry, joints)
  const lights = u.lampRGB.value
  const warm = lights.map((l) => l.clone())
  const ready = new T.Vector4(0.43, 1.31, 0.94, 0)
  function valve(s, p, motion, key, side, light) {
    const age = elapsed(s, p, key, motion)
    const turn = smoothstep(age, 0, 1.13)
    // Each cabinet's face points into the room, along the opposite X axis.
    move(key, x, -side * turn * 2.5 * PI)
    const pressure = smoothstep(age, 0.26, 1.42)
    for (const k of sides) move(key + 'meter' + k, x, -side * (1.83 + k * 0.67) * pressure)
    lamp(key + 'lamp', turn > 0.91)
    lights[light].lerpVectors(warm[light], ready, smoothstep(age, 0.87, 1.24))
    return turn
  }

  return (s, p, settings = {}) => {
    const motion = settings.motion !== false
    const age = elapsed(s, p, id, motion)
    u.wickTime.value = motion && settings.flashes !== false ? s.time : 0
    switch (id) {
      case 'cinema': {
        if (joints.seat74)
          move(
            'seat74',
            x,
            !s.flags.mic ? 0 : -1.21 * (motion ? smoothstep(s.time - (s.micAt ?? -3), 0.19, 0.91) : 1),
          )
        break
      }
      case 'home': {
        // Both hands were stopped at 11:47. Back them up by the same interval.
        const rewind = ((PI * s.case.fast) / 30) * smoothstep(age, 0, 0.82)
        move('minute', z, rewind)
        move('hour', z, rewind / 12)
        const swing = motion ? 0.243 * sin(s.time * 6.48) : 0
        move('pendulum', z, (swing - 0.092) * smoothstep(age, 0.69, 1.2))
        break
      }
      case 'office': {
        for (let i = 0; i < 5; i++) {
          const initial = s.case.board[i] === '1'
          const up = initial ? 1 : smoothstep(age, i * 0.073, i * 0.073 + 0.17)
          const delta = up - Number(i === 1 || i === 2)
          move('rocker' + i, z, 1.02 * delta)
          move('grip' + i, y, 0.164 * delta)
          lamp('lamp' + i, up > 0.73, dark)
        }
        const powered = smoothstep(age, 0.35, 0.81)
        for (const side of sides) move('meter' + side, x, 0.37 * side - 0.65 + powered)
        lamp('breaker', powered > 0.33)
        break
      }
      case 'zero': {
        const east = valve(s, p, motion, 'valveA', 1, 2)
        const west = valve(s, p, motion, 'valveB', -1, 3)
        const powered = east > 0.91 && west > 0.91
        lamp('broadcast', powered)
        lamp('button', powered)
        break
      }
      case 'wedding': {
        const seated = s.flags.blueCup && s.flags.redCup
        // The player's back is to the chairs as the signatures are laid
        // down. Keep the original batch order and the baked room UVs.
        move('paperBride', y, seated ? -4 : 0)
        const heat = seated ? (motion ? smoothstep(s.time - (s.feastAt ?? -3), 0, 1.8) : 1) : 0
        lights[4].copy(warm[4]).multiplyScalar(1 + heat * 0.47)
        lights[4].z *= 1 - 0.24 * heat
        const wicks = u.wicks.value
        for (let i = 0; i < 3; i++) {
          const value = s.mode === 'challenge' ? 1 : smoothstep(age, 0.23 * i, 0.23 * i + 0.24)
          wicks.setComponent(s.case.incense[i], value)
        }
        lights[2].copy(warm[2]).multiplyScalar(0.49 + 0.23 * (wicks.x + wicks.y + wicks.z))
        break
      }
      case 'ward': {
        lamp('keypad', age > 0.05)
        lamp('beacon', age > 0.15)
        lights[3].lerpVectors(warm[3], ready, smoothstep(age, 0.04, 0.43))
        move('door', y, 0.042 * smoothstep(age, 0.16, 0.55))
        break
      }
      case 'archive': {
        const tune = smoothstep(age, 0, 0.62)
        const dial = lerp(900, s.case.dial, tune)
        const pointer = ((dial - 800) / 280 - 0.5) * 0.894 - 0.075
        move('pointer', x, s.mode === 'challenge' ? 0 : pointer)
        move('record', z, -0.023 * smoothstep(age, 0.58, 0.71))
        const level = motion ? 0.13 * sin(s.time * 12) * sin(s.time * 4.7) : 0
        move('meter', z, (-0.7 + level) * smoothstep(age, 0.65, 0.99))
        break
      }
      case 'laundry': {
        const cycle = age / 0.227
        const running = cycle >= 0 && cycle < s.case.rotation.length
        const turn = running ? s.case.rotation[Math.floor(cycle)] : null
        const press = running ? sin(PI * (cycle % 1)) ** 2 : 0
        const done = cycle >= s.case.rotation.length
        for (const side of sides) {
          const active = turn === Number(side > 0)
          move('button' + side, z, active ? -0.031 * press : 0)
          const stopped = age < 0 || settings.flashes === false
          lamp('lamp' + side, done || (stopped ? side > 0 : active), dark)
        }
        move('hatch', y, -0.065 * smoothstep(age, 1.15, 1.6))
        break
      }
    }
  }
}
