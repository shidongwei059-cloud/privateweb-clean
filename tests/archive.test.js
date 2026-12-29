import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/game/engine.js'
import {
  checkpoint,
  record,
  saved,
  recollections,
  write,
  read,
  photoReady,
  filePrint,
  signDispatch,
} from '../src/game/save.js'
import { exportCollection, importProgress, mergeRecords, restoreCollection } from '../src/game/archive.js'
import { serviceDay, dailyKey } from '../src/game/daily.js'
import { serializeCase } from '../src/game/transfer.js'
import { witnessRoute } from './witness-route.js'
import { screeningRoute } from './film-route.js'

function reset() {
  for (const k of ['records', 'journey', 'print']) write(k, null)
}
function fill() {
  reset()
  const first = witnessRoute(7)
  record(first)
  assert.equal(photoReady(), false)
  filePrint()
  assert.equal(recollections().photo, undefined)
  const second = screeningRoute(25)
  record(second)
  assert.equal(photoReady(), true)
  signDispatch()
  filePrint()
  witnessRoute(23, (id, g) => {
    if (id === 'window') checkpoint(g, 383)
  })
  screeningRoute(523, {
    inspect(id, g) {
      if (id === 'at-projector') checkpoint(g, 481)
    },
  })
}
test('completing either chapter first unlocks one persistent photograph, excluding challenge victories', () => {
  for (const endings of [
    ['dawn', 'keepsake'],
    ['floodlight', 'loop'],
    ['witness', 'floodlight'],
  ])
    assert.ok(photoReady({ endings }))
  for (const endings of [['escape', 'dawn'], ['keepsake', 'floodlight'], []])
    assert.equal(photoReady({ endings }), false)
  fill()
  assert.equal(recollections().photo, true)
  assert.equal(recollections().victories, 2)
  assert.equal(saved().players[1].room, 'refuge')
  assert.equal(saved('film').players[1].room, 'booth')
})
test('collection knows both chapter formats, leaves unselected slots alone and restores offline achievements only once', () => {
  fill()
  write('name', 'unrelated identifier')
  write('preferences', { night: 'unrelated preference' })
  const source = recollections()
  const first = saved()
  const second = saved('film')
  const data = exportCollection()
  assert.ok(!data.includes('unrelated'))
  assert.deepEqual(importProgress(serializeCase(first)).single.notes, first.notes)
  const bundle = importProgress(data)
  assert.deepEqual(
    bundle.chapters.map((g) => g.mode),
    ['story', 'film'],
  )
  reset()
  checkpoint(createGame({ seed: 710 }))
  restoreCollection(bundle, ['film'])
  assert.equal(saved().seed, 710)
  assert.deepEqual(saved('film').notes, second.notes)
  restoreCollection(bundle, ['film', 'story'])
  restoreCollection(bundle, [])
  assert.deepEqual(saved().notes, first.notes)
  assert.equal(saved().seed, 23)
  assert.ok(saved().savedAt < saved('film').savedAt)
  assert.deepEqual(recollections(), source)
  assert.equal(read('name'), 'unrelated identifier')
})
test('merging keeps each faster time and the largest count, with independent per-day records', () => {
  const d = dailyKey(serviceDay(), 'calm', false)
  const book = {
    victories: 12,
    times: { 'film-normal-team': 21, 'story-normal': 57 },
    endings: ['floodlight'],
    recent: ['local'],
    dailies: { [d]: { time: 58, score: 702 } },
  }
  const added = {
    victories: 8,
    times: { 'film-normal-team': 23, 'story-normal': 43 },
    endings: ['loop', 'floodlight'],
    recent: ['foreign'],
    dailies: { [d]: { time: 42, score: 933 } },
  }
  const first = mergeRecords(book, added)
  assert.deepEqual(first, mergeRecords(first, added))
  assert.deepEqual(first.times, { 'film-normal-team': 21, 'story-normal': 43 })
  assert.equal(first.victories, 12)
  assert.deepEqual(first.recent, ['local'])
  assert.deepEqual(first.dailies[d], added.dailies[d])
  assert.deepEqual(first.endings, ['floodlight', 'loop'])
})
test('a broken second chapter or invalid results cannot trigger a partial import', () => {
  fill()
  const before = exportCollection()
  for (const change of [
    (v) => (v.chapters[1].player.hp = 0),
    (v) => (v.chapters[1] = v.chapters[0]),
    (v) => (v.records.times.strange = 39),
    (v) => (v.records.victories = -1),
    (v) => v.records.endings.push('not-real'),
    (v) => (v.records.dailies = { x: {} }),
    (v) => (v.records.times['film-calm'] = null),
    (v) => (v.edition = 3),
  ]) {
    const o = JSON.parse(before)
    change(o)
    assert.throws(() => importProgress(JSON.stringify(o)))
    assert.equal(exportCollection(), before)
  }
})
