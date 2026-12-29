import { clear, dist } from './world.js'

export const capacity = { ammo: 14, meds: 4 }
export const handReach = 2.15

// Buttons only predict whether a hand-off is possible. The room checks the
// current positions and inventories again immediately before moving one unit.
export function distanceReason(p, ally) {
  if (!ally || ally === p || p.offline || ally.offline) return '不在线'
  if (p.down || ally.down) return p.down ? '等待救援' : '先扶起队友'
  if (p.room !== ally.room) return '不在同一房间'
  if (p.room === 'refuge') return '先离开回忆'
  if (p.hidden || ally.hidden) return '有人在躲藏'
  if (p.pryTarget || ally.pryTarget) return '正在撬锁'
  if (dist(p, ally) > handReach) return '再靠近一点'
  if (!clear(p.room, p, ally)) return '中间有阻挡'
  return ''
}
export function supplyReason(s, p, ally, kind) {
  if (!s.team || !Object.hasOwn(capacity, kind)) return '无法递交'
  const limit = distanceReason(p, ally)
  if (limit) return limit
  if ((p.lastGift ?? -10) + 0.45 > s.time) return '稍等片刻'
  if (p[kind] < 1) return '没有余量'
  if (ally[kind] >= capacity[kind]) return '队友已满'
  return ''
}

export function giveSupply(s, p, target, kind, event, notice) {
  if (
    !s.team ||
    typeof target !== 'string' ||
    !Object.hasOwn(s.players, target) ||
    target === p.id ||
    typeof kind !== 'string' ||
    !Object.hasOwn(capacity, kind)
  )
    return
  const ally = s.players[target]
  if (ally === p) return
  const reason = supplyReason(s, p, ally, kind)
  if (reason) return notice(s, p, reason)
  p.lastGift = s.time
  p[kind]--
  ally[kind]++
  event(s, 'give', {
    id: p.id,
    room: p.room,
    to: target,
    key: kind,
    text: kind === 'ammo' ? '一发信号弹' : '一个急救包',
  })
}
