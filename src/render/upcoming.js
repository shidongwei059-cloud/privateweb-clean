import RoomWorker from '#room-worker'
import { dist } from '../game/world.js'
import { unpackRoom } from './room-model.js'

// The suggested door is normally several seconds away. Prefer a different
// unlocked door only while the player is stopping at it. This avoids starting
// a new build for every door passed during a sprint.
export function suggestedRoom(s, p, options) {
  if (!s) return 'home'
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
    stop
  const ready = new Map()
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
    if (active || disabled || !requested || ready.has(requested)) return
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
          if (requested === id || ready.size < capacity) {
            if (ready.size >= capacity) ready.delete(ready.keys().next().value)
            ready.set(id, data)
          }
          stop = setTimeout(release, 18000)
          pump()
        }
      }
      active = requested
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
  return { plan, take }
}
