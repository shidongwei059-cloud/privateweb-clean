import { issue } from './daily.js'
import { dist, slide } from './world.js'
import { facing } from './actions.js'

export const weapons = ['gun', 'bar']
export const weaponName = { gun: '信号枪', bar: '红柄撬棍' }
export const swingCost = 22
export const barReach = 1.84
export const pryDuration = 0.86
export const startingRounds = { calm: 3, normal: 2, nightmare: 1 }
export const readyBar = (s, p) => s.time >= p.lastSwing + 0.75 && p.stamina >= swingCost
const recovering = (s, p) => p.lastSwing > s.time - 0.48 || p.lastFire > s.time - 0.36
export const cooling = (s, p) =>
  recovering(s, p) || (p.weapon === 'bar' ? !readyBar(s, p) : p.nextShot > s.time)

export function loadout(ammo) {
  return { ammo, weapon: 'gun', lastSwing: -10, lastSwap: -10, lastPry: -10 }
}

// Old saves kept the status of the duty office equipment case in flags.gun.
// Preserve its contents and existing rounds. Grant the starter gear only to
// pre-loadout investigators who haven't already collected that case.
export function restoreGear(s, p) {
  const unissued = !p.weapon && !s.flags.gun
  Object.assign(p, loadout(Math.min(14, p.ammo + (unissued ? startingRounds[s.difficulty] : 0))), {
    weapon: p.weapon === 'bar' ? 'bar' : 'gun',
  })
  delete p.pryTarget
}

export function swap(s, p, weapon) {
  if (weapon === undefined) weapon = p.weapon === 'bar' ? 'gun' : 'bar'
  if (!weapons.includes(weapon) || weapon === p.weapon || p.lastSwap > s.time - 0.18) return
  p.weapon = weapon
  p.lastSwap = s.time
  return weapon
}

export function inSights(p, enemy) {
  const bar = p.weapon === 'bar'
  return dist(p, enemy) <= (bar ? barReach : 19) && facing(p, enemy, bar ? 0.47 : 0.139)
}

// One frontmost target per action. A blow checks the same partition and
// angular limits as the reticle and never damages allies.
function closest(s, p) {
  return s.enemies
    .filter((e) => e.room === p.room && !e.dead && e.born <= s.time && inSights(p, e))
    .sort((a, b) => dist(p, a) - dist(p, b))[0]
}

function connect(s, p, e, bar) {
  e.hit = s.time
  e.strike = 0
  delete e.rush
  if (e.type === 'usher') {
    if (!bar) {
      e.stun = s.time + 4.15
      e.temper = e.light = e.frozen = 0
    }
    return
  }
  if (e.type === 'bride') {
    // The veil has nothing solid under it. Only flare light can stun it.
    if (!bar) {
      e.stun = s.time + 4.4
      e.light = 0.52
    }
    return
  }
  if (bar) {
    e.blows = (e.blows ?? 0) + 1
    if (e.blows < (s.difficulty === 'nightmare' ? 3 : 2)) {
      e.stun = s.time + 0.86
      e.repath = 0
      e.speed = 0
      // A wall stops the shove, even when the attacker is sprinting.
      const d = dist(p, e)
      if (d > 0.001) slide(e, (0.52 * (e.x - p.x)) / d, (0.52 * (e.z - p.z)) / d, 0.185)
      return
    }
  }
  e.dead = s.time || 0.001
  s.kills++
}

export function attack(s, p) {
  const bar = p.weapon === 'bar'
  // Changing weapons never clears a cooldown.
  if (recovering(s, p)) return
  if (bar) {
    if (p.lastSwing > s.time - 0.75) return
    if (p.stamina < swingCost) return { type: 'notice', text: '体力不足 · 停下喘口气' }
    p.stamina -= swingCost
    p.lastSwing = s.time
  } else {
    if (p.nextShot > s.time) return
    if (!p.ammo) return { type: 'empty' }
    p.ammo--
    p.lastFire = s.time
    const variant = issue(s.daily)?.kind
    p.nextShot =
      s.time + (variant === 'rush' ? 0.87 : s.mode === 'challenge' ? 1.28 : s.flags.gun ? 0.94 : 1.58)
    if (variant === 'echo') s.nextThreat = Math.min(s.nextThreat, s.time + 1.8)
    if (s.nextThreat > s.time + 6 && s.nextThreat < 1e6) s.nextThreat -= 2.1
  }
  const e = closest(s, p)
  if (e && !(bar && e.type !== 'drowned')) connect(s, p, e, bar)
  return {
    type: bar ? 'swing' : 'shot',
    room: p.room,
    target: e?.id || 0,
    key: e?.type || '',
    killed: !!e?.dead,
  }
}
