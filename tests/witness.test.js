import test from 'node:test'
import assert from 'node:assert/strict'
import { act, step, createGame } from '../src/game/engine.js'
import { answer, extension, objective, witnessed, note, noteOrder } from '../src/game/story.js'
import { available, targeting } from '../src/game/actions.js'
import { deserializeCase, serializeCase } from '../src/game/transfer.js'
import { saved, checkpoint, record, recollections, write } from '../src/game/save.js'
import { testingPlayer } from './journey.js'
import { witnessRoute } from './witness-route.js'
import { waterline } from '../src/game/memory.js'
import { mapRoute } from '../src/game/map-route.js'
import { signalRoute } from '../src/game/signals.js'

const stops = {}
witnessRoute(1, (k, s) => {
  checkpoint(s)
  stops[k] = saved()
})
const at = (k) => structuredClone(stops[k])
const use = (s, target) => act(s, '1', { type: 'use', target })
const solve = (s, target, value) => act(s, '1', { type: 'solve', target, value })

test('the same case keeps one unambiguous line number across loads', () => {
  const seen = new Set()
  for (let i = 0; i < 512; i++) {
    const s = createGame({ seed: i })
    assert.match(extension(s), /^[2-8][0-9]{2}$/)
    assert.equal(answer(s, 'callback'), '0' + extension(s))
    assert.ok(note(s, 'board').body.join('').includes(extension(s)))
    assert.match(note(s, 'office-omen').body.join(''), /先拨 0/)
    seen.add(extension(s))
  }
  assert.ok(seen.size >= 400)
})

test('walking the branch, physically operating both mechanisms and reaching the third ending', () => {
  const n = Number(process.env.WITNESS_RUNS) || 12
  for (let i = 0; i < n; i++) {
    const seed = Math.imul(19237, i) + 1
    const g = witnessRoute(seed, (key, s, p) => {
      const task = objective(s, p)
      assert.ok(
        available(s, p).some((o) => o.key === task.spot),
        key + ' has a usable waypoint',
      )
      assert.ok(mapRoute(p, task.spot).length, 'map reaches ' + key)
      assert.equal(!!witnessed(s), key === 'broadcast')
    })
    assert.equal(g.ending, 'witness')
    assert.equal(g.status, 'won')
    assert.equal(g.notes.length, new Set(g.notes).size)
    assert.ok(g.notes.every((k) => noteOrder.includes(k)))
  }
})

test('a dialed number cannot bypass the two clues or the initial power task', () => {
  const s = at('phone')
  const code = answer(s, 'callback')
  s.notes = s.notes.filter((n) => n !== 'board')
  use(s, 'omen')
  assert.equal(s.events.at(-1).type, 'callback')
  solve(s, 'omen', code)
  assert.equal(s.events.at(-1).type, 'notice')
  assert.ok(!s.flags.callback)
  s.notes.push('board')
  solve(s, 'omen', code.slice(1))
  assert.equal(s.events.at(-1).type, 'wrong')
  solve(s, 'omen', code)
  assert.equal(s.flags.callback, true)
  const progress = s.progress
  solve(s, 'omen', code)
  assert.equal(s.progress, progress)
  const early = at('phone')
  early.flags.office = false
  solve(early, 'omen', code)
  assert.ok(!early.flags.callback)
  const unread = at('phone')
  unread.notes = unread.notes.filter((n) => n !== 'office-omen')
  solve(unread, 'omen', code)
  assert.ok(!unread.flags.callback)
})

test('two simultaneous attempts to pry do not duplicate the find, and an interrupted pry is recoverable', () => {
  for (const [stop, key, flag, note] of [
    ['chest', 'cache', 'fuse', 'home-cache'],
    ['hatch', 'panel', 'hatch', 'hatch'],
  ]) {
    const s = at(stop)
    const p = s.players[1]
    const pos = { x: p.x, z: p.z },
      ammo = p.ammo
    use(s, key)
    assert.equal(p.pryTarget, key)
    act(s, '1', { type: 'fire' })
    act(s, '1', { type: 'swap' })
    use(s, 'exit')
    step(s, 0.15, { 1: { z: 1, sprint: true } })
    assert.ok(!s.flags[flag])
    assert.equal(p.ammo, ammo)
    assert.equal(p.weapon, 'gun')
    assert.deepEqual({ x: p.x, z: p.z }, pos)
    checkpoint(s)
    const resumed = saved()
    assert.ok(!resumed.players[1].pryTarget)
    use(resumed, key)
    testingPlayer(resumed).wait(0.91)
    assert.ok(resumed.flags[flag])
    s.team = true
    s.players[2] = { ...p, id: '2', name: '乙', pryTarget: undefined, interact: 0 }
    act(s, '2', { type: 'use', target: key })
    assert.equal(s.events.at(-1).type, 'notice')
    assert.equal(s.players[2].pryTarget, undefined)
    testingPlayer(s).wait(0.91)
    assert.ok(s.flags[flag])
    assert.equal(s.notes.filter((n) => n === note).length, 1)
    assert.ok(!available(s, p).some((o) => o.key === key && o.label.includes('撬开')))
  }
})

test('the flood is safe to explore and leaving early preserves clues and adult gear', () => {
  const s = at('bottle'),
    p = s.players[1]
  const { use: advance, wait } = testingPlayer(s)
  const original = { weapon: p.weapon, torch: p.torch, ammo: p.ammo, hp: p.hp }
  const start = waterline(s, p)
  advance('bottle')
  use(s, 'bottle')
  act(s, '1', { type: 'fire' })
  act(s, '1', { type: 'swap' })
  act(s, '1', { type: 'torch' })
  s.nextThreat = s.time
  wait(56)
  assert.equal(
    s.enemies.some((e) => e.room === 'refuge'),
    false,
  )
  assert.ok(waterline(s, p) > start && waterline(s, p) < 0.54)
  assert.ok(!s.flags.remembered)
  assert.deepEqual({ weapon: p.weapon, torch: p.torch, ammo: p.ammo, hp: p.hp }, original)
  assert.equal(s.notes.filter((n) => n === 'bottle').length, 1)
  advance('exit')
  assert.equal(p.room, 'zero')
  solve(s, 'panel', answer(s, 'reply'))
  assert.ok(!s.flags.answered)
  advance('panel')
  assert.equal(objective(s, p).spot, 'flower')
})

test('every checkpoint is transferable including the timed exit, invalid combinations are rejected', () => {
  for (const [key, s] of Object.entries(stops)) {
    const a = deserializeCase(serializeCase(s))
    assert.equal(a.players[1].room, s.players[1].room)
    assert.equal(a.players[1].track, 'witness')
    assert.deepEqual(a.notes, s.notes)
    assert.deepEqual(a.flags, s.flags)
    assert.equal(extension(a), extension(s))
    const p = a.players[1]
    assert.deepEqual(objective(a, p), objective(s, s.players[1]), key)
    if (key === 'window') {
      use(a, 'window')
      assert.ok(p.climbing >= 0)
      assert.deepEqual(available(a, p), [])
      checkpoint(a)
      const resumed = saved()
      assert.equal(resumed.players[1].climbing, undefined)
      testingPlayer(resumed).use('window')
      assert.equal(resumed.players[1].room, 'zero')
      assert.ok(resumed.flags.remembered)
    }
  }
  for (const flag of ['hatch', 'petal', 'flower', 'bottle', 'callback', 'remembered', 'down']) {
    const raw = JSON.parse(serializeCase(at('broadcast')))
    raw.flags = raw.flags.filter((k) => k !== flag)
    assert.throws(() => deserializeCase(JSON.stringify(raw)))
  }
  for (const key of ['weapon', 'track']) {
    const raw = JSON.parse(serializeCase(at('chest')))
    raw.player[key] = 'invalid'
    assert.throws(() => deserializeCase(JSON.stringify(raw)))
  }
})
test('route selections and the gear remain individual while a partner retraces the flood', () => {
  const s = at('open')
  const a = s.players[1],
    b = (s.players[2] = { ...a, id: '2', name: '乙' })
  s.team = true
  act(s, '2', { type: 'track', value: 'truth' })
  act(s, '2', { type: 'swap' })
  assert.equal(a.track, 'witness')
  assert.equal(a.weapon, 'gun')
  assert.equal(b.track, 'truth')
  assert.equal(b.weapon, 'bar')
  use(s, 'panel')
  act(s, '1', { type: 'ping' })
  assert.equal(signalRoute(s, b).via, 'panel')
  b.room = 'hall'
  assert.equal(signalRoute(s, b).via, 'lift')
  assert.ok(!witnessed(s))
})
test('an incorrect rhythm, guessing the ending and skipping any piece of evidence fail cleanly', () => {
  const s = at('reply')
  assert.equal(targeting(s, s.players[1]).key, 'panel')
  use(s, 'panel')
  solve(s, 'panel', '1110')
  assert.equal(s.events.at(-1).type, 'wrong')
  assert.ok(!s.flags.answered)
  solve(s, 'panel', '1101')
  assert.equal(s.flags.answered, true)
  const choose = { type: 'choose', target: 'puzzle', value: 'witness' }
  for (const flag of [
    'valveA',
    'valveB',
    'archive',
    'laundry',
    'hatch',
    'callback',
    'remembered',
    'answered',
  ]) {
    const g = at('broadcast')
    delete g.flags[flag]
    act(g, '1', choose)
    assert.equal(g.status, 'playing')
  }
  const done = at('broadcast')
  act(done, '1', choose)
  assert.equal(done.ending, 'witness')
})

test('seeing other outcomes at the console does not multiply victories', () => {
  write('records', null)
  for (const key of ['loop', 'dawn', 'witness', 'loop']) {
    const s = at('broadcast')
    if (recollections().victories) s.revisited = true
    act(s, '1', { type: 'choose', target: 'puzzle', value: key })
    record(s)
  }
  assert.equal(recollections().victories, 1)
  assert.deepEqual(recollections().endings, ['loop', 'dawn', 'witness'])
})

test('choosing the knocking trail at the outset locates the flyer before entering the apartment', () => {
  const g = createGame({ seed: 5, difficulty: 'calm' })
  const p = g.players[1]
  assert.equal(objective(g, p).spot, '404')
  act(g, '1', { type: 'track', value: 'witness' })
  assert.equal(objective(g, p).spot, 'board')
  testingPlayer(g).use('board')
  assert.equal(objective(g, p).spot, '404')
  assert.match(note(g, 'board').body.join(''), new RegExp(extension(g)))
})
