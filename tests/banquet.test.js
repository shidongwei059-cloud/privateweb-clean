import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { previewChapters } from '../tools/encounters.mjs'
import { createGame, act, step } from '../src/game/engine.js'
import { available, targeting } from '../src/game/actions.js'
import { objective, note } from '../src/game/story.js'
import { bearing, clear } from '../src/game/world.js'
import { mapRoute } from '../src/game/map-route.js'
import { served, invited } from '../src/game/banquet.js'
import { deserializeCase, serializeCase } from '../src/game/transfer.js'
import { testingPlayer } from './journey.js'
import { buildRoom } from '../src/render/room-model.js'
import { mechanisms } from '../src/render/mechanics.js'
import { furnish } from '../src/rooms/wedding.js'

const starts = previewChapters()
const start = (id = 'banquet') => structuredClone((starts[1][id] ?? starts[0][id]).state)
const use = (s, key, id = '1') => act(s, id, { type: 'use', target: key })

test('the two place cards have distinct origins and cannot be paid out by an ordinary shot or a scare', () => {
  const s = createGame({ seed: 1, difficulty: 'calm' })
  assert.ok(!invited(s))
  act(s, '1', { type: 'track', value: 'banquet' })
  assert.equal(s.players[1].track, 'main')
  s.players[1].yaw = Math.PI
  act(s, '1', { type: 'fire' })
  assert.ok(!invited(s))
  const ghost = start('veil')
  assert.ok(ghost.notes.includes('blueSlip') && !ghost.notes.includes('redSlip'))
  const b = testingPlayer(ghost)
  b.wait(4.2)
  assert.ok(ghost.notes.includes('redSlip'))
  assert.equal(ghost.notes.filter((k) => k === 'blueSlip').length, 1)
  assert.ok(note(ghost, 'redSlip').body.join('').includes('请柬'))
  const ordinary = start('chase')
  ordinary.mode = 'challenge'
  const fighter = testingPlayer(ordinary)
  fighter.wait(2.4)
  act(ordinary, '1', { type: 'fire' })
  assert.equal(ordinary.kills, 1)
  assert.ok(!invited(ordinary))
})

test('the invitation can be laid down in either order, saved in between and completed on foot', () => {
  for (const [first, last] of [
    ['blueCup', 'redCup'],
    ['redCup', 'blueCup'],
  ]) {
    let s = start()
    assert.equal(objective(s, s.players[1]).spot, 'blueCup')
    assert.ok(available(s, s.players[1]).some((row) => row.key === first))
    testingPlayer(s).use(first)
    assert.equal(s.flags[first], true)
    assert.equal(s.flags[last], undefined)
    assert.ok(!served(s))
    assert.equal(objective(s, s.players[1]).spot, last)
    const progress = s.progress
    use(s, first)
    assert.equal(s.progress, progress)
    s = deserializeCase(serializeCase(s))
    const b = testingPlayer(s)
    b.use(last)
    assert.ok(served(s))
    const p = s.players[1]
    assert.equal(objective(s, p).spot, 'supper')
    const route = mapRoute(p, 'supper')
    assert.ok(route.length >= 2 && route.at(-1).z > -2.65)
    assert.notEqual(targeting(s, p)?.key, 'supper', 'the chair back still blocks the view')
    const hp = p.hp
    s.nextThreat = s.time + 0.1
    s.nextEcho = s.time + 0.1
    b.wait(42)
    assert.equal(s.enemies.filter((e) => e.room === 'wedding').length, 0)
    assert.equal(hp, p.hp)
    b.use('supper')
    assert.ok(s.notes.includes('supper'))
    assert.ok(note(s, 'supper').body.join('').includes('今天我请客'))
    assert.equal(objective(s, p).spot, 'exit')
    assert.deepEqual(deserializeCase(serializeCase(s)).flags, s.flags)
    b.go('hall')
    b.wait(0.2)
    assert.ok(
      s.enemies.some((e) => e.room === 'hall'),
      'other rooms are still dangerous',
    )
  }
})

test('one player places each slip, ending the chase without awarding artificial kills', () => {
  const s = start()
  s.team = true
  const p = s.players[1]
  s.players[2] = { ...structuredClone(p), id: '2', name: '乙', track: 'witness' }
  const kills = s.kills
  s.enemies.push({
    room: 'wedding',
    type: 'bride',
    x: p.x,
    z: p.z - 1,
    strike: s.time,
    dead: 0,
    prey: '2',
    rush: { id: '2', at: s.time },
  })
  use(s, 'redCup', '2')
  use(s, 'blueCup', '1')
  assert.ok(served(s))
  assert.equal(s.events.filter((e) => e.type === 'seat' && e.both).length, 1)
  assert.ok(s.enemies[0].dead && !s.enemies[0].rush)
  step(s, 0.12)
  assert.equal(s.kills, kills)
  assert.equal(s.players[2].hp, 100)
  assert.equal(s.players[2].track, 'witness')
  assert.equal(s.players[1].track, 'banquet')
  assert.equal(objective(s, s.players[2]).spot, 'supper')
})

test('a lone cup, a forged account and seating without the invitation never grant safety', () => {
  const s = start()
  for (const id of ['blueSlip', 'redSlip']) {
    const v = structuredClone(s)
    v.notes = v.notes.filter((k) => k !== id)
    const key = id === 'blueSlip' ? 'blueCup' : 'redCup'
    use(v, key)
    assert.ok(!v.flags[key])
    v.flags[key] = true
    assert.throws(() => deserializeCase(serializeCase(v)))
  }
  s.notes.push('supper')
  assert.throws(() => deserializeCase(serializeCase(s)))
})

test('the missing guest can be called on purpose after a missed encounter, one at a time', () => {
  for (const [first, other, missing, foe] of [
    ['blueCup', 'redCup', 'redSlip', 'bride'],
    ['redCup', 'blueCup', 'blueSlip', 'drowned'],
  ]) {
    let s = start()
    s.notes = s.notes.filter((k) => k !== missing)
    if (foe === 'drowned') s.kills = 0
    assert.ok(!available(s, s.players[1]).some((a) => a.key === other))
    testingPlayer(s).use(first)
    s = deserializeCase(serializeCase(s))
    const p = s.players[1]
    const b = testingPlayer(s)
    assert.equal(objective(s, p).spot, other)
    assert.match(objective(s, p).label, /敲.边空杯/)
    b.use(other)
    assert.ok(!s.flags[other] && !served(s))
    assert.equal(s.events.filter((e) => e.type === 'beckon').length, 1)
    const foes = () => s.enemies.filter((e) => e.room === 'wedding' && !e.dead)
    const enemy = foes()[0]
    assert.equal(enemy.type, foe)
    assert.ok(enemy.born > s.time + 1)
    use(s, other)
    assert.equal(foes().length, 1)
    assert.ok(!available(s, p).some((a) => a.key === other))
    assert.match(objective(s, p).label, foe === 'bride' ? /手电/ : /撬棍/)
    if (!p.torch) act(s, '1', { type: 'torch' })
    if (p.weapon !== 'gun') act(s, '1', { type: 'swap', value: 'gun' })
    for (let i = 0; i < 500 && !enemy.dead; i++) {
      step(s, 0.05, { 1: { yaw: bearing(p, enemy), pitch: -0.05, x: 0, z: 0 } })
      if (foe === 'drowned' && s.time > enemy.born && clear(p.room, p, enemy)) act(s, '1', { type: 'fire' })
    }
    assert.ok(enemy.dead)
    assert.ok(s.notes.includes(missing))
    assert.match(objective(s, p).label, /放下/)
    b.use(other)
    assert.equal(served(s), true)
    b.use('supper')
    assert.ok(deserializeCase(serializeCase(s)).notes.includes('supper'))
  }
})

test('the paper bride leaves her actual chair and reappears in a fresh case using the same geometry', () => {
  const { geometry, joints } = buildRoom('wedding', furnish)
  const u = {
    lampRGB: { value: Array.from({ length: 6 }, () => new T.Vector4(1, 1, 1, 0)) },
    wickTime: {},
    wicks: { value: new T.Vector4() },
  }
  const update = mechanisms('wedding', geometry, joints, u)
  const s = start(),
    p = s.players[1]
  const ranges = joints.paperBride.ranges
  assert.ok(ranges.length)
  const height = () =>
    Math.max(
      ...ranges.map(({ group, start, count }) => {
        const pos = geometry[group].attributes.position
        let y = -100
        for (let j = start; j < start + count; j++) y = Math.max(y, pos.getY(j))
        return y
      }),
    )
  const old = height()
  assert.ok(old > 1.25)
  s.flags.redCup = s.flags.blueCup = true
  update(s, p)
  assert.ok(height() < -1)
  update(start(), p)
  assert.equal(height(), old)
})

test('facing both steaming bowls from the aisle highlights the meal, never the vanished bride', () => {
  const s = start()
  const b = testingPlayer(s)
  b.use('blueCup')
  b.use('redCup')
  const p = s.players[1]
  for (let i = 0; i < 65 && p.z < -0.62; i++) step(s, 0.05, { 1: { z: 1, yaw: 0, pitch: -0.36 } })
  assert.ok(!available(s, p).some((o) => o.key === 'omen'))
  assert.equal(targeting(s, p)?.key, 'supper')
  use(s, 'supper')
  assert.ok(s.notes.includes('supper'))
  assert.ok(available(s, p).find((o) => o.key === 'omen').y < 0.65)
  b.use('omen')
  assert.ok(s.notes.includes('wedding-omen'))
  assert.ok(!available(s, p).some((o) => o.key === 'omen'))
})
