import test from 'node:test'
import assert from 'node:assert/strict'
import { act, createGame, step } from '../src/game/engine.js'
import { noteOrder, answer, note } from '../src/game/story.js'
import { bearing, clear } from '../src/game/world.js'
import { testingPlayer } from './journey.js'
import { deserializeCase, serializeCase } from '../src/game/transfer.js'

test('a single case can reach every journal entry, both absent guests and the testimony through player input', () => {
  const s = createGame({ seed: 1, difficulty: 'calm' })
  const p = s.players[1]
  const { use, go, solve } = testingPlayer(s)
  const command = (type, target, value) => act(s, '1', { type, target, value })
  const face = (type) => {
    const get = () => s.enemies.find((e) => e.room === p.room && !e.dead && e.type === type)
    assert.ok(get(), p.room + ' should have a ' + type)
    for (let i = 0; i < 460 && get(); i++) {
      const e = get()
      step(s, 0.05, { 1: { yaw: bearing(p, e), pitch: -0.12, x: 0, z: 0 } })
      if (type === 'drowned' && s.time > e.born && clear(p.room, p, e)) command('fire')
    }
    assert.ok(!get())
  }
  command('track', null, 'witness')
  use('board')
  solve('home')
  use('omen')
  use('cache')
  solve('office')
  use('cache')
  use('omen')
  use('omen')
  command('solve', 'omen', answer(s, 'callback'))
  go('hall')
  face('drowned')
  command('track', null, 'banquet')
  solve('wedding')
  face('bride')
  use('omen')
  use('blueCup')
  use('redCup')
  use('supper')
  assert.ok(s.notes.includes('supper'))
  command('track', null, 'witness')
  for (const name of ['ward', 'archive', 'laundry']) {
    go(name)
    use('omen')
    solve(name)
  }
  go('zero')
  use('panel')
  use('panel')
  for (const key of ['bottle', 'flower', 'petal', 'window']) use(key)
  use('panel')
  command('solve', 'panel', answer(s, 'reply'))
  use('valveA')
  use('valveB')
  const restored = deserializeCase(serializeCase(s))
  assert.equal(s.notes.length, 32)
  assert.deepEqual([...restored.notes].sort(), [...noteOrder].sort())
  const unique = new Set()
  for (const id of noteOrder) {
    const page = note(restored, id)
    assert.ok(page.title && page.sub && page.body.length && !page.body.join('').includes('undefined'), id)
    unique.add(page.title)
  }
  assert.equal(unique.size, s.notes.length)
  use('puzzle')
  command('choose', 'puzzle', 'witness')
  assert.equal(s.status, 'won')
  assert.equal(s.ending, 'witness')
})
