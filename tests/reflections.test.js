import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { mirrorUpdates } from '../src/render/reflections.js'

function setup(mobile) {
  const camera = new PerspectiveCamera(64, 16 / 9)
  const policy = mirrorUpdates(mobile)
  const u = {
    lightOn: { value: 1 },
    exposure: { value: 1.09 },
    bulb: { value: 0.99 },
    flash: { value: 0 },
    flareLight: { value: 0 },
  }
  return { camera, u, frame: (t, idle = false) => policy.needed(t, camera, u, idle), reset: policy.reset }
}
test('the floor can reuse a projected reflection while walking or idle, with no view above the horizon', () => {
  for (const mobile of [true, false]) {
    const { camera, frame, reset } = setup(mobile)
    assert.equal(frame(0), true)
    camera.position.z -= 0.045
    camera.rotation.y += 0.024
    assert.equal(frame(1 / 60), false)
    assert.equal(frame(2 / 60), !mobile)
    if (mobile) assert.equal(frame(3 / 60), true)
    assert.equal(frame(0.083, true), false)
    assert.equal(frame(0.19, true), true)
    camera.rotation.x = 1.1
    assert.equal(frame(0.31), false)
    camera.rotation.x = -0.1
    assert.equal(frame(0.33), true)
    reset()
    assert.equal(frame(0.34), true)
  }
})
test('fast turns, displacement, flashes, torch and exposure changes invalidate the previous reflection', () => {
  const { camera, frame, u } = setup(true)
  assert.ok(frame(0))
  camera.rotation.y += 0.1
  assert.ok(frame(0.01))
  camera.position.z -= 0.19
  assert.ok(frame(0.02))
  u.lightOn.value = 0
  assert.ok(frame(0.03))
  u.flash.value = 0.8
  assert.ok(frame(0.04))
  u.bulb.value = 0.22
  assert.ok(frame(0.05))
  u.exposure.value = 1.18
  assert.ok(frame(0.06))
  u.flareLight.value = 0.7
  assert.ok(frame(0.07))
})
