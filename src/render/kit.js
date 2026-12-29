import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// The room shader consumes a single vertex layout, regardless of the source shape.
const finishes = [
  'paint',
  'wall',
  'plaster',
  'wood',
  'steel',
  'wet',
  'floor',
  'tile',
  'light',
  'glass',
  'window',
  'sign',
  'polish',
  'paper',
  'linen',
  'silk',
  'family',
  'tv',
  'shroud',
  'water',
  'vinyl',
  'frame',
  'ring',
  'concrete',
]
export const finishIndex = new Map(finishes.map((name, i) => [name, i]))
const up = new T.Vector3(0, 1, 0)
const v = (p) => new T.Vector3(...p)
const color = new T.Color()
const matrix = new T.Matrix4()
export function builder() {
  const groups = { surface: [], cloth: [], floor: [] }
  const offsets = { surface: 0, cloth: 0, floor: 0 }
  const joints = {}
  const labels = [],
    contacts = [],
    flames = []
  const transforms = new T.Matrix4()
  function add(geometry, pos, tint = 0xffffff, kind = 'paint', value = 0, rot = [0, 0, 0], scale = [1, 1, 1]) {
    const q = rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot))
    matrix.compose(v(pos), q, v(scale)).premultiply(transforms)
    const g = new T.BufferGeometry()
    const a = geometry.attributes
    const count = a.position.count
    if (!a.normal) geometry.computeVertexNormals()
    g.setAttribute('position', a.position.clone())
    g.setAttribute('normal', a.normal.clone())
    g.setAttribute('uv', a.uv?.clone() ?? new T.BufferAttribute(new Float32Array(count * 2), 2))
    if (geometry.index) g.setIndex(geometry.index.clone())
    else g.setIndex(Array.from({ length: count }, (_, i) => i))
    g.applyMatrix4(matrix)
    const colors = new Float32Array(3 * count)
    const tags = new Float32Array(2 * count)
    color.set(tint).convertLinearToSRGB()
    const index = finishIndex.get(kind)
    if (index === undefined) throw new Error('Unknown room finish ' + kind)
    for (let i = 0; i < count; i++) {
      color.toArray(colors, i * 3)
      tags[2 * i] = index
      tags[2 * i + 1] = value
    }
    g.setAttribute('tint', new T.BufferAttribute(colors, 3))
    g.setAttribute('info', new T.BufferAttribute(tags, 2))
    const group = ['linen', 'silk', 'shroud', 'paper', 'sign'].includes(kind)
      ? 'cloth'
      : (kind === 'floor' || kind === 'water' || kind === 'tile') && pos[1] < 0.05
        ? 'floor'
        : 'surface'
    groups[group].push(g)
    offsets[group] += count
  }
  // Parts stay in their original batch and vertex order for the offline bake.
  // Keep only index ranges and the world-space hinge, never a second mesh.
  function articulate(name, build, pivot) {
    if (!name) return build()
    const start = { ...offsets },
      wick = flames.length
    build()
    const ranges = []
    for (const group of Object.keys(groups)) {
      const count = offsets[group] - start[group]
      if (count) ranges.push({ group, start: start[group], count })
    }
    joints[name] = {
      ranges,
      pivot: pivot && v(pivot).applyMatrix4(transforms),
      wick: flames.length > wick ? wick : null,
    }
  }
  function box(x, y, z, w, h, d, c, k, rot, value = 0) {
    add(new T.BoxGeometry(w, h, d), [x, y, z], c, k, value, rot)
  }
  const ball = new T.SphereGeometry(1, 14, 10)
  function ell(x, y, z, w, h, d, c, k, rot, value = 0.2) {
    add(ball, [x, y, z], c, k, value, rot, [w, h, d])
  }
  function rod(a, b, r, c, k, r2 = r, shine = 0.45, segments = 10) {
    const axis = v(b).sub(v(a)),
      length = axis.length()
    if (length < 0.000001) return
    const mid = v(a).addScaledVector(axis, 0.5)
    const q = new T.Quaternion().setFromUnitVectors(up, axis.normalize())
    add(new T.CylinderGeometry(r2, r, length, segments), mid.toArray(), c, k, shine, q)
  }
  function wire(points, r, c, k) {
    const path = new T.CatmullRomCurve3(points.map(v))
    add(new T.TubeGeometry(path, Math.max(6, points.length * 3), r, 6, false), [0, 0, 0], c, k, 0.35)
  }
  function sign(text, x, y, z, w, h, yaw = 0, fg = '#29201b', bg = '#c5b691', tilt = 0) {
    const label = { text: String(text), fg, bg, aspect: w / h }
    let i = labels.findIndex(
      (l) => l.text === label.text && l.fg === fg && l.bg === bg && Math.abs(l.aspect - w / h) < 0.08,
    )
    if (i === -1) i = labels.push(label) - 1
    if (i > 63) throw new Error('Room signage atlas is full')
    add(new T.PlaneGeometry(w, h), [x, y, z], 0xffffff, 'sign', i, [0, yaw, tilt, 'YXZ'])
  }
  function shadow(x, z, w, d, opacity = 0.8) {
    contacts.push([x, z, w, d, opacity])
  }
  function flame(x, y, z, size = 0.14) {
    flames.push([x, y, z, size])
  }
  function finish() {
    const geometry = {}
    for (const [name, parts] of Object.entries(groups)) {
      if (!parts.length) continue
      const g = mergeGeometries(parts)
      g.computeBoundingSphere()
      geometry[name] = g
      parts.length = 0
    }
    return { geometry, labels, contacts, flames, joints }
  }
  return { add, box, ell, rod, wire, sign, shadow, flame, finish, transforms, articulate }
}
