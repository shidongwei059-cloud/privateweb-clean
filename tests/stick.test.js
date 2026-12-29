import test from 'node:test'
import assert from 'node:assert/strict'
import { onMoveSide, stickMotion } from '../src/ui/stick.js'

test('both thumb layouts reserve the screen centre and top for looking', () => {
  for (const [w, h] of [
    [568, 320],
    [844, 390],
    [390, 844],
  ]) {
    for (const swap of [true, false]) {
      assert.equal(onMoveSide(w * 0.5, h * 0.75, w, h, swap), false)
      assert.equal(onMoveSide(w * 0.26, h * 0.71, w, h, swap), !swap)
      assert.equal(onMoveSide(w * 0.74, h * 0.71, w, h, swap), swap)
      assert.equal(onMoveSide(w * 0.22, h * 0.2, w, h, swap), false)
      assert.equal(onMoveSide(w * 0.93, h * 0.2, w, h, swap), false)
    }
  }
})

test('stick travel has a quiet centre, a continuous walk and separate sprint thresholds', () => {
  const drag = (x, run = false) => stickMotion(x, 0, 40, run)
  assert.equal(drag(4).x, 0)
  assert.equal(drag(0).dx, 0)
  let prior = 0
  for (let i = 0; i < 100; i++) {
    const { x } = drag(i)
    assert.ok(prior <= x && x <= 1 && x - prior < 0.061)
    prior = x
  }
  assert.equal(drag(26).x, 0.65)
  assert.equal(drag(36).sprint, false)
  assert.equal(drag(38).sprint, true)
  assert.equal(drag(34, true).sprint, true)
  assert.equal(drag(31, true).sprint, false)
  const { x, z, dx, dz } = stickMotion(-80, 80, 40, false)
  assert.ok(Math.abs(x + z) < 1e-6)
  assert.ok(Math.abs(Math.hypot(x, z) - 1) < 1e-6)
  assert.ok(Math.abs(Math.hypot(dx, dz) - 40 * 0.72) < 1e-6)
})
