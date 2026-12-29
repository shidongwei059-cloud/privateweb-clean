import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { buildRoom, packRoom, unpackRoom } from '../src/render/room-model.js'
import { rooms } from '../src/game/world.js'

// Use the shipped furniture, not copies of its measurements. A random drop can
// be an ammo box, a med kit or a tape. Clue locations can hold a note or tape.
const footprints = {
  clue: [0.246, 0.314, 0.061],
  photo: [0.315, 0.261, 0.061],
  loot1: [0.25, 0.17, 0.14],
  loot2: [0.25, 0.17, 0.14],
  box: [0.44, 0.29, 0.23],
  gun: [0.36, 0.26, 0.09],
}
test('all 30 interior pickups have solid support and clearance at their centers and edges', () => {
  const probe = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const material = new MeshBasicMaterial({ side: DoubleSide })
  let count = 0
  for (const [room, { furnish, layout }] of Object.entries(rooms)) {
    const source = buildRoom(room, furnish)
    const { data, transfer } = packRoom(source)
    const { geometry, joints } = unpackRoom(structuredClone(data, { transfer }))
    assert.ok(transfer.every((buffer) => buffer.byteLength === 0))
    assert.deepEqual(joints, source.joints)
    for (const mesh of Object.values(geometry)) {
      assert.ok(mesh.boundingSphere?.radius > 0)
      assert.ok(mesh.index.count > 0)
      assert.equal(mesh.attributes.bakeUV.count, mesh.attributes.position.count)
      assert.ok(mesh.attributes.bakeUV.normalized && mesh.attributes.bakeUV.array instanceof Uint16Array)
      assert.ok(mesh.attributes.tint.normalized && mesh.attributes.tint.array instanceof Uint8Array)
      assert.equal(mesh.attributes.tint.count, mesh.attributes.position.count)
    }
    const furniture = Object.values(geometry).map((geo) => new Mesh(geo, material))
    for (const [spot, [x, y, z, yaw = 0]] of Object.entries(layout.spots)) {
      let type = spot
      if (room === 'home' && spot === 'clue') type = 'photo'
      if (spot === 'cache') type = room === 'home' ? 'box' : 'gun'
      if (!Object.hasOwn(footprints, type)) continue
      count++
      const [w, d, height] = footprints[type]
      const c = Math.cos(yaw),
        s = Math.sin(yaw)
      probe.far = height + 0.014
      for (const u of [-0.46, 0, 0.46])
        for (const v of [-0.46, 0, 0.46]) {
          probe.ray.origin.set(x + c * w * u + s * d * v, y + height, z + c * d * v - s * w * u)
          const top = probe.intersectObjects(furniture, false)[0]?.point.y
          assert.ok(
            Math.abs(top - y) < 0.009,
            room + ' / ' + spot + ' expected support at y=' + y + ', found ' + top,
          )
        }
    }
    for (const mesh of furniture) mesh.geometry.dispose()
  }
  material.dispose()
  assert.equal(count, 30)
})
