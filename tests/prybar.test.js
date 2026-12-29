import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { pryDuration } from '../src/game/equipment.js'
import { prybar } from '../src/render/prybar.js'

const player = { weapon: 'bar', lastSwing: -10, lastPry: -10, lastSwap: -10, torch: true }

// Capture the actual camera and mesh transforms without requiring a WebGL
// device in the logic suite. The host must retain the main scene's colour.
function fixture(width = 1440, height = 810) {
  const weapon = prybar()
  let mesh,
    camera,
    cleared = false
  const renderer = {
    domElement: { width, height },
    autoClear: true,
    clearDepth() {
      cleared = true
    },
    render(scene, cam) {
      assert.equal(this.autoClear, false)
      assert.ok(cleared)
      assert.equal(scene.children.length, 1)
      mesh = scene.children[0]
      scene.updateMatrixWorld()
      camera = cam
    },
  }
  function pose(time, props = {}, settings, motion) {
    mesh = null
    cleared = false
    weapon.draw(renderer, { time }, { ...player, ...props }, settings, motion)
    assert.equal(renderer.autoClear, true)
    assert.equal(cleared, !!mesh)
    if (!mesh) return null
    const tip = mesh.localToWorld(mesh.geometry.userData.claw.clone())
    const crown = mesh.localToWorld(new Vector3(0, 30, 0))
    return {
      mesh,
      tip,
      projected: tip.clone().project(camera),
      impact: crown.project(camera),
      hand: mesh.position.clone(),
    }
  }
  return { renderer, weapon, pose }
}

test('the bar is a single indexed mesh and leaves no overlay on hidden or ineligible frames', () => {
  const { weapon, renderer, pose } = fixture()
  weapon.draw(renderer, null, player)
  weapon.draw(renderer, { time: 0 }, null)
  const { mesh } = pose(0)
  const g = mesh.geometry
  assert.ok(g.index.count > 0 && g.index.count < 3 * 12000)
  assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
  assert.equal(g.groups.length, 0)
  for (const props of [
    { hidden: true },
    { down: true },
    { offline: true },
    { weapon: 'gun' },
    { weapon: 'gun', lastPry: 2 },
  ])
    assert.equal(pose(1, props), null)
  assert.equal(pose(pryDuration, { weapon: 'gun', lastPry: 0 }), null)
  assert.equal(pose(3).mesh, mesh)
  renderer.render = () => {
    throw Error('context lost')
  }
  assert.throws(() => weapon.draw(renderer, { time: 0 }, player), /context lost/)
  assert.equal(renderer.autoClear, true)
})

test('the claw stays left of the reticle at rest, swings through it and settles on both layouts', () => {
  for (const [width, height] of [
    [1440, 810],
    [844, 390],
    [568, 320],
  ]) {
    const { pose } = fixture(width, height)
    const idle = pose(0)
    assert.ok(idle.projected.x < -0.15 && idle.projected.x > -0.76)
    assert.ok(idle.projected.y > -0.64 && idle.projected.y < 0.67)
    const attack = { lastSwing: 0 }
    const hit = pose(0.14, attack)
    assert.ok(Math.hypot(hit.impact.x, hit.impact.y) < 0.12)
    assert.ok(pose(0.71, attack).hand.distanceTo(idle.hand) < 0.3)
    const reduced = pose(0.14, attack, { motion: false }, { sway: 1, bob: 1 })
    assert.ok(reduced.hand.distanceTo(idle.hand) < 0.45 * hit.hand.distanceTo(idle.hand))
    assert.ok(pose(1, { lastSwap: 1 }).hand.y < idle.hand.y - 10)
    assert.ok(pose(1.32, { lastSwap: 1 }).hand.distanceTo(idle.hand) < 0.3)
  }
})

test('prying while holding the flare gun rotates around a fixed fulcrum and returns the gun', () => {
  const { pose } = fixture()
  const pry = { weapon: 'gun', lastPry: 0 }
  const catchPoint = pose(0.24, pry)
  const pull = pose(0.525, pry, {}, { sway: 1, bob: 1 })
  assert.ok(catchPoint.tip.distanceTo(pull.tip) < 1e-6)
  assert.ok(pull.hand.distanceTo(catchPoint.hand) > 6)
  assert.equal(pose(pryDuration + 0.01, pry), null)
})
