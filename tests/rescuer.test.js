import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Texture, TextureLoader, Vector3 } from 'three'
import { createRescuer } from '../src/render/rescuer.js'

function fixture(t) {
  t.mock.method(TextureLoader.prototype, 'load', () => new Texture())
  const scene = new Scene()
  const update = createRescuer(scene, {})
  const [body] = scene.children
  const camera = { position: new Vector3(0.5, 1.14, -4.18) }
  const player = { room: 'refuge' }
  const state = { time: 0, flags: { petal: false }, petalAt: 0 }
  function pose(time, motion = true) {
    state.time = time
    update(state, player, { motion }, camera, 1 / 60)
    body.updateMatrixWorld()
    body.skeleton.update()
  }
  return { scene, update, body, camera, pose, player, state }
}

test('the rescue uses one skinned actor, can resume at the hatch and releases its resources', (t) => {
  const { scene, update, body, pose, player, state } = fixture(t)
  assert.equal(scene.children.length, 1)
  assert.ok(body.isSkinnedMesh)
  assert.equal(body.visible, false)
  pose(4)
  assert.ok(body.position.z < -8)
  state.flags.petal = true
  pose(1)
  assert.ok(body.position.z > -8 && body.position.z < -6.4)
  delete state.petalAt
  pose(12, false)
  assert.ok(Math.abs(body.position.z + 6.34) < 0.1)
  const bones = body.skeleton.boneMatrices.slice()
  pose(12, false)
  assert.deepEqual(body.skeleton.boneMatrices, bones)
  player.room = 'zero'
  pose(15)
  assert.equal(body.visible, false)
  const freed = []
  for (const asset of [body.material, body.geometry]) asset.addEventListener('dispose', () => freed.push(asset))
  update.dispose()
  update.dispose()
  assert.equal(freed.length, 2)
  assert.equal(scene.children.length, 0)
})

test('the offered hand and the supporting hand clear the sill and lift together', (t) => {
  const { body, pose, player, state, camera, update } = fixture(t)
  const hands = body.skeleton.bones.filter((b) => b.children.length === 5)
  assert.equal(hands.length, 2)
  const joints = new Set()
  for (const hand of hands) hand.parent.parent.traverse((b) => joints.add(b.idInRig))
  const { skinIndex } = body.geometry.attributes
  const armVertices = []
  for (let i = 0; i < skinIndex.count; i++) if (joints.has(skinIndex.getX(i))) armVertices.push(i)
  const point = new Vector3()
  function clearance(time) {
    pose(time)
    let front = -Infinity
    for (const i of armVertices) {
      body.getVertexPosition(i, point).applyMatrix4(body.matrixWorld)
      front = Math.max(front, point.z)
      if (point.z > -5.868) assert.ok(point.y >= 1.18, 'wrist passed through sill at ' + time)
      if (point.z > -5.8) assert.ok(Math.abs(point.x - 0.5) < 0.36 && point.y < 1.83)
    }
    return front
  }
  state.flags.petal = true
  for (let i = 0; i <= 16; i++) clearance(1.35 + i * 0.055)
  assert.ok(clearance(4) > -5.5)
  const wrists = hands.map((h) => h.getWorldPosition(new Vector3()))
  assert.ok(wrists[0].y > wrists[1].y + 0.04)
  player.climbing = 4
  camera.position.set(0.5, 1.51, -5.12)
  const jaw = body.skeleton.bones.find((b) => b.position.y === 0.069)
  pose(4.49)
  assert.ok(jaw.rotation.x < -0.11)
  pose(4.94)
  assert.ok(jaw.rotation.x > -0.04)
  for (let i = 0; i <= 11; i++) clearance(4.7 + i * 0.17)
  assert.ok(clearance(6.28) > -5.37)
  assert.ok(clearance(7.38) < -5.46)
  update.dispose()
})
