import assert from 'node:assert/strict'
import { createGame, act } from '../src/game/engine.js'
import { filmObjective } from '../src/game/film-route.js'
import { filmAnswer, filmDevices } from '../src/game/film.js'
import { testingPlayer } from './journey.js'

export function screeningRoute(
  seed,
  { end = 'floodlight', inspect = () => {}, difficulty = 'calm', start, soundFirst = false } = {},
) {
  const game = start || createGame({ mode: 'film', seed, difficulty })
  const player = game.players[1]
  const { use, wait, approach } = testingPlayer(game)
  const track = (value) => act(game, '1', { type: 'track', value })
  if (soundFirst) track('sound')
  inspect('start', game)
  const visits = []
  for (let i = 0; game.status === 'playing' && i < 65; i++) {
    if (end === 'floodlight' && game.flags.trunk && !game.flags.locker && player.track === 'main')
      track('sound')
    const { spot: key } = filmObjective(game, player)
    visits.push(player.room + '/' + key)
    if (visits.at(-2) === visits.at(-1)) throw new Error('No progress at ' + visits.at(-1) + ' seed ' + seed)
    approach(key)
    inspect('at-' + key, game)
    const before = player.room
    use(key)
    if (Object.hasOwn(filmDevices, key)) {
      const [flag] = filmDevices[key]
      assert.equal(
        game.events.at(-1).type === 'mechanism' ||
          game.events.some((e) => e.key === key && e.type === 'mechanism'),
        true,
        key,
      )
      act(game, '1', { type: 'solve', target: key, value: filmAnswer(game, key) })
      assert.ok(game.flags[flag], key)
      wait(0.25)
    } else if (before === 'foyer' && key === 'exit') {
      act(game, '1', { type: 'choose', target: key, value: end })
    }
    inspect(before === player.room ? key : 'in-' + player.room, game)
  }
  assert.equal(game.status, 'won', JSON.stringify(visits))
  assert.equal(game.ending, end)
  return game
}
