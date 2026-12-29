import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, act, step, dropPlayer } from '../src/game/engine.js'
import { available, targeting } from '../src/game/actions.js'
import { answer, minSwitchMoves, circuit } from '../src/game/story.js'
import { navigation, clear, asPoint, dist, layouts, free } from '../src/game/world.js'
import { testingPlayer } from './journey.js'

test('every interaction in each level has a reachable line of sight', () => {
  for (const [id, l] of Object.entries(layouts)) {
    const [x, z] = l.spawn,
      grid = navigation(id)
    assert.ok(free(id, x, z), id + ' spawn')
    const accessible = new Set([grid.near({ x, z })])
    for (const n of accessible) for (const next of n.next) accessible.add(next)
    for (const [key, pos] of Object.entries(l.spots)) {
      const target = asPoint(pos)
      assert.ok(
        [...accessible].some((n) => dist(n, target) < 1.7 && clear(id, n, target)),
        id + ' ' + key,
      )
    }
  }
})
test('looking over nearby supplies clears the prompt without losing the pickup', () => {
  const g = createGame({ seed: 129 })
  const p = g.players[1]
  const supply = { key: 'loot1', item: 'med', x: p.x, z: p.z - 0.8, y: 0.57 }
  p.yaw = 0
  p.pitch = 0.05
  assert.equal(targeting(g, p, [supply]), null)
  assert.equal(targeting(g, p, [{ ...supply, item: 'tape' }]).key, 'loot1')
  p.pitch = -0.39
  assert.equal(targeting(g, p, [supply]), supply)
  p.pitch = -1.01
  assert.equal(targeting(g, p, [supply]), supply)
})

test('campaign variations are reproducible and puzzles have valid solutions', () => {
  const seen = new Set()
  for (let seed = 0; seed < 512; seed++) {
    const g = createGame({ seed })
    const other = createGame({ seed })
    assert.deepEqual(g, other)
    assert.equal(new Set(Object.values(g.doors)).size, 6)
    assert.equal(g.doors[404], 'home')
    seen.add(JSON.stringify(g.doors))
    const moves = minSwitchMoves(g.case.board)
    assert.ok(moves.length >= 1 && moves.length <= 5)
    assert.equal(moves.reduce(circuit, g.case.board), answer(g, 'office'))
    assert.match(answer(g, 'home'), /^11[0-4]\d$/)
    assert.match(answer(g, 'ward'), /^\d{4}$/)
    assert.equal(new Set(answer(g, 'wedding')).size, 3)
  }
  assert.ok(seen.size > 25)
})
test('the player can reach both endings and escape the challenge through ordinary input', () => {
  const rounds = Number(process.env.GAME_RUNS) || 10
  for (const mode of ['story', 'challenge']) {
    for (let seed = 0; seed < rounds; seed++) {
      const g = createGame({ seed, difficulty: 'calm', mode })
      const bot = testingPlayer(g)
      if (mode === 'story') bot.campaign(seed % 2 === 0)
      else bot.challenge()
      assert.equal(g.status, 'won')
      assert.ok(g.score > 0)
    }
  }
})
test('reject use at a distance, activities in other rooms and wrong puzzle answers', () => {
  const g = createGame({ seed: 0 })
  act(g, '1', { type: 'use', target: '404' })
  assert.equal(g.players[1].room, 'hall')
  act(g, '1', { type: 'choose', target: 'puzzle', value: 'loop' })
  assert.equal(g.status, 'playing')
  const bot = testingPlayer(g)
  bot.go('home')
  bot.use('clue')
  bot.use('puzzle')
  act(g, '1', { type: 'solve', target: 'puzzle', value: '0000' })
  assert.ok(!g.flags.home)
  assert.equal(g.events.at(-1).type, 'wrong')
  assert.deepEqual(JSON.parse(JSON.stringify(g)), g)
})
test('co-op shares case progress and keeps separate supplies', () => {
  const g = createGame({
    seed: 11,
    difficulty: 'calm',
    roster: [
      { id: '1', name: '甲' },
      { id: '2', name: '乙' },
    ],
  })
  const bot = testingPlayer(g)
  bot.use('loot1')
  assert.equal(g.players[1].meds, g.players[2].meds + 1)
  assert.ok(available(g, g.players[2]).some((o) => o.key === 'loot1'))
  bot.solve('home')
  bot.use('cache')
  bot.solve('office')
  bot.use('cache')
  assert.equal(g.players[1].ammo, g.players[2].ammo)
  assert.equal(available(g, g.players[2]).filter((o) => o.door && o.locked).length, 0)
  const p = g.players[1],
    a = g.players[2]
  Object.assign(a, { room: p.room, x: p.x, z: p.z, down: true, hp: 0 })
  act(g, '1', { type: 'use', target: 'aid2' })
  assert.equal(a.down, false)
  assert.ok(a.hp > 0)
  a.down = true
  dropPlayer(g, '1')
  assert.equal(g.status, 'lost')
})
test('clock expiration and downing are loss conditions', () => {
  const g = createGame({ seed: 1, mode: 'challenge' })
  g.time = 299.98
  step(g, 0.05)
  assert.equal(g.reason, 'timeout')
  const h = createGame({ seed: 71 })
  h.players[1].down = true
  step(h, 0.05)
  assert.equal(h.status, 'lost')
})
test('torch, flares, hiding and medicine have distinct effects', () => {
  const g = createGame({ mode: 'challenge', seed: 8 }),
    p = g.players[1]
  g.time = 1
  const drowned = { x: 0, z: -2, room: p.room, born: 0, type: 'drowned', id: 28 }
  const bride = {
    x: 0,
    z: -4,
    room: p.room,
    born: 0,
    type: 'bride',
    id: 29,
    light: 0,
    stun: 0,
    cool: 0,
    vanish: 30,
  }
  g.enemies.push(drowned, bride)
  act(g, '1', { type: 'fire' })
  assert.ok(drowned.dead)
  assert.equal(g.kills, 1)
  const rounds = p.ammo
  act(g, '1', { type: 'fire' })
  assert.equal(rounds, p.ammo)
  for (let i = 0; i < 40; i++) step(g, 0.05)
  assert.ok(bride.dead)
  assert.equal(g.kills, 1)
  p.hp = 21
  act(g, '1', { type: 'heal' })
  assert.equal(p.hp, 79)
  const bot = testingPlayer(g)
  bot.go('home')
  bot.use('hide')
  assert.ok(p.hidden)
  const x = p.x
  step(g, 0.11, { 1: { x: 1, z: 0 } })
  assert.equal(x, p.x)
  act(g, '1', { type: 'escape' })
  assert.equal(p.hidden, false)
})

test('the five lanterns appear once per campaign after bringing the fuse out of 404', () => {
  for (const team of [false, true]) {
    const g = createGame({
      seed: 9,
      difficulty: 'calm',
      roster: team
        ? [
            { id: '1', name: '甲' },
            { id: '2', name: '乙' },
          ]
        : undefined,
    })
    const bot = testingPlayer(g)
    const count = () => g.events.filter((e) => e.key === 'procession').length
    bot.go('home')
    bot.go('hall')
    assert.equal(count(), 0)
    bot.solve('home')
    bot.use('cache')
    bot.go('hall')
    assert.ok(g.flags.eprocession)
    assert.equal(count(), 1)
    assert.equal(g.echo.room, 'hall')
    assert.equal(g.echo.key, 'procession')
    assert.ok(g.nextEcho > g.time + 7)
    bot.go('home')
    bot.go('hall')
    assert.equal(count(), 1)
  }
  const challenge = createGame({ mode: 'challenge', seed: 18, difficulty: 'calm' })
  const bot = testingPlayer(challenge)
  bot.go('home')
  bot.go('hall')
  assert.equal(challenge.flags.eprocession, undefined)
})
