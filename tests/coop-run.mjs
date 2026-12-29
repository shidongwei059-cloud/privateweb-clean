// Run on demand with node --test tests/coop-run.mjs (real time, random layouts).
import test from 'node:test'
import assert from 'node:assert/strict'
import { openCase, pair } from './coop-driver.js'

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
