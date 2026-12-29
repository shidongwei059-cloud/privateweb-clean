import { signalRoute } from '../game/signals.js'
import { bearing, wrap, dist, clear, clamp } from '../game/world.js'

export function createSignals(container) {
  const labels = new Map()
  const alert = document.createElement('div')
  alert.className = 'callout'
  alert.hidden = true
  alert.innerHTML = '<i></i><span></span>'
  const arrow = alert.firstElementChild
  const label = alert.lastElementChild
  container.append(alert)
  function position(el, x, y) {
    el.style.left = x * 100 + '%'
    el.style.top = y * 100 + '%'
  }
  return function draw(s, p, project) {
    const signal = signalRoute(s, p)
    for (const n of labels.values()) n.hidden = true
    if (!p.hidden)
      for (const a of Object.values(s.players)) {
        if (a.id === p.id || a.offline || a.hidden || a.room !== p.room || signal?.owner === a.id) continue
        const d = dist(p, a)
        if (d < 0.92 || d > 12 || !clear(p.room, p, a)) continue
        const q = project({ x: a.x, y: a.down ? 0.94 : 1.98, z: a.z })
        if (!q.visible || q.y < 0.11 || q.y > 0.76 || q.x < 0.08 || q.x > 0.92) continue
        let n = labels.get(a.id)
        if (!n) {
          n = document.createElement('span')
          n.className = 'mate-id'
          labels.set(a.id, n)
          container.append(n)
        }
        n.hidden = false
        if (n.textContent !== a.name) n.textContent = a.name
        n.classList.toggle('help', a.down)
        position(n, q.x, q.y)
      }
    alert.hidden = !signal
    if (!signal) return
    const q = project(signal),
      on = q.visible && q.x > 0.13 && q.x < 0.87 && q.y > 0.18 && q.y < 0.84
    let x, y
    if (on) {
      x = q.x
      y = clamp(q.y - 0.094, 0.22, 0.64)
    } else {
      const angle = wrap(p.yaw - bearing(p, signal))
      const side = Math.sin(angle)
      x = 0.5 + (side < 0 ? -1 : 1) * (0.15 + 0.15 * Math.abs(side))
      y = 0.49 - 0.19 * Math.cos(angle)
      arrow.style.transform = 'rotate(' + angle + 'rad)'
    }
    if (on) arrow.style.transform = 'rotate(180deg)'
    position(alert, x, y)
    alert.classList.toggle('help', signal.help)
    const text = signal.caption
    if (label.textContent !== text) label.textContent = text
  }
}
