// Run on demand with node --test tests/coop-run.mjs (real time, random layouts).
import test from 'node:test'
import assert from 'node:assert/strict'
import { openCase, pair } from './coop-driver.js'
import { bearing } from '../src/game/world.js'
import { answer } from '../src/game/story.js'

async function finish(a, b, ending) {
  await Promise.all([a, b].map((p) => p.phase('ended')))
  const [won, other] = await Promise.all([a, b].map((p) => p.see((s) => s.status === 'won')))
  assert.deepEqual(won, other)
  assert.equal(won.ending, ending)
  assert.ok(won.score > 0)
  a.send({ type: 'back' })
  await Promise.all([a, b].map((p) => p.phase('lobby')))
}

test(
  'two investigators restore power, rescue a teammate and escape floor zero',
  { timeout: 120000 },
  async (t) => {
    const [a, b] = await openCase(t, 'normal')
    await Promise.all([a.go('office'), b.go('office')])
    await b.use('clue', (s) => s.notes.includes('office'))
    await a.see((s) => s.notes.includes('office'))
    await Promise.all([a.solve('office'), b.use('cache', (s) => s.flags.gun)])
    await a.see((s) => s.flags.gun)
    await b.see((s) => s.flags.office)
    const rounds = a.state.players[a.id].ammo
    assert.ok(rounds > 0)
    assert.equal(a.state.players[b.id].ammo, rounds)
    a.action('fire')
    await b.see((s) => s.players[a.id].ammo === rounds - 1)
    assert.equal(b.state.players[b.id].ammo, rounds)

    // The first return to the hall after restoring power triggers an ambush.
    await a.go('hall')
    await b.see((s) => s.players[a.id].down, 45)
    assert.equal(b.state.players[a.id].hp, 0)
    await b.go('hall')
    await b.use('aid' + a.id, (s) => !s.players[a.id].down)
    await a.see((s) => s.events.some((e) => e.type === 'revive' && e.id === a.id), 50)
    assert.ok(a.state.players[a.id].hp > 0)

    async function badge(p, room) {
      await p.go(room)
      await p.use('clue', (s) => s.notes.includes(room))
      await p.solve(room)
      await p.see((s) => s.flags.ward && s.flags.wedding)
      await p.go('zero')
    }
    await Promise.all([badge(a, 'ward'), badge(b, 'wedding')])
    await Promise.all([a.use('valveA', (s) => s.flags.valveA), b.use('valveB', (s) => s.flags.valveB)])
    await b.see((s) => s.flags.valveA)
    await b.use('puzzle', (s) => s.events.some((e) => e.type === 'choice' && e.id === b.id))
    b.action('choose', 'puzzle', 'loop')
    await finish(a, b, 'loop')
  },
)

test('two players collect five shared tapes and beat the clock', { timeout: 90000 }, async (t) => {
  const [a, b] = await pair(t, 'challenge')
  const rooms = a.state.case.challengeRooms
  async function search(p, targets) {
    for (const room of targets) {
      await p.go(room)
      const tape = Object.keys(p.state.loot[room]).find((k) => p.state.loot[room][k] === 'tape')
      await p.use(tape, (s) => !s.loot[room][tape])
    }
    await p.go('hall')
    await p.see((s) => s.tapes === 5, 40)
  }
  await Promise.all([search(a, rooms.slice(0, 3)), search(b, rooms.slice(3))])
  await a.use('lift', (s) => s.status === 'won')
  await finish(a, b, 'escape')
  assert.ok(b.state.remaining > 0)
})

test(
  'partners can split the leads, share a recollection and testify together',
  { timeout: 165000 },
  async (t) => {
    const [a, b] = await openCase(t, 'calm')
    a.action('swap', undefined, 'bar')
    b.action('track', undefined, 'witness')
    await a.see((s, p) => p.weapon === 'bar' && s.players[b.id].track === 'witness')
    assert.equal(a.state.players[a.id].track, 'main')
    assert.equal(a.state.players[b.id].weapon, 'gun')
    await Promise.all([
      a.go('office').then(async () => {
        await a.use('clue', (s) => s.notes.includes('office'))
        await a.solve('office')
        await a.use('cache', (s) => s.flags.gun)
        await a.use('omen', (s) => s.notes.includes('office-omen'))
      }),
      b.use('board', (s) => s.notes.includes('board')).then(() => b.go('office')),
    ])
    await a.see((s) => s.notes.includes('board'))
    await a.use('omen', (s) => s.events.some((e) => e.type === 'callback'))
    a.action('solve', 'omen', answer(a.state, 'callback'))
    await b.see((s) => s.flags.callback)
    const investigate = async (person, rooms) => {
      for (const room of rooms) {
        await person.go(room)
        await person.use('clue', (s) => s.notes.includes(room))
        await person.solve(room)
      }
      await person.see((s) => s.flags.ward && s.flags.wedding, 35)
      await person.go('zero')
    }
    await Promise.all([investigate(a, ['ward', 'archive']), investigate(b, ['wedding', 'laundry'])])
    await b.use('panel', (s) => s.flags.hatch)
    await a.see((s) => s.flags.hatch)
    await Promise.all([a, b].map((person) => person.use('panel', (_, p) => p.room === 'refuge')))
    await a.use('bottle', (s) => s.flags.bottle)
    await b.see((s) => s.flags.bottle)
    await b.use('flower', (s) => s.flags.flower)
    await a.see((s) => s.flags.flower)
    await a.use('petal', (s) => s.flags.petal)
    await b.see((s) => s.flags.petal)
    await Promise.all(
      [a, b].map((person) => person.use('window', (s, p) => p.room === 'zero' && s.flags.remembered)),
    )
    assert.equal(a.state.notes.filter((key) => key === 'passage').length, 1)
    await a.use('panel', (s) => s.events.some((e) => e.type === 'reply' && e.id === a.id))
    a.action('solve', 'panel', answer(a.state, 'reply'))
    await b.see((s) => s.flags.answered)
    await Promise.all([a.use('valveA', (s) => s.flags.valveA), b.use('valveB', (s) => s.flags.valveB)])
    await a.see((s) => s.flags.valveB)
    await a.use('puzzle', (s) => s.events.some((e) => e.type === 'choice' && e.id === a.id))
    a.action('choose', 'puzzle', 'witness')
    await finish(a, b, 'witness')
  },
)

test(
  'two paper slips shared between real peers can make the wedding hall safe',
  { timeout: 90000 },
  async (t) => {
    const [a, b] = await pair(t, 'story', 'calm')
    a.send({ type: 'action', action: { type: 'fire', room: 'hall', yaw: 0, pitch: 0 } })
    await b.see((s) => s.notes.includes('blueSlip'))
    assert.equal(b.state.kills, 1)
    await Promise.all([a.go('home'), b.go('home')])
    await a.use('clue', (s) => s.notes.includes('home'))
    await a.solve('home')
    await a.use('cache', (s) => s.flags.fuse)
    await b.see((s) => s.flags.fuse)
    await Promise.all([a.go('office'), b.go('office')])
    await b.use('clue', (s) => s.notes.includes('office'))
    await b.solve('office')
    await a.see((s) => s.flags.office)
    await Promise.all([a.go('wedding'), b.go('wedding')])
    await a.use('clue', (s) => s.notes.includes('wedding'))
    await a.solve('wedding')
    await b.see((s) => s.flags.wedding)
    const start = b.state.time
    for (;;) {
      const s = b.state
      const p = s.players[b.id]
      const foe = s.enemies.find((e) => e.room === 'wedding' && e.type === 'bride' && !e.dead)
      if (s.notes.includes('redSlip')) break
      assert.ok(foe, 'the veil should be approaching the investigators')
      assert.ok(s.time - start < 12, 'a flashlight can release the red slip')
      b.send({ type: 'input', input: { room: p.room, x: 0, z: 0, yaw: bearing(p, foe), pitch: -0.1 } })
      await b.see((next) => next.time > s.time)
    }
    await a.see((s) => s.notes.includes('redSlip'))
    b.action('track', undefined, 'banquet')
    await a.see((s) => s.players[b.id].track === 'banquet')
    await Promise.all([a.use('blueCup', (s) => s.flags.blueCup), b.use('redCup', (s) => s.flags.redCup)])
    await b.see((s) => s.flags.redCup && s.flags.blueCup)
    assert.equal(b.state.events.filter((e) => e.type === 'seat' && e.both).length, 1)
    await a.use('supper', (s) => s.notes.includes('supper'))
    await b.see((s) => s.notes.includes('supper'))
    assert.equal(b.state.notes.filter((id) => id === 'supper').length, 1)
    assert.equal(a.state.players[a.id].track, 'main')
    assert.equal(b.state.kills, 1)
  },
)
