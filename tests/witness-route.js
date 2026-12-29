import { createGame, act } from '../src/game/engine.js'
import { answer } from '../src/game/story.js'
import { testingPlayer } from './journey.js'

// Reconstruct each stop by walking and interacting. Both the logic tests
// and the real-browser suite can resume here via a normal game checkpoint.
export function witnessRoute(seed = 1, stop = () => {}) {
  const s = createGame({ seed, difficulty: 'calm' })
  const p = s.players[1]
  const { use, solve, go, approach } = testingPlayer(s)
  const save = (name) => stop(name, s, p)
  act(s, '1', { type: 'track', value: 'witness' })
  solve('home')
  approach('cache')
  save('chest')
  use('cache')
  go('hall')
  approach('board')
  save('board')
  use('board')
  solve('office')
  use('cache')
  use('omen')
  save('phone')
  use('omen')
  act(s, '1', { type: 'solve', target: 'omen', value: answer(s, 'callback') })
  for (const r of ['ward', 'wedding', 'archive', 'laundry']) solve(r)
  go('zero')
  approach('panel')
  save('hatch')
  use('panel')
  save('open')
  use('panel')
  save('refuge')
  for (const k of ['bottle', 'flower', 'petal', 'window']) {
    approach(k)
    save(k)
    use(k)
  }
  approach('panel')
  save('reply')
  use('panel')
  act(s, '1', { type: 'solve', target: 'panel', value: answer(s, 'reply') })
  use('valveA')
  use('valveB')
  approach('puzzle')
  save('broadcast')
  use('puzzle')
  act(s, '1', { type: 'choose', target: 'puzzle', value: 'witness' })
  return s
}
