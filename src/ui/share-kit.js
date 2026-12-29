import { distanceReason, supplyReason } from '../game/supplies.js'
import { locationName } from '../game/world.js'
import { icon, esc } from './icons.js'
import './share-kit.css'

const items = { ammo: ['gun', '递一发'], meds: ['med', '递一包'] }
function partners(s, p) {
  return Object.values(s.players).filter((peer) => peer.id !== p.id)
}
function status(s, p, ally) {
  const reason = distanceReason(p, ally)
  if (!reason) return '就在身边'
  if (ally.offline || ally.room === p.room) return reason
  return locationName(s, ally.room)
}
function row(s, p, ally) {
  const label = status(s, p, ally)
  const controls = Object.entries(items)
    .map(([key, [glyph, name]]) => {
      const reason = supplyReason(s, p, ally, key)
      return `<button type="button" data-cmd="give" data-value="${esc(ally.id)}/${key}" data-supply="${key}" title="${reason || name}" ${reason ? 'disabled' : ''} aria-label="给${esc(ally.name)}${key === 'ammo' ? '一发信号弹' : '一个急救包'}">${icon(glyph)}${name}</button>`
    })
    .join('')
  return `<div class="kit-peer" data-partner="${esc(ally.id)}">
  <div><b>${esc(ally.name)}</b><small>${esc(label)}</small></div>
  <div class="kit-reserve"><span>${icon('gun')}<i>${ally.ammo}</i></span><span>${icon('med')}<i>${ally.meds}</i></span></div>
  ${controls}</div>`
}
export function sharedKit(s, p) {
  if (!s.team || p.room === 'refuge') return ''
  const party = partners(s, p)
  if (!party.length) return ''
  return `<section class="kit-team" aria-label="队友补给"><header><b>队友补给</b>走到两米内，面对面递交</header>
    ${party.map((a) => row(s, p, a)).join('')}</section>`
}
function updateText(el, text) {
  if (el && el.textContent !== String(text)) el.textContent = text
}
// Preserve focus and a finger already resting on a button while the server
// sends snapshots. A new layout is needed only when the roster itself changes.
export function refreshKit(screen, s, p) {
  const group = screen.querySelector('.inventory')
  if (!group || !p || !s.team || p.room === 'refuge') return
  updateText(
    group.querySelector('[data-value=gun] strong'),
    (s.flags.gun ? '快冷' : '') + '信号枪 · ' + p.ammo + ' 发',
  )
  updateText(group.querySelector('[data-stock=med] strong'), '急救包 × ' + p.meds)
  for (const el of group.querySelectorAll('[data-cmd=equip]')) {
    el.disabled = !!(p.hidden || p.down || p.pryTarget || el.dataset.value === p.weapon)
    updateText(el.querySelector('em'), el.dataset.value === p.weapon ? '手持' : el.disabled ? '随身' : '换用')
  }
  const members = partners(s, p)
  const nodes = group.querySelectorAll('.kit-peer')
  if (nodes.length !== members.length || members.some((a, i) => nodes[i].dataset.partner !== a.id)) {
    group.querySelector('.kit-team')?.remove()
    group.insertAdjacentHTML('afterbegin', sharedKit(s, p))
    return
  }
  for (const [i, a] of members.entries()) {
    const row = nodes[i]
    updateText(row.querySelector('small'), status(s, p, a))
    updateText(row.querySelector('b'), a.name)
    const counts = row.querySelectorAll('i')
    updateText(counts[0], a.ammo)
    updateText(counts[1], a.meds)
    for (const el of row.querySelectorAll('[data-supply]')) {
      const key = el.dataset.supply
      const why = supplyReason(s, p, a, key)
      if (el.disabled !== !!why) el.disabled = !!why
      const label = why || items[key][1]
      if (el.title !== label) el.title = label
    }
  }
}
