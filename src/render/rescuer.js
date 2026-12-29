import * as T from 'three'
import { bell, sin, cos, PI, lerp, clamp, smoothstep, vec } from '../actors/rig.js'
import { appearance } from '../actors/material.js'
import { step } from '../actors/wardrobe.js'
import { rescuerModel } from './rescuer-model.js'

// This side of the hatch has its own light. Keep the work lamp and the
// cold industrial strip local to Chen, including when the room is mirrored.
function workLight() {
  const { mat } = appearance('ally', false)
  const original = mat.onBeforeCompile
  const lamp = new T.Vector3()
  mat.customProgramCacheKey = () => 'rescuer'
  mat.onBeforeCompile = (shader) => {
    original(shader)
    shader.uniforms.hatchLight = { value: lamp }
    shader.fragmentShader =
      'uniform vec3 hatchLight;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `vec3 nWorld = inverseTransformDirection(normal,viewMatrix);
      vec3 vWorld = inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 key = normalize(vec3(.65,.57,1.));
      float soft = max(.0,(dot(nWorld,key)+.25)*.8);
      float rim = pow(max(.0,dot(nWorld,normalize(vec3(-.71,.56,-.27)))),1.7);
      float cool = max(.0,dot(nWorld,normalize(vec3(.81,.41,-.56))));
      float glint = pow(max(.0,dot(nWorld,normalize(vWorld+key))),29.);
      float beam = max(.0,dot(nWorld,vWorld))*hatchLight.z;
      vec3 lit = diffuseColor.rgb * (vec3(.113,.118,.152) + soft*vec3(1.47,.917,.536) + beam*vec3(.26,.21,.19) + finish.g*3.);
      lit += specularStrength*.62*glint*vec3(1.,.9,.78);
      float sheen = pow(max(0.,1. - abs(dot(nWorld,vWorld))),2.9);
      vec3 edge = vec3(1.,.51,.17)*(rim + sheen*.52) + vec3(.26,.48,.67)*cool;
      float reflectance = smoothstep(.002,.026,diffuseColor.r+diffuseColor.g);
      outgoingLight = (lit*hatchLight.x+edge*reflectance*(.076+diffuseColor.rgb*.72)) * hatchLight.y;
      outgoingLight /= 1. + .61*max(vec3(0.),outgoingLight-.37);
      #include <opaque_fragment>`,
      )
  }
  return { mat, lamp }
}

const q = new T.Quaternion(),
  wristQ = new T.Quaternion(),
  worldQ = new T.Quaternion()
const origin = vec(),
  elbow = vec(),
  axis = vec(),
  pole = vec(),
  local = vec()
const xDir = vec(),
  yDir = vec(),
  zDir = vec(),
  axes = new T.Matrix4()
function point(bone, rest, direction) {
  bone.parent.getWorldQuaternion(q).invert()
  local.copy(direction).applyQuaternion(q).normalize()
  bone.quaternion.setFromUnitVectors(axis.copy(rest).normalize(), local)
}

// Two-link arm solution. The elbow hangs outside the wrist and bends down
// behind the sill. The hand can pronate independently to brace on the wood.
function reach(limb, target, direction, palm, amount) {
  if (amount <= 0) return
  const { arm, fore, hand, side } = limb
  arm.getWorldPosition(origin)
  const upper = fore.position.length(),
    lower = hand.position.length()
  const distance = clamp(target.distanceTo(origin), 0.068, upper + lower - 0.002)
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
  const lift = Math.sqrt(Math.max(0, upper * upper - along * along))
  axis.subVectors(target, origin).normalize()
  pole.set(-0.44 * side, -1, -0.27)
  pole.addScaledVector(axis, -axis.dot(pole)).normalize()
  elbow.copy(origin).addScaledVector(axis, along).addScaledVector(pole, lift)
  const sx = arm.rotation.x,
    sz = arm.rotation.z
  point(arm, fore.position, elbow.sub(origin))
  if (amount < 1) {
    wristQ.copy(arm.quaternion)
    arm.rotation.set(sx, 0, sz)
    arm.quaternion.slerp(wristQ, amount)
  }
  fore.getWorldPosition(origin)
  point(fore, hand.position, local.subVectors(target, origin))
  if (amount < 1) {
    wristQ.copy(fore.quaternion)
    fore.rotation.set(0.39, 0, 0)
    fore.quaternion.slerp(wristQ, amount)
  }
  yDir.copy(direction).normalize().negate()
  xDir.copy(palm).multiplyScalar(-side)
  zDir.crossVectors(xDir, yDir).normalize()
  xDir.crossVectors(yDir, zDir)
  worldQ.setFromRotationMatrix(axes.makeBasis(xDir, yDir, zDir))
  fore.getWorldQuaternion(q).invert()
  hand.quaternion.identity().slerp(q.multiply(worldQ), amount)
}

const target = vec(),
  direction = vec(),
  palm = vec()
function hands(limb, time, brace, offer, catching, pull, effort, motion) {
  const { hand, side } = limb
  const prop = side > 0
  const present = prop ? catching : offer
  const wave = motion * present * (1 - pull) * Math.pow(Math.max(0, sin(time * 3.8 - 0.4)), 3)
  const spread = prop ? 0.195 : 0.204
  const advance = smoothstep(brace, 0.68, 1)
  target.set(
    0.5 - side * lerp(spread, 0.137 + 0.037 * pull, present),
    1.312 +
      (prop ? 0.034 : 0.079) * present +
      0.054 * effort +
      0.097 * pull +
      0.018 * wave +
      0.246 * (1 - advance),
    -5.518 + present * (prop ? 0.055 : 0.068) - 0.12 * pull - 0.561 * (1 - advance),
  )
  direction.set(
    side * lerp(0.049, 0.49 - 0.25 * pull, present),
    lerp(-0.88, -0.17, present) - 0.21 * effort + 0.08 * wave,
    1,
  )
  palm.set(side * lerp(0.18, 0.89, present), lerp(-1, 0.81 - 0.56 * pull, present), 0.37 * present)
  reach(limb, target, direction, palm, brace)
  for (let i = 0; i < 5; i++) {
    const joint = hand.children[i]
    const grip = smoothstep(pull + i * 0.036, 0.02, 0.86)
    if (i < 4) {
      const close = 0.033 + 0.044 * i + 0.44 * grip + 0.25 * wave + 0.15 * present
      const fan = 0.04 + 0.072 * present - 0.053 * grip
      joint.rotation.set((1.4 - i) * fan, 0, -side * close)
      joint.children[0].rotation.z = -side * (0.11 + 0.042 * i + 0.43 * grip + 0.19 * wave + 0.075 * present)
    } else {
      joint.rotation.set(
        0.74 - 0.17 * grip + 0.18 * present,
        side * (1.16 - 0.39 * grip),
        -side * (0.32 + 0.32 * grip),
        'ZXY',
      )
      joint.children[0].rotation.z = -side * (0.26 + 0.41 * grip)
    }
  }
}

// “孩子，手给我！别往下看。” A small breath between the two clauses.
const speech = [
  [0.488, 0.93],
  [0.718, 0.56],
  [1.152, 0.68],
  [1.372, 0.84],
  [1.511, 0.72],
  [2.083, 0.68],
  [2.235, 0.77],
  [2.524, 0.93],
  [2.756, 0.89],
]
function performance(actor, s, p, settings, camera, lamp, u) {
  const { body, hip, spine, skull, facePose, brows, jaw, arms, lower } = actor
  const t = s.time,
    eye = camera.position
  const age = p.climbing != null && p.climbing >= 0 ? t - p.climbing : -10
  const walkTime = s.flags?.petal ? (s.petalAt == null ? 4 : t - s.petalAt) : -1
  const arrival = smoothstep(walkTime, 0, 1.84)
  const close = 1 - smoothstep(Math.hypot(eye.x - 0.5, eye.z + 5.49), 1.41, 3.42)
  const brace = smoothstep(walkTime, 0.73, 2.12)
  const offer = close * smoothstep(walkTime, 1.56, 2.43)
  const catching = smoothstep(age, 0.74, 1.46)
  const pull = smoothstep(age, 2.37, 3.39)
  const effort = smoothstep(age, 0.49, 2.18) * (1 - smoothstep(age, 2.53, 3.34))
  const motion = settings?.motion === false ? 0.22 : 1
  const phase = arrival * 3 * PI
  const walk = sin(PI * arrival)
  const breath = motion * (sin(t * 3.11) + 0.49 * sin(t * 1.69))
  const lookDown = motion * offer * (0.31 * bell((age - 0.87) / 0.23) + 0.31 * bell((age - 2.01) / 0.15))
  const lean = 0.126 + 0.213 * brace + 0.199 * offer + 0.122 * effort - 0.124 * pull
  const gaze = clamp(Math.atan2(eye.x - 0.5, eye.z + 6.04), -0.83, 0.83)
  const tilt = clamp(Math.atan2(eye.y - 1.56, eye.z + 6.03), -0.39, 0.16)
  const height = 0.91 - 0.036 * walk - 0.018 * offer + 0.036 * pull
  body.position.set(
    0.5 - 0.018 * offer - 0.042 * pull - 0.27 * (1 - arrival),
    0,
    -6.34 - 1.84 * (1 - arrival) + 0.049 * offer + 0.058 * effort - 0.084 * pull,
  )
  hip.position.set(
    0.027 * sin(phase) * walk + 0.003 * breath,
    height + 0.006 * breath + 0.028 * walk * cos(2 * phase),
    0,
  )
  spine.rotation.set(
    -lean + 0.012 * breath,
    gaze * 0.11 + 0.078 * offer + 0.076 * pull + 0.09 * walk * cos(phase),
    -0.045 * offer + 0.013 * breath,
  )
  skull.rotation.set(
    lean + 0.73 * tilt - 0.32 * lookDown + 0.013 * breath,
    0.61 * gaze - 0.071 * offer + 0.024 * pull,
    0.113 * offer - 0.068 * effort - 0.053 * pull + 0.015 * breath,
    'YXZ',
  )
  facePose({ time: t, gazeX: -0.45 * gaze, gazeY: 0.39 * tilt - lookDown })
  let vowels = 0
  for (const [beat, open] of speech) vowels += open * bell((age - beat) / 0.092)
  jaw.rotation.x = -0.017 - 0.009 * breath - 0.136 * vowels
  jaw.position.z = -0.014 - 0.0041 * vowels
  brows.position.y = 0.141 + 0.0012 * offer + 0.0016 * vowels - 0.0026 * pull
  for (let i = 0; i < arms.length; i++) {
    const limb = arms[i]
    lower[i].amount = walk
    step(limb.side, lower[i], height, phase + i * PI, false, 0, 0)
    limb.arm.rotation.set(0.19 + 0.46 * walk * limb.side * cos(phase), 0, limb.side * 0.13)
    limb.fore.rotation.set(0.39, 0, 0)
    limb.hand.rotation.set(0, 0, 0)
    hands(limb, t, brace, offer, catching, pull, effort, motion)
  }
  lamp.set(0.004 + 1.16 * smoothstep(arrival, 0.27, 0.95), u?.exposure?.value ?? 1, u?.lightOn?.value ?? 0)
}

export function createRescuer(scene, u) {
  const { mat, lamp } = workLight()
  const actor = rescuerModel(mat)
  const { body } = actor
  body.name = '陈有生'
  body.visible = false
  scene.add(body)
  let disposed = false
  function update(s, p, settings, camera, dt) {
    if (disposed) return
    body.visible = !!(s && p && p.room === 'refuge' && camera)
    if (!body.visible) return
    performance(actor, s, p, settings, camera, lamp, u)
  }
  update.dispose = () => {
    if (disposed) return
    disposed = true
    body.removeFromParent()
    body.geometry.dispose()
    body.skeleton.dispose()
    body.material.dispose()
  }
  return update
}
