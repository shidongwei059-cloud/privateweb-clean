import { test } from 'node:test'
import assert from 'node:assert/strict'
import { screeningRoute } from './film-route.js'
import { createGame, act, step } from '../src/game/engine.js'
import { objective, note } from '../src/game/story.js'
import { filmAnswer, filmNoteOrder, filmFlags, filmChapter, venues } from '../src/game/film.js'
import { checkpoint, saved, record, recollections, write } from '../src/game/save.js'
import { serializeCase, deserializeCase } from '../src/game/transfer.js'
import { free, dist, layouts, asPoint } from '../src/game/world.js'
import { signalRoute } from '../src/game/signals.js'
import { filmArrival } from '../src/game/film-route.js'
import { testingPlayer } from './journey.js'

test('the timetable, left and right tickets, order and orientation of all reels are solvable from the case', () => {
  const times = new Set(),
    locks = new Set(),
    edits = new Set(),
    orders = new Set()
  for (let seed = 1; seed <= 512; seed++) {
    const s = createGame({ mode: 'film', seed }),
      c = s.case
    assert.deepEqual(c, createGame({ mode: 'film', seed }).case)
    const answer = (k) => filmAnswer(s, k)
    const timetable = note(s, 'playbill').body.find((line) => line.includes('渡口来信'))
    assert.equal(timetable.slice(0, 5).replace(':', ''), answer('breaker'))
    assert.match(answer('breaker'), /^((19)|(20)|(21))[0-5][05]$/)
    times.add(c.showtime)
    const cues = note(s, 'order').body[0].match(/[扇鼓伞灯]/g)
    assert.equal(new Set(cues).size, 4)
    assert.equal(cues.reverse().join(''), answer('trunk'))
    orders.add(answer('trunk'))
    const grid = c.tickets.flat()
    assert.equal(grid.length, 14)
    const holes = Array.from({ length: 15 }, (_, i) => i).filter(
      (i) => grid.filter((n) => n === i).length === 2,
    )
    assert.equal(holes.length, 3)
    assert.equal(holes.join(','), answer('locker'))
    locks.add(answer('locker'))
    assert.ok(c.reels.some((r) => r >= 3))
    assert.equal(
      c.reels
        .map((n) => n % 3)
        .sort()
        .join(''),
      answer('splicer'),
    )
    edits.add(c.reels.join(''))
  }
  assert.ok(times.size >= 22 && orders.size === 24 && locks.size > 220 && edits.size >= 38)
})

test('both screenings play through real walking, aiming and doors in either investigation order', () => {
  for (let i = 0; i < Number(process.env.FILM_RUNS || 24); i++) {
    let chapters = new Set()
    const end = i % 3 === 2 ? 'keepsake' : 'floodlight'
    const s = screeningRoute(i, {
      end,
      soundFirst: i % 3 === 1,
      inspect: (k, s) => {
        const p = s.players[1]
        assert.ok(free(p.room, p.x, p.z, 0.202))
        assert.ok(layouts[p.room].spots[objective(s, p).spot])
        chapters.add(filmChapter(s))
      },
    })
    assert.equal(chapters.size, 6)
    if (end === 'floodlight') {
      assert.ok(filmFlags.every((k) => s.flags[k]))
      assert.deepEqual([...s.notes].sort(), [...filmNoteOrder].sort())
      for (const id of filmNoteOrder)
        assert.ok(
          note(s, id).body.every((v) => typeof v === 'string' && v.length > 0 && !v.includes('undefined')),
        )
    } else assert.ok(!s.flags.locker)
  }
})
test('one save for each investigator survives hand-offs, file transfers, completion and return to the exit', () => {
  write('records', null)
  const first = createGame({ seed: 1957 })
  checkpoint(first)
  let mid, prior
  const g = screeningRoute(2027, {
    inspect: (k, s) => {
      if (s.status !== 'playing') return
      checkpoint(s)
      const file = saved('film')
      assert.ok(file, k)
      assert.equal(saved().seed, first.seed)
      const copy = deserializeCase(serializeCase(file))
      assert.equal(copy.mode, 'film')
      assert.deepEqual(copy.flags, s.flags)
      assert.deepEqual(copy.notes, s.notes)
      assert.equal(copy.players[1].name, '陈雨')
      assert.deepEqual(objective(copy, copy.players[1]), objective(s, s.players[1]))
      if (k === 'splicer') mid = copy
      if (k === 'at-exit') prior = copy
    },
  })
  record(g)
  assert.equal(saved('film'), null)
  assert.equal(saved().seed, first.seed)
  const second = screeningRoute(mid.seed, { start: mid, end: 'keepsake' })
  assert.equal(second.ending, 'keepsake')
  prior.revisited = true
  act(prior, 1, { type: 'choose', target: 'exit', value: 'keepsake' })
  assert.equal(prior.status, 'won')
  record(prior)
  assert.equal(recollections().victories, 1)
  assert.deepEqual(recollections().endings, ['floodlight', 'keepsake'])
})
test('cross-chapter, impossible, forged or corrupted progress never overrides another slot', () => {
  const s = createGame({ mode: 'film', seed: 183 })
  checkpoint(s)
  const v = JSON.parse(serializeCase(s))
  for (const bad of [
    { type: 'floor-zero/solo-story' },
    { flags: ['returned'] },
    { flags: ['locker'], notes: ['raincoat', 'dialogue'] },
    { notes: ['intro'] },
    { notes: ['raincoat', 'scarf'] },
    { seen: ['foyer', 'cinema'] },
    { player: { ...v.player, room: 'hall' } },
    { player: { ...v.player, track: 'truth' } },
    { player: { ...v.player, picked: ['hallloot1'] } },
    { videoFrame: 'data:image/jpeg;base64,ABCD' },
    { notes: ['__proto__'] },
    { flags: ['constructor'] },
  ])
    assert.throws(() => deserializeCase(JSON.stringify({ ...v, ...bad })))
  assert.equal(saved('film').seed, s.seed)
  const v1 = JSON.parse(serializeCase(createGame({ seed: 183 })))
  assert.throws(() => deserializeCase(JSON.stringify({ ...v1, notes: ['intro', 'scarf'] })))
})
test('premature or repeated solutions cannot skip a prop, project a blank film or choose the restored soundtrack', () => {
  const s = createGame({ mode: 'film', seed: 1 })
  const { approach, use } = testingPlayer(s)
  const trySolve = (k) => act(s, '1', { type: 'solve', target: k, value: filmAnswer(s, k) })
  approach('breaker')
  trySolve('breaker')
  assert.ok(!s.flags.power)
  use('cinema')
  assert.equal(s.players[1].room, 'foyer')
  use('counter')
  use('board')
  use('breaker')
  act(s, '1', { type: 'solve', target: 'breaker', value: '9999' })
  assert.equal(s.events.at(-1).type, 'wrong')
  trySolve('breaker')
  const n = s.progress
  trySolve('breaker')
  assert.equal(s.progress, n)
  use('cinema')
  use('booth')
  use('projector')
  assert.ok(!s.flags.projected)
  approach('splicer')
  trySolve('splicer')
  assert.ok(!s.flags.loaded)
  approach('locker')
  trySolve('locker')
  assert.ok(!s.flags.locker)
  screeningRoute(10, {
    end: 'keepsake',
    inspect: (k, v) => {
      if (k === 'at-exit') {
        act(v, 1, { type: 'choose', target: 'exit', value: 'floodlight' })
        assert.equal(v.status, 'playing')
      }
    },
  })
})
test('co-op investigators start on free ground, return through matching doors and route rescue correctly', () => {
  const game = createGame({
    mode: 'film',
    roster: [1, 2, 3, 4].map((v) => ({ id: String(v), name: '搭档' + v })),
  })
  for (const a of Object.values(game.players)) assert.ok(free('foyer', a.x, a.z))
  const a = game.players[1],
    b = game.players[2]
  b.down = true
  for (const r of venues)
    for (const q of venues) {
      a.room = r
      b.room = q
      const result = signalRoute(game, a)
      assert.ok(result?.help)
      const via = r === q ? null : r === 'foyer' ? 'cinema' : r === 'cinema' && q !== 'foyer' ? q : 'exit'
      assert.equal(result.via, via)
      if (via) assert.ok(dist(asPoint(layouts[r].spots[via]), result) < 0.05)
    }
  for (const r of ['wings', 'booth']) {
    const [x, z] = filmArrival(r, 'cinema')
    assert.ok(free('cinema', x, z) && dist({ x, z }, asPoint(layouts.cinema.spots[r])) < 1.5)
  }
})
