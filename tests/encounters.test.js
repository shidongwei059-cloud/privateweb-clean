import test from 'node:test'
import assert from 'node:assert/strict'
import { encounters } from '../tools/encounters.mjs'
import { act, step } from '../src/game/engine.js'
import { frights } from '../src/render/frights.js'

const clips = encounters()
test('all five excerpts are repeatable and survive the single-file export', () => {
  assert.deepEqual(Object.keys(clips), ['photo', 'curtain', 'linen', 'veil', 'chase'])
  assert.deepEqual(JSON.parse(JSON.stringify(clips)), clips)
  assert.deepEqual(encounters(), clips)
})

test('even with skipped frames, the three visions reach the player and the whisper completes', () => {
  for (const ticks of [1, 5, 38]) {
    for (const id of ['photo', 'curtain', 'veil']) {
      const s = structuredClone(clips[id].state)
      const p = s.players[1]
      const cues = []
      const scene = frights({ cue: (name) => cues.push(name) })
      if (id === 'photo') act(s, '1', { type: 'use', target: 'clue' })
      let seq = 0
      let close = 0
      let whispers = 0
      for (let frame = 0; frame < Math.ceil((6 * 60) / ticks) + 30; frame++) {
        for (let i = 0; i < ticks; i++) {
          step(s, 1 / 60)
          for (const e of s.events) {
            if (e.seq <= seq) continue
            seq = e.seq
            if (e.type === 'read' && e.key === 'home' && e.first) scene.photo()
            if (e.type === 'repel') scene.repel(s, p, e.who)
          }
        }
        const visual = scene.track(s, p, ticks / 60, true, true)
        if (visual?.fear > 0.7) close++
        if (visual?.whisper) whispers++
        if (close && !scene.active) break
      }
      assert.ok(close >= 3, id + ' rush skipped at ' + ticks + ' updates per frame')
      assert.equal(whispers, id === 'curtain' ? 1 : 0)
      assert.ok(cues.includes({ photo: 'gasp', curtain: 'curtain', veil: 'shriek' }[id]))
      assert.equal(p.hp, 100)
      assert.equal(scene.active, false)
    }
  }
})
test('the outdoor excerpt teaches counterplay with the ordinary flare, torch and charge rules', () => {
  for (const response of ['stop', 'fire', 'stay']) {
    const s = structuredClone(clips.chase.state)
    const p = s.players[1]
    const ammo = p.ammo
    for (let i = 0; i < 300 && !s.enemies.some((e) => e.rush); i++) step(s, 1 / 60)
    assert.ok(s.enemies.some((e) => e.rush))
    if (response !== 'stay') act(s, '1', { type: response === 'fire' ? 'fire' : 'torch' })
    step(s, 1 / 60)
    if (response === 'stop') assert.ok(!s.enemies.some((e) => e.rush))
    for (let i = 0; i < 240; i++) step(s, 1 / 60)
    if (response === 'stay') assert.ok(p.hp < 100)
    if (response === 'fire') {
      assert.equal(s.kills, 1)
      assert.equal(p.ammo, ammo - 1)
      assert.equal(p.hp, 100)
    }
  }
})
