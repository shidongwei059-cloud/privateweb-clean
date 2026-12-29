import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, act, step } from '../src/game/engine.js'
import { flight, tossCooldown, canToss } from '../src/game/distraction.js'
import { bearing, clear, dist, free, layouts, navigation } from '../src/game/world.js'

function scene(type = 'usher', distance = 6, mode = 'film') {
  const s = createGame({ mode, difficulty: 'normal', seed: 458 })
  const p = s.players[1]
  s.time = 3
  Object.assign(p, { room: 'cinema', x: 0, z: 6, yaw: 0, pitch: -0.11 })
  const e = {
    room: p.room,
    type,
    x: 0,
    z: 6 - distance,
    speed: 0,
    dead: 0,
    stun: 0,
    hit: -9,
    light: 0,
    yaw: Math.PI,
    id: 42,
    born: 0,
    strike: 0,
    repath: 0,
    cool: 0,
    vanish: 100,
  }
  s.enemies.push(e)
  const wait = (t, controls) => {
    for (let i = 0; i < t * 60; i++) step(s, 1 / 60, { 1: controls })
  }
  return { s, p, e, wait }
}
test('an illuminated usher stops mid-stride, can break away, and cools down when the beam moves', () => {
  const { s, p, e, wait } = scene()
  wait(1.5)
  assert.ok(e.frozen > 0.57 && e.frozen < 0.73)
  assert.equal(e.speed, 0)
  const initial = e.light
  wait(0.4, { yaw: 1.4 })
  assert.equal(e.frozen, 0)
  assert.ok(e.light < initial)
  wait(1.78, { yaw: 0 })
  assert.ok(e.temper > s.time && e.stun > s.time && e.light === 0)
  assert.equal(s.events.filter((e) => e.type === 'breakout').length, 1)
  wait(0.88)
  assert.ok(e.speed > 2.4 && e.z > 0)
  wait(3.16)
  assert.ok(!e.dead && e.temper < s.time)
  assert.ok(p.hp < 100)
})
test('sweeping the beam does not stack warning sounds or delay a real strike', () => {
  const { s, p, e, wait } = scene('usher', 1.05)
  for (let n = 0; n < 11; n++) {
    wait(0.1, { yaw: Math.PI / 2 })
    assert.ok(e.strike)
    wait(0.1, { yaw: 0 })
    assert.equal(e.strike, 0)
  }
  const warnings = s.events.filter((v) => v.type === 'lunge')
  assert.equal(warnings.length, 2)
  assert.ok(warnings.every((v) => v.who === e.id && v.id === p.id))
  assert.equal(p.hp, 100)
  wait(0.7, { yaw: Math.PI / 2 })
  assert.equal(s.hits, 1)
  assert.ok(p.hp < 100)
})
test('a second investigator in reach hears a warning even after a recent interruption', () => {
  const { s, p, e, wait } = scene('usher', 1.05)
  wait(0.1, { yaw: Math.PI / 2 })
  wait(0.1, { yaw: 0 })
  assert.equal(e.strike, 0)
  s.players[2] = { ...p, id: '2', torch: false, x: p.x + 0.14 }
  p.hidden = true
  wait(0.1)
  assert.equal(e.prey, '2')
  assert.deepEqual(
    s.events.filter((v) => v.type === 'lunge').map((v) => v.id),
    ['1', '2'],
  )
})
test('a flare rescues a partner from a charging usher without a kill or an item drop', () => {
  const { s, p, e, wait } = scene('usher', 1.09)
  e.temper = s.time + 3.4
  wait(0.16)
  assert.ok(e.strike)
  act(s, 1, { type: 'fire' })
  assert.equal(e.strike, 0)
  assert.ok(e.stun > s.time + 4 && !e.temper && !e.dead)
  wait(0.5)
  p.weapon = 'bar'
  act(s, 1, { type: 'fire' })
  assert.equal(e.blows, undefined)
  assert.equal(s.events.at(-1).key, 'usher')
  assert.equal(s.kills, 0)
  assert.equal(p.hp, 100)
  assert.deepEqual(s.notes, ['raincoat'])
})
test('a washer takes time to fly, attracts both kinds of listeners and only pings once', () => {
  for (const type of ['drowned', 'usher', 'bride']) {
    const { s, p, e, wait } = scene(type, 7)
    p.yaw = -0.88
    p.torch = false
    act(s, 1, { type: 'toss' })
    assert.equal(s.events.at(-1).type, 'toss')
    assert.ok(!e.bait && !canToss(s, p))
    wait(0.1)
    act(s, 1, { type: 'toss' })
    assert.equal(s.events.at(-1).type, 'notice')
    const start = dist(p.toss, e)
    wait(0.8)
    assert.equal(e.bait !== undefined, type !== 'bride')
    assert.equal(s.events.filter((e) => e.type === 'clink').length, 1)
    wait(1.15)
    if (type !== 'bride') assert.ok(dist(e, p.toss) < start - 1.2, type)
    wait(tossCooldown)
    assert.ok(canToss(s, p))
    assert.equal(s.events.filter((e) => e.type === 'clink').length, 1)
  }
})
test('metal cannot interrupt an active strike or pass through a tall wall', () => {
  const { s, p, e, wait } = scene('drowned', 1.05)
  p.torch = false
  wait(0.06)
  assert.ok(e.strike)
  p.pitch = -0.8
  act(s, 1, { type: 'toss' })
  wait(0.7)
  assert.ok(p.hp < 100 && !e.bait)
  for (const [room, { spawn }] of Object.entries(layouts)) {
    const [x, z] = spawn
    for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.63)
      for (const pitch of [-1.38, -0.26, 0.22, 1.24]) {
        const pos = { x, z, yaw, pitch, room },
          v = flight(pos)
        assert.ok(v.t >= 0 && v.t < 2 && v.y >= 0.03)
        assert.ok(clear(room, pos, v), room + ' shot through wall')
      }
  }
})
test('no throwing while hidden, down, prying, too close to a wall or in the childhood memory', () => {
  for (const state of [
    { hidden: true },
    { down: true },
    { pryTarget: 'cache' },
    { room: 'refuge' },
    { room: 'hall', x: 0.9, z: 0, yaw: -Math.PI / 2 },
  ]) {
    const { s, p } = scene()
    Object.assign(p, state)
    act(s, 1, { type: 'toss' })
    assert.equal(p.toss, undefined)
  }
})
