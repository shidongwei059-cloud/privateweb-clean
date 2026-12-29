import {
  dist,
  clamp,
  layouts,
  entrance,
  doorNumber,
  asPoint,
  slide,
  clear,
  navigation,
  wrap,
  bearing,
  waypoint,
  titles,
  locationName,
} from './world.js'
import { giveSupply, capacity } from './supplies.js'
import { available, inReach, facing } from './actions.js'
import {
  buildCase,
  pick,
  random,
  answer,
  names,
  locations,
  hasTrue,
  witnessed,
  tracks,
  tapeClips,
} from './story.js'
import { attack, swap, loadout, startingRounds, pryDuration } from './equipment.js'
import { cups, quiet, served, invited, emptyCup, invitations, atTable } from './banquet.js'
import { chamberExit, climbDuration, memorySteps } from './memory.js'

import { filmInteraction, filmArrival, openCounter } from './film-route.js'
import { nightShift } from './film-director.js'
import { castWasher, listenForWasher, investigate, freezeUsher, hearsStep } from './distraction.js'
import { issue, dailySeed, duration, rounds } from './daily.js'
import { filmTracks } from './film.js'

export const VERSION = 3
export const rules = {
  calm: { damage: 15, pace: 0.78, interval: 64, supply: 3, seconds: 420, meds: 2, ammo: 5 },
  normal: { damage: 24, pace: 1, interval: 42, supply: 2, seconds: 300, meds: 1, ammo: 4 },
  nightmare: { damage: 37, pace: 1.24, interval: 26, supply: 1, seconds: 210, meds: 1, ammo: 2 },
}
const alive = (s) => Object.values(s.players).filter((p) => !p.offline && !p.down)
const connected = (s) => Object.values(s.players).filter((p) => !p.offline)
const getList = (s, room) => alive(s).filter((p) => p.room === room && !p.hidden)
const nearBy = (s, p) => s.enemies.filter((e) => e.room === p.room && !e.dead)
const nextId = (s) => ++s.seq
function event(s, type, data = {}) {
  const item = { seq: nextId(s), type, at: s.time, ...data }
  s.events.push(item)
  if (s.events.length > 14) s.events.shift()
}
function notice(s, p, text) {
  event(s, 'notice', { id: p.id, text })
}
// Record combat finds without opening a reading panel mid-attack.
function recoverSlip(s, key) {
  if (s.mode !== 'story' || s.notes.includes(key)) return
  s.notes.push(key)
  s.progress++
  event(s, 'slip', { key })
}
function mark(s, p, id) {
  const first = !s.notes.includes(id)
  if (first) {
    s.notes.push(id)
    s.progress++
    if (s.team) event(s, 'share', { id: p.id, text: p.name + ' 找到了《' + names[id] + '》' })
  }
  event(s, 'read', { id: p.id, key: id, first })
}
function complete(s, ending) {
  s.status = 'won'
  s.ending = ending
  s.score = Math.max(
    0,
    Math.floor(
      (s.mode === 'film'
        ? 1300 + (ending === 'floodlight' ? 650 : 0)
        : s.mode === 'story'
          ? 1200 + (ending === 'witness' ? 900 : ending === 'dawn' ? 500 : 0)
          : 1000 + s.remaining * 4) +
        s.kills * 45 +
        s.notes.length * 15 -
        s.hits * 10,
    ),
  )
  event(s, 'ending', { ending })
}
function fail(s, reason = 'fallen') {
  s.status = 'lost'
  s.reason = reason
  event(s, 'ending', { reason })
}
export function dropPlayer(s, id) {
  delete s.players[id]
  if (s.status === 'playing' && connected(s).length && !alive(s).length) fail(s)
}

export function createGame({
  seed = Date.now(),
  daily,
  mode = 'story',
  difficulty = 'normal',
  roster = [{ id: '1', name: mode === 'film' ? '陈雨' : '林澈' }],
} = {}) {
  if (!Object.hasOwn(rules, difficulty)) difficulty = 'normal'
  const cfg = rules[difficulty],
    ch = mode === 'challenge'
  daily = ch && issue(daily) ? daily : undefined
  if (daily !== undefined) seed = dailySeed(daily)
  const s = {
    ...(daily !== undefined ? { daily } : {}),
    version: VERSION,
    mode: ch ? 'challenge' : mode === 'film' ? 'film' : 'story',
    difficulty,
    seed: seed >>> 0,
    rng: seed >>> 0,
    team: roster.length > 1,
    status: 'playing',
    players: {},
    seq: 0,
    events: [],
    progress: 0,
    time: 0,
    remaining: ch ? duration(cfg.seconds, daily) : 0,
    tapes: 0,
    kills: 0,
    hits: 0,
    flags: ch ? { gun: true, office: true } : {},
    notes: ch ? [] : ['intro', 'parcel'],
    seen: { hall: true },
    enemies: [],
    nextThreat: ch ? 10 : Infinity,
    nextEcho: 14,
    echo: null,
    lastEvent: '',
    lastSpawn: 0,
  }
  // Keep all unbounded intervals finite to support JSON saves and snapshots.
  if (!ch) s.nextThreat = 1e6
  buildCase(s)
  s.nextEcho = 11 + random(s) * 8
  for (const [i, { id, name }] of roster.entries()) {
    s.players[id] = {
      id,
      name,
      variant: i,
      room: 'hall',
      x: 0.015 + (i % 2) * 0.41,
      z: Math.floor(i / 2) * 0.58,
      yaw: -0.107,
      pitch: -0.197,
      speed: 0,
      hp: 100,
      stamina: 100,
      meds: cfg.meds,
      ...loadout(ch ? rounds(cfg.ammo, daily) : startingRounds[s.difficulty]),
      track: 'main',
      torch: true,
      down: false,
      hidden: false,
      offline: false,
      picked: [],
      rest: 0,
      nextShot: 0,
      invincible: 2.6,
      interact: 0,
      entered: 0,
      lastFire: -10,
      lastHit: -10,
      pingAt: -10,
    }
  }
  if (s.mode === 'film') {
    for (const p of Object.values(s.players)) {
      p.room = 'foyer'
      ;[p.x, p.z, p.yaw, p.pitch] = layouts.foyer.spawn
      p.x += (p.variant % 2) * 0.55
      p.z += Math.floor(p.variant / 2) * 0.42
    }
  }
  return s
}
export function move(p, controller, dt) {
  p.speed = 0
  if (p.down || p.hidden || p.offline) return
  const a = controller || {}
  if (Number.isFinite(a.yaw)) p.yaw = wrap(a.yaw)
  if (Number.isFinite(a.pitch)) p.pitch = clamp(a.pitch, -1.42, 1.4)
  const vx = clamp(Number(a.x) || 0, -1, 1),
    vz = clamp(Number(a.z) || 0, -1, 1)
  const strength = Math.hypot(vx, vz)
  if (p.rest && p.stamina >= 32) p.rest = 0
  const running = a.sprint && strength > 0.26 && p.stamina > 0 && !p.rest
  if (strength > 0.015) {
    const c = Math.cos(p.yaw),
      b = Math.sin(p.yaw)
    const v = (p.room === 'refuge' ? (running ? 1.92 : 1.27) : running ? 3.67 : 1.97) / Math.max(1, strength)
    const x = p.x,
      z = p.z
    slide(p, (c * vx + b * vz) * v * dt, (-b * vx + c * vz) * v * dt)
    p.speed = Math.hypot(p.x - x, p.z - z) / dt
  }
  p.stamina = clamp(p.stamina + (running && p.speed > 1 ? -17 : 13) * dt, 0, 100)
  if (!p.stamina) p.rest = 1
}
function jump(s, p, room) {
  const from = p.room
  const tail =
    s.difficulty !== 'calm' &&
    s.mode === 'story' &&
    room !== 'zero' &&
    from !== 'zero' &&
    room !== 'home' &&
    !quiet(s, room) &&
    nearBy(s, p).find(
      (e) =>
        e.type === 'bride' &&
        e.born < s.time &&
        e.stun < s.time &&
        e.cool < s.time &&
        dist(e, p) < (s.difficulty === 'nightmare' ? 4.6 : 2.55) &&
        clear(from, e, p),
    )
  const dest = layouts[room]
  if (s.mode === 'film') {
    ;[p.x, p.z, p.yaw, p.pitch] = filmArrival(from, room)
  } else if (room === 'hall') {
    if (from === 'zero') {
      p.x = 0.05
      p.z = -17.53
      p.yaw = Math.PI
    } else {
      const z = entrance(doorNumber(s, from))
      p.x = -0.006
      p.z = z + (from === 'home' ? 0.32 : 0)
      p.yaw = z < -8 ? 2.91 : 0.195
    }
    p.pitch = -0.14
  } else if (room === 'zero' && from === 'refuge') {
    ;[p.x, p.z, p.yaw, p.pitch] = chamberExit
    s.nextThreat = Math.max(s.nextThreat, s.time + 6)
  } else {
    ;[p.x, p.z, p.yaw, p.pitch] = dest.spawn
  }
  p.room = room
  p.speed = 0
  p.hidden = false
  p.entered = s.time
  p.interact = s.time + 0.39
  p.invincible = s.time + 2.4
  p.stamina = Math.max(p.stamina, 48)
  const fresh = !s.seen[room]
  s.seen[room] = true
  event(s, 'door', { id: p.id, from, room, text: locationName(s, room) })
  if (s.mode === 'film') {
    if (fresh && room === 'cinema') s.nextThreat = s.time + (s.difficulty === 'calm' ? 13 : 8)
    return
  }
  if (room === 'refuge' && fresh) s.floodAt = s.time
  if (room === 'home') s.flags.enterHome = true
  // Five lights for the five missing names. This is a shared sight line
  // from 404, before the fuse can bring the stairwell back to life.
  if (
    room === 'hall' &&
    from === 'home' &&
    s.mode === 'story' &&
    s.flags.fuse &&
    !s.flags.office &&
    !s.flags.eprocession
  ) {
    special(s, p, 'procession')
    s.nextEcho = Math.max(s.nextEcho, s.time + 10)
  }
  if (fresh && room === 'office') special(s, p, 'ring')
  // A nearby red veil can cross one threshold in pursuit. There is a tell
  // and a delay before it emerges. Never pull it away from a teammate.
  if (tail && !getList(s, from).length && !tail.followed) {
    tail.follow = { id: p.id, room, at: s.time + 2.2 }
    echo(s, p, 'veil')
  }
  if (room === 'zero' && fresh) {
    s.flags.down = true
    mark(s, p, 'zero')
    spawn(s, 'drowned', p, 3.6)
  }
  if (room === 'hall' && s.flags.office && s.mode === 'story' && !s.flags.ambush) {
    s.flags.ambush = true
    spawn(s, 'drowned', p, 1.9)
  }
  if (fresh && s.mode === 'challenge' && random(s) < 0.81)
    spawn(s, pick(s, ['drowned', 'drowned', 'bride']), p, 2.2)
  if (fresh && ['ward', 'wedding', 'archive', 'laundry'].includes(room)) {
    event(s, 'omen', { id: p.id, room, key: room })
  }
}

function spawn(s, type, p, wait = 1.3, anchor = null) {
  if (
    !p ||
    quiet(s, p.room) ||
    nearBy(s, p).length >= (s.difficulty === 'nightmare' || p.room === 'zero' ? 2 : 1)
  )
    return false
  const room = p.room
  const start = { x: p.x, z: p.z }
  const nav = navigation(room)
  const others = getList(s, room)
  let candidate = anchor,
    score = -Infinity
  const center = nav.near(p)
  for (let i = 0; !anchor && i < 52; i++) {
    const n = pick(s, nav.pool)
    const d = dist(n, start)
    if (d < 3.25 || others.some((o) => dist(o, n) < 2.8) || nearBy(s, p).some((e) => dist(e, n) < 2.3)) continue
    const seen = clear(room, p, n, 0.18, true)
    const quality = -Math.abs(d - (room === 'hall' ? 7.3 : 5.7)) + random(s) * 1.2 + (seen ? 1 : 0)
    if (quality > score && nav.path(center, n).length) {
      candidate = n
      score = quality
    }
  }
  if (!candidate) return false
  const e = {
    id: nextId(s),
    type,
    room,
    x: candidate.x,
    z: candidate.z,
    yaw: bearing(candidate, p),
    speed: 0,
    born: s.time + wait,
    stun: 0,
    light: 0,
    strike: 0,
    cool: 0,
    hit: -10,
    repath: 0,
    dead: 0,
    vanish: s.time + (s.difficulty === 'nightmare' ? 63 : 45),
  }
  s.enemies.push(e)
  s.lastSpawn = s.time
  s.nextThreat = Math.max(s.nextThreat, s.time + 9)
  event(s, 'monster', { room, key: type, who: e.id })
  return true
}

// The silhouette visible from the first frame stands at the far end of the
// gallery. A shot can hit it before it takes its first step. The initial
// investigation never starts a patrol inside 404.
function wakeWatchman(s, p, shot = false) {
  if (s.mode !== 'story' || s.flags.office || s.flags.evisitor || p.room !== 'hall' || nearBy(s, p).length)
    return
  const start = { x: 0, z: -16.94 }
  if (getList(s, 'hall').some((a) => dist(a, start) < 3)) return
  if (spawn(s, 'drowned', p, shot ? 0 : 0.48, start)) {
    s.flags.evisitor = true
    event(s, 'watchman', { room: 'hall', id: p.id })
  }
}
function echo(s, p, key) {
  s.echo = { room: p.room, key, start: s.time, who: p.id, x: p.x, z: p.z, yaw: p.yaw }
  s.lastEvent = key
  event(s, 'echo', { room: p.room, key })
}
function special(s, p, key) {
  if (s.flags['e' + key]) return
  s.flags['e' + key] = true
  echo(s, p, key)
}
function pickup(s, p, o) {
  if (o.item === 'tape') {
    delete s.loot[p.room][o.key]
    s.tapes++
    const extra = issue(s.daily)?.kind === 'relay'
    if (extra) s.remaining += 15
    event(s, 'pickup', {
      id: p.id,
      text: '磁带回收　' + s.tapes + ' / 5' + (extra ? '　+15 秒' : ''),
      shared: true,
      clip: tapeClips[s.tapes - 1],
      voice: 'tape' + s.tapes,
    })
    s.nextThreat = Math.min(s.nextThreat, s.time + 3.1)
  } else {
    const med = o.item === 'med',
      amount = med ? 1 : rules[s.difficulty].supply
    if (med && p.meds >= capacity.meds) return notice(s, p, '急救包已满')
    if (!med && p.ammo >= capacity.ammo) return notice(s, p, '信号弹已满')
    const add = med ? amount : Math.min(capacity.ammo - p.ammo, amount)
    if (med) p.meds += add
    else p.ammo += add
    p.picked.push(p.room + o.key)
    event(s, 'pickup', { id: p.id, text: (med ? '急救包' : '信号弹') + '  +' + add })
  }
}
function award(s, p, id) {
  const f = s.flags
  f[id] = true
  s.progress++
  event(s, 'success', {
    room: id,
    id: p.id,
    text: {
      home: '挂钟响了 · 铁盒的锁舌松了',
      office: '供电恢复 · 防火锁解除',
      ward: '取得左半张工牌',
      wedding: '取得右半张工牌',
      archive: '收录了当晚的广播',
      laundry: '找到失踪人员名册',
    }[id],
  })
  if (id === 'home') special(s, p, 'television')
  if (id === 'office') {
    s.nextThreat = s.time + 12
    special(s, p, 'surge')
  }
  if (['ward', 'wedding', 'archive', 'laundry'].includes(id)) {
    mark(s, p, id + '-seal')
    if (id === 'wedding' || id === 'ward') {
      spawn(s, id === 'wedding' ? 'bride' : 'drowned', p, 2.4)
    }
  }
}
const filmApi = { event, notice, jump, mark, startPry, complete }
function resolve(s, p, o, action) {
  const r = p.room,
    key = o.key,
    f = s.flags,
    ch = s.mode === 'challenge'
  if (s.mode === 'film' && !o.item && key !== 'hide' && !key.startsWith('aid'))
    return filmInteraction(s, p, o, action, filmApi)
  if (s.mode === 'film' && action.type !== 'use') return
  if (r === 'refuge') {
    if (action.type !== 'use') return
    if (key === 'exit') return jump(s, p, 'zero')
    if (key === 'window') {
      p.speed = 0
      p.climbing = s.time
      event(s, 'climb', { id: p.id, room: r })
    } else if (memorySteps.includes(key) && !f[key]) {
      f[key] = true
      s[key + 'At'] = s.time
      s.notes.push(key)
      s.progress++
      event(s, 'remember', { id: p.id, key, room: r })
    }
    return
  }
  if (action.type === 'solve') {
    if (ch) return
    if (key === 'omen' && r === 'office' && f.office && !f.callback && s.notes.includes('office-omen')) {
      if (!s.notes.includes('board')) return notice(s, p, '分机号还缺三位 · 先去外廊查看寻人启事')
      if (action.value !== answer(s, 'callback')) return event(s, 'wrong', { id: p.id, key: 'callback' })
      f.callback = true
      mark(s, p, 'callback')
      return
    }
    if (key === 'panel' && r === 'zero' && f.hatch && f.remembered && !f.answered) {
      if (action.value !== answer(s, 'reply')) return event(s, 'wrong', { id: p.id, key: 'reply' })
      f.answered = true
      event(s, 'answer', { id: p.id, room: r })
      mark(s, p, 'reply')
      return
    }
    if (key !== 'puzzle' || ch || r === 'zero' || f[r] || !s.notes.includes(r)) return
    if (String(action.value) === answer(s, r)) award(s, p, r)
    else event(s, 'wrong', { id: p.id, key: r })
    return
  }
  if (action.type === 'choose') {
    if (ch || r !== 'zero' || key !== 'puzzle' || !f.valveA || !f.valveB) return
    if (action.value === 'witness' && witnessed(s)) complete(s, 'witness')
    if (action.value === 'dawn' && hasTrue(s)) complete(s, 'dawn')
    if (action.value === 'loop') complete(s, 'loop')
    return
  }
  if (o.item === 'tape' || o.item === 'ammo' || o.item === 'med') return pickup(s, p, o)
  if (o.door) {
    if (o.locked)
      return notice(
        s,
        p,
        s.doors[key] === 'office' ? '先取出 404 卧室里的保险芯' : '电磁门锁死了 · 先去值班室送电',
      )
    return jump(s, p, s.doors[key])
  }
  if (key === 'exit') return jump(s, p, 'hall')
  if (key === 'lift') {
    if (o.locked)
      return notice(s, p, ch ? '还要找 ' + (5 - s.tapes) + ' 盘磁带' : '凹槽里要放入病房和喜堂的两半工牌')
    if (ch) return complete(s, 'escape')
    return jump(s, p, 'zero')
  }
  if (key === 'hide') {
    p.hidden = true
    p.speed = 0
    p.hidingAt = s.time
    event(s, 'hide', { id: p.id })
    return
  }
  if (key.startsWith('aid')) {
    const ally = s.players[key.slice(3)]
    if (!ally?.down || ally.offline) return
    ally.hp = 52
    ally.down = false
    ally.invincible = s.time + 3.2
    s.progress++
    p.invincible = Math.max(p.invincible, s.time + 1.2)
    event(s, 'revive', { id: ally.id, text: p.name + ' 扶起了 ' + ally.name })
    return
  }
  if (ch) return
  if (r === 'wedding' && Object.hasOwn(cups, key)) {
    if (key === emptyCup(s) && !atTable(s)) {
      if (spawn(s, invitations[key].type, p, 2.4)) event(s, 'beckon', { id: p.id, room: r, key })
      else notice(s, p, '杯子没响 · 稍等片刻，再敲一次')
      return
    }
    if (!f.wedding || f[key] || !s.notes.includes(cups[key])) return
    f[key] = true
    s.progress++
    const both = served(s)
    if (both) {
      // A permanent refuge for this investigation. Retiring the pursuers
      // does not count as a kill or create another pair of paper slips.
      s.feastAt = s.time
      for (const e of nearBy(s, p)) {
        e.dead = s.time || 0.001
        e.strike = 0
        delete e.rush
      }
      if (s.echo?.room === r) s.echo = null
    }
    event(s, 'seat', { id: p.id, room: r, key, both })
    return
  }
  if (r === 'wedding' && key === 'supper' && served(s)) return mark(s, p, 'supper')
  if (key === 'board') return mark(s, p, 'board')
  if (key === 'entry') return notice(s, p, '铁门已被焊死 · 只有 401 那头还有电梯')
  if (key === 'clue') {
    const first = !s.notes.includes(r)
    mark(s, p, r)
    if (first && ['archive', 'laundry'].includes(r) && random(s) < 0.55) spawn(s, 'drowned', p, 2.1)
    return
  }
  if (key === 'omen') {
    if (r === 'office' && f.office && s.notes.includes('office-omen')) {
      if (f.callback) return mark(s, p, 'callback')
      return event(s, 'callback', { id: p.id })
    }
    special(s, p, r + '-omen')
    mark(s, p, r + '-omen')
    return
  }
  if (key === 'panel' && r === 'zero') {
    if (!f.callback) return notice(s, p, '检修盖上刻着一行小字 · 回值班室，拨零线')
    if (!f.hatch) return startPry(s, p, key)
    if (!f.remembered) return jump(s, p, 'refuge')
    if (!f.answered) return event(s, 'reply', { id: p.id })
    return mark(s, p, 'reply')
  }
  if (key === 'cache') {
    if (r === 'home') {
      if (!f.home) return notice(s, p, '盒盖卡住了 · 墙上的挂钟里藏着机关')
      return startPry(s, p, key)
    } else {
      f.gun = true
      for (const a of Object.values(s.players)) a.ammo = Math.min(14, a.ammo + rules[s.difficulty].ammo)
      event(s, 'pickup', { id: p.id, text: '换上快冷信号枪 · 补齐备用弹药', shared: true })
    }
    mark(s, p, r + '-cache')
    return
  }
  if (key === 'valveA' || key === 'valveB') {
    f[key] = true
    s.progress++
    event(s, 'valve', { room: r, id: p.id, key, text: key === 'valveA' ? '东侧泄压完成' : '西侧泄压完成' })
    if (f.valveA && f.valveB) {
      special(s, p, 'siren')
      spawn(s, 'bride', p, 2.1)
    }
    return
  }
  if (key === 'puzzle') {
    if (r === 'zero') {
      if (!f.valveA || !f.valveB) return notice(s, p, '广播台无电 · 先打开两侧的泄压阀')
      event(s, 'choice', { id: p.id })
    } else {
      if (!s.notes.includes(r)) return notice(s, p, '缺少线索 · 先查看' + names[r])
      event(s, 'puzzle', { id: p.id, key: r })
    }
  }
}
// The room is shared, the animation belongs to whoever is holding the bar.
// Keep a timed action inside the simulation so it pauses, aborts on a down,
// and can never pay out twice when two people reach the same box together.
function startPry(s, p, key) {
  const busy = Object.values(s.players).some(
    (a) => a.room === p.room && a.pryTarget === key && !a.down && !a.offline,
  )
  if (busy) return notice(s, p, '同伴正在撬开它')
  p.lastPry = s.time
  p.pryTarget = key
  p.interact = s.time + pryDuration
  event(s, 'pry', { id: p.id, room: p.room, key })
}
function finishPry(s, p) {
  const key = p.pryTarget
  delete p.pryTarget
  if (key === 'counter' && s.mode === 'film') return openCounter(s, p, filmApi)
  const box = key === 'cache' && p.room === 'home' && s.flags.home && !s.flags.fuse
  const hatch = key === 'panel' && p.room === 'zero' && s.flags.callback && !s.flags.hatch
  if (p.down || p.offline || p.hidden || (!box && !hatch)) return
  s.flags[box ? 'fuse' : 'hatch'] = true
  mark(s, p, box ? 'home-cache' : 'hatch')
}
export function act(s, id, action) {
  const p = s.players[id]
  if (!p || p.offline || s.status !== 'playing' || typeof action?.type !== 'string') return
  if (action.type === 'ping') {
    if (!s.team || p.pingAt > s.time - 1.4) return
    p.pingAt = s.time
    p.ping = { room: p.room, x: p.x, z: p.z }
    event(s, 'ping', {
      id: p.id,
      ...p.ping,
      text: p.name + (p.down ? ' 正在求救 · ' : ' 示意集合 · ') + locationName(s, p.room),
    })
    return
  }
  if (p.down || p.climbing !== undefined) return
  if (
    action.type === 'track' &&
    (s.mode === 'film'
      ? filmTracks.includes(action.value)
      : s.mode === 'story' && tracks.includes(action.value))
  ) {
    if (action.value === 'banquet' && !invited(s)) return
    p.track = action.value
    event(s, 'track', { id: p.id, key: p.track })
    return
  }
  if (p.pryTarget) return
  if (p.room === 'refuge' && action.type !== 'use') return
  if (p.hidden) {
    if (action.type === 'use' || action.type === 'escape') {
      p.hidden = false
      p.invincible = s.time + 1.28
      event(s, 'unhide', { id: p.id })
    }
    return
  }
  if (action.type === 'give') return giveSupply(s, p, action.target, action.value, event, notice)
  if (action.type === 'toss') return castWasher(s, p, event, notice)
  if (action.type === 'torch') {
    p.torch = !p.torch
    event(s, 'torch', { id: p.id })
    return
  }
  if (action.type === 'swap') {
    const weapon = swap(s, p, action.value)
    if (weapon) event(s, 'swap', { id: p.id, room: p.room, key: weapon })
    return
  }
  if (action.type === 'fire') {
    if (p.weapon === 'gun' && p.ammo > 0 && p.nextShot <= s.time && s.time - p.lastSwing >= 0.48)
      wakeWatchman(s, p, true)
    const actionResult = attack(s, p)
    if (actionResult?.killed && actionResult.key === 'drowned') recoverSlip(s, 'blueSlip')
    if (actionResult) event(s, actionResult.type, { id: p.id, ...actionResult })
    return
  }
  if (action.type === 'heal') {
    if (!p.meds || p.hp === 100) return notice(s, p, p.meds ? '生命值已满，无需包扎' : '没有急救包了')
    p.meds--
    p.hp = Math.min(100, p.hp + 58)
    event(s, 'heal', { id: p.id, text: '已包扎　生命 ' + p.hp })
    return
  }
  if (!['use', 'solve', 'choose'].includes(action.type) || (action.type === 'use' && p.interact > s.time))
    return
  const o = available(s, p).find((v) => v.key === action.target)
  if (!o || !inReach(p, o, s.team ? 0.24 : 0.04)) return notice(s, p, '请靠近或重新对准目标')
  // Throttle repeated keypresses, not a distinct code submitted from the paused UI.
  if (action.type === 'use' && o.key !== 'puzzle') p.interact = s.time + 0.13
  resolve(s, p, o, action)
}

function strike(s, p, e) {
  if (p.invincible > s.time || p.hidden || p.down || p.offline) return
  p.hp = Math.max(0, p.hp - rules[s.difficulty].damage - (e.type === 'bride' ? 6 : 0))
  s.hits++
  p.lastHit = s.time
  p.invincible = s.time + 1.5
  e.cool = s.time + 1.77
  if (!p.hp) {
    delete p.pryTarget
    p.down = true
    p.speed = 0
    event(s, 'down', { id: p.id, room: p.room, text: p.name + ' 倒下了 · ' + locationName(s, p.room) })
  } else event(s, 'hit', { id: p.id, room: p.room, key: e.type, x: e.x, z: e.z })
}
function chase(s, e, dt, cfg) {
  e.speed = 0
  if (s.time < e.born || e.dead) return
  const people = getList(s, e.room)
  if (e.follow) {
    const next = e.follow,
      quarry = s.players[next.id]
    if (
      people.length ||
      !quarry ||
      quarry.room !== next.room ||
      quarry.hidden ||
      quarry.down ||
      quarry.offline ||
      nearBy(s, quarry).length
    ) {
      delete e.follow
    } else if (s.time >= next.at) {
      // This is the same spirit, not an extra enemy or an extra kill.
      delete e.follow
      const before = s.enemies.length
      if (spawn(s, e.type, quarry, 1.45)) {
        s.enemies[before].followed = true
        e.dead = s.time
        return
      }
    }
  }
  if (!people.length) {
    if (!e.lonely) e.lonely = s.time
    if (s.time > e.lonely + 5.6) e.dead = s.time
    e.strike = 0
    delete e.rush
    return
  }
  e.lonely = 0
  const ghost = e.type === 'bride',
    usher = e.type === 'usher'
  if (usher && freezeUsher(s, e, people, dt, event)) return
  const bait = investigate(s, e, people)
  // The drowned hear running, close footsteps and shots. Losing sight of
  // someone does not immediately erase their last known position.
  const p = people
    .filter((a) => {
      if (bait) return false
      if (usher) return hearsStep(s, e, a)
      if (
        ghost ||
        a.speed > 2.55 ||
        s.time - a.lastFire < 3.2 ||
        (s.time - a.lastSwing < 1 && dist(a, e) < 5.1)
      )
        return true
      const d = dist(e, a)
      if (d < 1.72 || (a.speed > 0.18 && d < (s.difficulty === 'nightmare' ? 5 : 3.55))) return true
      return a.torch && (d < 5.75 || clear(e.room, e, a))
    })
    .sort((a, b) => dist(a, e) - dist(b, e))[0]
  const d = p ? dist(e, p) : Infinity
  const seen = p && clear(e.room, p, e)
  // A single audible stop before a short charge. Lose the lock if the
  // quarry goes quiet, breaks sight or leaves. A second investigator
  // cannot be substituted mid-charge.
  if (e.rush && (!seen || e.rush.id !== p.id || s.time >= e.rush.end || d <= 1.18)) delete e.rush
  if (!ghost && p) {
    e.trail = { x: p.x, z: p.z, until: s.time + 3.6 }
  }
  if (e.searching !== !p) e.repath = 0
  e.searching = !p
  if (ghost) {
    const lit = people.some((a) => a.torch && dist(a, e) < 8.5 && facing(a, e, 0.267))
    e.light = clamp(e.light + (lit ? dt * 0.81 : -dt * 0.19), 0, 1)
    if (e.light >= 1) {
      e.dead = s.time
      recoverSlip(s, 'redSlip')
      event(s, 'repel', { room: e.room, who: e.id })
      return
    }
    if (lit && d > 1.35) e.stun = s.time + 0.08
  }
  if (e.stun > s.time || e.cool > s.time) {
    e.strike = 0
    return
  }
  if (e.strike > 0) {
    if (s.time - e.strike > 0.62) {
      const t = s.players[e.prey]
      if (t && t.room === e.room && dist(t, e) < 1.68 && clear(e.room, t, e)) strike(s, t, e)
      e.cool = Math.max(s.time + 0.85, e.cool)
      e.strike = 0
    }
    return
  }
  if (d < 1.18 && seen) {
    e.yaw = bearing(e, p)
    e.strike = s.time
    // Sweeping a torch across a nearby usher can restart his wind-up
    // repeatedly. Do not pile the same growl onto itself. The strike clock
    // above still starts immediately, and a new target gets its own warning.
    if (e.prey !== p.id || e.lastCry === undefined || s.time - e.lastCry >= 1.07) {
      e.lastCry = s.time
      event(s, 'lunge', { room: e.room, id: p.id, who: e.id })
    }
    e.prey = p.id
    return
  }
  if (
    !ghost &&
    !usher &&
    s.difficulty !== 'calm' &&
    !e.rushed &&
    seen &&
    d > 3.1 &&
    d < 5.1 &&
    s.time - e.born > 0.81 &&
    (p.torch || p.speed > 2.55) &&
    !s.enemies.some(
      (other) => other !== e && other.room === e.room && !other.dead && (other.strike || other.rush),
    )
  ) {
    const at = s.time + 0.61 + (((s.seed ^ e.id) >>> 0) % 23) * 0.011
    e.rush = { id: p.id, start: s.time, at, end: at + 0.87 }
    e.rushed = true
    event(s, 'charge', { who: e.id, room: e.room, id: p.id })
  }
  if (e.rush && s.time < e.rush.at) {
    e.yaw += wrap(bearing(e, p) - e.yaw) * Math.min(1, dt * 9)
    e.repath = 0
    return
  }
  if (e.repath < s.time || !e.goal || dist(e, e.goal) < 0.15) {
    let dest = p
    if (bait) dest = bait
    else if (!p) {
      if (e.trail && s.time < e.trail.until && dist(e, e.trail) > 0.25) dest = e.trail
      else {
        if (!e.patrol || e.patrol.until < s.time || dist(e, e.patrol) < 0.26) {
          const grid = navigation(e.room)
          const index = (e.id * 127 + Math.floor(s.time * 3) * 439) % grid.pool.length
          const spot = grid.pool[index]
          e.patrol = { x: spot.x, z: spot.z, until: s.time + 5.8 }
        }
        dest = e.patrol
      }
    }
    const node = waypoint(e.room, e, dest)
    e.goal = node ? { x: node.x, z: node.z } : null
    e.repath = s.time + 0.29
  }
  if (!e.goal) return
  const yaw = bearing(e, e.goal)
  e.yaw += wrap(yaw - e.yaw) * Math.min(1, dt * 10)
  const pace = bait
    ? 1.81
    : usher
      ? e.temper > s.time
        ? 2.99
        : e.searching
          ? 0.95
          : 1.64
      : ghost
        ? 1.51
        : e.searching
          ? 0.74
          : e.rush
            ? 2.87
            : 1.17
  const factor = e.type === 'drowned' && issue(s.daily)?.kind === 'rush' ? 1.2 : 1
  const speed = factor * pace * cfg.pace * (s.time - e.born < 0.65 ? 0.59 : 1)
  const x = e.x,
    z = e.z
  const v = Math.min(dist(e.goal, e), dt * speed)
  slide(e, -Math.sin(yaw) * v, -Math.cos(yaw) * v, 0.185)
  e.speed = Math.hypot(e.x - x, e.z - z) / dt
}
const nightApi = { spawn, echo }
function director(s, living, cfg, dt) {
  const visible = living.filter((p) => !p.hidden && p.room !== 'refuge' && !quiet(s, p.room))
  if (!visible.length) return
  if (s.mode === 'film') return nightShift(s, visible, cfg, nightApi)
  if (s.mode === 'story' && !s.flags.evisitor && !s.flags.office) {
    const caller = visible.find(
      (p) =>
        p.room === 'hall' &&
        (p.z < -5.1 ||
          (!s.flags.enterHome &&
            s.difficulty !== 'calm' &&
            s.time > (s.difficulty === 'nightmare' ? 3 : 6) &&
            Math.abs(p.z) > 1.25) ||
          (s.flags.fuse && s.time - p.entered > 3.4)),
    )
    if (caller) wakeWatchman(s, caller)
  }
  const inHall = visible.find((p) => p.room === 'hall' && p.z < -8.5)
  if (inHall) special(s, inHall, 'visitor')
  const rain = visible.find((p) => p.room === 'ward' && p.z < 2.85)
  if (rain) special(s, rain, 'curtain')
  if (s.nextThreat < 1e6 && s.nextThreat > s.time + 2.5 && visible.some((p) => p.speed > 2.55))
    s.nextThreat -= dt * 0.64
  if (s.time > s.nextEcho && (!s.echo || s.time - s.echo.start > 7)) {
    const p = pick(s, visible)
    const possible = ['hush', 'knock', 'surge', 'breath', 'step', 'lights', 'prints']
    if (p.room === 'hall') possible.push('numbers', 'prints')
    if (p.room === 'home') possible.push('television')
    if (p.room === 'ward') possible.push('curtain')
    if (p.room === 'office') possible.push('ring')
    if (['office', 'archive', 'zero'].includes(p.room)) possible.push('radio')
    const key = pick(
      s,
      possible.filter((k) => k !== s.lastEvent),
    )
    echo(s, p, key)
    s.nextEcho = s.time + 13 + random(s) * 22
  }
  if (s.time > s.nextThreat) {
    const choices = visible.filter((p) => p.room !== 'home' || s.mode === 'challenge')
    if (choices.length) {
      const p = pick(s, choices)
      const ghost = s.flags.wedding || s.mode === 'challenge' || p.room === 'wedding'
      const success = spawn(s, ghost && random(s) < 0.45 ? 'bride' : 'drowned', p)
      s.nextThreat =
        s.time + (success ? ((0.76 + 0.48 * random(s)) * cfg.interval) / (1 + 0.2 * (living.length - 1)) : 7)
    }
  }
}
// The same clock is used by solo mode, headless tests and authoritative co-op rooms.
export function step(s, dt, inputs = {}) {
  if (s.status !== 'playing' || !Number.isFinite(dt) || dt <= 0) return
  const online = connected(s)
  if (!online.length) return
  const cfg = rules[s.difficulty]
  dt = Math.min(dt, 0.15)
  s.time += dt
  if (s.mode === 'challenge') {
    s.remaining = Math.max(0, duration(cfg.seconds, s.daily, s.tapes) - s.time)
    if (s.remaining <= 0) return fail(s, 'timeout')
  }
  for (const a of online) {
    const input = inputs[a.id]
    if (a.climbing !== undefined) {
      if (s.time - a.climbing >= climbDuration) {
        delete a.climbing
        jump(s, a, 'zero')
        s.flags.remembered = true
        mark(s, a, 'passage')
      }
    } else if (a.pryTarget) {
      a.speed = 0
      if (s.time >= a.interact) finishPry(s, a)
    } else move(a, !input?.room || input.room === a.room ? input : null, dt)
  }
  for (const a of Object.values(s.players)) if (a.toss) listenForWasher(s, a, event)
  const living = online.filter((p) => !p.down)
  director(s, living, cfg, dt)
  for (const e of s.enemies) {
    if (s.time > e.vanish && !e.dead) e.dead = s.time
    chase(s, e, dt, cfg)
  }
  s.enemies = s.enemies.filter((e) => !e.dead || s.time - e.dead < 1.8)
  if (!alive(s).length) fail(s)
}
