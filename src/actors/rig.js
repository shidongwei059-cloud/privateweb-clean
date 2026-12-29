import * as T from 'three'

const { PI, sin, cos, abs, exp, pow, min, max } = Math
const TAU = 2 * PI
const { lerp, smoothstep, clamp } = T.MathUtils
const vec = (x, y, z) => new T.Vector3(x, y, z)
const tint = (rgb, factor) => rgb.map((c) => c * factor)
const white = [1, 1, 1],
  hair = [0.022, 0.019, 0.018],
  soot = [0.09, 0.087, 0.08],
  brass = [2.25, 1.34, 0.45]
const silk = [1.7, 1.22, 1.18],
  cold = [1.52, 1.63, 1.67],
  skin = [1.85, 1.07, 0.77]
const panel = (a) => abs(((a / PI + 2.5) % 2) - 1)
const bell = (x) => exp(-x * x)
const sides = [-1, 1]

export {
  PI,
  sin,
  cos,
  abs,
  exp,
  pow,
  min,
  max,
  TAU,
  lerp,
  smoothstep,
  clamp,
  vec,
  tint,
  white,
  hair,
  soot,
  brass,
  silk,
  cold,
  skin,
  panel,
  bell,
  sides,
}

// All the cloth, skin, hair and fittings of a person are one indexed, skinned
// draw. Work in local coordinates at the resting joints, then bind together.
export class Figure {
  constructor(template = null) {
    this.template = template
    this.bones = []
    this.pos = []
    this.idx = []
    this.distant = []
    this.colors = []
    this.surface = []
    this.lifts = []
    this.uv = []
    this.joints = []
    this.weights = []
    this.seams = []
  }

  bone(parent, x, y, z) {
    const b = new T.Bone()
    b.position.set(x, y, z)
    b.rest = b.position.clone()
    b.idInRig = this.bones.length
    this.bones.push(b)
    if (parent) {
      parent.add(b)
      b.rest.add(parent.rest)
    }
    return b
  }

  vertex(b, tile, rgb, p) {
    const { x, y, z, u, v, light = 1, other = b, weight = 0 } = p
    if (p.lift) this.lifts.push(this.pos.length, ...p.lift)
    this.pos.push(x + b.rest.x, y + b.rest.y, z + b.rest.z)
    this.joints.push((p.primary ?? b).idInRig, other.idInRig, 0, 0)
    const influence = Math.round(weight * 65535)
    this.weights.push(65535 - influence, influence, 0, 0)
    this.colors.push(rgb[0] * light, rgb[1] * light, rgb[2] * light)
    // The face behind the veil needs its own close-up texels. Everything
    // remains part of the same draw, including teeth and the animated jaw.
    this.surface.push(
      Math.round(clamp(p.gloss ?? 1, 0, 6) * 42),
      Math.round(clamp(p.glow ?? 0, 0, 3) * 85),
      tile === 9 ? 255 : Math.round(clamp(p.blend ?? 0, 0, 1) * 255),
      tile === 5 || tile === 8 || p.cotton ? 255 : 0,
    )
    const s = clamp(u, 0, 1),
      t = clamp(v, 0, 1)
    if (tile === 9) this.uv.push(s, 1 - t)
    else this.uv.push(((tile % 3) + 0.017 + 0.966 * s) / 3, 1 - (Math.floor(tile / 3) + 0.017 + 0.966 * t) / 3)
  }

  // A loft through elliptical sections, ordered crown to hem. A section is
  // [height, half-width, half-depth, depth offset, sideways offset, shading].
  loft(b, tile, rgb, n, rows, sculpt, start = -PI, sweep = TAU, fine = false) {
    if (this.template) return
    const base = this.pos.length / 3
    for (let j = 0; j < rows.length; j++) {
      const [y, rx, rz = rx, cz = 0, cx = 0, light = 1] = rows[j]
      const k = this.pos.length / 3
      if (sweep === TAU) this.seams.push(k, k + n)
      for (let i = 0; i <= n; i++) {
        const a = start + (sweep * i) / n
        const p = {
          x: cx + rx * sin(a),
          y,
          z: cz - rz * cos(a),
          light,
          u: 1 - i / n,
          v: j / (rows.length - 1),
        }
        if (sculpt) sculpt(p, a, j)
        this.vertex(b, tile, rgb, p)
        if (i && j) this.idx.push(k + i - n - 2, k + i - n - 1, k + i, k + i - n - 2, k + i, k + i - 1)
      }
    }
    // Far silhouettes use the exact same vertices, joint weights, texture
    // seams and morph poses. Sample fewer rings and omit isolated flyaways.
    if (fine) return
    const stride = n > 42 ? 3 : n >= 7 ? 2 : 1
    const drop = rows.length > 35 ? (n >= 14 ? 3 : 1) : rows.length > 4 ? 2 : 1
    for (let j = 0; j < rows.length - 1; j += drop) {
      const a = base + j * (n + 1)
      const b = base + min(j + drop, rows.length - 1) * (n + 1)
      for (let i = 0; i < n; i += stride) {
        const r = min(i + stride, n)
        this.distant.push(a + i, a + r, b + r, a + i, b + r, b + i)
      }
    }
  }

  // Sweep a tapered strand, seam or finger along its centreline.
  strand(b, tile, rgb, points, n = 5, shade) {
    if (this.template) return
    const path = points.map(([x, y, z]) => vec(x, y, z))
    let axis = vec(1, 0, 0),
      across = vec()
    this.loft(
      b,
      tile,
      rgb,
      n,
      points,
      (p, a, j) => {
        if (a === -PI) {
          const along = path[min(path.length - 1, j + 1)]
            .clone()
            .sub(path[max(0, j - 1)])
            .normalize()
          if (abs(along.dot(axis)) > 0.99) axis = abs(along.y) < 0.85 ? vec(0, 1, 0) : vec(0, 0, 1)
          axis.addScaledVector(along, -axis.dot(along)).normalize()
          across.crossVectors(along, axis)
        }
        const r = points[j][3]
        const q = path[j]
          .clone()
          .addScaledVector(axis, r * sin(a))
          .addScaledVector(across, -r * cos(a))
        p.x = q.x
        p.y = q.y
        p.z = q.z
        p.light = points[j][4] ?? 1
        if (shade) shade(p, a, j)
      },
      -PI,
      TAU,
      points.every((p) => p[3] < 0.0023),
    )
  }

  form(b, tile, rgb, x, y, z, w, h, d, n = 10, rows = 6, surface) {
    if (this.template) return
    this.loft(
      b,
      tile,
      rgb,
      n,
      Array.from({ length: rows + 1 }, (_, i) => {
        const a = (PI * i) / rows
        return [y + h * cos(a), w * sin(a), d * sin(a), z, x]
      }),
      surface &&
        ((p) => {
          p.glow = surface.glow
          p.gloss = surface.gloss
        }),
    )
  }

  geometry() {
    if (this.template) return fromTemplate(this.template)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    const uv = Uint16Array.from(this.uv, (x) => Math.round(x * 65535))
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    geo.setAttribute('patina', new T.Uint8BufferAttribute(this.surface, 4, true))
    geo.setAttribute('skinIndex', new T.Uint8BufferAttribute(this.joints, 4))
    geo.setAttribute('skinWeight', new T.Uint16BufferAttribute(this.weights, 4, true))
    geo.setIndex(this.idx)
    if (this.lifts.length) {
      // Preserve the changing normals in the pleats as the hem folds back.
      // Bake the two poses once. Skinning runs after cloth interpolation.
      const rest = geo.getAttribute('position')
      const raised = rest.clone()
      for (let i = 0; i < this.lifts.length; i += 4) {
        const offset = this.lifts[i]
        for (let c = 0; c < 3; c++) raised.array[offset + c] += this.lifts[i + 1 + c]
      }
      geo.setAttribute('position', raised)
      geo.computeVertexNormals()
      geo.morphAttributes.position = [raised]
      geo.morphAttributes.normal = [geo.getAttribute('normal')]
      geo.deleteAttribute('normal')
      geo.setAttribute('position', rest)
    }
    geo.computeVertexNormals()
    const normals = geo.getAttribute('normal')
    for (let i = 0; i < this.seams.length; i += 2) {
      const a = this.seams[i],
        b = this.seams[i + 1]
      for (const field of [normals, ...(geo.morphAttributes.normal || [])]) {
        const n = vec().fromBufferAttribute(field, a).add(vec().fromBufferAttribute(field, b)).normalize()
        field.setXYZ(a, n.x, n.y, n.z)
        field.setXYZ(b, n.x, n.y, n.z)
      }
    }
    const combined = new Uint16Array(this.idx.length + this.distant.length)
    combined.set(this.idx)
    combined.set(this.distant, this.idx.length)
    geo.setIndex(new T.BufferAttribute(combined, 1))
    geo.setDrawRange(0, this.idx.length)
    return geo
  }

  bind(material) {
    const mesh = new T.SkinnedMesh(this.geometry(), material)
    mesh.add(this.bones[0])
    mesh.bind(new T.Skeleton(this.bones))
    mesh.boundingSphere = new T.Sphere(vec(0, 0.9, 0), 1.72)
    return mesh
  }
}

// A worker can prepare immutable data without a WebGL context. Keep each
// instance's bones, draw range, GPU lifetime and material independent.
export function skinTemplate(geometry) {
  const data = { full: geometry.drawRange.count, index: geometry.index.array, fields: {} }
  for (const [key, attr] of Object.entries(geometry.attributes))
    data.fields[key] = [attr.array, attr.itemSize, attr.normalized]
  const morph = geometry.morphAttributes
  if (morph.position) data.raised = [morph.position[0].array, morph.normal[0].array]
  return data
}

function fromTemplate({ index, fields, full, raised }) {
  const geo = new T.BufferGeometry()
  for (const [key, attrs] of Object.entries(fields)) geo.setAttribute(key, new T.BufferAttribute(...attrs))
  if (raised) {
    geo.morphAttributes.position = [new T.BufferAttribute(raised[0], 3)]
    geo.morphAttributes.normal = [new T.BufferAttribute(raised[1], 3)]
  }
  geo.setIndex(new T.BufferAttribute(index, 1))
  geo.setDrawRange(0, full)
  return geo
}
