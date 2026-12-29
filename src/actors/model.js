import { Figure, sides, skinTemplate } from './rig.js'
import { head } from './head.js'
import { coat, arm, legs, weddingDress } from './wardrobe.js'
import { veilAndHair } from './veil.js'
import { patientRig } from './patient.js'

// Three apparitions and at most four investigators. Only immutable vertex
// data is shared, including between the live cast and the security tape.
const library = new Map()
export const skinId = (type, variant) => (type === 'ally' ? 'ally' + (variant & 3) : type)
export const hasSkin = (id) => library.has(id)
export const rememberSkin = (id, data) => library.set(id, data)
export function figure(type, variant = 0) {
  const dead = type === 'drowned',
    bride = type === 'bride'
  const g = new Figure(library.get(skinId(type, variant)))
  if (type === 'patient') return patientRig(g)
  const hip = g.bone(null, 0, 0.91, 0)
  const spine = g.bone(hip, 0, 0.23, 0)
  const skull = g.bone(spine, 0, 0.393, -0.032)
  const neck = dead ? g.bone(spine, 0, 0.393, -0.032) : skull
  const arms = sides.map((s) => arm(g, spine, s, dead, bride, variant))
  const lower = bride ? null : sides.map((s) => legs(g, hip, s, dead))
  let gown, facePose, beltPose
  if (bride) gown = { train: weddingDress(g, hip, spine), ...veilAndHair(g, skull) }
  else {
    facePose = head(g, skull, dead, variant)
    beltPose = coat(g, hip, spine, dead, variant, skull, neck)
  }
  return { g, hip, spine, skull, neck, arms, lower, gown, facePose, beltPose }
}

// Run in the same worker that prepares the next room. Transfer typed
// arrays, without serializing thousands of vertices on the rendering thread.
export function prepareSkin(id) {
  const ally = id.startsWith('ally')
  const { g } = figure(ally ? 'ally' : id, ally ? Number(id.slice(4)) : 0)
  // A transfer detaches its buffers. If the caller already has a live
  // template, never transfer the storage used by its existing meshes.
  const data = g.template ? structuredClone(g.template) : skinTemplate(g.geometry())
  const arrays = [data.index, ...Object.values(data.fields).map((a) => a[0]), ...(data.raised ?? [])]
  return { data, transfer: arrays.map((a) => a.buffer) }
}
