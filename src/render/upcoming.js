import RoomWorker from '#room-worker'
import { rememberUsher, warmUsher } from '../actors/usher.js'
import { dist } from '../game/world.js'
import { unpackRoom } from './room-model.js'
import { hasSkin, rememberSkin, skinId } from '../actors/model.js'

// The suggested door is normally several seconds away. Prefer a different
// unlocked door only while the player is stopping at it. This avoids starting
// a new build for every door passed during a sprint.
export function suggestedRoom(s, p, options) {
  if (!s) return 'home'
  if (s.mode === 'film' && p && !p.down && !p.hidden) {
    const goal = options.find((o) => o.goal && o.dest)
    if (goal) return goal.dest
    if (p.room !== 'cinema') return 'cinema'
    const near = options.find((o) => o.dest && dist(o, p) < 1.6)
    return near?.dest || (!s.flags.trunk ? 'wings' : s.flags.projected ? 'foyer' : 'booth')
  }
  if (!p || p.room !== 'hall' || p.down || p.hidden) return ''
  let next,
    closest = 2.1
  for (const o of options) {
    if (o.locked || (!o.door && o.key !== 'lift')) continue
    if (o.goal && !next) next = o
    if (p.speed > 0.32) continue
    const d = dist(p, o)
    if (d < closest) {
      next = o
      closest = d
    }
  }
  if (next?.key === 'lift') return s.mode === 'story' ? 'zero' : ''
  return s.doors[next?.key] || ''
}

export function upcoming() {
  let worker = null,
    active = '',
    requested = '',
    disabled = false,
    usherPlanned = false,
    stop
  const ready = new Map()
  let figures = new Set(['drowned', 'bride', 'ally0', 'patient'])
  const capacity = (navigator.deviceMemory ?? 4) > 4 ? 2 : 1
  function release() {
    clearTimeout(stop)
    worker?.terminate()
    worker = null
    active = ''
  }
  // Restrictive file contexts and some embedded browsers disallow workers.
  // In that case the normal synchronous room builder remains available.
  function fallback() {
    disabled = true
    release()
  }
  function pump() {
    if (active || disabled) return
    let next = requested && !ready.has(requested) ? requested : ''
    // Room transitions take priority. Only a party may need all seven
    // skins. Solo builds the three haunts and the viewer on tape.
    if (!next) {
      for (const id of figures) {
        figures.delete(id)
        if (!hasSkin(id)) {
          next = '@' + id
          break
        }
      }
    }
    if (!next) return
    clearTimeout(stop)
    try {
      if (!worker) {
        worker = new RoomWorker()
        worker.onerror = (e) => {
          e.preventDefault()
          fallback()
        }
        worker.onmessageerror = fallback
        worker.onmessage = ({ data: { id, data } }) => {
          active = ''
          if (id === '@usher') rememberUsher(data)
          else if (id.startsWith('@')) rememberSkin(id.slice(1), data)
          else if (requested === id || ready.size < capacity) {
            if (ready.size >= capacity) ready.delete(ready.keys().next().value)
            ready.set(id, data)
          }
          stop = setTimeout(release, 18000)
          pump()
        }
      }
      active = next
      worker.postMessage(active)
    } catch {
      fallback()
    }
  }
  function plan(id) {
    if (disabled || requested === id) return
    requested = id
    pump()
  }
  function take(id) {
    requested = ''
    const data = ready.get(id)
    ready.delete(id)
    if (data) return unpackRoom(data)
  }
  function cast(players) {
    if (disabled) return
    // In the lobby, variants are assigned in roster order, including
    // after a seat is vacated. Once the game starts use its actual skins.
    // Slide them ahead of ghosts that cannot appear until later rooms.
    const party = Object.values(players).map((p, i) => skinId('ally', p.variant ?? i))
    figures = new Set([...party, ...figures])
    pump()
  }
  function usher() {
    if (usherPlanned) return
    usherPlanned = true
    warmUsher()
    figures = new Set(['usher', ...figures])
    pump()
  }
  return { plan, take, cast, usher }
}
