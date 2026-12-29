import assert from 'node:assert/strict'
import test from 'node:test'
import { act, createGame, rules, step } from '../src/game/engine.js'
import { attack, barReach, swingCost } from '../src/game/equipment.js'
import { free, dist } from '../src/game/world.js'
import { checkpoint, saved, write } from '../src/game/save.js'
import { serializeCase, deserializeCase } from '../src/game/transfer.js'
import { testingPlayer } from './journey.js'

const swing = { type: 'fire' }
const swap = { type: 'swap' }
function setup(difficulty = 'normal', type = 'drowned') {
  const s = createGame({ seed: 1, difficulty })
  const p = s.players[1]
  p.yaw = 0
  p.pitch = 0
  s.time = 1
  const e = {
    type,
    born: 0,
    dead: 0,
    stun: 0,
    room: 'hall',
    x: 0,
    z: -1.03,
    id: 30,
    strike: 1,
    rush: { start: 0, at: 1.3 },
  }
  s.enemies.push(e)
  return { s, p, e }
}

test('three starting loadouts and a real first shot before opening a door', () => {
  for (const [difficulty, count] of Object.entries({ calm: 3, normal: 2, nightmare: 1 })) {
    const s = createGame({ difficulty, seed: 2 }),
      p = s.players[1]
    assert.equal(p.weapon, 'gun')
    assert.equal(p.ammo, count)
    assert.equal(p.meds, rules[difficulty].meds)
    assert.equal(s.flags.gun, undefined)
    assert.equal(createGame({ difficulty, mode: 'challenge' }).players[1].ammo, rules[difficulty].ammo)
    p.yaw = 0
    p.pitch = 0
    act(s, '1', swing)
    assert.equal(s.flags.evisitor, true)
    assert.equal(s.kills, 1, 'the figure by the elevator must be a hittable enemy')
    assert.equal(s.enemies.length, 1)
    assert.equal(p.ammo, count - 1)
    act(s, '1', swing)
    assert.equal(p.ammo, count - 1)
    for (let i = 0; i < 18; i++) step(s, 0.1)
    act(s, '1', swing)
    assert.equal(s.kills, 1)
    assert.equal(s.enemies.length, 1)
    assert.equal(s.events.at(-1).type, count === 1 ? 'empty' : 'shot')
  }
})

test('prybar breaks the rush, displaces its target and rewards a follow-up', () => {
  const { s, p, e } = setup()
  act(s, '1', swap)
  assert.equal(p.weapon, 'bar')
  act(s, '1', swing)
  assert.equal(e.strike, 0)
  assert.equal(e.rush, undefined)
  assert.ok(e.stun > s.time)
  assert.equal(p.stamina, 100 - swingCost)
  assert.ok(dist(e, p) > 1.48 && dist(e, p) < barReach && free(e.room, e.x, e.z, 0.185))
  assert.equal(s.kills, 0)
  act(s, '1', swing)
  assert.equal(p.stamina, 100 - swingCost)
  s.time += 0.78
  act(s, '1', swing)
  assert.ok(e.dead)
  assert.equal(p.ammo, 2)
  assert.equal(s.kills, 1)
  assert.equal(s.events.at(-1).killed, true)
  s.time += 0.79
  act(s, '1', swing)
  assert.equal(s.events.at(-1).target, 0)
  assert.equal(s.kills, 1)
})
test('nightmare close combat requires three hits, ghost ignores metal, walls block', () => {
  const { s, p, e } = setup('nightmare')
  p.weapon = 'bar'
  for (let i = 0; i < 3; i++) {
    p.z = e.z + 1
    attack(s, p)
    assert.equal(!!e.dead, i === 2)
    s.time += 1
  }
  const ghost = setup('normal', 'bride')
  ghost.p.weapon = 'bar'
  const old = structuredClone(ghost.e)
  assert.equal(attack(ghost.s, ghost.p).key, 'bride')
  assert.deepEqual(ghost.e, old)
  ghost.s.time += 1
  ghost.p.weapon = 'gun'
  attack(ghost.s, ghost.p)
  assert.ok(ghost.e.stun > ghost.s.time)
  assert.equal(ghost.e.dead, 0)
  const wall = setup()
  Object.assign(wall.p, { room: 'zero', x: 0, z: -2.7, weapon: 'gun' })
  Object.assign(wall.e, { room: 'zero', x: 0, z: -6.2 })
  assert.equal(attack(wall.s, wall.p).target, 0)
})
test('out of reach, exhausted or switching rapidly cannot bypass weapon costs', () => {
  const { s, p, e } = setup()
  act(s, '1', swap)
  act(s, '1', swap)
  assert.equal(p.weapon, 'bar')
  p.stamina = swingCost - 1
  act(s, '1', swing)
  assert.equal(s.events.at(-1).type, 'notice')
  assert.equal(e.strike, 1)
  p.stamina = swingCost
  e.z = -barReach - 0.1
  act(s, '1', swing)
  assert.equal(p.stamina, 0)
  assert.equal(s.events.at(-1).target, 0)
  s.time += 0.23
  act(s, '1', swap)
  act(s, '1', swing)
  assert.equal(p.ammo, 2)
  assert.equal(e.strike, 1)
  s.time += 0.26
  act(s, '1', swing)
  assert.equal(p.ammo, 1)
  assert.ok(e.dead)
  act(s, '1', { type: 'swap', value: 'blade' })
  assert.equal(p.weapon, 'gun')
})

test('the office supplies rounds and a faster pistol without discarding a selected bar', () => {
  const s = createGame({ difficulty: 'calm', seed: 80 })
  const { solve, use } = testingPlayer(s)
  const p = s.players[1]
  solve('home')
  use('cache')
  solve('office')
  act(s, '1', swing)
  const delay = p.nextShot - s.time
  const count = p.ammo
  act(s, '1', swap)
  use('cache')
  assert.equal(p.weapon, 'bar')
  assert.equal(p.ammo, count + rules.calm.ammo)
  assert.equal(s.flags.gun, true)
  s.time += 2
  act(s, '1', swap)
  act(s, '1', swing)
  assert.ok(p.nextShot > s.time && p.nextShot - s.time < delay)
  assert.equal(p.ammo, count + rules.calm.ammo - 1)
})

test('legacy checkpoint, import and second load never duplicate the starter supply', () => {
  for (const hasKit of [false, true]) {
    const s = createGame({ difficulty: 'normal', seed: 9 })
    const p = s.players[1]
    p.ammo = 3
    if (hasKit) {
      const b = testingPlayer(s)
      b.solve('home')
      b.use('cache')
      b.solve('office')
      b.use('cache')
    }
    const count = p.ammo + (hasKit ? 0 : 2)
    s.notes = s.notes.filter((k) => k !== 'parcel')
    delete p.weapon
    delete p.track
    delete s.loot.refuge
    write('journey', s)
    const fromDisk = saved()
    const portable = deserializeCase(serializeCase(s))
    for (const game of [fromDisk, portable]) {
      assert.equal(game.players[1].weapon, 'gun')
      assert.equal(game.players[1].ammo, count)
      assert.deepEqual(game.loot.refuge, {})
      assert.equal(game.notes.filter((k) => k === 'parcel').length, 1)
      checkpoint(game)
      assert.equal(saved().players[1].ammo, count)
      assert.equal(deserializeCase(serializeCase(game)).players[1].ammo, count)
    }
  }
})
