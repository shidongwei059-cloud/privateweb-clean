import test from 'node:test'
import assert from 'node:assert/strict'
import { act, createGame } from '../src/game/engine.js'
import { capacity, distanceReason } from '../src/game/supplies.js'
import { navigation, dist, clear } from '../src/game/world.js'

const roster = ['田', '林', '吴', '江'].map((name, i) => ({ id: String(i + 1), name }))
const transfer = (s, target = '2', value = 'ammo') => act(s, '1', { type: 'give', target, value })
for (const mode of ['film', 'challenge', 'story'])
  test(mode + ' investigators can hand over a single supply at a time, conserving the party total', () => {
    const s = createGame({ mode, roster, seed: 49, difficulty: 'normal' })
    const [a, b, c] = Object.values(s.players)
    const totals = () => Object.values(s.players).reduce(([x, y], p) => [x + p.ammo, y + p.meds], [0, 0])
    const start = totals()
    const rounds = a.ammo
    transfer(s)
    assert.equal(s.events.at(-1).to, '2')
    assert.equal(b.ammo, rounds + 1)
    assert.equal(a.ammo, rounds - 1)
    transfer(s, '3', 'meds')
    assert.equal(a.meds, 1, 'two taps in the same frame')
    s.time += 0.5
    transfer(s, '3', 'meds')
    assert.equal(c.meds, 2)
    assert.equal(a.meds, 0)
    s.time += 0.5
    transfer(s, '4', 'meds')
    assert.equal(a.meds, 0)
    assert.deepEqual(totals(), start)
    assert.equal(c.picked.length, 0)
    assert.equal(s.progress, 0)
  })
test('a hand-off cannot cross a partition, take from another player or target an unavailable investigator', () => {
  const s = createGame({ roster, seed: 95 })
  const [a, b] = Object.values(s.players)
  const start = a.ammo
  for (const id of ['1', '45', 'constructor', 'x', '__proto__', 0, null]) transfer(s, id)
  for (const key of ['picked', 'ammo,meds', '__proto__', 'admin', 'hp', 'torch', 'stamina'])
    transfer(s, '2', key)
  for (const state of [
    { room: 'home' },
    { down: true },
    { offline: true },
    { hidden: true },
    { pryTarget: 'counter' },
    { z: -2.8 },
    { ammo: capacity.ammo },
  ]) {
    const copy = structuredClone(b)
    Object.assign(b, state)
    transfer(s)
    assert.equal(a.ammo, start)
    s.players['2'] = Object.assign(b, copy)
    delete b.pryTarget
  }
  const pool = navigation('home').pool
  const left = pool.find((from) => pool.some((to) => dist(from, to) < 2 && !clear('home', from, to)))
  const right = pool.find((to) => dist(left, to) < 2 && !clear('home', left, to))
  Object.assign(a, { x: left.x, z: left.z, room: 'home' })
  Object.assign(b, { x: right.x, z: right.z, room: 'home' })
  assert.match(distanceReason(a, b), /阻挡/)
  transfer(s)
  assert.equal(a.ammo, start)
  a.room = b.room = 'refuge'
  transfer(s)
  assert.equal(a.ammo, start)
})
