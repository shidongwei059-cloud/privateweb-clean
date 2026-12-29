import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceDay, dailyDate, dailyKey, issue, duration } from '../src/game/daily.js'
import { createGame, act, step, rules } from '../src/game/engine.js'
import { tossInterval } from '../src/game/distraction.js'
import { readiness } from '../src/ui/situational.js'
import { testingPlayer } from './journey.js'
import { write, record, recollections, saved, checkpoint } from '../src/game/save.js'
import { pair } from './coop-driver.js'

const game = (daily, seed = 1) => createGame({ mode: 'challenge', difficulty: 'calm', daily, seed })
test('the same lobby date produces the same map on either side of UTC midnight', () => {
  const day = serviceDay(Date.parse('2026-12-28T16:00:00.000Z'))
  assert.equal(dailyDate(day), '2026-12-29')
  assert.equal(day, serviceDay(Date.parse('2026-12-29T15:59:59.999Z')))
  assert.equal(day + 1, serviceDay(Date.parse('2026-12-29T16:00:00.000Z')))
  const seeds = new Set()
  for (let i = day; i < day + 32; i++) {
    const a = game(i, 93),
      b = game(i, 28)
    assert.deepEqual(a, b)
    assert.ok(issue(i))
    seeds.add(a.seed)
  }
  assert.equal(seeds.size, 32)
  assert.equal(createGame({ seed: 52, daily: day }).seed, 52)
  assert.equal(game('unknown', 53).seed, 53)
})

test('daily assignments use the ordinary escape and bank only the shared tapes', () => {
  for (let d = 21000; d < 21012; d++) {
    const s = game(d)
    const base = rules.calm.seconds
    const relay = issue(d).kind === 'relay'
    assert.equal(s.remaining, base - (relay ? 75 : 0))
    const w = testingPlayer(s)
    for (const room of s.case.challengeRooms) {
      w.go(room)
      w.use(Object.keys(s.loot[room]).find((k) => s.loot[room][k] === 'tape'))
      assert.ok(Math.abs(s.remaining - (duration(base, d, s.tapes) - s.time)) < 0.001)
    }
    w.go('hall')
    w.use('lift')
    assert.equal(s.status, 'won')
    assert.equal(s.ending, 'escape')
  }
})

test('each assignment applies its own ammo, sound and recovery without changing the standard challenge', () => {
  for (const d of [undefined, 21000, 21001, 21002]) {
    const s = game(d),
      p = s.players[1]
    const rush = issue(d)?.kind === 'rush',
      echo = issue(d)?.kind === 'echo'
    assert.equal(p.ammo, rules.calm.ammo + (rush ? 2 : 0))
    assert.equal(tossInterval(s), echo ? 3.5 : 7)
    assert.equal(readiness(s, p), 1)
    act(s, '1', { type: 'fire' })
    assert.equal(s.nextThreat, echo ? 1.8 : 7.9)
    assert.equal(p.nextShot, rush ? 0.87 : 1.28)
    assert.equal(readiness(s, p), 0)
    step(s, 0.15)
    assert.ok(readiness(s, p) > 0 && readiness(s, p) < 1)
    testingPlayer(s).wait(1.3)
    assert.equal(readiness(s, p), 1)
  }
})

test('daily best times stay separate from ordinary and team scores and from both campaigns', () => {
  write('records', null)
  for (const mode of ['story', 'film']) checkpoint(createGame({ mode, seed: 900 }))
  const s = game(21001)
  testingPlayer(s).challenge()
  record(s)
  const time = s.time
  record({ ...s, time: time + 3 })
  record({ ...s, team: true, time: time - 2 })
  const k = (team) => dailyKey(s.daily, 'calm', team)
  const results = recollections()
  assert.equal(results.dailies[k(false)].time, time)
  assert.equal(results.dailies[k(true)].time, time - 2)
  assert.equal(results.times['challenge-calm'], undefined)
  assert.equal(saved('film').seed, 900)
  assert.equal(saved().seed, 900)
  record({ ...s, daily: s.daily + 14 })
  assert.equal(recollections().dailies[k(true)], undefined)
})

test('a live room gets its daily issue from the server clock and transmits an identical layout', async (t) => {
  const today = serviceDay()
  const [a, b] = await pair(t, 'challenge', 'calm', true)
  assert.ok([today, serviceDay()].includes(a.state.daily))
  for (const peer of [a, b]) {
    const reference = game(peer.state.daily)
    assert.deepEqual(peer.state.doors, reference.doors)
    assert.deepEqual(peer.state.loot, reference.loot)
    assert.equal(peer.state.remaining, reference.remaining)
  }
})
