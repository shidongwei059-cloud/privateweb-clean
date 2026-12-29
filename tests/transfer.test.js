import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, act } from '../src/game/engine.js'
import { checkpoint, saved, write } from '../src/game/save.js'
import { serializeCase, deserializeCase, maxSaveSize } from '../src/game/transfer.js'
import { testingPlayer } from './journey.js'
import { objective } from '../src/game/story.js'

test('a portable save reconstructs the same case and supports finishing both story paths', () => {
  for (let seed = 1; seed <= 12; seed++) {
    let g = createGame({ seed, difficulty: 'calm' })
    let bot = testingPlayer(g)
    function transfer() {
      checkpoint(g)
      const original = saved()
      const text = serializeCase(original)
      assert.ok(text.length < maxSaveSize)
      const restored = deserializeCase(text)
      const p = restored.players[1]
      assert.deepEqual(restored.case, original.case)
      assert.deepEqual(restored.doors, original.doors)
      assert.deepEqual(restored.flags, original.flags)
      assert.deepEqual(restored.notes, original.notes)
      assert.deepEqual(restored.seen, original.seen)
      assert.deepEqual(restored.loot, original.loot)
      assert.deepEqual(restored.videoFrame, original.videoFrame)
      assert.deepEqual(restored.rng, original.rng)
      for (const k of ['room', 'x', 'z', 'yaw', 'pitch', 'torch', 'hp', 'ammo', 'meds', 'picked'])
        assert.deepEqual(p[k], original.players[1][k])
      assert.deepEqual(objective(restored, p), objective(original, original.players[1]))
      assert.equal(restored.enemies.length, 0)
      g = restored
      bot = testingPlayer(g)
    }
    transfer()
    bot.use('loot1')
    bot.go('home')
    bot.use('omen')
    g.videoFrame = 'data:image/jpeg;base64,/9j/2Q=='
    bot.solve('home')
    bot.use('cache')
    transfer()
    bot.solve('office')
    bot.use('cache')
    bot.solve('ward')
    transfer()
    bot.solve('wedding')
    if (seed % 2) {
      bot.solve('archive')
      bot.solve('laundry')
    }
    bot.go('zero')
    bot.use('valveA')
    transfer()
    bot.use('valveB')
    bot.use('puzzle')
    act(g, '1', { type: 'choose', target: 'puzzle', value: seed % 2 ? 'dawn' : 'loop' })
    assert.equal(g.status, 'won')
  }
})
test('bad or incompatible files do not replace the local checkpoint', () => {
  checkpoint(createGame({ seed: 47 }))
  const original = saved()
  const source = JSON.parse(serializeCase(original))
  for (const bad of [
    { version: 0 },
    { type: 'challenge' },
    { flags: ['gun'] },
    { flags: ['__proto__'] },
    { notes: ['fictional-note'] },
    { player: { ...source.player, room: 'zero' } },
    { player: { ...source.player, z: 130 } },
    { player: { ...source.player, meds: 400 } },
    { random: 'abc' },
    { time: -50 },
    { seen: ['hidden'] },
    { videoFrame: 'https://example.invalid/not-a-snapshot' },
  ])
    assert.throws(() => deserializeCase(JSON.stringify({ ...source, ...bad })))
  assert.throws(() => deserializeCase('1'.repeat(maxSaveSize + 1)))
  assert.throws(() => deserializeCase('{'))
  assert.throws(() => serializeCase(createGame({ mode: 'challenge' })))
  const other = deserializeCase(JSON.stringify({ ...source, players: {}, case: { wrong: 1 }, doors: {} }))
  assert.deepEqual(other.case, original.case)
  assert.deepEqual(other.doors, original.doors)
  assert.deepEqual(saved(), original)
  write('journey', null)
})
