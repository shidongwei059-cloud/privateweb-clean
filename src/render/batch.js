import { BoxGeometry, CylinderGeometry, BufferAttribute, BufferGeometry, Matrix3, Vector3, Color } from 'three'

// Retain only the source mesh and a snapshot of its placement until assembly.
// Repeated primitives share their source arrays. The renderer never sees the
// individual parts and moving mechanisms keep their original vertex offsets.
const tint = new Color()
export function part(shape, matrix, color, kind, value) {
  if (!shape.attributes.normal) shape.computeVertexNormals()
  return {
    shape,
    transform: matrix.clone(),
    rgb: typeof color === 'number' ? color : tint.set(color).getHex(),
    kind,
    value,
  }
}

// Each build owns its small cache, including primitives reused by many corridor sections.
export function shapePool() {
  const primitives = new Map()
  return function primitive(type, dimensions) {
    const key = type + dimensions.join('/')
    let g = primitives.get(key)
    if (!g) {
      g = type === 'box' ? new BoxGeometry(...dimensions) : new CylinderGeometry(...dimensions)
      primitives.set(key, g)
    }
    return g
  }
}

export function batch(parts) {
  let vertices = 0,
    indices = 0
  for (const { shape } of parts) {
    vertices += shape.attributes.position.count
    indices += shape.index?.count ?? shape.attributes.position.count
  }
  const points = new Float32Array(vertices * 3)
  const normals = new Float32Array(vertices * 3)
  const uv = new Float32Array(vertices * 2)
  const colors = new Uint8Array(vertices * 3)
  const tags = new Float32Array(vertices * 2)
  const faces = vertices <= 65535 ? new Uint16Array(indices) : new Uint32Array(indices)
  const normalMatrix = new Matrix3()
  const v = new Vector3()
  let offset = 0,
    startIndex = 0
  for (const { shape, transform, rgb, kind, value } of parts) {
    const { position, normal, uv: tex } = shape.attributes
    normalMatrix.getNormalMatrix(transform)
    for (let j = 0; j < position.count; j++) {
      const k = offset + j
      v.fromBufferAttribute(position, j)
        .applyMatrix4(transform)
        .toArray(points, 3 * k)
      v.fromBufferAttribute(normal, j)
        .applyNormalMatrix(normalMatrix)
        .toArray(normals, 3 * k)
      colors[k * 3] = rgb >>> 16
      colors[k * 3 + 1] = rgb >>> 8
      colors[k * 3 + 2] = rgb
      tags[k * 2] = kind
      tags[k * 2 + 1] = value
    }
    if (tex) uv.set(tex.array, offset * 2)
    if (shape.index) {
      const index = shape.index.array
      for (let j = 0; j < index.length; j++) faces[startIndex++] = offset + index[j]
    } else {
      for (let j = 0; j < position.count; j++) faces[startIndex++] = offset + j
    }
    offset += position.count
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(points, 3))
  g.setAttribute('normal', new BufferAttribute(normals, 3))
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  g.setAttribute('tint', new BufferAttribute(colors, 3, true))
  g.setAttribute('info', new BufferAttribute(tags, 2))
  g.setIndex(new BufferAttribute(faces, 1))
  g.computeBoundingSphere()
  return g
}
