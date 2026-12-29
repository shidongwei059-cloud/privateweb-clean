import { BufferGeometry, BufferAttribute, Vector3, Sphere } from 'three'
import { builder } from './kit.js'
import { prepareBake } from './baked.js'
import { lightGrid } from './grid.js'

// Both paths use the same geometry and deterministic lightmap coordinates.
// No GPU resources are touched until the player actually enters this room.
export function buildRoom(id, furnish) {
  const kit = builder()
  furnish(kit)
  const model = kit.finish()
  const { charts } = prepareBake(id, model.geometry)
  lightGrid(model.geometry, model.joints, charts)
  return model
}

// Transfer the packed arrays, not their individual vertices or paint commands.
// No second copy of the meshes is retained by the worker.
export function packRoom({ geometry, ...props }) {
  const transfer = []
  function packAttribute({ itemSize, array, normalized }) {
    transfer.push(array.buffer)
    return { itemSize, array, normalized }
  }
  const groups = {}
  for (const [key, g] of Object.entries(geometry)) {
    const attributes = {}
    for (const [name, a] of Object.entries(g.attributes)) attributes[name] = packAttribute(a)
    groups[key] = { index: packAttribute(g.index), attributes, sphere: g.boundingSphere }
  }
  return { data: { groups, ...props }, transfer }
}

export function unpackRoom({ groups, ...props }) {
  const geometry = {}
  const read = ({ itemSize, array, normalized }) => new BufferAttribute(array, itemSize, normalized)
  for (const [key, { index, attributes, sphere }] of Object.entries(groups)) {
    const g = new BufferGeometry()
    g.setIndex(read(index))
    for (const [name, a] of Object.entries(attributes)) g.setAttribute(name, read(a))
    if (sphere) g.boundingSphere = new Sphere(new Vector3().copy(sphere.center), sphere.radius)
    geometry[key] = g
  }
  for (const joint of Object.values(props.joints)) {
    if (joint.pivot) joint.pivot = new Vector3().copy(joint.pivot)
  }
  return { geometry, ...props }
}
