import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, act } from '../src/game/engine.js'
import { checkpoint, saved, read, record, recollections, write } from '../src/game/save.js'
import { objective } from '../src/game/story.js'
import { doorNumber, layouts } from '../src/game/world.js'
import { signalRoute } from '../src/game/signals.js'
import { testingPlayer } from './journey.js'

const roster = [
  { id: '1', name: '木棉' },
  { id: '2', name: '晚风' },
  { id: '3', name: '安宁' },
]

test('downed teammate calls override pings and route through rooms and the elevator', () => {
  const g = createGame({ roster, difficulty: 'calm', seed: 7 })
  const [a, b, c] = Object.values(g.players)
  assert.equal(signalRoute(g, a), null)
  act(g, b.id, { type: 'ping' })
  assert.match(signalRoute(g, a).caption, /晚风/)
  g.time += 8
  assert.equal(signalRoute(g, a), null)
  act(g, b.id, { type: 'ping' })
  c.room = 'wedding'
  c.down = true
  c.hp = 0
  act(g, c.id, { type: 'ping' })
  assert.match(g.events.at(-1).text, /求救/)
  const call = signalRoute(g, a)
  assert.equal(call.help, true)
  assert.equal(call.via, String(doorNumber(g, c.room)))
  assert.equal(call.z, layouts.hall.spots[call.via][2])
  c.room = 'zero'
  assert.equal(signalRoute(g, a).via, 'lift')
  a.room = 'home'
  assert.equal(signalRoute(g, a).via, 'exit')
  a.room = 'zero'
  assert.equal(signalRoute(g, a).via, null)
  c.offline = true
  assert.equal(signalRoute(g, a).help, false)
})

test('local checkpoints are independent snapshots even when storage is unavailable', () => {
  const g = createGame({ seed: 27, difficulty: 'calm' })
  const bot = testingPlayer(g)
  bot.solve('home')
  bot.use('cache')
  checkpoint(g)
  const savedOne = saved()
  assert.ok(savedOne)
  assert.equal(savedOne.players[1].room, 'home')
  bot.solve('office')
  bot.use('cache')
  assert.ok(!saved().flags.office)
  savedOne.flags.gun = true
  assert.ok(!saved().flags.gun)
  assert.equal(objective(saved(), saved().players[1]).spot, 'exit')
  const cont = saved()
  cont.players[1].hp = 1
  cont.players[1].hidden = true
  checkpoint(cont)
  const restart = saved()
  assert.equal(restart.players[1].hp, 46)
  assert.ok(!restart.players[1].hidden)
  assert.equal(restart.enemies.length, 0)
  assert.ok(restart.players[1].invincible > restart.time)
  step(restart, 0.05)
  assert.equal(restart.status, 'playing')
  for (const invalid of [
    { version: -27 },
    { mode: 'challenge' },
    { players: {} },
    { case: {} },
    { doors: {} },
    { loot: {} },
    { notes: ['?'] },
    { players: { 1: { ...restart.players[1], z: null } } },
  ]) {
    write('journey', { ...restart, ...invalid })
    assert.equal(saved(), null)
  }
  checkpoint(g)
  assert.equal(checkpoint(createGame({ roster })), false)
  assert.equal(checkpoint(createGame({ mode: 'challenge' })), false)
  assert.equal(saved().seed, 27)
})

test('recall parts of the story, keep best times per group, and protect solo progress', () => {
  write('records', null)
  const g = createGame({ seed: 88 })
  checkpoint(g)
  const challenge = createGame({ seed: 123, mode: 'challenge', difficulty: 'calm' })
  testingPlayer(challenge).challenge()
  record(challenge)
  const best = challenge.time
  challenge.time += 5
  record(challenge)
  assert.equal(recollections().times['challenge-calm'], best)
  assert.equal(saved().seed, 88)
  const won = { ...g, time: 60, status: 'won', ending: 'dawn' }
  record({ ...won, team: true })
  record({ ...won, team: true }) // Received again on reconnect, same round.
  assert.equal(saved().seed, 88)
  record(won)
  assert.equal(saved(), null)
  assert.equal(read('records').victories, 4)
  assert.deepEqual(recollections().endings, ['escape', 'dawn'])
})

test('the captured camera frame survives a checkpoint, invalid image sources are ignored', () => {
  const g = createGame({ seed: 234 })
  g.videoFrame = 'data:image/jpeg;base64,/9j/2Q=='
  checkpoint(g)
  assert.equal(saved().videoFrame, g.videoFrame)
  g.videoFrame = 'https://example.invalid/still.jpg'
  checkpoint(g)
  assert.equal(saved().videoFrame, undefined)
  write('journey', null)
})
