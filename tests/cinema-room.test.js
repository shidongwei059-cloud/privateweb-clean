import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { clear, radius } from '../src/game/world.js'
import { builder } from '../src/render/kit.js'
import { mechanisms } from '../src/render/mechanics.js'
import { reelFrame } from '../src/render/cinema-film.js'
import { layout, furnish } from '../src/rooms/cinema.js'

test('the centre and side aisles connect both cross aisles and every row', () => {
  const front = -5.61,
    rear = 7.3
  for (const x of [-5.28, 0, 5.28]) {
    assert.ok(clear('cinema', { x, z: front }, { x, z: rear }, radius, true), 'aisle at ' + x)
  }
  const rows = layout.blocks.filter(([x, , width, depth]) => x > 0 && width > 3 && depth < 1).map(([, z]) => z)
  assert.equal(rows.length, 7)
  for (const z of [front, rear, ...rows.slice(1).map((z, i) => (z + rows[i]) / 2)]) {
    assert.ok(clear('cinema', { x: -5.28, z }, { x: 5.28, z }, radius, true), 'crossing at ' + z)
  }
})

test('the full picture is visible from the foyer entrance and the projector port', () => {
  const kit = builder()
  furnish(kit)
  const { geometry } = kit.finish()
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const meshes = Object.values(geometry).map((g) => new T.Mesh(g, material))
  const [x, z] = layout.spawn
  const viewer = new T.Vector3(x, 1.575, z)
  const lens = new T.Vector3(0, 4.551, 8.95)
  for (const eye of [viewer, lens]) {
    for (const x of [-3.9, 0, 3.9])
      for (const y of [1.69, 3.45, 5.37]) {
        const direction = new T.Vector3(x, y, -8.98).sub(eye)
        const far = direction.length()
        const ray = new T.Raycaster(eye, direction.normalize(), 0, far)
        assert.equal(ray.intersectObjects(meshes).length, 0, 'obstructed at ' + [x, y])
      }
  }
})

test('seat 7-4 folds down under the paper fish and resets on a fresh playthrough', () => {
  const kit = builder()
  furnish(kit)
  const { geometry, joints } = kit.finish()
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  const meshes = Object.values(geometry).map((g) => new T.Mesh(g, material))
  const animate = mechanisms('cinema', geometry, joints, { lampRGB: { value: [] }, wickTime: { value: 0 } })
  // Look straight down through the centre of the paper cutout.
  const ray = new T.Raycaster(new T.Vector3(1.955, 1.1, 5.477), new T.Vector3(0, -1, 0))
  const surface = (mic, time, motion = true) => {
    animate({ time, flags: { mic }, micAt: 0 }, {}, { motion })
    return ray.intersectObjects(meshes)[0].point.y
  }
  const floor = surface(false, 0)
  assert.ok(floor < 0.01)
  assert.equal(surface(true, 0.1), floor)
  assert.ok(surface(true, 0.52) > 0.6)
  const open = surface(true, 0.91)
  assert.ok(open > 0.44 && open < 0.459)
  assert.equal(surface(false, 1), floor)
  assert.equal(surface(true, 0, false), open)
  assert.equal(surface(true, 120), open)
})

test('film cuts stay synchronized at both frame rates and with reduced motion', () => {
  for (const [shot, start, end] of [
    [0, -1, 0],
    [1, 0, 5.5],
    [2, 5.5, 10],
    [3, 10, 15.5],
    [4, 15.5, 18],
  ]) {
    const still = reelFrame(start, false, false)
    assert.equal(still.shot, shot)
    assert.deepEqual(still, reelFrame(end - 0.01, false, true))
    if (shot) assert.ok(still.frame >= start && still.frame < end)
    for (const low of [true, false]) {
      assert.equal(reelFrame(start, true, low).shot, shot)
      assert.equal(reelFrame(end - 0.01, true, low).shot, shot)
    }
  }
  assert.equal(reelFrame(0.1, true, false).frame, 1 / 12)
  assert.equal(reelFrame(0.1, true, true).frame, 0)
})
