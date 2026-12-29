import { pick, random } from './story.js'

// Give the viewer a few seconds of the film without a chase, even in co-op.
// A single usher guards the entire auditorium. He can reappear downstage
// but never materialise beside another investigator or inside the foyer.
export function nightShift(s, visible, cfg, api) {
  const { spawn, echo } = api,
    f = s.flags
  if (!visible.length) return
  if (s.time > s.nextEcho) {
    const p = pick(s, visible)
    const mix = ['breath', 'knock', 'step', 'prints', 'lights']
    if (p.room === 'cinema') mix.push('seats', 'punching')
    if (p.room === 'wings') mix.push('cloth', 'punching')
    if (p.room === 'booth') mix.push('radio', 'filmrun')
    echo(
      s,
      p,
      pick(
        s,
        mix.filter((k) => k !== s.lastEvent),
      ),
    )
    s.nextEcho = s.time + 15 + random(s) * 15
  }
  if (!f.power) return
  const viewers = visible.filter((a) => a.room === 'cinema')
  const live = s.enemies.filter((e) => !e.dead)
  if (f.projected && !f.mic) {
    for (const e of live)
      if (e.room === 'cinema' && s.time - s.projectAt < 12) {
        e.stun = s.time + 0.75
        e.strike = 0
      }
  }
  if (f.mic && !f.returned && viewers.length && !s.finalCall) {
    // The first call to her seat always gets an answer. Reuse the same
    // usher if he is still patrolling instead of doubling the threat.
    const reached = live.find((e) => e.type === 'usher')
    if (reached) {
      reached.vanish = s.time + 49
      reached.stun = s.time + 1.9
      reached.strike = 0
      reached.temper = 0
      reached.light = 0
      reached.repath = 0
      reached.bait = null
      echo(s, viewers[0], 'punching')
      s.finalCall = true
    } else if (spawn(s, 'usher', viewers[0], 2.25)) s.finalCall = true
    s.nextThreat = s.time + 15
    return
  }
  if (s.time < s.nextThreat) return
  const chance = () => s.time + (0.72 + 0.28 * random(s)) * cfg.interval
  if (viewers.length && !live.some((e) => e.type === 'usher') && (!f.projected || s.time - s.projectAt > 12)) {
    if (spawn(s, 'usher', pick(s, viewers), 2.25)) s.nextThreat = chance()
    else s.nextThreat = s.time + 3
    return
  }
  const backstage = visible.filter((a) => (a.room === 'wings' || a.room === 'booth') && s.time - a.entered > 3)
  if (backstage.length && (f.seat || f.trunk) && spawn(s, 'drowned', pick(s, backstage), 2.3)) {
    s.nextThreat = chance()
  } else s.nextThreat = s.time + 4
}
