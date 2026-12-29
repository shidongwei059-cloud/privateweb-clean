import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Figure } from '../src/actors/rig.js'
import { head } from '../src/actors/head.js'
import { coat } from '../src/actors/wardrobe.js'

function makeHead(dead, variant = 0) {
  const g = new Figure()
  const skull = g.bone(null, 0, 0, 0)
  const update = head(g, skull, dead, variant)
  const mesh = g.bind(new MeshBasicMaterial({ side: DoubleSide }))
  const pose = (state) => {
    update(state)
    mesh.updateMatrixWorld(true)
  }
  // Locate landmarks in the bind pose. These follow the rendered skin weights,
  // so a correct bone rotation with detached geometry would still fail.
  const landmark = (x, y, z) => {
    const target = new Vector3(x, y, z)
    const pos = mesh.geometry.attributes.position
    const candidate = new Vector3()
    let index,
      nearest = 0.004
    for (let i = 0; i < pos.count; i++) {
      const d = candidate.fromBufferAttribute(pos, i).distanceTo(target)
      if (d < nearest) {
        index = i
        nearest = d
      }
    }
    assert.ok(index !== undefined, 'missing facial landmark')
    return () => mesh.getVertexPosition(index, new Vector3())
  }
  return { mesh, pose, landmark }
}

test('every portrait stays in a single indexed skin with valid weights and a soft temple transition', () => {
  for (const [dead, variant] of [
    [true, 0],
    [false, 0],
    [false, 1],
    [false, 2],
    [false, 3],
  ]) {
    const { mesh, pose } = makeHead(dead, variant)
    const { geometry, skeleton } = mesh
    const { position, normal, skinIndex, skinWeight, patina } = geometry.attributes
    assert.ok(position.count <= 9200)
    assert.ok(geometry.index.array.every((i) => i < position.count))
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(normal.array.every(Number.isFinite))
    assert.ok(skinIndex.array.every((i) => i < skeleton.bones.length))
    assert.ok(patina.array.some((v, i) => i % 4 === 2 && v > 0 && v < 255))
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-6)
    }
    pose({ time: 4.1, speed: 2, hit: 0.9, attack: 0.52, dying: 0.25, fear: 0.93, gazeX: -0.4, gazeY: 0.24 })
    assert.ok(skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
    assert.equal(geometry.groups.length, 0)
  }
})

test('the eyes follow local gaze and a downed ally closes both lids', () => {
  const { pose, landmark } = makeHead(false)
  const iris = landmark(0.032, 0.123, -0.085)
  const upper = landmark(0.032, 0.128, -0.086)
  const lower = landmark(0.032, 0.118, -0.086)
  pose({})
  const neutral = iris()
  const gap = upper().y - lower().y
  assert.ok(gap > 0.007)
  pose({ gazeX: 0.35, gazeY: 0.2 })
  assert.ok(iris().x > neutral.x + 0.003 && iris().y > neutral.y + 0.0015)
  pose({ down: true })
  assert.ok(upper().y - lower().y < 0.001)
})

test('the drowned worker opens the jaw, snaps sideways and recovers with a closed throat surface', () => {
  const { mesh, pose, landmark } = makeHead(true)
  const lower = landmark(-0.001, 0, -0.092)
  const upper = landmark(0.002, 0.057, -0.096)
  pose({})
  const start = lower(),
    fixed = upper()
  pose({ attack: 0.4, fear: 1 })
  const wide = lower()
  assert.ok(wide.y < start.y - 0.012)
  for (const y of [0.014, 0.026, 0.036]) {
    const sight = new Raycaster(new Vector3(0, y, -0.235), new Vector3(0, 0, 1))
    const hit = sight.intersectObject(mesh)[0]
    assert.ok(hit && hit.point.z < -0.046 && hit.point.z > -0.073)
  }
  pose({ attack: 0.65 })
  assert.ok(lower().y > start.y + 0.018)
  assert.ok(Math.abs(lower().x - wide.x) > 0.003)
  assert.ok(fixed.distanceTo(upper()) < 0.001)
  pose({ attack: 1 })
  assert.ok(start.distanceTo(lower()) < 1e-5)
})

test('at striking distance the neck stays behind the open mouth even with the skull tilted back', () => {
  const g = new Figure()
  const hip = g.bone(null, 0, 0.91, 0)
  const spine = g.bone(hip, 0, 0.23, 0)
  const skull = g.bone(spine, 0, 0.393, -0.032)
  const update = head(g, skull, true)
  const endOfHead = g.pos.length / 3
  coat(g, hip, spine, true, 0, skull)
  const mesh = g.bind(new MeshBasicMaterial({ side: DoubleSide }))
  for (const [attack, pitch] of [
    [0.28, 0.63],
    [0.42, 0.53],
  ]) {
    update({ time: 1.15, attack, fear: 1 })
    skull.rotation.set(pitch, -0.21, -0.2)
    mesh.updateMatrixWorld(true)
    for (const y of [0.015, 0.025, 0.035]) {
      const origin = skull.localToWorld(new Vector3(0, y, -0.235))
      const direction = new Vector3(0, 0, 1).transformDirection(skull.matrixWorld)
      const hit = new Raycaster(origin, direction).intersectObject(mesh)[0]
      assert.ok(hit && hit.face.a < endOfHead, 'torso visible through the throat')
    }
  }
})
