import { icon, esc, glyph } from './icons.js'
import { clear, bearing, wrap, dist, locationName } from '../game/world.js'
import { formatTime, objective } from '../game/story.js'
import { inSights, cooling, pryDuration, weaponName } from '../game/equipment.js'
import { tossInterval } from '../game/distraction.js'
import { groundGuide, nearestThreat, readDanger, readiness } from './situational.js'
import './situational.css'
import { createSignals } from './signals.js'
import { climbDuration } from '../game/memory.js'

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
  const washer =
    '<button type="button" class="toss-btn' +
    (touch ? ' icon-btn' : '') +
    '" title="掷出垫圈，引开敌人" aria-label="掷出垫圈" data-cmd="toss">' +
    icon('washer') +
    '<span id="toss-time"></span>' +
    (touch ? '' : '<kbd>C</kbd>') +
    '</button>'
  const controls =
    '<div id="walk"><i></i></div><div id="action-pad">' +
    glyph('torch', 'light', '手电筒', 'torch-btn') +
    glyph('use', 'grab', '调查', 'use-btn') +
    glyph('fire', 'shot', '发射信号弹', 'fire-btn') +
    (touch ? washer : '') +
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
    '<button type="button" id="ammo" data-cmd="swap"><span id="held"></span>' +
    '<b id="bullets"></b>' +
    (touch ? icon('swap') : '<kbd>Q</kbd>') +
    '</button>' +
    (touch ? '' : washer) +
    '</div>' +
    '<div id="teamList"></div><div id="dots"></div><div id="signals"></div><div id="direction" hidden><i>⌃</i><span></span></div>' +
    '<div id="aim"><i></i><b></b><span id="recover"></span></div><div id="impact-side" hidden></div><div id="threat" hidden><span id="warning"></span><i></i></div>' +
    '<div id="focus-stack"><div id="context"><button data-cmd="use" type="button" id="interact">' +
    (touch ? icon('grab') : '<kbd>E</kbd>') +
    '<span></span></button><div id="prying" hidden><span></span><i></i></div></div>' +
    '<div id="subtitles"><div id="voice-line" aria-live="polite"></div>' +
    '<div id="ambient-line" aria-live="polite"></div></div></div>' +
    '<div id="tip"></div><div id="fall" hidden></div>' +
    '<div id="remember-year">一九九七年 七月十五日<small>泵房西侧　/　八岁的我</small></div><div id="crossing"></div>' +
    controls
  const root = $('game')
  const drawSignals = createSignals($('signals'))
  const stick = $('walk')
  const knob = stick.firstElementChild
  const labels = []
  let tipTimer = 0,
    lastTeam = '',
    lastStep = '',
    lastRoom = '',
    lastWeapon = ''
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
    flash = elem('.torch-btn'),
    fire = elem('.fire-btn'),
    throwButton = elem('.toss-btn'),
    heading = $('impact-side'),
    warning = $('threat'),
    route = groundGuide(),
    recover = $('recover'),
    cycle = $('ammo'),
    pry = $('prying')
  // Keep a warning audible in text without cutting a spoken sentence short.
  function line(id) {
    let timeout
    return (text, duration = 3100) => {
      clearTimeout(timeout)
      txt(id, text)
      if (text) timeout = setTimeout(() => txt(id, ''), duration)
    }
  }
  const caption = line('ambient-line')
  const dialogue = line('voice-line')
  function clearCaptions() {
    dialogue('')
    caption('')
  }
  function tip(text, time = 4700) {
    clearTimeout(tipTimer)
    txt('tip', text)
    tipTimer = setTimeout(() => txt('tip', ''), time)
  }
  let excerpt, hitFrom
  function init(s, p, swapStick, sample = null) {
    excerpt = sample?.story ? null : sample
    mode('cooperative', s.team)
    mode('timed', s.mode === 'challenge')
    toggle('challenge', s.mode === 'challenge')
    lastTeam = lastRoom = lastStep = lastWeapon = ''
    interactKey.hidden = true
    warning.hidden = true
    hint.textContent = ''
    for (const node of labels) node.hidden = true
    hitFrom = null
    clearCaptions()
    tip('')
    if (s.time < 1.1)
      tip(
        touch
          ? swapStick
            ? '右移左看 · 右下换武器'
            : '左移右看 · 左下换武器'
          : 'WASD 移动　E 调查　Q 切换　空格 攻击　C 投掷　J 手册',
        7000,
      )
  }
  function feedback(name, source) {
    if (name === 'hit' && Number.isFinite(source?.x) && Number.isFinite(source?.z)) hitFrom = source
    const el = name === 'hit' ? $('impact') : name === 'attack' ? $('aim') : $('transition')
    const property = name === 'hit' ? 'bleed' : name === 'attack' ? 'marked' : 'cross'
    el.classList.remove(property)
    void el.offsetWidth
    el.classList.add(property)
  }
  function draw(s, p, available, target, project, prefs) {
    const goal = objective(s, p)
    const child = p.room === 'refuge'
    const climbing = p.climbing !== undefined
    mode('child', child)
    mode('climbing', climbing)
    toggle('remember-year', child && !climbing && s.time - p.entered < 4.4)
    $('crossing').style.opacity = climbing
      ? Math.min(1, Math.max(0, 1 - (climbDuration - 0.1 - (s.time - p.climbing)) / 0.6))
      : 0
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
    const prying = !!p.pryTarget
    const bar = p.weapon === 'bar'
    mode('armed', !child)
    mode('bar', bar || prying)
    mode('pry', prying)
    const loading = cooling(s, p)
    mode('reload', loading)
    if (loading) recover.style.setProperty('--ready', (360 * readiness(s, p)).toFixed(1) + 'deg')
    const tossCooldown = tossInterval(s)
    const delay = Math.max(0, p.toss ? p.toss.at + tossCooldown - s.time : 0)
    txt('toss-time', delay ? Math.ceil(delay) : '')
    throwButton.classList.toggle('waiting', delay > 0)
    if (delay) throwButton.style.setProperty('--ready', (360 * (1 - delay / tossCooldown)).toFixed(1) + 'deg')
    const hurt = hitFrom?.room === p.room && s.time - p.lastHit < 1.2 && !p.down
    toggle('impact-side', hurt)
    if (hurt) {
      const relative = wrap(bearing(p, hitFrom) - p.yaw)
      heading.style.transform = 'translate(-50%,-50%) rotate(' + -relative + 'rad)'
      heading.style.opacity = prefs.motion ? Math.max(0, Math.min(1, (1.2 - s.time + p.lastHit) * 1.6)) : 0.83
    }
    mode('dry', !bar && !p.ammo)
    if (lastWeapon !== p.weapon) {
      lastWeapon = p.weapon
      $('held').innerHTML = icon(lastWeapon)
      const label = '切换至' + weaponName[bar ? 'gun' : 'bar'] + (touch ? '' : ' Q')
      cycle.title = label
      cycle.setAttribute('aria-label', label)
      fire.title = bar ? '挥动撬棍' : '发射信号弹'
      fire.setAttribute('aria-label', fire.title)
      fire.innerHTML = icon(bar ? 'bar' : 'shot')
    }
    toggle('prying', prying)
    if (prying) {
      pry.firstElementChild.textContent =
        p.pryTarget === 'panel'
          ? '撬开检修板'
          : p.pryTarget === 'counter'
            ? '撬开售票窗下的铁盒'
            : '撬开床尾铁盒'
      pry.lastElementChild.style.transform =
        'scaleX(' + Math.min(1, Math.max(0, (s.time - p.lastPry) / pryDuration)) + ')'
    }
    txt('hp', p.hp)
    txt('meds', p.meds)
    txt('bullets', bar ? '撬棍' : number(p.ammo))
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
    const goalSpot = guide && !p.down && !p.hidden && available.find((o) => o.key === goal.spot)
    const turn = goalSpot && route(p, goalSpot)
    let n = 0,
      goalInView = false
    if (!p.hidden && !p.down)
      for (const opt of available) {
        const distance = dist(p, opt)
        if (turn && opt === goalSpot && opt !== target) continue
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
        if (opt === goalSpot) goalInView = true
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
    if (goalSpot && !goalInView && !target) {
      const a = turn || goalSpot
      const bearingTo = wrap(bearing(p, a) - p.yaw)
      const side = Math.sin(-bearingTo)
      const up = Math.cos(bearingTo)
      const dir = side < 0 ? -1 : 1
      compass.style.left = 50 + (turn ? side * 25 : dir * (Math.abs(side) * 15 + 16)) + '%'
      compass.style.top = (turn && up > 0 ? 0.68 : 0.49 - up * 0.18) * 100 + '%'
      compass.classList.toggle('corner', !!turn)
      arrow.style.transform = 'rotate(' + -bearingTo + 'rad)'
      meters.textContent = Math.max(1, Math.round(turn?.length || dist(a, p))) + ' m'
      toggle('direction', true)
    }
    const canUse = !prying && (!!target || p.hidden)
    use.classList.toggle('available', canUse)
    interactKey.hidden = !canUse
    interactKey.classList.toggle(
      'coat-note',
      canUse && p.room === 'laundry' && target?.key === 'omen' && s.notes.includes('laundry-omen'),
    )
    if (canUse) hint.textContent = p.hidden ? '离开藏身处' : target.label
    const foe = nearestThreat(s, p)
    const warn = !!foe
    mode('striking', warn && dist(p, foe) < 1.85 && (foe.strike || s.time - p.lastHit < 0.48))
    mode('danger', warn)
    toggle('threat', warn)
    if (warn) {
      const frozen = foe.type === 'usher' && foe.frozen > 0
      warning.classList.toggle('burning', (frozen && foe.frozen >= 0.62) || foe.temper > s.time)
      warning.classList.toggle('freezing', frozen)
      if (frozen) warning.lastElementChild.style.transform = 'scaleX(' + foe.frozen + ')'
      txt('warning', readDanger(s, p, foe, touch))
    }
    $('aim').classList.toggle(
      'on-target',
      !p.hidden &&
        !p.down &&
        !prying &&
        s.enemies.some(
          (e) =>
            e.room === p.room &&
            !e.dead &&
            e.born <= s.time &&
            (!bar || e.type === 'drowned') &&
            inSights(p, e),
        ),
    )
    return warn ? clampDanger(dist(p, foe)) : 0
  }
  function clampDanger(d) {
    return Math.max(0.2, 1 - d / 9)
  }
  return { init, draw, stick, knob, caption, dialogue, clearCaptions, tip, feedback }
}
