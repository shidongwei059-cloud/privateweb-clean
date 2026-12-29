import './puzzle.css'
import surfaces from '../maps/surfaces.webp'
import wall from '../maps/wall.webp'
import fabric from '../maps/fabric.webp'
import relics from '../maps/relics.webp'
import { locationName, clamp } from '../game/world.js'
import { answer, note, circuit, minSwitchMoves, candles, machineButtons, hints, two } from '../game/story.js'

const repeat = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('')
const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`
const closeIcon = icon('M5 5l14 14M19 5L5 19')
const hintIcon = icon('M8 15c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 18h6m-5 3h4M12 15v-4l-2-2m2 2 2-2')
const resetIcon = icon('M4 4v6h6M4 10a8 8 0 1 1 1 7')
const undoIcon = icon('M2 12l6-7h14v14H8ZM11 9l6 6m0-6-6 6')
const arrow = icon('M4 12h16m-7-7 7 7-7 7')
const screw = '<i class="mk-screw" aria-hidden="true"></i>'
const bolts = `<div class="mk-bolts">${screw.repeat(4)}</div>`
const plate = (text) => `<div class="mk-plate">${screw}${text}${screw}</div>`

const settings = {
  home: ['校准挂钟', '转动分针或按键调节分钟。', '挂钟响了。', '校准'],
  office: ['恢复供电', '拨动开关，让五路指示灯全部亮起。', '电流接通了。'],
  ward: ['打开药柜', '输入四位密码，按下绿色开锁键。', '药柜开了。'],
  wedding: ['点亮喜烛', '按谜面顺序，依次点亮三支喜烛。', '火光映出了一角工牌。'],
  archive: ['调谐收音机', '拖动刻度条，按键微调后录音。', '听到了，楼下有人。', '录音'],
  laundry: ['启动烘干机', '从左到右，按布条上的箭头操作。', '滚筒转动了。'],
}

// These are the same scraps the player has picked up. Keep the order of the
// names and the verses exactly as they were on the original evidence.
function evidence(state, room) {
  const { title, body, sub } = note(state, room)
  const heading = (stamp) => `<div class="mk-document-title">${title}<small>${stamp}</small></div>`
  switch (room) {
    case 'home':
      return `<i class="mk-snapshot" aria-hidden="true"></i><div class="mk-paper">
        ${heading('合影背面')}<p>${body[0].replace(/\d+ 分钟/, '<mark>$&</mark>')}</p>
        <p>${body[1].split('。')[0].replace('，记得', '，<br>记得')}。</p><i class="mk-stamp">林晚</i>
      </div>`
    case 'office':
      return `<div class="mk-paper">${heading('七月十五日')}
        <p>${body[1]}</p><i class="mk-stamp">后勤科</i>
      </div>`
    case 'ward':
      return `<div class="mk-paper">${heading('南纺卫生所')}<p>${body[0]}</p>
        <table><tbody>${state.case.patients.map(({ bed, time, name }) => `<tr><td>${time}</td><td>${name}</td><td>${bed} 号床</td></tr>`).join('')}</tbody></table>
      </div>`
    case 'wedding':
      return `<div class="mk-paper"><i class="mk-double">囍</i>${heading('七月十五日')}
        ${body
          .slice(1, 4)
          .map((s) => `<p>${s}</p>`)
          .join('')}
      </div>`
    case 'archive':
      return `<div class="mk-paper">${heading(sub)}<p>${body[0].replace('。', '。<br>')}</p>
        <strong>${body[1]}</strong><i class="mk-stamp">机要</i>
      </div>`
    case 'laundry':
      return `<div class="mk-paper">${heading('被服组')}<p>${body[0]}</p>
        <strong>${state.case.rotation.map((i) => (i ? '→' : '←')).join(' ')}</strong>
      </div>`
  }
}

// The axis is at the centre of a 300-unit face. Draw the movement separately
// from the glass so the hands can rotate behind the reflections.
function clock() {
  const numbers = repeat(12, (i) => {
    const a = (Math.PI * i) / 6
    return `<text x="${150 + 111 * Math.sin(a)}" y="${161 - 111 * Math.cos(a)}">${i || 12}</text>`
  })
  return `<div class="mk-clock">
    <div class="mk-pediment"><i></i></div>
    <div class="mk-case">
      <div class="mk-glass"><div class="mk-pendulum"><i></i></div></div>
      <div class="mk-face" data-role="clock" aria-label="拖动分针" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="59">
        <svg aria-hidden="true" viewBox="0 0 300 300">
          <circle cx="150" cy="150" r="141" stroke-width="1.6"/>
          <circle cx="150" cy="150" r="128" stroke-width=".8"/>
          ${repeat(60, (i) => `<path transform="rotate(${6 * i} 150 150)" d="M150 9v${i % 5 ? 6 : 13}" stroke-width="${i % 5 ? 1.6 : 4}"/>`)}
          <g class="mk-hours">${numbers}</g>
          <g opacity=".58">
            <circle cx="150" cy="150" r="88"/><circle cx="150" cy="150" r="85" stroke-width=".5"/>
            <path d="M141 88q0-9 9-9t9 9zm-6 0h30m-35 4h40m-19-17v-5m12 13 4-2m-31 2-4-2m9-3-3-4m22 4 3-4"/>
            ${[106, 194].map((x) => `<circle cx="${x}" cy="181" r="6.5"/><circle cx="${x}" cy="181" r="4" fill="currentColor"/>`).join('')}
          </g>
          <text x="150" y="109" class="mk-trademark">朝 阳</text>
          <path class="mk-hour mk-hand" fill-rule="evenodd" d="M146 164l1-44-7-22 10-33 10 33-7 22 1 44ZM146 98l4 13 4-13-4-18Z"/>
          <path class="mk-minute mk-hand" fill-rule="evenodd" d="M148 168v-59l-5-39 7-57 7 57-5 39v59ZM147 68l3 23 3-23-3-29Z"/>
        </svg>
        <i class="mk-pivot"></i>
      </div>
    </div>
    <div class="mk-plinth"></div>
  </div>`
}

function timeControls() {
  const adjust = (n) =>
    `<button data-role="minute" data-value="${n}" aria-label="${n < 0 ? '减' : '加'}${Math.abs(n)}分钟">${n < 0 ? '−' : '＋'}${Math.abs(n)}</button>`
  return `<div class="mk-settime">${adjust(-5)}${adjust(-1)}<output data-role="time">11:47</output>${adjust(1)}${adjust(5)}</div>`
}

function gauge(unit) {
  return `<div class="mk-gauge">
    <svg viewBox="0 0 120 70" aria-hidden="true">
      <path d="M10 29 A64 64 0 0 1 110 29" stroke-width=".8"/>
      ${repeat(21, (i) => `<path d="M60 11v${i % 5 ? 4 : 9}" stroke-width="${i % 5 ? 1 : 2}" transform="rotate(${(i - 10) * 5.1} 60 70)"/>`)}
      <text x="60" y="49">${unit}</text><path class="mk-needle" d="M60 70V7"/>
      <circle cx="60" cy="71" r="8" fill="currentColor"/>
    </svg>
  </div>`
}

function breakers() {
  return `<div class="mk-box mk-breakers">${bolts}
    <div class="mk-instruments">${gauge('A')}${plate('配 电 箱')}${gauge('V')}</div>
    <div class="mk-bus">
      ${repeat(
        5,
        (i) => `<button data-role="switch" data-value="${i}" aria-label="${i + 1}号开关">
        <i class="mk-lamp"></i>
        <span class="mk-rim"><i class="mk-rocker"></i></span>
        <b>${two(i + 1)}</b><i class="mk-terminal"></i>
      </button>`,
      )}
    </div>
  </div>`
}

const segments = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abfgcd']
function displaySlot() {
  const bars = ['M6 2h15', 'M23 4v16', 'M23 24v16', 'M6 42h15', 'M4 24v16', 'M4 4v16', 'M6 22h15']
  return `<svg aria-hidden="true" viewBox="0 0 27 44">${bars.map((d) => `<path d="${d}"/>`).join('')}</svg>`
}
function keypad() {
  return `<div class="mk-box mk-pad">${bolts}
    <div class="mk-emblem"><i></i>南纺卫生所</div>
    <div class="mk-digits" role="status">${repeat(4, displaySlot)}</div>
    <div class="mk-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'erase', 0, 'check']
      .map((key) => {
        const digit = typeof key === 'number',
          label = digit ? key : key === 'erase' ? '退格' : '开锁'
        return `<button data-role="${digit ? 'digit' : key}" data-value="${key}" aria-label="${label}"><span>${key === 'erase' ? undoIcon : label}</span></button>`
      })
      .join('')}</div>
  </div>`
}

const reliefs = [
  'M13 29C3 29 3 16 13 16Q18 3 31 10T39 18C51 18 52 29 42 29H26M14 24H33M18 34L14 41M27 31L21 43M36 34L31 43',
  'M31 6A20 20 0 1 0 46 33A19 19 0 0 1 31 6ZM41 9Q42 16 47 16Q42 17 41 23Q39 17 34 16Q40 16 41 9Z',
  'M20 9H33V13H20ZM20 36H33V40H20ZM26 9V3M26 40V48M22 41V46M30 41V46M20 13C5 13 5 36 20 36M33 13C48 13 48 36 33 36M22 13C14 13 14 36 22 36M31 13C39 13 39 36 31 36M26 13V36',
]
function altar() {
  return `<div class="mk-altar">
    <div class="mk-silk"></div>
    ${candles
      .map(
        (c, i) => `<button data-role="candle" aria-label="点亮${c}烛" data-value="${i}">
      <span class="mk-wax">
        <i class="mk-wick"></i><i class="mk-fire"></i>
        <i class="mk-drip"></i><i class="mk-drip"></i><i class="mk-drip"></i>
        <i class="mk-crest"><svg viewBox="0 0 52 52" aria-hidden="true"><path d="${reliefs[i]}"/></svg></i>
      </span>
      <span class="mk-holder"><i></i></span>
      <span class="mk-nameplate">${c}</span>
    </button>`,
      )
      .join('')}
  </div>`
}

const low = 800,
  high = 1080
function radio() {
  return `<div class="mk-radio">
    <div class="mk-handle"></div>
    <div class="mk-receiver">${bolts}
      <div class="mk-tuner">
        <div class="mk-frequency"><span>FM</span><output data-role="frequency"></output><small>MHz</small>
          <div class="mk-signal">${repeat(12, () => '<i></i>')}</div>
        </div>
        <div class="mk-scale">
          ${repeat(71, (i) => `<i style="left:${(i / 70) * 100}%">${i % 10 ? '' : `<b>${80 + i * 0.4}</b>`}</i>`)}
          <span class="mk-pointer"></span>
        </div>
        <input type="range" min="${low}" max="${high}" step="1" value="900" aria-label="调谐频率" data-role="tune">
      </div>
      <div class="mk-deck">
        <div class="mk-speaker"></div>
        <div class="mk-tuning">
          <div class="mk-knob" data-role="knob" aria-hidden="true"></div>
          <div class="mk-vernier">
            <button data-role="fine" data-value="-1" aria-label="降低 0.1 兆赫"></button>
            <button data-role="fine" data-value="1" aria-label="升高 0.1 兆赫"></button>
          </div>
        </div>
        <div class="mk-speaker"></div>
      </div>
    </div>
  </div>`
}

function dryer() {
  return `<div class="mk-box mk-dryer">${bolts}
    ${plate('烘 干 机 控 制 箱')}
    <div class="mk-sequence" role="status">${repeat(5, () => '<i></i>')}</div>
    <div class="mk-drive">${machineButtons
      .map(
        (d, i) => `
      <button data-role="turn" data-value="${i}" aria-label="${d}转">
        <i class="mk-lamp"></i><i class="mk-actuator"><b>${arrow}</b></i><span>${d} 转</span>
      </button>`,
      )
      .join('')}</div>
  </div>`
}

const devices = { home: clock, office: breakers, ward: keypad, wedding: altar, archive: radio, laundry: dryer }

export function mountPuzzle(container, state, room, { close, submit, cue }) {
  const root = document.createElement('div')
  const [title, help, success, confirm] = settings[room]
  const steps = hints(state, room)
  if (room === 'office') steps.push('') // Recompute this last hint after every switch.
  const solution = answer(state, room)
  root.className = 'mechanism'
  const reduced = container.closest('.reduced') || matchMedia('(prefers-reduced-motion:reduce)').matches
  root.classList.toggle('mk-reduced', Boolean(reduced))
  root.classList.toggle('mk-no-flash', Boolean(container.closest('.no-flash')))
  root.dataset.room = room
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', title)
  // Reuse the room textures from the JS bundle. In the standalone build
  // each image is a long data URL, so only parse the ones this object uses.
  const maps = { surfaces }
  if (room !== 'wedding') maps.wall = wall
  if (room === 'laundry') maps.fabric = fabric
  if (room === 'home' || room === 'wedding') maps.relics = relics
  for (const [name, url] of Object.entries(maps)) {
    root.style.setProperty('--mk-' + name, `url("${url}")`)
  }
  root.innerHTML = `
    <button data-role="close" aria-label="关闭机关">${closeIcon}</button>
    <div class="mk-stage">
      <div class="mk-art">${devices[room]()}</div>
      <div class="mk-detail">
        <div class="mk-location">${locationName(state, room)}</div>
        <h2>${title}</h2>
        <div class="mk-evidence">${evidence(state, room)}</div>
        <div class="mk-message" role="status"></div>
        ${room === 'home' ? timeControls() : ''}
        <div class="mk-actions">
          ${confirm ? `<button data-role="check">${confirm}${arrow}</button>` : `<button data-role="reset">${resetIcon}${room === 'ward' ? '清空' : '重置'}</button>`}
          <button data-role="hint" aria-label="提示">${hintIcon}<span>提示</span><span class="mk-pips">${repeat(steps.length, () => '<i></i>')}</span></button>
        </div>
      </div>
    </div>`
  container.append(root)
  const find = (selector) => root.querySelector(selector)
  const all = (selector) => root.querySelectorAll(selector)
  const on = new AbortController()
  const listen = (target, kind, fn) => target.addEventListener(kind, fn, { signal: on.signal })
  const msg = find('.mk-message')
  let hint = 0,
    done = false,
    pending,
    retry = false
  let minutes = 47,
    board = state.case.board,
    entry = '',
    dial = 900
  const hintText = () => {
    if (room === 'office' && hint === steps.length) {
      return (
        '依次拨动　' +
        minSwitchMoves(board)
          .map((i) => i + 1)
          .join(' → ')
      )
    }
    return hint ? steps[hint - 1] : help
  }
  function message(text = hintText(), kind = hint ? 'help' : '') {
    if (root.dataset.feedback !== kind) root.dataset.feedback = kind
    if (msg.textContent !== text) msg.textContent = text
  }
  function hintNext() {
    hint = (hint + 1) % (steps.length + 1)
    all('.mk-pips i').forEach((el, i) => el.classList.toggle('mk-on', i < hint))
    find('[data-role=hint] span').textContent = hint === steps.length ? '收起' : hint ? '再提示' : '提示'
    message()
    cue('button')
  }
  function test(value, wrong) {
    if (value !== solution) {
      retry = true
      message(wrong, 'wrong')
      cue('wrong')
      if (room === 'wedding') find('.mk-altar').dataset.spent = 'true'
      if (!reduced)
        find('.mk-art').animate(
          [0, -4, 4, -2, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
          { duration: 200 },
        )
      return
    }
    done = true
    message(success, 'success')
    cue(room === 'archive' ? 'radio' : 'switch', 0, 0.72)
    pending = setTimeout(() => submit(value), 360)
  }

  // Keep an unwrapped minute angle so crossing twelve never spins the hands
  // the long way round. Only the minute train can be set on this movement.
  const minute = () => ((minutes % 60) + 60) % 60
  function rotate(n) {
    minutes += n
    find('.mk-minute').style.transform = `rotate(${minutes * 6}deg)`
    find('.mk-hour').style.transform = `rotate(${330 + minute() * 0.5}deg)`
    find('.mk-face').setAttribute('aria-valuenow', minute())
    find('[data-role=time]').textContent = '11:' + two(minute())
  }
  function switchLights() {
    all('[data-role=switch]').forEach((el, i) => el.setAttribute('aria-pressed', board[i] === '1'))
    const count = board.split('1').length - 1
    find('.mk-breakers').style.setProperty('--mk-level', count)
  }
  function enterDigits() {
    all('.mk-digits svg').forEach((el, i) => {
      const on = segments[entry[i]] || 'g'
      el.querySelectorAll('path').forEach((bar, k) => bar.classList.toggle('mk-on', on.includes('abcdefg'[k])))
    })
    find('.mk-digits').setAttribute('aria-label', '密码　' + (entry.split('').join(' ') || '空'))
  }
  function lightCandles() {
    find('.mk-altar').dataset.spent = 'false'
    all('[data-role=candle]').forEach((el, i) => {
      const index = entry.indexOf(String(i))
      el.setAttribute('aria-pressed', index >= 0)
      el.querySelector('.mk-nameplate').textContent = (index < 0 ? '' : index + 1 + ' · ') + candles[i]
    })
  }
  function tune(n) {
    dial = clamp(n, low, high)
    const freq = (dial / 10).toFixed(1)
    const input = find('[data-role=tune]')
    input.value = dial
    input.setAttribute('aria-valuetext', freq + ' 兆赫')
    find('[data-role=frequency]').textContent = freq
    find('.mk-pointer').style.left = (100 * (dial - low)) / (high - low) + '%'
    find('.mk-knob').style.transform = `rotate(${(dial - 900) * 5}deg)`
    const strength = Math.ceil(11 / (1 + Math.abs(state.case.dial - dial) * 0.21)) + 1
    all('.mk-signal i').forEach((el, i) => el.classList.toggle('mk-on', i < strength))
  }
  function dryerRolls() {
    all('.mk-sequence i').forEach((el, i) => (el.textContent = ['←', '→'][entry[i]] || '–'))
    all('[data-role=turn]').forEach((el, i) => el.setAttribute('data-active', entry.endsWith(String(i))))
    find('.mk-sequence').setAttribute(
      'aria-label',
      '转向　' + ([...entry].map((i) => machineButtons[i]).join(' ') || '空'),
    )
  }
  const draw = {
    home: () => rotate(0),
    office: switchLights,
    ward: enterDigits,
    wedding: lightCandles,
    archive: () => tune(dial),
    laundry: dryerRolls,
  }[room]
  function action(type, value) {
    if (type === 'close') return close()
    if (done) return
    if (type === 'hint') return hintNext()
    if (type === 'reset') {
      board = state.case.board
      entry = ''
      retry = false
      cue('button')
      draw()
      message()
      return
    }
    if (type === 'check') {
      if (room === 'home') test('11' + two(minute()), '锁没松开，再核对一下时间。')
      if (room === 'archive') test(String(dial), '只有杂音，频率还不对。')
      if (room === 'ward')
        test(entry, entry.length < 4 ? '密码还差 ' + (4 - entry.length) + ' 位。' : '密码有误，请重新输入。')
      return
    }
    if (retry && type !== 'erase' && entry.length === solution.length) entry = ''
    retry = false
    const i = Number(value)
    switch (type) {
      case 'minute':
        rotate(i)
        cue('tick', Math.sign(i) * 0.16)
        break
      case 'switch':
        board = circuit(board, i)
        switchLights()
        cue('switch', (i - 2) * 0.17)
        if (board === solution) return test(board)
        break
      case 'erase':
      case 'digit':
        if (type === 'erase') entry = entry.slice(0, -1)
        else if (entry.length < 4) entry += value
        else return message('请按绿色开锁键，或按退格键修改。', 'help')
        enterDigits()
        cue('button')
        break
      case 'candle':
        if (entry.includes(value)) return message('这支喜烛已经点亮。', 'help')
        entry += value
        lightCandles()
        cue('candle', (i - 1) * 0.4)
        if (entry.length === 3) return test(entry, '顺序不对，选一支喜烛重新点。')
        break
      case 'turn':
        entry += value
        dryerRolls()
        cue('switch', i ? 0.25 : -0.25, 0.74)
        if (entry.length === 5) return test(entry, '滚筒卡住了，请重新输入转向。')
        break
      case 'fine':
        tune(dial + i)
        cue('tick', 0, 0.67)
        break
    }
    message()
  }
  listen(root, 'click', (e) => {
    const button = e.target.closest('button')
    if (button) {
      if (e.detail > 0) root.focus({ preventScroll: true })
      action(button.dataset.role, button.dataset.value)
    }
  })
  let lastTick = -Infinity
  function feedback() {
    if (performance.now() - lastTick > 75) {
      cue('tick', 0, 0.55)
      lastTick = performance.now()
    }
    message()
  }
  function drag(el, change) {
    let start, pointer
    listen(el, 'pointerdown', (e) => {
      if (done || !e.isPrimary || e.button !== 0) return
      pointer = e.pointerId
      start = { x: e.clientX, y: e.clientY, dial }
      el.setPointerCapture(pointer)
      change(e, start)
    })
    listen(el, 'pointermove', (e) => {
      if (!done && pointer === e.pointerId && el.hasPointerCapture(pointer)) change(e, start)
    })
  }
  if (room === 'home') {
    const face = find('.mk-face')
    drag(face, (e) => {
      const rect = face.getBoundingClientRect()
      const x = e.clientX - rect.left - rect.width / 2,
        y = e.clientY - rect.top - rect.height / 2
      if (Math.hypot(x, y) < rect.width * 0.09) return
      const pos = Math.round((Math.atan2(x, -y) * 30) / Math.PI)
      const change = ((pos - minute() + 150) % 60) - 30
      if (change) {
        rotate(change)
        feedback()
      }
    })
  }
  if (room === 'archive') {
    listen(find('[data-role=tune]'), 'input', (e) => {
      if (done) return
      tune(Number(e.target.value))
      feedback()
    })
    drag(find('.mk-knob'), (e, start) => {
      const n = start.dial + Math.round((e.clientX - start.x - e.clientY + start.y) / 3)
      if (dial !== n) {
        tune(n)
        feedback()
      }
    })
  }
  listen(window, 'keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || done || e.key === 'Escape') return
    const key = e.key
    let op
    if (key === 'Tab') {
      const nodes = [...all('button,[tabindex="0"],input')]
      if (e.shiftKey && (e.target === nodes[0] || e.target === root)) {
        nodes.at(-1).focus()
        e.preventDefault()
      } else if (!e.shiftKey && e.target === nodes.at(-1)) {
        nodes[0].focus()
        e.preventDefault()
      }
      return
    }
    if (key === 'Enter' && e.target.tagName === 'BUTTON') return
    const dir = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[key]
    if (key === 'Enter' && (confirm || room === 'ward')) op = ['check']
    else if (room === 'home' && dir) op = ['minute', dir * (e.shiftKey ? 5 : 1)]
    else if (room === 'archive' && dir) op = ['fine', dir * (e.shiftKey ? 10 : 1)]
    else if (room === 'office' && /^[1-5]$/.test(key)) op = ['switch', key - 1]
    else if (room === 'wedding' && /^[1-3]$/.test(key)) op = ['candle', String(key - 1)]
    else if (room === 'ward' && /^\d$/.test(key)) op = ['digit', key]
    else if (room === 'ward' && key === 'Backspace') op = ['erase']
    else if (room === 'laundry' && ['ArrowLeft', 'ArrowRight'].includes(key)) op = ['turn', dir < 0 ? '0' : '1']
    if (op) {
      e.preventDefault()
      if (!e.repeat || (dir && room !== 'laundry')) action(...op)
    }
  })
  draw()
  message()
  root.focus({ preventScroll: true })
  return () => {
    clearTimeout(pending)
    on.abort()
    root.remove()
  }
}
