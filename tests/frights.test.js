import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, act, step } from '../src/game/engine.js'
import { dist } from '../src/game/world.js'
import { frights, strikePose } from '../src/render/frights.js'
import { testingPlayer } from './journey.js'

function fixture() {
  const cues = []
  const track = frights({ cue: (name, pan) => cues.push({ name, pan }) })
  const s = createGame({ seed: 127 })
  const p = s.players[1]
  const tick = (play = true, enabled = true, dt = 1 / 60) => track.track(s, p, dt, play, enabled)
  const film = (n = 180, dt = 1 / 60) => Array.from({ length: n }, () => tick(true, true, dt)).filter(Boolean)
  return { cues, track, s, p, tick, film }
}
test('the first photograph queues one private apparition, independent of time spent reading', () => {
  const { s, p, cues, track, tick, film } = fixture()
  const bot = testingPlayer(s)
  bot.go('home')
  bot.use('clue')
  const seen = s.events.find((e) => e.type === 'read' && e.key === 'home')
  assert.equal(seen.first, true)
  track.photo()
  const before = structuredClone(s)
  for (let i = 0; i < 120; i++) assert.equal(tick(false, true, 1), undefined)
  assert.equal(cues.length, 0)
  const phases = film()
  assert(phases.length > 50)
  assert(phases.every((o) => o.type === 'drowned' && Number.isFinite(o.x + o.y + o.z + o.dissolve)))
  assert(phases.some((o) => o.fear > 0.97 && dist(o, p) < 0.245))
  assert.deepEqual(
    cues.map((c) => c.name),
    ['intake', 'gasp'],
  )
  assert(!track.active)
  assert.deepEqual(s, before)
  bot.use('clue')
  assert.equal(s.events.filter((e) => e.type === 'read' && e.key === 'home').at(-1).first, false)
})
test('closing the effect, hiding or leaving a room prevents a delayed scare', () => {
  for (const action of ['disable', 'leave', 'down', 'hide', 'reset']) {
    const { track, p, tick, film, cues } = fixture()
    p.room = 'home'
    track.photo()
    if (action === 'hide') p.hidden = true
    if (action === 'down') p.down = true
    if (action === 'leave') p.room = 'hall'
    if (action === 'reset') track.reset()
    tick(false, action !== 'disable')
    Object.assign(p, { down: false, hidden: false, room: 'home' })
    assert.equal(film().length, 0)
    assert.equal(cues.length, 0)
  }
})
test('the lurch has a fixed world direction, stays visible on slow frames, and never rotates the viewer', () => {
  const { track, p, tick, cues } = fixture()
  p.room = 'home'
  p.yaw = 0.06
  track.photo()
  let started = false,
    original,
    count = 0
  for (let n = 0; n < 30; n++) {
    const shot = tick(true, true, 0.52)
    if (!shot) continue
    if (!started && cues.length === 2) {
      started = true
      p.yaw = 2.1
      original = shot.yaw
    }
    if (started) {
      assert.equal(p.yaw, 2.1)
      assert.equal(shot.yaw, original)
      if (shot.fear > 0.7) count++
    }
  }
  assert(count >= 3)
  assert.equal(track.active, false)
})
test('only a witness looking at the banished bride sees her final rush', () => {
  for (const witness of [true, false]) {
    const { s, p, track, tick, film, cues } = fixture()
    const bride = { id: 71, type: 'bride', room: 'hall', x: 0, z: -3, light: 0.67, dead: 0 }
    p.yaw = witness ? 0 : Math.PI
    p.torch = true
    s.enemies = [bride]
    s.time = 9
    tick()
    assert.equal(cues.length, Number(witness))
    bride.light = 1
    bride.dead = s.time = 9.32
    const old = structuredClone(s)
    const poses = film()
    assert.equal(poses.length > 0, witness)
    if (witness) assert(poses.some((o) => o.id === 71 && o.veil === 1 && o.type === 'bride'))
    assert.equal(track.departed, witness ? 71 : null)
    assert.equal(film().length, 0)
    assert.deepEqual(
      cues.map((c) => c.name),
      witness ? ['intake', 'shriek'] : [],
    )
    assert.deepEqual(s, old)
  }
})
test('a witnessed banishment survives a missed render window and never fires twice', () => {
  for (const outcome of ['watch', 'away', 'turn', 'dark', 'cancel', 'other', 'wrong target']) {
    const { s, p, track, film, tick, cues } = fixture()
    const ghost = { id: 92, type: 'bride', room: 'hall', x: 0, z: -4, light: 1, dead: 13 }
    s.enemies = [ghost]
    s.time = ghost.dead
    p.yaw = outcome === 'away' ? Math.PI : 0
    p.torch = true
    track.repel(s, p, outcome === 'wrong target' ? 93 : ghost.id)
    // No frames were presented while the server retired the actor.
    s.enemies = []
    s.time += 1.85
    p.yaw = outcome === 'turn' ? Math.PI : 0
    if (outcome === 'cancel') tick(true, false)
    if (outcome === 'dark') p.torch = false
    if (outcome === 'other') p.room = 'home'
    const poses = film(15, 0.75)
    if (outcome === 'watch') {
      assert.ok(poses.filter((o) => o.fear > 0.72 && o.id === 92).length >= 3)
      assert.equal(track.departed, ghost.id)
      s.time += 30
      s.enemies = [ghost]
      ghost.dead = s.time
      track.repel(s, p, ghost.id)
      assert.equal(film().length, 0)
      assert.deepEqual(
        cues.map((c) => c.name),
        ['intake', 'shriek'],
      )
    } else {
      assert.deepEqual(poses, [], outcome)
      assert.deepEqual(cues, [], outcome)
    }
  }
})
test('light anticipation uses game time even when frames take longer than the simulation step', () => {
  const { s, p, tick, cues, film } = fixture()
  const ghost = { id: 23, type: 'bride', room: 'hall', x: 0, z: -4, light: 0.6, dead: 0 }
  s.enemies = [ghost]
  p.yaw = 0
  p.torch = true
  for (const t of [9, 9.17, 9.34]) {
    s.time = t
    tick(true, true, 0.75)
  }
  s.time = ghost.dead = 9.51
  ghost.light = 1
  assert.ok(film().some((o) => o.veil === 1))
  assert.deepEqual(
    cues.map((c) => c.name),
    ['intake', 'shriek'],
  )
})
test('physical contact peaks with damage at 620 ms, out of reach the strike still plays without pulling the model', () => {
  assert.equal(strikePose(0.287, 0.9).contact, 0)
  assert.equal(strikePose(0.62, 1.12).contact, 1)
  assert.equal(strikePose(0.62, 1.74).contact, 0)
  assert(strikePose(0.62, 2).attack > 0.5)
  assert.equal(strikePose(0.977, 1).contact, 0)
  assert.equal(strikePose(1.1, 1).attack, 0)
})

function hunter(difficulty) {
  const s = createGame({ seed: 27, difficulty })
  const p = s.players[1]
  s.time = 6
  const e = {
    type: 'drowned',
    room: 'hall',
    id: 17,
    x: 0,
    z: -4.77,
    born: 3,
    vanish: 100,
    stun: 0,
    light: 0,
    strike: 0,
    cool: 0,
    yaw: Math.PI,
    speed: 0,
    hit: -1,
    dead: 0,
  }
  s.enemies = [e]
  const advance = (n) => {
    for (let i = 0; i < n; i++) step(s, 1 / 60, {})
  }
  advance(2)
  return { s, p, e, advance }
}
test('a hunting pause telegraphs one charge, still slower than a sprint, with normal attack timing', () => {
  for (const mode of ['normal', 'nightmare']) {
    const { s, p, e, advance } = hunter(mode)
    assert.equal(e.speed, 0)
    assert.equal(e.rush.id, p.id)
    const start = e.rush.at
    assert(start > s.time + 0.56)
    advance(Math.ceil(60 * (start - s.time)) + 1)
    assert(e.speed >= 2.6 && e.speed < 3.67)
    for (let i = 0; i < 240 && !e.strike; i++) advance(1)
    assert(e.strike)
    assert.equal(p.hp, 100)
    advance(35)
    assert.equal(p.hp, 100)
    advance(4)
    assert(p.hp < 100)
    assert.equal(s.events.filter((e) => e.type === 'charge').length, 1)
  }
  const { e } = hunter('calm')
  assert(!e.rush)
  assert(e.speed > 0)
})
test('killing the beam and going quiet can cancel a charge, the enemy still searches', () => {
  const { s, p, e, advance } = hunter('normal')
  act(s, p.id, { type: 'torch' })
  advance(1)
  assert(e.searching)
  assert(!e.rush)
  assert(e.trail)
  act(s, p.id, { type: 'torch' })
  advance(46)
  assert(!e.rush)
  assert(e.speed > 1 && e.speed < 1.5)
})

test('the patient waits for the witness to examine the curtain, leaves the world intact and never repeats', () => {
  const { s, p, track, cues, tick, film } = fixture()
  Object.assign(p, { x: 0.34, z: 1.96, yaw: 0, pitch: -0.08, room: 'ward' })
  s.flags.ecurtain = true
  const initial = structuredClone(s)
  assert.deepEqual(film(), [])
  p.yaw = -Math.PI / 2
  for (let i = 0; i < 40; i++) assert.equal(tick(false), undefined)
  assert.deepEqual(cues, [])
  const sequence = film()
  assert.ok(sequence.some((f) => f.drape > 0.99))
  assert.equal(sequence.filter((f) => f.whisper).length, 1)
  assert.ok(sequence.findIndex((f) => f.whisper) > sequence.findLastIndex((f) => f.fear > 0.98))
  const close = sequence.filter((f) => f.fear > 0.98)
  assert.ok(close.length >= 18)
  assert.ok(
    close.every((f) => f.dissolve === 0 && f.type === 'patient' && dist(f, p) > 0.274 && dist(f, p) < 0.34),
  )
  assert.deepEqual(
    cues.map((c) => c.name),
    ['rail', 'teeth', 'curtain'],
  )
  assert.deepEqual(film(), [])
  p.yaw = 0
  assert.equal(track.active, false)
  assert.deepEqual(s, initial)
})

test('the ward stays quiet while hiding, with a real enemy present, or with scares off', () => {
  const { s, p, cues, film, tick } = fixture()
  Object.assign(p, { room: 'ward', x: -0.1, z: 1.76, yaw: -1.7, pitch: 0, hidden: true })
  s.flags.ecurtain = true
  assert.deepEqual(film(), [])
  p.hidden = false
  for (let i = 0; i < 180; i++) assert.equal(tick(true, false), undefined)
  s.enemies.push({ type: 'drowned', room: 'ward', born: s.time + 0.1 })
  assert.deepEqual(film(), [])
  s.enemies.length = 0
  assert.deepEqual(cues, [])
  for (let i = 0; i < 120 && !cues.some((c) => c.name === 'teeth'); i++) tick()
  p.x = -1.4
  const rush = film().filter((f) => f.fear > 0.97)
  assert.ok(rush.length > 12 && rush.every((f) => dist(f, p) > 1.7))
})

test('leaving the ward or disabling the scare before the curtain drops cancels the whisper', () => {
  for (const leave of [true, false]) {
    const { s, p, cues, film, tick } = fixture()
    Object.assign(p, { room: 'ward', x: 0.18, z: 1.88, yaw: -1.57, pitch: 0 })
    s.flags.ecurtain = true
    for (let i = 0; i < 90 && !cues.some((c) => c.name === 'teeth'); i++) tick()
    assert.ok(cues.some((c) => c.name === 'teeth'))
    if (leave) p.room = 'hall'
    tick(true, leave)
    p.room = 'ward'
    assert.deepEqual(film(), [])
  }
})
