import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, act, step } from '../src/game/engine.js'
import { bearing, dist, entrance, doorNumber } from '../src/game/world.js'
import { pan, movementSounds } from '../src/ui/foley.js'

function ghost(type, z) {
  return {
    type,
    x: 0,
    z,
    born: 1,
    room: 'hall',
    id: 37,
    stun: 0,
    cool: 0,
    light: 0,
    hit: -10,
    vanish: 100,
    dead: 0,
    strike: 0,
    speed: 0,
    yaw: Math.PI,
  }
}
const advance = (game, seconds, controls = {}) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) step(game, 1 / 30, { 1: controls })
}
function encounter(type = 'drowned', z = -8, options = {}) {
  const game = createGame({ seed: 372, ...options }),
    p = game.players[1]
  game.time = 4
  const e = ghost(type, z)
  game.enemies.push(e)
  return { game, p, e }
}
test('a drowned enemy follows a visible torch, investigates its last known location, and hears a sprint', () => {
  const { game, p, e } = encounter()
  const initial = dist(e, p)
  advance(game, 0.4)
  assert(!e.searching)
  assert(dist(e, p) < initial)
  act(game, '1', { type: 'torch' })
  assert.equal(p.torch, false)
  advance(game, 0.4, { z: 1 })
  assert(e.searching)
  assert.ok(e.trail.until > game.time)
  const last = { ...e.trail }
  advance(game, 0.4, { z: 1 })
  assert.deepEqual(e.trail, last)
  advance(game, 0.2, { z: 1, sprint: true })
  assert(!e.searching)
  assert.ok(e.trail.z > last.z + 0.5)
})
test('a flare can attract something behind you even when the torch is off', () => {
  const { game, p, e } = encounter('drowned', 4)
  game.flags.gun = true
  p.ammo = 2
  p.torch = false
  advance(game, 0.15)
  assert(e.searching)
  act(game, '1', { type: 'fire' })
  advance(game, 0.2)
  assert.equal(p.ammo, 1)
  assert(!e.dead && !e.searching && e.trail)
  assert.equal(game.kills, 0)
})
test('the red veil crosses only one threshold, with a warning before it appears', () => {
  const { game, p, e } = encounter('bride', 0)
  game.flags.office = true
  game.flags.ambush = true
  p.z = entrance(doorNumber(game, 'wedding'))
  e.z = p.z - 1.9
  act(game, '1', { type: 'use', target: String(doorNumber(game, 'wedding')) })
  assert.equal(p.room, 'wedding')
  assert.equal(e.follow.room, p.room)
  assert.equal(game.echo.key, 'veil')
  advance(game, 1.9)
  assert.equal(game.enemies.length, 1)
  advance(game, 0.5)
  const follow = game.enemies.find((m) => m.room === p.room)
  assert.ok(follow?.followed)
  assert.ok(follow.born > game.time)
  assert.equal(game.kills, 0)
  p.torch = false
  advance(game, 1.7)
  follow.x = p.x
  follow.z = p.z - 1.75
  act(game, '1', { type: 'use', target: 'exit' })
  assert.equal(p.room, 'hall')
  assert.ok(!follow.follow)
  advance(game, 2.45)
  assert(!game.enemies.some((m) => m.room === 'hall' && !m.dead))
})
test('a red veil stays with a teammate in the room and never follows through the safe 404 door', () => {
  for (let duo of [true, false]) {
    const roster = duo
      ? [
          { id: '1', name: '甲' },
          { id: '2', name: '乙' },
        ]
      : undefined
    const { game, p, e } = encounter('bride', 0, { roster })
    game.flags.office = true
    const room = duo ? 'ward' : 'home'
    p.z = entrance(doorNumber(game, room))
    e.z = p.z - 2.1
    act(game, '1', { type: 'use', target: String(doorNumber(game, room)) })
    assert.equal(p.room, room)
    assert.ok(!e.follow)
  }
})
test('holding the beam repels a bride, while a flare only stuns her', () => {
  const { game, p, e } = encounter('bride', -4)
  p.yaw = bearing(p, e)
  game.flags.gun = true
  p.ammo = 1
  p.torch = false
  act(game, '1', { type: 'fire' })
  assert.ok(e.stun >= game.time + 4)
  assert(!e.dead)
  assert.equal(game.kills, 0)
  advance(game, 1)
  act(game, '1', { type: 'torch' })
  advance(game, 1.4)
  assert.ok(e.dead)
  assert.equal(game.kills, 0)
  assert(game.events.some((v) => v.type === 'repel' && v.who === e.id))
})
test('footsteps pan with the listener and stop after death or leaving the room', () => {
  const { game, p, e } = encounter()
  e.x = 0.5
  e.z = 2
  p.yaw = 0
  assert(pan(p, e) > 0)
  p.yaw = Math.PI
  assert(pan(p, e) < 0)
  const sounds = []
  const update = movementSounds({ cue: (...args) => sounds.push(args) })
  update(game, p)
  e.z += 0.6
  e.speed = 1.14
  update(game, p)
  assert.equal(sounds.length, 1)
  assert.equal(sounds[0][0], 'step')
  assert(sounds[0][1] < 0)
  e.dead = game.time
  e.z += 0.7
  update(game, p)
  e.room = 'ward'
  e.dead = 0
  e.z += 0.7
  update(game, p)
  assert.equal(sounds.length, 1)
})

test('the flare mechanism follows simulation time, spent shells, swaps and remote positions', () => {
  const clicks = []
  const update = movementSounds({ cue: (...args) => clicks.push(args) })
  const p = {
    id: 1,
    room: 'hall',
    x: 0,
    z: 0,
    yaw: 0,
    weapon: 'gun',
    ammo: 2,
    lastSwap: -10,
    lastPry: -10,
    lastFire: 1,
    nextShot: 2,
  }
  const s = { seed: 12, players: { 1: p }, enemies: [] }
  function frame(...times) {
    for (const time of times) update({ ...s, time }, p)
    return clicks.splice(0).map((a) => a[0])
  }
  assert.deepEqual(frame(0, 1, 1.23, 1.23, 1.36, 1.65, 1.84, 2), ['breech', 'eject', 'insert', 'closeBreech'])
  Object.assign(p, { ammo: 0, lastFire: 2, nextShot: 3 })
  assert.deepEqual(frame(2.24, 2.38, 2.66, 2.87), ['breech', 'eject', 'closeBreech'])
  Object.assign(p, { ammo: 4, lastFire: 3, nextShot: 4 })
  assert.deepEqual(frame(3.24), ['breech'])
  Object.assign(p, { lastSwap: 3.25 })
  assert.deepEqual(frame(3.36, 3.67, 3.84), [])
  s.team = true
  s.players[2] = { ...p, id: 2, x: 1.4, lastFire: 4, nextShot: 5 }
  update({ ...s, time: 4.23 }, p)
  assert.equal(clicks[0][0], 'breech')
  assert.ok(clicks[0][1] > 0 && clicks[0][2] < 0.5)
  clicks.length = 0
  s.players[2].room = 'home'
  assert.deepEqual(frame(4.36, 4.67, 4.83), [])
})
