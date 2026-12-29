import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dreadRate, dreadVoice } from '../src/actors/dread-sound.js'

function render(name, seed = 8751) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  const frames = dreadVoice(name, random)
  let part = frames.next()
  assert.ok(!part.done, 'warmup can yield before the whole voice is rendered')
  while (!part.done) part = frames.next()
  return part.value
}

function rms(pcm, start, end) {
  const samples = pcm.subarray(Math.round(start * dreadRate), Math.round(end * dreadRate))
  return Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length)
}

test('close voices fade at the buffer edges and leave headroom for their echoes', () => {
  for (const name of ['intake', 'gasp', 'shriek']) {
    for (const seed of [13, 97, 5012]) {
      const pcm = render(name, seed)
      assert.equal(Math.abs(pcm[0]), 0)
      assert.equal(Math.abs(pcm.at(-1)), 0)
      assert.ok(pcm.every((x) => Math.abs(x) < 0.45))
      assert.ok(rms(pcm, 0.05, 0.25) > 0.02)
    }
  }
})

test('the inhalation swells then clears before the rush', () => {
  const breath = render('intake')
  assert.ok(breath.length / dreadRate < 0.39)
  assert.ok(rms(breath, 0.23, 0.3) > 1.5 * rms(breath, 0, 0.07))
})

test('the drowned cough catches and restarts while the scream holds through the reveal', () => {
  const cough = render('gasp')
  const scream = render('shriek')
  const breakLevel = rms(cough, 0.85, 0.9)
  assert.ok(rms(cough, 0.65, 0.75) > 1.5 * breakLevel)
  assert.ok(rms(cough, 0.95, 1.02) > 1.5 * breakLevel)
  assert.ok(rms(scream, 0.85, 1.2) > 0.6 * rms(scream, 0.05, 0.4))
  assert.ok(rms(scream, 1.45, 1.6) < 0.4 * rms(scream, 0.85, 1.2))
})
