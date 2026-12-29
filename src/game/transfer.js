import { createGame, rules, VERSION } from './engine.js'
import { floorRooms, layouts, free } from './world.js'
import { filmTracks, filmNoteOrder, filmFlags, venues } from './film.js'
import { noteOrder, tracks, unlocked } from './story.js'
import { cups, served, invited } from './banquet.js'
import { restoreGear, weapons } from './equipment.js'

const type = 'floor-zero/solo-story'
const filmType = 'floor-zero/solo-film'
const firstRooms = ['hall', ...floorRooms, 'zero', 'refuge']
const hasVenue = new Set(venues)
const includes = (arr, ...ids) => ids.every((key) => arr.includes(key))
function validateFilm(s, v) {
  const f = s.flags,
    n = s.notes
  valid(s.seen.foyer && n.includes('raincoat'))
  valid(!s.seen.cinema || f.power)
  valid(!(s.seen.booth || s.seen.wings) || s.seen.cinema)
  const required = {
    openBox: ['foyer', 'punch'],
    power: ['foyer', 'passageway'],
    seat: ['cinema', 'scarf'],
    reflection: ['wings', 'reflection'],
    trunk: ['wings', 'trunkFilm'],
    curtain: ['wings', 'stubs'],
    locker: ['booth', 'dialogue'],
    loaded: ['booth', 'joined'],
    projected: ['booth'],
    mic: ['cinema', 'openMic'],
    returned: ['cinema', 'smallFish'],
  }
  for (const [key, [r, note]] of Object.entries(required)) {
    if (note) valid(!!f[key] === n.includes(note))
    if (f[key]) {
      valid(s.seen[r])
      // Don't replay the opening of boxes or the electrical surge on load.
      s[key === 'projected' ? 'projectAt' : key + 'At'] = s.time - 15
    }
  }
  valid(!f.power || (f.openBox && n.includes('playbill')))
  valid(!f.trunk || includes(n, 'order', 'reflection'))
  valid(!f.locker || f.curtain)
  valid(!f.loaded || (f.trunk && f.seat && n.includes('edit')))
  valid(!f.projected || f.loaded)
  valid(!f.mic || f.projected)
  valid(!f.returned || f.mic)
  valid(!n.some((k) => k === 'order' || k === 'reflection') || s.seen.wings)
  valid(!n.includes('edit') || s.seen.booth)
  valid(v.videoFrame === undefined)
  valid(s.seen[v.player?.room] === true && hasVenue.has(v.player.room))
}
export const maxSaveSize = 320 * 1024
const flags = new Set([
  ...floorRooms,
  'enterHome',
  'fuse',
  'gun',
  'ambush',
  'down',
  'valveA',
  'valveB',
  'callback',
  'hatch',
  'bottle',
  'flower',
  'petal',
  'remembered',
  'answered',
  ...Object.keys(cups),
  ...[
    'ring',
    'television',
    'surge',
    'siren',
    'visitor',
    'curtain',
    'procession',
    ...floorRooms.map((k) => k + '-omen'),
  ].map((k) => 'e' + k),
])
const active = (record) => Object.keys(record).filter((k) => record[k] === true)
const snapshotKeys = [
  'room',
  'x',
  'z',
  'yaw',
  'pitch',
  'stamina',
  'hp',
  'ammo',
  'weapon',
  'track',
  'meds',
  'torch',
  'picked',
  'entered',
]
function valid(value) {
  if (!value) throw new Error('Invalid Floor Zero story file')
}
function within(n, low, high) {
  return Number.isFinite(n) && n >= low && n <= high
}
function counter(n, max = 4294967295) {
  return Number.isInteger(n) && within(n, 0, max)
}
function list(values, allowed) {
  valid(Array.isArray(values) && values.length <= allowed.size && values.every((k) => allowed.has(k)))
  valid(new Set(values).size === values.length)
  return [...values]
}
function switches(values, allowed) {
  return Object.fromEntries(list(values, allowed).map((k) => [k, true]))
}

export function serializeCase(game) {
  valid(game?.status === 'playing' && !game.team && (game.mode === 'story' || game.mode === 'film'))
  const p = game.players[1]
  return JSON.stringify({
    type: game.mode === 'film' ? filmType : type,
    version: VERSION,
    seed: game.seed,
    random: game.rng,
    difficulty: game.difficulty,
    time: game.time,
    hits: game.hits,
    kills: game.kills,
    progress: game.progress,
    flags: active(game.flags),
    seen: active(game.seen),
    notes: game.notes,
    revisited: game.revisited || undefined,
    videoFrame: game.videoFrame,
    player: Object.fromEntries(snapshotKeys.map((k) => [k, p[k]])),
    nextThreat: game.nextThreat,
    nextEcho: game.nextEcho,
  })
}

// Never hydrate an entire foreign game object. Rebuild the case from its seed,
// then copy only known progress and position fields. No HTML, notes, names,
// credentials, case text or networking state are taken from a file.
export function deserializeCase(text) {
  valid(typeof text === 'string' && text.length <= maxSaveSize)
  const v = JSON.parse(text)
  const film = v?.type === filmType
  valid((film || v?.type === type) && v.version === VERSION && counter(v.seed) && counter(v.random))
  valid(typeof v.difficulty === 'string' && Object.hasOwn(rules, v.difficulty))
  valid(within(v.time, 0, 1000000) && counter(v.progress) && counter(v.hits) && counter(v.kills))
  const game = createGame({ seed: v.seed, difficulty: v.difficulty, mode: film ? 'film' : 'story' })
  const p = game.players[1],
    q = v.player
  game.time = v.time
  game.rng = v.random
  game.kills = v.kills
  game.hits = v.hits
  game.progress = v.progress
  game.notes = list(v.notes, new Set(film ? filmNoteOrder : noteOrder))
  if (v.revisited === true) game.revisited = true
  game.flags = switches(v.flags, film ? new Set(filmFlags) : flags)
  game.seen = switches(v.seen, film ? hasVenue : new Set(firstRooms))
  const f = game.flags
  if (film) validateFilm(game, v)
  else {
    valid(game.seen.hall && game.notes.includes('intro'))
    valid(!f.fuse || f.home)
    valid(!(f.gun || f.office) || f.fuse)
    for (const [cup, slip] of Object.entries(cups)) valid(!f[cup] || (f.wedding && game.notes.includes(slip)))
    valid(!game.notes.includes('supper') || served(game))
    valid(!game.notes.includes('blueSlip') || game.kills > 0)
    valid(!f.down || (f.ward && f.wedding))
    valid(!(f.valveA || f.valveB) || f.down)
    valid(
      !f.callback || (f.office && ['office-omen', 'board', 'callback'].every((id) => game.notes.includes(id))),
    )
    valid(!f.hatch || (f.down && f.callback && game.notes.includes('hatch')))
    valid(!game.seen.refuge || f.hatch)
    valid(!f.bottle || (game.seen.refuge && game.notes.includes('bottle')))
    valid(!f.flower || (f.bottle && game.notes.includes('flower')))
    valid(!f.petal || (f.flower && game.notes.includes('petal')))
    valid(!f.remembered || (f.petal && game.notes.includes('passage')))
    valid(!f.answered || (f.remembered && game.notes.includes('reply')))
    for (const r of floorRooms) {
      if (f[r]) valid(game.notes.includes(r) && unlocked(game, r) && game.seen[r])
    }
    valid(typeof q?.room === 'string' && Object.hasOwn(layouts, q.room) && game.seen[q.room])
    valid(
      q.room === 'hall' ||
        (q.room === 'zero' ? f.down : q.room === 'refuge' ? f.hatch : unlocked(game, q.room)),
    )
  }
  valid(Number.isFinite(q.x) && Number.isFinite(q.z) && free(q.room, q.x, q.z, 0.203))
  valid(within(q.yaw, -Math.PI, Math.PI) && within(q.pitch, -1.42, 1.4) && within(q.stamina, 0, 100))
  valid(counter(q.hp, 100) && q.hp > 0 && counter(q.ammo, 14) && counter(q.meds, 4))
  valid(typeof q.torch === 'boolean' && within(q.entered, 0, game.time))
  valid(q.weapon === undefined || weapons.includes(q.weapon))
  valid(q.track === undefined || (film ? filmTracks : tracks).includes(q.track))
  valid(q.track !== 'banquet' || invited(game))
  const possibilities = new Set(
    Object.entries(game.loot).flatMap(([room, sites]) => Object.keys(sites).map((k) => room + k)),
  )
  for (const k of snapshotKeys) p[k] = k === 'picked' ? list(q.picked, possibilities) : q[k]
  restoreGear(game, p)
  p.track ??= 'main'
  if (!film && !game.notes.includes('parcel')) game.notes.splice(1, 0, 'parcel')
  if (v.videoFrame !== undefined) {
    valid(typeof v.videoFrame === 'string' && /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(v.videoFrame))
    game.videoFrame = v.videoFrame
  }
  valid(within(v.nextThreat, 0, 2000000) && within(v.nextEcho, 0, 2000000))
  game.nextThreat = (film ? game.seen.cinema : f.office)
    ? Math.max(v.time + 9, Math.min(v.time + 100, v.nextThreat))
    : 1e6
  game.nextEcho = Math.min(v.time + 50, Math.max(v.time + 1, v.nextEcho))
  p.invincible = game.time + 4.5
  p.hp = Math.max(46, p.hp)
  return game
}
