import { VERSION, rules } from './engine.js'
import { layouts, floorRooms, clamp, free } from './world.js'
import { venues } from './film.js'
import { serializeCase, deserializeCase } from './transfer.js'
import { noteOrder, tracks } from './story.js'
import { issue, recordDaily } from './daily.js'
import { restoreGear } from './equipment.js'

const root = import.meta.env?.MODE === 'encounters' ? 'floor-zero/encounters/' : 'floor-zero/v1/'
const volatile = new Set()
const memory = {}
const inFile = globalThis.location?.protocol === 'file:'
const fileKeys = ['journey', 'print', 'records', 'preferences']
let pendingSettings

// Chromium can assign a reloaded file: document a different local AND session
// storage area. The navigation entry survives that change. Keep a second copy
// there, including deletion times so a completed case cannot reappear on reload.
// Never put tickets, player names or data from other applications in this copy.
function copyToEntry(key) {
  try {
    const state = globalThis.history.state ?? {}
    const snapshot = { ...state[root], [key]: { at: Date.now(), json: memory[key] ?? null } }
    globalThis.history.replaceState({ ...state, [root]: snapshot }, '')
  } catch {}
}
function restoreEntry() {
  let snapshot
  try {
    snapshot = globalThis.history.state?.[root]
  } catch {}
  for (const key of fileKeys) {
    const item = snapshot?.[key]
    const disk = read(key)
    if (
      !item ||
      !Number.isFinite(item.at) ||
      ((key === 'print' || key === 'journey') && disk?.savedAt > item.at)
    ) {
      if (disk != null) {
        memory[key] = JSON.stringify(disk)
        copyToEntry(key)
      }
      continue
    }
    try {
      const fromTab = item.json === null ? null : JSON.parse(item.json)
      if (key === 'records' && disk?.victories > (fromTab?.victories ?? 0)) continue
      if (item.json !== (disk == null ? null : JSON.stringify(disk))) write(key, fromTab)
    } catch {}
  }
}
function flushPreferences() {
  if (!pendingSettings) return
  clearTimeout(pendingSettings)
  pendingSettings = undefined
  copyToEntry('preferences')
}
if (inFile) {
  restoreEntry()
  // A reload immediately after a slider move can interrupt the debounce.
  globalThis.addEventListener?.('pagehide', flushPreferences)
  globalThis.document?.addEventListener('visibilitychange', () => {
    if (document.hidden) flushPreferences()
  })
}

export function read(key, def = null) {
  try {
    if (!volatile.has(key)) {
      const raw = localStorage.getItem(root + key)
      return raw != null ? JSON.parse(raw) : def
    }
  } catch {}
  return memory[key] === undefined ? def : JSON.parse(memory[key])
}
export function write(key, value) {
  // Keep a snapshot rather than references to the live player, flags and loot.
  if (value == null) delete memory[key]
  else memory[key] = JSON.stringify(value)
  if (inFile && fileKeys.includes(key)) {
    // A volume drag may fire hundreds of input events. Coalesce those only.
    if (key === 'preferences') {
      clearTimeout(pendingSettings)
      pendingSettings = setTimeout(flushPreferences, 120)
    } else copyToEntry(key)
  }
  try {
    if (value == null) localStorage.removeItem(root + key)
    else localStorage.setItem(root + key, memory[key])
    volatile.delete(key)
    return true
  } catch {
    volatile.add(key)
    return false
  }
}

export const slot = (mode) => (mode === 'film' ? 'print' : 'journey')
export function saved(mode = 'story') {
  const v = read(slot(mode))
  if (mode === 'film') {
    if (!v || v.mode !== 'film' || v.version !== VERSION || v.status !== 'playing' || v.team) return null
    try {
      const state = deserializeCase(serializeCase(v))
      state.savedAt = v.savedAt
      state.seq = v.seq || 0
      return state
    } catch {
      return null
    }
  }
  if (
    !v ||
    v.version !== VERSION ||
    v.status !== 'playing' ||
    v.team ||
    v.mode !== 'story' ||
    !v.players?.[1] ||
    !Object.hasOwn(layouts, v.players[1].room) ||
    venues.includes(v.players[1].room) ||
    !Array.isArray(v.notes) ||
    !v.flags ||
    !v.loot ||
    !v.case ||
    !v.doors
  )
    return null
  const p = v.players[1],
    c = v.case
  if (v.loot.refuge === undefined && typeof v.loot === 'object') v.loot.refuge = {}
  if (typeof v.videoFrame !== 'string' || !/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(v.videoFrame))
    delete v.videoFrame
  if (
    !Object.hasOwn(rules, v.difficulty) ||
    !v.seen ||
    !Array.isArray(v.events) ||
    !Array.isArray(v.enemies) ||
    ![p.x, p.z, p.yaw, p.pitch, p.hp, p.stamina, p.ammo, p.meds, v.time, v.nextThreat, v.nextEcho, v.seq].every(
      Number.isFinite,
    ) ||
    p.hp <= 0 ||
    p.down ||
    p.offline ||
    p.id !== '1' ||
    !Array.isArray(p.picked) ||
    !free(p.room, p.x, p.z, 0.203) ||
    !v.notes.every((k) => noteOrder.includes(k)) ||
    v.doors[404] !== 'home' ||
    !floorRooms.every((room) => Object.values(v.doors).includes(room)) ||
    !['hall', ...floorRooms, 'zero', 'refuge'].every((k) => v.loot[k] && typeof v.loot[k] === 'object') ||
    !Number.isFinite(c.frequency) ||
    !Number.isFinite(c.fast) ||
    !Array.isArray(c.patients) ||
    c.patients.length !== 4 ||
    !c.patients.every((row) => typeof row?.time === 'string' && Number.isInteger(row.bed)) ||
    !Array.isArray(c.incense) ||
    !Array.isArray(c.rotation) ||
    !/^[01]{5}$/.test(c.board)
  )
    return null
  restoreGear(v, p)
  delete p.climbing
  if (!tracks.includes(p.track)) p.track = 'main'
  if (!v.notes.includes('parcel')) v.notes.splice(1, 0, 'parcel')
  return v
}
// Checkpoints preserve completed objectives and the avatar's position. Hostile
// encounters are restarted after a short grace period to avoid death loops.
export function checkpoint(s, savedAt = Date.now()) {
  if (s.team || s.mode === 'challenge' || s.status !== 'playing' || s.players[1].down) return false
  const p = s.players[1]
  return write(slot(s.mode), {
    ...s,
    events: [],
    enemies: [],
    echo: null,
    nextThreat: Math.max(s.time + 9, s.nextThreat),
    players: {
      1: {
        ...p,
        speed: 0,
        hp: Math.max(p.hp, 46),
        hidden: false,
        invincible: s.time + 4.5,
        interact: 0,
        lastHit: -7,
        lastFire: -5,
        lastSwap: -10,
        lastSwing: -10,
        lastPry: -10,
        pryTarget: undefined,
        climbing: undefined,
        toss: undefined,
      },
    },
    savedAt,
  })
}
export function record(s) {
  if (s.status !== 'won') return
  const book = recollections()
  if (s.team) {
    // A quick reconnect can receive the same finished match a second time.
    const result = [s.seed, s.mode, s.difficulty, s.ending, s.time].join('/')
    const recent = Array.isArray(book.recent) ? book.recent : []
    if (recent.includes(result)) return
    book.recent = recent.slice(-7).concat(result)
  }
  if (s.mode !== 'challenge' && !s.team) write(slot(s.mode), null)
  if (s.mode === 'story' && s.ending === 'witness' && s.flags?.redCup && s.flags?.blueCup) book.meal = true
  if (!book.endings.includes(s.ending)) book.endings.push(s.ending)
  // A return to the console can register a new ending. It remains one
  // completed investigation, even when the player listens to every outcome.
  if (s.revisited && !s.team && s.mode !== 'challenge') return write('records', book)
  if (issue(s.daily)) {
    recordDaily(book, s)
    book.victories++
    return write('records', book)
  }
  const track = s.mode + '-' + s.difficulty + (s.team ? '-team' : '')
  if (!book.times[track] || book.times[track] > s.time) book.times[track] = s.time
  book.victories++
  write('records', book)
}
export function recollections() {
  const b = read('records')
  return b?.times && typeof b.times === 'object' && Array.isArray(b.endings) && Number.isInteger(b.victories)
    ? b
    : { endings: [], times: {}, victories: 0 }
}
// The signed dispatch belongs to the local archive. Reopening it must not
// change a live co-op room, the campaign checkpoint or the number of wins.
export function signDispatch() {
  const book = recollections()
  if (!book.endings.includes('witness')) return false
  book.dispatch = true
  return write('records', book)
}
// Both orders of play count, as do campaign endings seen with a team.
export function photoReady(book = recollections()) {
  return (
    book.endings.some((k) => ['loop', 'dawn', 'witness'].includes(k)) &&
    book.endings.some((k) => k === 'keepsake' || k === 'floodlight')
  )
}
export function filePrint() {
  const book = recollections()
  if (!photoReady(book)) return false
  book.photo = true
  return write('records', book)
}

export function preferences() {
  const prefs = read('preferences', {})
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const defaults = {
    sensitivity: 1,
    volume: 0.72,
    motion: !still,
    flashes: !still,
    frights: !still,
    brightness: 1.09,
    quality: 'auto',
    guide: true,
    caption: true,
    // Older saves used one switch for both spoken and environmental subtitles.
    dialogue: prefs?.caption !== false,
    labels: true,
    swapStick: false,
    muted: false,
    difficulty: 'normal',
  }
  for (const key of Object.keys(defaults))
    if (typeof prefs?.[key] === typeof defaults[key]) defaults[key] = prefs[key]
  if (!['auto', 'high', 'low'].includes(defaults.quality)) defaults.quality = 'auto'
  if (!['normal', 'calm', 'nightmare'].includes(defaults.difficulty)) defaults.difficulty = 'normal'
  defaults.volume = clamp(defaults.volume, 0, 1)
  defaults.sensitivity = clamp(defaults.sensitivity, 0.4, 2.4)
  defaults.brightness = clamp(defaults.brightness, 0.8, 1.68)
  return defaults
}
