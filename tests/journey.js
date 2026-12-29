// Full campaign runs driven by movement packets. The bot sees the same colliders
// and uses the same aiming thresholds and interaction distances as a player.
import { navigation, dist, doorNumber, bearing, clear, asPoint, layouts } from '../src/game/world.js'
import { answer } from '../src/game/story.js'
import { available, targeting, inReach } from '../src/game/actions.js'
import { childHeight } from '../src/game/memory.js'
import { step, act } from '../src/game/engine.js'
import assert from 'node:assert/strict'

export function testingPlayer(game, id = '1') {
  const p = game.players[id]
  function tick(control) {
    if (p.hp < 50 && p.meds) act(game, id, { type: 'heal' })
    step(game, 0.05, { [id]: control })
    assert.notEqual(game.status, 'lost', 'Player died en route to ' + p.room)
  }
  function wait(t = 0.6) {
    for (let i = 0; i < t; i += 0.05) tick({})
  }
  function approach(key) {
    const o = available(game, p).find((v) => v.key === key)
    assert.ok(o, p.room + ' missing ' + key + ' at ' + game.time)
    const grid = navigation(p.room)
    if (targeting(game, p)?.key !== key) {
      const options = grid.pool.filter(
        (n) =>
          dist(n, o) < 1.65 &&
          dist(n, o) > 0.6 &&
          clear(p.room, n, o) &&
          inReach({ ...n, room: p.room }, o, -0.15),
      )
      options.sort((a, b) => dist(a, p) - dist(b, p))
      let path
      for (const n of options) {
        path = grid.path(p, n)
        if (path?.length) break
      }
      assert.ok(path?.length || dist(o, p) < 2, p.room + ' unreachable ' + key)
      for (const n of path || []) {
        for (let j = 0; j < 24 && dist(p, n) > 0.11; j++) {
          const yaw = bearing(p, n)
          tick({ yaw, pitch: -0.1, x: 0, z: -1, sprint: false })
        }
      }
    }
    tick({
      yaw: bearing(p, o),
      pitch: Math.atan2(o.y - (p.room === 'refuge' ? childHeight : 1.57), dist(p, o)),
    })
    wait(0.45)
    const aimed = targeting(game, p)?.key
    assert.equal(
      aimed,
      key,
      'Aiming at ' +
        p.room +
        ' / ' +
        key +
        ' from ' +
        p.x.toFixed(2) +
        ',' +
        p.z.toFixed(2) +
        ' found ' +
        aimed,
    )
  }
  function use(key) {
    approach(key)
    act(game, id, { type: 'use', target: key })
    if (game.status === 'playing') wait(p.climbing !== undefined ? 3.5 : p.pryTarget ? 0.92 : 0.6)
  }
  function go(r) {
    if (r === p.room) return
    if (p.room !== 'hall') use('exit')
    if (r !== 'hall') use(r === 'zero' ? 'lift' : String(doorNumber(game, r)))
    assert.equal(p.room, r)
  }
  function solve(r) {
    go(r)
    use('clue')
    use('puzzle')
    act(game, id, { type: 'solve', target: 'puzzle', value: answer(game, r) })
    wait()
    assert.ok(game.flags[r], 'solve ' + r)
  }
  function campaign(extended = false) {
    solve('home')
    use('cache')
    solve('office')
    use('cache')
    solve('ward')
    solve('wedding')
    if (extended) {
      solve('archive')
      solve('laundry')
    }
    go('zero')
    use('valveA')
    use('valveB')
    use('puzzle')
    act(game, id, { type: 'choose', target: 'puzzle', value: extended ? 'dawn' : 'loop' })
    assert.equal(game.status, 'won')
    assert.equal(game.ending, extended ? 'dawn' : 'loop')
  }
  function challenge() {
    for (const r of game.case.challengeRooms) {
      go(r)
      use(Object.keys(game.loot[r]).find((k) => game.loot[r][k] === 'tape'))
    }
    go('hall')
    use('lift')
    assert.equal(game.status, 'won')
  }
  return { go, solve, use, wait, approach, campaign, challenge }
}
