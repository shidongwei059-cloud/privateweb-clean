import { asPoint, chapters, entrance, layouts, locationName, titles } from '../game/world.js'
import { filmChapters, venues } from '../game/film.js'
import { fittings } from '../game/film-route.js'
import { served } from '../game/banquet.js'
import { chapter, objective, unlocked } from '../game/story.js'
import { signalRoute } from '../game/signals.js'
import { mapRoute } from '../game/map-route.js'
import { equipment } from '../game/actions.js'
import { esc } from './icons.js'
import './floor-map.css'

// Keep the hall and room drawings at the same scale on both axes. Turning
// the long gallery places 401–406 left to right, doors above the walkway.
function projection(room) {
  const [a, b, c, d] = layouts[room].bounds
  if (room === 'hall') return ({ x, z }) => [505 + z * 24, 154 - x * 24]
  const scale = 216 / (d - b)
  return ({ x, z }) => [214 + (x - (a + c) / 2) * scale, 16 + (z - b) * scale]
}

const xy = ([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1)
const place = (point, content, css = '') =>
  `<g transform="translate(${xy(point)})" class="${css}">${content}</g>`
const label = (x, y, text, css = '') => `<text x="${x}" y="${y}" class="${css}">${esc(text)}</text>`
const rect = (x, y, w, h, css) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${css}"/>`
const door = '<path class="plan-door" d="M-11 0h22"/><path class="plan-swing" d="M-11 0v-22A22 22 0 0 1 11 0"/>'
const target = '<path class="plan-target" d="M0 -10 10 0 0 10 -10 0Z"/><circle r="3" fill="#421b0e"/>'

function directory(s, p, goal) {
  if (s.mode === 'film')
    return venues.map((room, i) => {
      const target = objective(s, p).room
      const current = p.room === room
      const done = {
        foyer: s.flags.power,
        cinema: s.flags.returned,
        booth: s.flags.projected && s.flags.locker,
        wings: s.flags.trunk && s.flags.curtain,
      }[room]
      return {
        number: '0' + (i + 1),
        name: titles[room],
        status: current
          ? '所在'
          : goal && room === target
            ? '目标'
            : done
              ? '查清'
              : s.seen[room]
                ? '已访'
                : '未到',
        css: current || (goal && room === target) ? 'marked' : done ? 'cleared' : '',
      }
    })
  return Object.entries(s.doors).map(([number, room]) => {
    const tape = s.mode === 'challenge' && s.case.challengeRooms.includes(room)
    const done =
      s.mode === 'story'
        ? s.flags[room === 'home' ? 'fuse' : room]
        : tape && !Object.values(s.loot[room]).includes('tape')
    const locked = !unlocked(s, room)
    const status = done
      ? '已完成'
      : locked
        ? '未解锁'
        : p.room === room
          ? '所在位置'
          : tape
            ? '待回收'
            : s.seen[room]
              ? '已进入'
              : '未调查'
    const css = goal === number || p.room === room ? 'marked' : locked ? 'locked' : done ? 'cleared' : ''
    return { number, name: titles[room], status, css }
  })
}

function furniture(room, project) {
  return layouts[room].solids
    .map(({ a, b, c, d, high }) => {
      const [x, y] = project({ x: a, z: b })
      const [u, v] = project({ x: c, z: d })
      return rect(x, Math.min(v, y), u - x, Math.abs(v - y), high ? 'partition' : 'fitting')
    })
    .join('')
}

function supplies(s, p, guide) {
  return Object.entries(s.loot[p.room])
    .filter(([k, item]) => !p.picked.includes(p.room + k) && (guide || item !== 'tape'))
    .map(([k, item]) => [k, item === 'tape' ? '磁带' : equipment[item]])
}

function hallPlan(s, p, project, rooms) {
  const {
    spots,
    bounds: [a, b, c, d],
  } = layouts.hall
  const [left, top] = project({ x: c, z: b }),
    [right, bottom] = project({ x: a, z: d })
  let ink =
    '<defs><pattern id="plan-hatch" patternUnits="userSpaceOnUse" width="7" height="7"><path d="M0 7 7 0" stroke="#adc3ae" stroke-opacity=".07"/></pattern></defs>'
  ink += place(
    [49, 66],
    '<circle r="20" fill="none" stroke="currentColor" opacity=".45"/><path d="M0-25v50M-30 0h60" stroke="currentColor"/><path d="M-30 0 20 6 8 0 20 -6Z" fill="currentColor"/>' +
      label(0, -36, '北'),
    'compass',
  )
  ink += rect(left, top, right - left, bottom - top, 'walkway') + furniture(p.room, project)
  for (const { number, name, status, css } of rooms) {
    const [x] = project(asPoint(spots[number]))
    const [center] = project({ x: 0, z: entrance(number) })
    ink += place(
      [center, top],
      rect(-48, -110, 96, 110, 'flat') +
        label(0, -87, number, 'flat-number') +
        label(0, -60, name, 'flat-title') +
        label(0, -35, status, 'flat-status'),
      css,
    )
    ink += place([x, top], door, css)
  }
  ink += place(
    [left, 154],
    rect(-49, -27, 49, 54, 'walkway') +
      '<path d="M-34 11v-22l-7 8m7-8 7 8m11-8v22l-7-8m7 8 7-8" class="plan-sign"/>' +
      label(-24, 60, '电梯'),
  )
  ink += place(
    [right, 154],
    rect(0, -27, 63, 54, 'walkway') +
      '<path d="M10 -26v52m11-52v52m11-52v52m11-52v52m11-52v52" class="plan-swing"/><path d="M5 21l53-42M5-21l53 42" class="barricade"/>' +
      label(31, 60, '楼梯间'),
  )
  const notes = supplies(s, p, true)
  if (s.mode === 'story') notes.push(['board', '公告栏'])
  for (const [key, name] of notes) {
    const [x, y] = project(asPoint(spots[key]))
    ink += place(
      [x, y],
      `<path d="M0 0V${196 - y}" class="leader" ${key === 'board' ? 'stroke-dasharray="3 4"' : ''}/><rect x="-4" y="-4" width="8" height="8" fill="currentColor"/>` +
        label(0, 214 - y, name),
      'supply',
    )
  }
  return ink
}

const landmarks = {
  home: { clue: '茶几', puzzle: '挂钟', cache: '铁盒' },
  office: { clue: '值班桌', puzzle: '配电箱', cache: '器材箱', omen: '分机' },
  ward: { clue: '登记册', puzzle: '药柜' },
  wedding: { clue: '喜帖', puzzle: '香案' },
  archive: { clue: '卷宗', puzzle: '收音机' },
  laundry: { clue: '记录单', puzzle: '烘干机' },
  zero: { valveA: '红阀', valveB: '蓝阀', puzzle: '广播台', panel: '检修板' },
  refuge: { bottle: '汽水', flower: '矮架', petal: '顾平', window: '送药窗' },
}

function roomPlan(s, p, project, goal, guide) {
  const room = p.room
  const {
    spots,
    bounds: [a, b, c, d],
  } = layouts[room]
  const [l, t] = project({ x: a, z: b }),
    [r, u] = project({ x: c, z: d })
  let ink = rect(l, t, r - l, u - t, 'walkway') + furniture(room, project)
  ink += place(
    [214, u],
    door +
      label(
        0,
        21,
        s.mode === 'film'
          ? fittings[room].exit
          : room === 'zero'
            ? '电梯'
            : room === 'refuge'
              ? '回零层'
              : '回外廊',
      ),
    goal === 'exit' ? 'marked' : '',
  )
  const features =
    room === 'wedding' && s.flags.wedding
      ? {
          ...(served(s) ? { supper: '喜面' } : { clue: '喜帖' }),
          ...(goal === 'blueCup'
            ? { blueCup: '左杯' }
            : goal === 'redCup'
              ? { redCup: '右杯' }
              : { puzzle: '香案' }),
        }
      : landmarks[room]
  const points = [
    ...(spots.hide ? [['hide', '藏身处']] : []),
    ...supplies(s, p, guide),
    ...Object.entries(s.mode === 'film' ? fittings[room] : s.mode === 'story' ? features : {}).filter(
      ([k]) => k !== 'exit',
    ),
  ].map(([key, name]) => {
    const [x, y] = project(asPoint(spots[key]))
    const css =
      key === goal ? 'marked' : key === 'hide' ? 'shelter' : key.startsWith('loot') ? 'supply' : 'landmark'
    return { x, y, name, css }
  })
  // Stack margin notes without moving the actual marker off its fixture.
  for (const side of [-1, 1]) {
    const notes = points.filter((o) => (o.x < 214 ? -1 : 1) === side).sort((a, b) => a.y - b.y)
    let prior = -9
    for (const [i, n] of notes.entries()) {
      const y = Math.min(230 - (notes.length - 1 - i) * 31, Math.max(prior + 31, n.y))
      prior = y
      const edge = side < 0 ? l : r
      ink +=
        `<g class="${n.css}"><path class="leader" d="M${n.x} ${n.y}H${edge}L${214 + side * 119} ${y}h${side * 9}"/>` +
        label(214 + side * 170, y, n.name) +
        (n.css === 'marked' ? '' : rect(n.x - 4, n.y - 4, 8, 8, 'point')) +
        '</g>'
    }
  }
  return ink
}

// Keep overlapping numbers readable when the party shares an entrance.
// Only the tag shifts. Its hairline still ends at the actual position.
const shifts = [
  [0, 0],
  [24, 0],
  [-24, 0],
  [0, -24],
  [0, 24],
  [18, -18],
  [-18, -18],
  [18, 18],
  [-18, 18],
]
function partnerTags(s, p, project, goal) {
  const occupied = [project(p)]
  if (goal) occupied.push(project(asPoint(layouts[p.room].spots[goal])))
  const tags = []
  for (const mate of Object.values(s.players)) {
    if (mate.id === p.id || mate.room !== p.room || mate.offline) continue
    const [x, y] = project(mate)
    const offset =
      shifts.find(([u, v]) => {
        if (y + v < 10 || y + v > (p.room === 'hall' ? 191 : 234)) return false
        return occupied.every(([a, b]) => Math.hypot(x + u - a, y + v - b) > 21)
      }) || shifts[0]
    occupied.push([x + offset[0], y + offset[1]])
    const position = 'translate(' + xy([x, y]) + ')'
    const move = 'translate(' + xy(offset) + ')'
    const line = 'M0 0L' + xy(offset)
    tags.push({ mate, position, move, line })
  }
  return tags
}

function markers(s, p, project, goal, signal) {
  let ink = ''
  if (goal) {
    const route = mapRoute(p, goal)
    if (route.length)
      ink += `<polyline class="plan-route" points="${route.map((n) => xy(project(n))).join(' ')}"/>`
    ink += place(project(asPoint(layouts[p.room].spots[goal])), target)
  }
  for (const { mate, position, move, line } of partnerTags(s, p, project, goal)) {
    ink += `<g data-map-player="${esc(mate.id)}" class="partner ${mate.down ? 'rescue' : ''}" transform="${position}"><path d="${line}" stroke="var(--call)" stroke-width="1.5"/><g transform="${move}"><circle r="10"/>${label(0, 0, mate.id)}</g></g>`
  }
  if (signal) {
    ink += place(
      project(signal),
      '<circle r="15"/><path d="M0 -12v-8M0 12v8M-12 0h-8M12 0h8"/>',
      signal.help ? 'call rescue' : 'call rally',
    )
  }
  const turn = (-p.yaw * 180) / Math.PI - (p.room === 'hall' ? 90 : 0)
  return (
    ink +
    place(
      project(p),
      `<g transform="rotate(${turn})"><path d="M0 0 -20 -32Q0 -44 20 -32Z" class="beam"/><path class="self" d="M0 -15L10 10 0 6 -10 10Z"/></g>`,
    )
  )
}

function roster(s, p) {
  const peers = Object.values(s.players).filter((a) => a.id !== p.id)
  if (!peers.length) return ''
  return (
    '<div class="plan-team">' +
    peers
      .map((a) => {
        const [area, room] = locationName(s, a.room).split(' · ')
        const status = a.offline
          ? '离线'
          : (a.down ? '待救援 · ' : '') + esc(area) + (room ? `<i> · ${esc(room)}</i>` : '')
        return `<div class="${a.offline ? 'absent' : a.down ? 'rescue' : ''}"><b>${esc(a.id)}</b><span title="${esc(a.name)}">${esc(a.name)}</span><small>${status}</small></div>`
      })
      .join('') +
    '</div>'
  )
}

function drawMap(s, p, guide, signal) {
  const hall = p.room === 'hall'
  const step = objective(s, p)
  const goal = guide && step.spot
  const project = projection(p.room)
  const rooms =
    p.room === 'refuge'
      ? [
          ['bottle', '橘子汽水'],
          ['flower', '寻找红花'],
          ['petal', '顾平床头'],
          ['remembered', '送药窗'],
        ].map(([id, name], i) => ({
          number: '0' + (i + 1),
          name,
          status: s.flags[id] ? '记起了' : goal === (id === 'remembered' ? 'window' : id) ? '眼前' : '…',
          css: s.flags[id] ? 'cleared' : goal === (id === 'remembered' ? 'window' : id) ? 'marked' : '',
        }))
      : directory(s, p, goal)
  const legend = signal
    ? `<span class="${signal.help ? 'rescue' : 'rally'}">◎ ${esc(signal.caption)}</span>`
    : '<span class="plan-key">自己</span>'
  const chart = hall ? hallPlan(s, p, project, rooms) : roomPlan(s, p, project, goal, guide)
  const index =
    '<div class="plan-index">' +
    rooms
      .map(
        ({ number, name, status, css }) =>
          `<div class="${css}"><b>${number}</b>${name}<small>${status}</small></div>`,
      )
      .join('') +
    '</div>'
  return `<div class="plan-goal ${guide ? '' : 'unguided'}"><h3>${esc(step.label)}</h3>${legend}</div>
    <div class="plan-sheet ${hall ? 'gallery' : 'interior'}"><svg viewBox="0 0 ${hall ? '720 238' : '428 266'}" role="img" aria-label="${esc(locationName(s, p.room))}平面图">${chart}${markers(s, p, project, goal, signal)}</svg>${index}</div>${roster(s, p)}`
}

// Player markers move far more often than objectives, calls or room states.
function revision(s, p, guide, signal) {
  return JSON.stringify([
    guide,
    s.progress,
    s.seen,
    s.flags,
    s.tapes,
    p.picked,
    p.x,
    p.z,
    p.yaw,
    p.hidden,
    p.track,
    signal,
    Object.values(s.players).map((a) => [a.id, a.name, a.room, a.down, a.offline]),
  ])
}

export function floorMap(s, p, guide) {
  const signal = signalRoute(s, p)
  return `<div class="floor-map" data-revision="${esc(revision(s, p, guide, signal))}">${drawMap(s, p, guide, signal)}</div>`
}

export function refreshMap(screen, s, p, guide = true) {
  const panel = screen.querySelector('.floor-map')
  if (!panel || !p) return
  const signal = signalRoute(s, p)
  const key = revision(s, p, guide, signal)
  if (panel.dataset.revision !== key) {
    panel.dataset.revision = key
    panel.innerHTML = drawMap(s, p, guide, signal)
    const location = screen.querySelector('.paperhead small')
    if (location.textContent !== locationName(s, p.room)) location.textContent = locationName(s, p.room)
    const title = screen.querySelector('.paperhead h2')
    if (s.mode === 'film' && title.textContent !== filmChapters[chapter(s)])
      title.textContent = filmChapters[chapter(s)]
    if (s.mode === 'story' && title.textContent !== chapters[chapter(s)])
      title.textContent = chapters[chapter(s)]
    return
  }
  const nodes = panel.querySelectorAll('[data-map-player]')
  if (!nodes.length) return
  const tags = partnerTags(s, p, projection(p.room), guide && objective(s, p).spot)
  for (const [i, { position, move, line }] of tags.entries()) {
    const node = nodes[i]
    if (node.getAttribute('transform') !== position) node.setAttribute('transform', position)
    if (node.lastElementChild.getAttribute('transform') !== move) {
      node.lastElementChild.setAttribute('transform', move)
      node.firstElementChild.setAttribute('d', line)
    }
  }
}
