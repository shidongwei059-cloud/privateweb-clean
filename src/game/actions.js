import { filmPrompt } from './film-route.js'
import { asPoint, bearing, wrap, clamp, clear, dist, layouts, titles } from './world.js'
import { names, locations, objective, unlocked } from './story.js'
import { cups, feastActions, served, emptyCup, invitations, atTable } from './banquet.js'
import { memoryGoal, memoryLabels, childHeight } from './memory.js'

export const equipment = { ammo: '信号弹', med: '急救包', tape: '红色磁带' }
export function available(s, p) {
  if (!p || p.down || p.offline || p.hidden || p.climbing !== undefined || s.status !== 'playing') return []
  if (p.room === 'refuge') {
    const { spot } = memoryGoal(s, p)
    return [spot, 'exit'].map((key) => {
      const pos = layouts.refuge.spots[key]
      return { key, ...asPoint(pos), yaw: pos[3], label: memoryLabels[key], goal: key === spot }
    })
  }
  const room = p.room,
    f = s.flags,
    list = []
  const todo = objective(s, p).spot
  const challenge = s.mode === 'challenge'
  for (const [key, pos] of Object.entries(layouts[room].spots)) {
    const o = { key, ...asPoint(pos), yaw: pos[3] || 0, goal: todo === key }
    let label = ''
    const item = s.loot[room]?.[key]
    if (item) {
      if (item !== 'tape' && p.picked.includes(room + key)) continue
      o.item = item
      label = '拾取' + equipment[item]
    } else if (s.mode === 'film' && key !== 'hide') {
      label = filmPrompt(s, p, o)
    } else if (key === 'exit') {
      label = room === 'zero' ? '乘电梯回四层' : '返回四楼外廊'
    } else if (key === 'lift') {
      const ok = challenge ? s.tapes === 5 : f.ward && f.wedding
      label = challenge ? (ok ? '带着磁带撤离' : '电梯 · 缺少磁带') : ok ? '下到第零层' : '电梯 · 缺少工牌'
      o.locked = !ok
    } else if (key === 'entry') {
      if (!challenge) label = '查看封锁的楼梯间'
    } else if (key === 'board') {
      if (!challenge) label = '查看寻人启事'
    } else if (key === 'hide') label = '躲藏'
    else if (s.doors[key] && room === 'hall') {
      const r = s.doors[key]
      o.locked = !unlocked(s, r)
      o.door = true
      label = (o.locked ? '锁住的 ' : '进入 ') + key + ' · ' + titles[r]
    } else if (!challenge) {
      if (room === 'wedding' && Object.hasOwn(cups, key) && f.wedding && !f[key] && s.notes.includes(cups[key]))
        label = feastActions[key]
      if (room === 'wedding' && key === emptyCup(s) && !atTable(s)) label = invitations[key].label
      if (key === 'supper' && served(s)) label = '看看椅子上的两碗热面'
      // After the paper figure is gone, the cloth lies flat under the
      // left bowl. Let the player see the meal before looking beneath it.
      if (key === 'omen' && room === 'wedding' && served(s)) {
        if (!s.notes.includes('supper') || s.notes.includes('wedding-omen')) continue
        o.y = 0.57
      }
      if (key === 'clue') {
        if (room === 'wedding' && served(s)) continue
        o.item = room === 'home' ? 'photo' : 'note'
        label = '查看' + names[room]
      }
      if (key === 'omen')
        label =
          room === 'wedding' && served(s)
            ? '揭开碗底的红盖头'
            : room === 'office' && f.office && s.notes.includes('office-omen')
              ? f.callback
                ? '重听陈师傅的留言'
                : '回拨零线'
              : '调查' + names[room + '-omen']
      if (key === 'panel')
        label = !f.callback
          ? '查看封死的检修板'
          : !f.hatch
            ? '撬开检修板'
            : !f.remembered
              ? '贴近传声管 · 回到那一夜'
              : !f.answered
                ? '敲击传声管'
                : '回忆门外的声音'
      if (key === 'puzzle') {
        if (room !== 'zero' && f[room]) continue
        label = (room === 'zero' ? '接通' : '检查') + locations[room]
      }
      if (key === 'cache') {
        const home = room === 'home'
        if (home ? f.fuse : f.gun) continue
        label = home ? (f.home ? '用撬棍取出保险芯' : '上锁的铁盒') : '换装快冷信号枪 · 领取弹药'
        o.item = home ? 'box' : 'gun'
      }
      if ((key === 'valveA' || key === 'valveB') && !f[key])
        label = key === 'valveA' ? '打开东侧红阀' : '打开西侧蓝阀'
    }
    if (label) {
      o.label = label
      list.push(o)
    }
  }
  for (const a of Object.values(s.players)) {
    if (a.room === room && a.id !== p.id && a.down && !a.offline)
      list.push({ key: 'aid' + a.id, x: a.x, y: 0.85, z: a.z, goal: true, label: '扶起 ' + a.name })
  }
  return list
}

export function inReach(p, o, slack = 0) {
  // From behind the tall backrest only the steam is visible.
  if (o.key === 'supper') return p.z >= o.z - 0.02 - slack && dist(p, o) <= 2.6 + slack && clear(p.room, p, o)
  if (p.room === 'refuge' && o.key !== 'exit')
    return dist(p, o) <= (o.key === 'window' ? 1.55 : 1.72) + slack && clear(p.room, p, o)
  return (
    dist(p, o) <= (o.door || o.key === 'lift' || o.key === 'exit' ? 1.96 : 2.19) + slack && clear(p.room, p, o)
  )
}
// Horizontal intent is primary. Keep a low table reachable on a narrow phone.
export function targeting(s, p, options = available(s, p)) {
  let best = null,
    bestScore = Infinity
  for (const o of options) {
    const distance = dist(p, o)
    if (!inReach(p, o)) continue
    const turn = Math.abs(wrap(bearing(p, o) - p.yaw))
    const slope = Math.atan2(o.y - (p.room === 'refuge' ? childHeight : 1.56), distance)
    const entry = o.door && o.goal && distance < 1.4
    if (distance > 0.37 && turn > (entry ? 1.67 : 1.03 + clamp(1 - distance, 0, 0.45))) continue
    // A supply underfoot shouldn't keep the pickup prompt on screen while
    // looking across the courtyard. Allow a little beyond the bottom edge.
    const supply = o.item === 'med' || o.item === 'ammo'
    const tilt = Math.abs(p.pitch - slope)
    if (tilt > (supply ? 0.73 : 1.42)) continue
    const score =
      turn * 1.2 + tilt * 0.8 + distance * 0.32 - (o.goal ? 0.34 : 0) - (o.key.startsWith('aid') ? 0.6 : 0)
    if (score < bestScore) {
      bestScore = score
      best = o
    }
  }
  return best
}
export function facing(p, other, area = 0.21) {
  const d = dist(p, other)
  if (Math.abs(wrap(bearing(p, other) - p.yaw)) > area + 0.35 / (0.4 + d)) return false
  const high = Math.atan2(0.31, d),
    low = Math.atan2(-1.43, d)
  return p.pitch < high + area && p.pitch > low - area && clear(p.room, p, other)
}
