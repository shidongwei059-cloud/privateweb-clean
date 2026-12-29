import test from 'node:test'
import assert from 'node:assert/strict'
import { movementClock, settleMotion } from '../src/game/movement-clock.js'
import { createGame, step } from '../src/game/engine.js'
import { targeting } from '../src/game/actions.js'
import { free } from '../src/game/world.js'
import { stickMotion } from '../src/ui/stick.js'

test('a keyboard hold and an analog thumb hold still reach 404 when frames are delivered late', () => {
  const thumb = stickMotion(0, -29, 42, false)
  for (const [ms, z] of [
    [1010, -1],
    [1360, thumb.z],
  ]) {
    for (const paid of [0, 0.2, 0.46, 0.58, 0.77]) {
      const g = createGame({ seed: 1, difficulty: 'calm' })
      const p = g.players[1]
      const input = { room: p.room, yaw: p.yaw, pitch: p.pitch, x: 0, z, sprint: false }
      const clock = movementClock()
      assert.equal(clock.sample(5124, 0.46, true, false), 0)
      for (let i = 0; i < Math.round(paid * 60); i++) {
        step(g, 1 / 60, { 1: input })
        assert.equal(clock.sample(5124 + ((i + 1) * 1000) / 60, 1 / 60, false, false), 0)
      }
      const time = g.time
      const due = clock.sample(5124 + ms, 0, true, false)
      settleMotion(p, input, due)
      assert.equal(targeting(g, p)?.key, '404')
      assert.ok(Math.abs(p.z - (z * 1.97 * Math.cos(p.yaw) * ms) / 1000) < 0.001)
      assert.equal(g.time, time)
      assert.equal(clock.sample(5124 + ms, 0, true, false), 0)
    }
  }
})

test('a fully processed frame, changing rooms, or pausing cannot replay past controls', () => {
  const clock = movementClock()
  assert.equal(clock.sample(105, 0, true, false), 0)
  assert.equal(clock.sample(205, 0.1, false, false), 0)
  assert.equal(clock.sample(405, 0.2, true, false), 0)
  assert.equal(clock.sample(805, 0.1, false, true), 0)
  assert.equal(clock.sample(915, 0.1, true, false), 0)
  clock.reset()
  assert.equal(clock.sample(2000, 0, true, false), 0)
  const p = createGame({ seed: 4 }).players[1]
  const copy = structuredClone(p)
  settleMotion(p, { room: 'refuge', x: 0, z: -1 }, 0.8)
  assert.deepEqual(p, copy)
  for (const field of ['down', 'hidden', 'offline', 'pryTarget', 'climbing']) {
    const frozen = { ...p, [field]: true }
    settleMotion(frozen, { room: 'hall', x: 0, z: -1 }, 0.8)
    assert.equal(frozen.z, 0)
  }
})

test('bounded correction collides with walls and never refills stamina or drops exhaustion', () => {
  const g = createGame({ seed: 10 })
  const p = g.players[1]
  const stamina = p.stamina
  settleMotion(p, { room: 'hall', x: 1, z: 0, yaw: 0, sprint: true }, 60)
  assert.ok(p.x > 0.4 && p.x < 1 && free('hall', p.x, p.z))
  assert.ok(p.stamina < stamina)
  p.stamina = 30
  p.rest = 1
  settleMotion(p, { room: 'hall', x: 0, z: -1, yaw: 0, sprint: true }, 60)
  assert.equal(p.stamina, 30)
  assert.equal(p.rest, 1)
  assert.ok(Math.abs(p.z) < 1.27)
})
