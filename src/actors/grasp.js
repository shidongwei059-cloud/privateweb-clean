import { Vector3, Quaternion, Matrix4 } from 'three'
import { clamp, smoothstep, sin, cos, sides } from './rig.js'

const axis = new Vector3(),
  elbow = new Vector3(),
  goal = new Vector3(),
  guide = new Vector3()
const up = new Vector3(),
  side = new Vector3(),
  normal = new Vector3(),
  handDir = new Vector3()
const bridge = new Vector3(),
  shoulder = new Vector3()
const bone = new Quaternion(),
  back = new Quaternion(),
  forearm = new Quaternion(),
  wrist = new Quaternion()
const basis = new Matrix4()

// Map the local -Y axis of a limb onto its target, preserving the intended
// palm and thumb orientation. All vectors are relative to the spine.
function orient(q, direction, x) {
  up.copy(direction).normalize().negate()
  normal.crossVectors(x, up).normalize()
  side.crossVectors(up, normal)
  return q.setFromRotationMatrix(basis.makeBasis(side, up, normal))
}

// Reach around the lens instead of clipping through it. Keep hands
// articulated in the world if the viewer turns away or backs up.
export function grasp(skull, arms, time, amount, snap, bride, vault = 0, patient = false) {
  if (amount <= 0 && vault <= 0 && !patient) return
  const spine = skull.parent
  bridge.set(0, 0.096, -0.091).multiply(skull.scale).applyQuaternion(skull.quaternion).add(skull.position)
  back.multiplyQuaternions(spine.parent.quaternion, spine.quaternion).invert()
  for (let i = 0; i < 2; i++) {
    const s = sides[i],
      { arm, fore, hand } = arms[i]
    const lift = sin(time * 16.8 + s * 1.13)
    const close = smoothstep(amount, 0.3, 0.97)
    const reach = bride ? 0.219 : 0.256
    const offset = i ? 0.032 : -0.018
    shoulder.copy(arm.position)
    goal.set(
      s * (reach + 0.084 * (1 - close) - 0.024 * snap + 0.007 * lift),
      (bride ? -0.167 : -0.13) + offset + 0.018 * lift + 0.017 * s * snap,
      bride ? -0.062 - 0.006 * s : 0.064 + 0.018 * s - 0.053 * snap,
    )
    const push = vault * (1 - smoothstep(amount, 0, 0.766))
    const hold = patient ? 1 - smoothstep(amount, 0.013, 0.92) : 0
    if (hold) {
      if (i) goal.lerp(axis.set(0.491, 0.028 + 0.024 * lift, 0.085), hold)
      else goal.lerp(axis.set(-0.247, -0.512 + 0.036 * lift, -0.018), hold)
    }
    if (push) goal.lerp(axis.set(s * 0.327, -0.464 + 0.023 * s, -0.442 + 0.035 * s), push)
    goal.applyQuaternion(back).add(bridge)
    // The elbow lies on the circle formed by two spheres about the
    // shoulder and wrist. A side-specific pole keeps it outside the ribs.
    const a = fore.position.length(),
      b = hand.position.length()
    axis.subVectors(goal, shoulder)
    const distance = clamp(axis.length(), 0.028, a + b - 0.001)
    axis.normalize()
    const along = (a * a - b * b + distance * distance) / (2 * distance)
    guide.set((0.88 - 0.66 * hold) * s, -0.77 + 0.21 * s - 0.39 * hold, 0.21).applyQuaternion(back)
    guide.addScaledVector(axis, -guide.dot(axis)).normalize()
    elbow
      .copy(shoulder)
      .addScaledVector(axis, along)
      .addScaledVector(guide, Math.sqrt(Math.max(0, a * a - along * along)))
    const weight = patient ? 1 : smoothstep(Math.max(vault, amount), i ? 0.01 : 0.08, 0.88)
    bone.setFromUnitVectors(up.copy(fore.position).normalize(), side.subVectors(elbow, shoulder).normalize())
    guide.set(0.49, 0.21 * s, 0.83 * s)
    if (push) guide.lerp(axis.set(0.45, s * 0.88, s * 0.11), push)
    guide.applyQuaternion(back)
    orient(forearm, axis.subVectors(goal, elbow), guide)
    handDir.set(
      -s * ((bride ? 0.68 : 0.42) + 0.15 * snap),
      0.91 + 0.08 * lift,
      bride ? -0.19 : -0.32 - 0.19 * snap + 0.065 * cos(time * 11),
    )
    if (push) handDir.lerp(axis.set(s * 0.12, -0.41, -0.936), push)
    if (hold) handDir.lerp(axis.set(i ? 0.216 : -0.33, i ? 0.78 : -0.793, -0.476), hold)
    handDir.applyQuaternion(back)
    orient(wrist, handDir, guide)
    arm.quaternion.slerp(bone, weight)
    fore.quaternion.slerp(bone.invert().multiply(forearm), weight)
    hand.quaternion.slerp(wrist.premultiply(forearm.invert()), weight)
  }
}
