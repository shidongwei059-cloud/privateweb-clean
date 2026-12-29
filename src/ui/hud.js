import { icon, esc, glyph } from './icons.js'
import { titles, clear, bearing, wrap, dist, layouts, locationName } from '../game/world.js'
import { formatTime, objective } from '../game/story.js'
import { facing } from '../game/actions.js'
import { createSignals } from './signals.js'

const $ = (id) => document.getElementById(id)
const number = (n) => String(n).padStart(2, '0')
function toggle(id, visible) {
  const el = $(id)
  if (el.hidden === visible) el.hidden = !visible
}
function txt(id, text) {
  const el = $(id)
  if (el.textContent !== String(text)) el.textContent = text
}

export function createHUD(touch) {
  const controls =
    '<div id="walk"><i></i></div><div id="action-pad">' +
    glyph('torch', 'light', '手电筒', 'torch-btn') +
    glyph('use', 'grab', '调查', 'use-btn') +
    glyph('fire', 'shot', '发射信号弹', 'fire-btn') +
    '</div>'
  $('hud').innerHTML =
    '<div id="goal"><div><i></i><span id="room"></span><small id="position"></small></div><span id="purpose"></span></div>' +
    '<div id="challenge" hidden>' +
    icon('cassette') +
    '<span id="counter"></span><span id="timer"></span></div>' +
    '<div class="tools" id="play-tools">' +
    glyph('ping', 'pin', '集合 G', 'team-only') +
    glyph('journal', 'book', '调查手册 J') +
    glyph('pause', 'pause', '暂停 Esc') +
    '</div>' +
    '<div id="status"><div id="vitals">' +
    icon('pulse') +
    '<div><div id="life"><i></i></div><div id="energy"><i></i></div></div><b id="hp"></b></div>' +
    '<button data-cmd="heal" aria-label="使用急救包 H" id="heal">' +
    icon('med') +
    '<b id="meds"></b><kbd>H</kbd></button>' +
    '<div id="ammo">' +
    icon('ammo') +
    '<b id="bullets"></b></div></div>' +
    '<div id="teamList"></div><div id="dots"></div><div id="signals"></div><div id="direction" hidden><i>⌃</i><span></span></div>' +
    '<div id="aim"><i></i><b></b></div><div id="threat" hidden></div>' +
    '<div id="context"><button data-cmd="use" type="button" id="interact">' +
    (touch ? icon('grab') : '<kbd>E</kbd>') +
    '<span></span></button></div>' +
    '<div id="tip"></div><div id="subtitles" aria-live="polite"></div><div id="fall" hidden></div>' +
    controls
  const root = $('game')
  const drawSignals = createSignals($('signals'))
  const stick = $('walk')
  const knob = stick.firstElementChild
  const labels = []
  let subTimer = 0,
    tipTimer = 0,
    lastTeam = '',
    lastStep = '',
    lastRoom = ''
  const mode = (key, val) => root.classList.toggle(key, !!val)
  const elem = (s) => $('hud').querySelector(s)
  const health = elem('#life i'),
    energy = elem('#energy i'),
    hint = elem('#interact span'),
    arrow = elem('#direction i'),
    meters = elem('#direction span')
  const compass = $('direction'),
    interactKey = $('interact')
  const use = elem('.use-btn'),
    flash = elem('.torch-btn')
  function caption(text, time = 3100) {
    clearTimeout(subTimer)
    txt('subtitles', text)
    if (text) subTimer = setTimeout(() => txt('subtitles', ''), time)
  }
  function tip(text, time = 4700) {
    clearTimeout(tipTimer)
    txt('tip', text)
    tipTimer = setTimeout(() => txt('tip', ''), time)
  }
  let excerpt
  function init(s, p, swapStick, sample = null) {
    excerpt = sample
    mode('cooperative', s.team)
    mode('timed', s.mode === 'challenge')
    toggle('challenge', s.mode === 'challenge')
    lastTeam = lastRoom = lastStep = ''
    caption('')
    tip('')
    if (s.time < 1.1)
      tip(
        touch
          ? (swapStick ? '右侧移动，左侧环顾' : '左侧移动，右侧环顾') + ' · 点手掌调查'
          : 'WASD 移动　鼠标环顾　E 调查　J 地图　Esc 暂停',
        6200,
      )
  }
  function feedback(name) {
    const el =
      name === 'hit'
        ? $('impact')
        : name === 'shot'
          ? $('pistol')
          : name === 'attack'
            ? $('aim')
            : $('transition')
    const property =
      name === 'hit' ? 'bleed' : name === 'shot' ? 'recoil' : name === 'attack' ? 'marked' : 'cross'
    el.classList.remove(property)
    void el.offsetWidth
    el.classList.add(property)
  }
  function draw(s, p, available, target, project, prefs) {
    const f = s.flags,
      goal = objective(s, p)
    // The sampler lets the player continue freely after each encounter.
    // Return to the real investigation objective after the opening prompt.
    if (
      excerpt &&
      (p.room !== excerpt.state.players[1].room ||
        s.time - excerpt.state.time > 10 ||
        (p.room === 'home' && s.notes.includes('home')))
    )
      excerpt = null
    const task = excerpt?.hint || goal.label
    const guide = prefs.guide && (!excerpt || p.room === 'home')
    const seen = lastRoom === p.room
    if (!seen) {
      lastRoom = p.room
      txt('room', locationName(s, p.room))
    }
    if (lastStep !== task) {
      lastStep = task
      txt('purpose', task)
    }
    if (s.mode === 'challenge') {
      txt('timer', formatTime(Math.ceil(s.remaining)))
      txt('counter', s.tapes + ' / 5')
      $('timer').classList.toggle('short', s.remaining < 45)
    }
    toggle('fall', !!p.down)
    if (p.down)
      txt('fall', s.team ? '你已倒下 · ' + (touch ? '点定位图标求救' : '按 G 向队友求救') : '你已倒下')
    mode('down', p.down)
    mode('hiding', p.hidden)
    mode('lights-out', !p.torch)
    mode('injured', p.hp < 35)
    mode('armed', f.gun)
    mode('unarmed', !f.gun)
    const loading = p.nextShot > s.time && f.gun
    mode('reload', loading)
    txt('hp', p.hp)
    txt('meds', p.meds)
    txt('bullets', number(p.ammo))
    health.style.transform = 'scaleX(' + p.hp / 100 + ')'
    energy.style.transform = 'scaleX(' + p.stamina / 100 + ')'
    $('heal').classList.toggle('urgent', p.hp <= 60 && p.meds > 0)
    flash.setAttribute('aria-pressed', String(p.torch))
    if (s.team) {
      drawSignals(s, p, project)
      const states = Object.values(s.players)
        .filter((a) => a.id !== p.id)
        .map(
          (a) =>
            '<li class="' +
            (a.down ? 'hurt' : '') +
            '"><i></i><b>' +
            esc(a.name) +
            '</b><span>' +
            (a.offline ? '离线' : a.down ? '倒下' : locationName(s, a.room)) +
            '</span></li>',
        )
        .join('')
      if (lastTeam !== states) {
        lastTeam = states
        $('teamList').innerHTML = states
      }
    } else if ($('teamList').children.length) $('teamList').replaceChildren()
    let n = 0,
      goalInView = false
    if (!p.hidden && !p.down)
      for (const opt of available) {
        const distance = dist(p, opt)
        if (opt !== target && !opt.goal && (!prefs.labels || distance > 3.5 || !clear(p.room, p, opt))) continue
        if (!guide && opt.goal && distance > 2.2 && opt !== target) continue
        if (opt !== target && !prefs.labels && !(opt.goal && guide)) continue
        const location = project(opt)
        if (
          !location.visible ||
          location.x < 0.026 ||
          location.x > 0.975 ||
          location.y > 0.93 ||
          location.y < 0.075
        )
          continue
        if (!guide && !clear(p.room, p, opt)) continue
        if (opt.goal) goalInView = true
        if (!labels[n]) {
          const node = document.createElement('i')
          $('dots').append(node)
          labels[n] = node
        }
        const node = labels[n++]
        node.hidden = false
        node.className =
          (opt.goal && guide ? 'target ' : '') + (target === opt ? 'ready ' : '') + (opt.locked ? 'closed' : '')
        node.style.left = location.x * 100 + '%'
        node.style.top = location.y * 100 + '%'
      }
    for (; n < labels.length; n++) labels[n].hidden = true
    toggle('direction', false)
    if (guide && !goalInView && !p.down && !p.hidden && !target) {
      const a = available.find((o) => o.key === goal.spot)
      if (a) {
        const bearingTo = wrap(bearing(p, a) - p.yaw)
        const side = Math.sin(-bearingTo)
        const up = Math.cos(bearingTo)
        const dir = side < 0 ? -1 : 1
        compass.style.left = 50 + dir * (Math.abs(side) * 15 + 16) + '%'
        compass.style.top = (0.49 - up * 0.18) * 100 + '%'
        arrow.style.transform = 'rotate(' + -bearingTo + 'rad)'
        meters.textContent = Math.max(1, Math.round(dist(a, p))) + ' m'
        toggle('direction', true)
      }
    }
    const canUse = !!target || p.hidden
    use.classList.toggle('available', canUse)
    interactKey.hidden = !canUse
    if (canUse) hint.textContent = p.hidden ? '离开藏身处' : target.label
    const foe = s.enemies
      .filter((e) => e.room === p.room && !e.dead && e.born <= s.time && dist(p, e) < 8.5)
      .sort((a, b) => dist(a, p) - dist(b, p))[0]
    const warn = !!(foe && !p.hidden && !p.down && clear(p.room, p, foe))
    mode('striking', warn && dist(p, foe) < 1.85 && (foe.strike || s.time - p.lastHit < 0.48))
    mode('danger', warn)
    toggle('threat', warn)
    if (warn) {
      txt(
        'threat',
        foe.type === 'bride'
          ? foe.light > 0.11
            ? '保持照射'
            : '用手电持续照住红衣'
          : foe.searching
            ? '它在找你 · 保持安静'
            : f.gun && p.ammo
              ? touch
                ? '对准后按准星发射'
                : '对准后按左键发射'
              : '快跑 · 寻找藏身处',
      )
      $('aim').classList.toggle('on-target', facing(p, foe, 0.139))
    } else $('aim').classList.remove('on-target')
    return warn ? clampDanger(dist(p, foe)) : 0
  }
  function clampDanger(d) {
    return Math.max(0.2, 1 - d / 9)
  }
  return { init, draw, stick, knob, caption, tip, feedback }
}
