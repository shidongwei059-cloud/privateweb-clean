import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { recording, reel, position } from '../src/game/recordings.js'
import { tapeClips } from '../src/game/story.js'
import { tapeTransport } from '../src/ui/tape-transport.js'

test('each transcript follows its local MP3 and stays readable without decoded audio', () => {
  const ids = new Set()
  for (const [side, count] of [
    ['A', 2],
    ['B', 4],
    ['red', 5],
  ]) {
    const program = recording(side, count)
    const { tracks, duration } = reel(program.clips)
    assert.equal(tracks.length, count)
    for (const [index, row] of tracks.entries()) {
      assert.ok(!ids.has(row.id))
      ids.add(row.id)
      assert.ok(statSync(new URL('../src/voices/' + row.id + '.mp3', import.meta.url)).size > 10000)
      assert.deepEqual(position(tracks, row.time), { index, word: -1 })
      let last = -1
      assert.ok(row.speaker && row.words.length)
      for (const [word, [time, text]] of row.words.entries()) {
        assert.ok(time > last && time < row.length && text.length)
        last = time
        assert.deepEqual(position(tracks, row.time + time), { index, word })
      }
    }
    assert.ok(Math.abs(duration - tracks.at(-1).time - tracks.at(-1).length) < 0.000001)
    assert.equal(position(tracks, duration).index, count - 1)
  }
  assert.equal(ids.size, 11)
})
test('each red tape unlocks its own message, never another survivor in advance', () => {
  for (let count = 0; count <= 5; count++) {
    const { clips } = recording('red', count)
    assert.equal(clips.length, count)
    assert.deepEqual(
      clips.map(([, speaker, , words]) => speaker + '　“' + words[0][1] + '”'),
      tapeClips.slice(0, count),
    )
  }
})
function device(t) {
  const nodes = [],
    gain = [],
    released = []
  const stage = (id) => ({
    connect() {},
    disconnect() {
      released.push(id)
    },
  })
  const ctx = {
    state: 'running',
    currentTime: 4.2,
    destination: {},
    createGain: () => ({ ...stage('master'), gain: { setTargetAtTime: (v) => gain.push(v) } }),
    createAnalyser: () => ({
      ...stage('meter'),
      getFloatTimeDomainData(buf) {
        buf[12] = 0.3
      },
    }),
    createBufferSource() {
      const node = {
        ...stage('node'),
        start(at, offset) {
          Object.assign(node, { at, offset })
        },
        stop() {
          node.stopped = true
        },
      }
      nodes.push(node)
      return node
    },
  }
  globalThis.document = { hidden: false }
  t.after(() => {
    delete globalThis.document
  })
  return { ctx, nodes, gain, released }
}
test('the play head uses the decoded clock, skips splices on seek, and mutes or releases its nodes', async (t) => {
  const { ctx, nodes, gain, released } = device(t)
  const prefs = { volume: 0.85, muted: false, motion: true }
  const buffers = [{ duration: 6.57 }, { duration: 5.33 }]
  let list
  const deck = tapeTransport({ context: () => ctx }, { buffers: async () => buffers }, prefs, (v) => (list = v))
  await deck.load(recording('A').clips)
  const splice = 6.57 + 0.38
  assert.equal(list.tracks[1].time, splice)
  assert.equal(nodes.length, 2)
  assert.equal(nodes[1].at, nodes[0].at + splice)
  assert.equal(nodes[1].buffer, buffers[1])
  ctx.currentTime = nodes[0].at + 2
  assert.ok(deck.sample().level > 0)
  deck.stop()
  const pos = deck.sample().t
  ctx.currentTime += 25
  assert.equal(deck.sample().t, pos)
  assert.ok(nodes.every((n) => n.stopped))
  deck.seek(splice + 0.7, true)
  assert.equal(nodes.length, 3)
  assert.ok(Math.abs(nodes[2].offset - 0.7) < 0.000001)
  document.hidden = true
  deck.gain()
  assert.deepEqual(gain, [1, 0])
  ctx.currentTime += 6
  assert.deepEqual(deck.sample(), { t: list.duration, level: 0, playing: false })
  deck.seek(list.duration, true)
  assert.equal(deck.sample().t, 0)
  deck.destroy()
  assert.equal(released.filter((x) => x === 'node').length, nodes.length)
  assert.deepEqual(released.slice(-2), ['meter', 'master'])
})
test('late decodes cannot restart the old side or play after the deck is closed', async (t) => {
  const { ctx, nodes } = device(t)
  const pending = [],
    ready = []
  const deck = tapeTransport(
    { context: () => ctx },
    { buffers: () => new Promise((r) => pending.push(r)) },
    { volume: 1 },
    (v) => ready.push(v),
  )
  const a = deck.load(recording('A').clips)
  const b = deck.load(recording('B').clips, 2)
  pending[1]([])
  await b
  pending[0]([{ duration: 10 }])
  await a
  assert.equal(ready.length, 1)
  assert.equal(ready[0].tracks[2].id, 'absolve')
  assert.equal(nodes.length, 0)
  ctx.currentTime += 1.2
  assert.equal(position(ready[0].tracks, deck.sample().t).index, 2)
  const c = deck.load(recording('A').clips)
  deck.destroy()
  pending[2]([{ duration: 7 }])
  await c
  assert.equal(ready.length, 1)
  assert.equal(nodes.length, 0)
})
