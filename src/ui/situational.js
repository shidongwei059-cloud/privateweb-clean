import { bearing, clear, dist, wrap } from '../game/world.js'
import { inReach } from '../game/actions.js'
import { mapRoute } from '../game/map-route.js'
import { inSights, swingCost, cooling } from '../game/equipment.js'

const unit = (v) => Math.max(0, Math.min(1, v))

// A narrow shelf or an entire row of seats may sit between two visible
// points. Use the same clearance as the map. Don't query the grid on
// every animation frame, or while changing only the camera direction.
export function groundGuide() {
  let cached
  return function firstCorner(p, spot) {
    if (!spot || inReach(p, spot) || spot.key.startsWith('aid')) return
    if (!cached || cached.key !== spot.key || p.room !== cached.room || dist(p, cached) > 0.19) {
      const route = mapRoute(p, spot.key)
      let remaining = 0
      for (let i = 2; i < route.length; i++) remaining += dist(route[i - 1], route[i])
      cached = { x: p.x, z: p.z, room: p.room, key: spot.key, route, remaining }
    }
    const { route, remaining } = cached
    if (route.length < 3) return
    let next = route[1],
      length = remaining + dist(p, next)
    if (dist(p, next) < 0.22) next = route[2]
    return { x: next.x, z: next.z, length }
  }
}

export function nearestThreat(s, p) {
  if (p.hidden || p.down || p.room === 'refuge') return
  let nearest,
    distance = 8.5
  for (const e of s.enemies) {
    if (e.dead || e.born > s.time || e.room !== p.room) continue
    const d = dist(e, p)
    if (d >= distance || !clear(p.room, p, e)) continue
    nearest = e
    distance = d
  }
  return nearest
}

export function readDanger(s, p, e, touch) {
  if (e.type === 'usher' && e.temper > s.time) return '票纸破了 · 快跑'
  if (e.stun > s.time)
    return e.type === 'drowned' && p.weapon === 'bar' ? '它失去平衡了' : '它动不了 · 趁机离开'
  if (e.type === 'usher' && e.frozen > 0) return e.frozen >= 0.62 ? '快挣脱了 · 移开手电' : '照住了 · 别照太久'
  if (e.bait?.until > s.time) return e.bait.arrived ? '它在找垫圈' : '它正循声走开'
  const angle = wrap(bearing(p, e) - p.yaw)
  if (Math.abs(angle) > 1.22 && !e.searching)
    return (Math.abs(angle) > 2.64 ? '身后' : angle > 0 ? '左侧' : '右侧') + '有动静'
  if (e.type === 'bride') return e.light > 0.11 ? '保持照射' : '用手电持续照住红衣'
  if (e.searching) return '它在找你 · 保持安静'
  if (e.type === 'usher') return p.torch ? '照它的脸 · 短暂定住' : touch ? '点手电照它的脸' : '按 F 照它的脸'
  if (p.weapon === 'bar') {
    if (p.stamina < swingCost) return '体力不足 · 拉开距离'
    if (cooling(s, p)) return '退半步 · 等待收招'
    return inSights(p, e) ? '现在挥击' : '靠近后挥击'
  }
  if (!p.ammo) return touch ? '点武器 · 换撬棍' : '按 Q 换撬棍'
  if (cooling(s, p)) return '信号枪冷却中'
  return touch ? '对准后按准星发射' : '对准后按左键发射'
}

export function readiness(s, p) {
  const bar = p.weapon === 'bar'
  const fireTime = bar ? 0.36 : Math.max(0.36, p.nextShot - p.lastFire)
  const swingTime = bar ? 0.75 : 0.48
  return Math.min(
    1,
    unit((s.time - p.lastFire) / fireTime),
    unit((s.time - p.lastSwing) / swingTime),
    bar ? unit(p.stamina / swingCost) : 1,
  )
}
