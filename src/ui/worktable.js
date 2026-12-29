import { filmDevices, filmAnswer, props, reelNames } from '../game/film.js'
import { sealArt, punchGrid, frameArt } from './reels.js'
import { icon, glyph } from './icons.js'
import { wipeMirror } from './wipe.js'
import './worktable.css'

const manuals = {
  breaker: {
    number: '01',
    step: '配电箱',
    action: '合闸',
    detail: '转动四个铜轮，输入夜场的开映时间。可直接按数字键，也能在铜轮上滑动。',
    hints: (s) => [
      '排片表上有三部片子。票面写着《渡口来信》。',
      '取夜场的小时和分钟，各两位。',
      '把四个铜轮调到 ' + s.case.showtime + '。',
    ],
    badge: '南纺　·　照明总闸',
    exhibit: (s) =>
      `<div class="showlist"><b>七月十五日 · 排片表</b><span>13:00　河岸人家</span><span>17:30　归雁</span><span>${s.case.showtime}　渡口来信</span></div>`,
  },
  mirror: {
    number: '02',
    step: '化妆台',
    action: '读镜上的字',
    detail: '按住擦去镜面的水汽。玻璃下面，有人用口红写过字。',
    hints: () => ['在镜面中间横向擦拭。', '也可以使用「擦净」清除水汽。'],
    badge: '工人剧社　·　化妆间',
    exhibit: () => '<div class="handwritten">小雨，开灯以后，<br>先看镜子。<em>方婶</em></div>',
  },
  trunk: {
    number: '03',
    step: '后台',
    action: '开箱',
    detail: '四枚铜扣上各刻着一样道具。按收场的顺序扣下。再按一次已经按下的铜扣可以撤回。',
    hints: (s) => [
      '镜子上的话，讲的是收场的顺序。',
      '把上场单从最后一件往前读。',
      [...s.case.cues].reverse().join(' → '),
    ],
    badge: '南纺工会　·　戏具',
    exhibit: (s) =>
      `<div class="order-slip"><b>上场单</b><span>${s.case.cues.join(' → ')}</span><em>“最后上场的，最先进箱。”</em></div>`,
  },
  locker: {
    number: '04',
    step: '放映间',
    action: '压下检票钳',
    detail: '对照两张连座票。按下三处同时透光的票孔，再压下检票钳。',
    hints: (s) => [
      '行和列都相同的票孔才会透光。',
      '只找两张票都打过孔的地方。',
      filmAnswer(s, 'locker')
        .split(',')
        .map((n) => Math.floor(+n / 5) + 1 + '行' + ((n % 5) + 1) + '列')
        .join('　'),
    ],
    badge: '检票校对　·　对孔',
    exhibit: (s) =>
      `<div class="pair">${punchGrid(s.case.tickets[0], '七排二座') + punchGrid(s.case.tickets[1], '七排四座')}</div>`,
  },
  splicer: {
    number: '05',
    step: '放映间',
    action: '压接胶片',
    detail: '依次点两截胶片可以交换位置。按下方的翻转键，把白色声轨调到画面下沿。',
    hints: () => [
      '哪一格先发生？修片簿记了动作的先后。',
      '雨里撑伞，撬开侧门，伸手接人。',
      '从左到右排成雨伞、开门、伸手。三道白边都在下方。',
    ],
    badge: '三十五毫米　·　接片台',
    exhibit: () => '<div class="handwritten">先撑伞，再开门，<br>最后才伸手接人。<em>白边朝下</em></div>',
  },
}
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const action = (label, text, idx = '') =>
  `<button type="button" data-part="${label}" data-index="${idx}">${text}</button>`
const bolts = '<i></i>'.repeat(4)
const screws = `<span class="boltset">${bolts}</span>`
const reelLamp = '<span class="workbulb"></span>'
const mirrorPanel =
  '<div class="glass"><canvas class="mirror-view" width="640" height="352"></canvas><div class="message-in-red"><span>散场收箱</span>最后上场的，最先进箱。</div><canvas class="fog" width="800" height="440" aria-label="按住擦去镜面上的水汽"></canvas></div>'
function deviceFace(id) {
  if (id === 'mirror') return reelLamp.repeat(3) + mirrorPanel + reelLamp.repeat(3)
  if (id === 'breaker')
    return `<div class="clock-face">${repeat(4, (i) => `${i === 2 ? '<b class="colon" aria-hidden="true">:</b>' : ''}<div><button data-part="up" data-index="${i}" aria-label="第${i + 1}位加一">▴</button><button data-part="roller" data-index="${i}" aria-label="第${i + 1}位"><small></small><b></b><small></small></button><button data-part="down" data-index="${i}" aria-label="第${i + 1}位减一">▾</button></div>`)}</div>`
  if (id === 'trunk')
    return `<div class="fasteners">${props.map((p, i) => action('stud', sealArt(p) + '<b>' + p + '</b><i></i>', i)).join('')}</div>`
  if (id === 'locker')
    return `<div class="block-punch">${repeat(15, (i) => `<button type="button" data-part="hole" aria-label="第${Math.floor(i / 5) + 1}行第${(i % 5) + 1}列" data-index="${i}"><i></i></button>`)}</div>`
  return `<div class="film-table">${repeat(3, (i) => `<div><small>0${i + 1}</small>${action('cell', '', '' + i)}${action('turn', icon('flip') + '翻转', i)}</div>`)}</div>`
}

export function mountWorktable(container, s, id, { submit, cue, back, settings, reflection }) {
  const item = manuals[id],
    mirror = id === 'mirror'
  const root = document.createElement('section')
  root.className = 'bench bench-' + id
  root.setAttribute('aria-label', filmDevices[id][1])
  root.innerHTML = `<header><div><small>${item.step}　/　${item.number}</small><h2>${filmDevices[id][1]}</h2></div>${glyph('back', 'close', '收起')}</header>
    <div class="bench-main"><div class="bench-surface"><section class="housing">${screws}<b class="engraved">${item.badge}</b>${deviceFace(id)}<i class="ready-lamp"></i></section></div>
    <aside><div class="bench-manual">${item.exhibit(s)}</div><p>${item.detail}</p><output aria-live="polite"></output></aside></div>
    <footer><button data-part="hint">${icon('help')}<span>提示</span></button><span class="bench-state"></span><button data-part="reset">${mirror ? '擦净' : '复位'}</button><button class="action primary" data-part="submit">${item.action}${icon('next')}</button></footer>`
  container.replaceChildren(root)
  const abort = new AbortController()
  const on = (el, name, f, opts = {}) => el.addEventListener(name, f, { ...opts, signal: abort.signal })
  const all = (part) => Array.from(root.querySelectorAll(`[data-part="${part}"]`))
  const feedback = root.querySelector('output'),
    state = root.querySelector('.bench-state')
  const hint = all('hint')[0],
    apply = all('submit')[0],
    hints = item.hints(s)
  let glass,
    digits,
    cursor,
    order,
    marks,
    cells,
    selected,
    turns,
    cleared,
    step = -1
  function update() {
    let ready = true
    if (id === 'breaker') {
      all('roller').forEach((roll, i) => {
        const d = digits[i]
        roll.setAttribute('aria-label', '第' + (i + 1) + '位　' + d)
        roll.classList.toggle('turning', cursor === i)
        for (const [j, v] of [d + 1, d, d + 9].entries()) roll.children[j].textContent = v % 10
      })
      state.textContent = '时　/　分'
    }
    if (id === 'trunk') {
      all('stud').forEach((btn, i) => {
        const n = order.indexOf(props[i])
        btn.setAttribute('aria-pressed', String(n >= 0))
        btn.lastElementChild.textContent = n < 0 ? '' : n + 1
      })
      ready = order.length === 4
      state.textContent = order.length === 0 ? '0 / 4' : order.join(' · ')
    }
    if (id === 'locker') {
      all('hole').forEach((btn, i) => btn.setAttribute('aria-pressed', String(marks.includes(i))))
      ready = marks.length === 3
      state.textContent = marks.length + ' / 3'
    }
    if (id === 'splicer') {
      all('cell').forEach((btn, i) => {
        const n = cells[i],
          name = reelNames[n % 3]
        btn.setAttribute('aria-pressed', String(selected === i))
        if (btn.dataset.frame === String(n)) return
        btn.dataset.frame = n
        btn.innerHTML = `<span class="film-cell ${n >= 3 ? 'upside-down' : ''}">${frameArt(n % 3)}</span><b>${name}</b>`
        btn.setAttribute('aria-label', name + (n >= 3 ? '，白边在上' : '，白边在下'))
      })
      all('turn').forEach((btn, i) => btn.setAttribute('aria-label', '翻转' + reelNames[cells[i] % 3]))
      state.textContent = selected < 0 ? '点击换位' : reelNames[cells[selected] % 3] + ' · 选另一截'
    }
    if (mirror) {
      ready = cleared
      state.textContent = ready ? '字迹已显现' : '已擦去 ' + Math.round(turns * 100) + '%'
      all('reset')[0].hidden = ready
    }
    root.classList.toggle('ready', ready)
    apply.disabled = !ready
  }
  function reset() {
    digits = [0, 0, 0, 0]
    cursor = 0
    order = []
    marks = []
    cells = [...s.case.reels]
    selected = -1
    turns = 0
    cleared = false
    update()
  }
  function wrong() {
    cue('wrong')
    feedback.textContent = {
      breaker: '铜轮卡住了，核对一下夜场时间。',
      trunk: '扣子没松。这是收箱，和上场顺序相反。',
      splicer: cells.some((c) => c > 2) ? '有声轨朝上了。再翻过来看看。' : '画面前后接不上。再对照修片簿。',
      locker: '透光的地方没对齐。再对照两张票。',
      mirror: '靠近化妆镜再试一次。',
    }[id]
    if (settings.motion)
      root
        .querySelector('.housing')
        .animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], {
          duration: 190,
        })
  }
  function rotate(i, n) {
    digits[i] = (digits[i] + n + 10) % 10
    cursor = i
    cue('tick', 0, 0.76)
    feedback.textContent = ''
    update()
  }
  function attempt() {
    if (apply.disabled) return
    const answers = {
      breaker: digits.join(''),
      trunk: order.join(''),
      locker: [...marks].sort((a, b) => a - b).join(','),
      splicer: cells.join(''),
      mirror: 'wipe',
    }
    cue(id === 'splicer' ? 'splice' : id === 'locker' ? 'punching' : 'switch', 0, 0.77)
    submit(answers[id])
  }
  let drag = null,
    skipClick = false
  for (const [i, el] of all('roller').entries()) {
    on(el, 'pointerdown', (e) => {
      if (e.button !== 0 || drag) return
      skipClick = false
      drag = { i, y: e.clientY, id: e.pointerId }
      el.setPointerCapture(e.pointerId)
    })
    on(el, 'pointermove', (e) => {
      if (drag?.id !== e.pointerId) return
      const unit = Math.max(12, el.clientHeight / 5)
      const steps = Math.trunc((drag.y - e.clientY) / unit)
      if (steps) {
        skipClick = true
        drag.y -= steps * unit
        rotate(i, steps % 10)
      }
    })
    on(el, 'lostpointercapture', (e) => {
      if (e.pointerId === drag?.id) drag = null
    })
    on(
      el,
      'wheel',
      (e) => {
        e.preventDefault()
        rotate(i, e.deltaY > 0 ? -1 : 1)
      },
      { passive: false },
    )
  }
  on(root, 'click', (e) => {
    const b = e.target.closest('[data-part]')
    if (!b || b.disabled) return
    const k = b.dataset.part,
      i = Number(b.dataset.index)
    if (k === 'hint') {
      step = (step + 1) % hints.length
      feedback.textContent = hints[step]
      hint.lastElementChild.textContent = step === hints.length - 1 ? '再看提示' : '下一条'
      cue('paper')
      return
    }
    if (k === 'submit') return attempt()
    feedback.textContent = ''
    if (k === 'reset') {
      cue('paper')
      return mirror ? glass.clear() : reset()
    }
    if (k === 'roller' && skipClick && e.detail > 0) {
      skipClick = false
      return
    }
    if (['roller', 'up', 'down'].includes(k)) return rotate(i, k === 'down' ? -1 : 1)
    if (k === 'stud') {
      cue('button')
      const p = props[i]
      if (order.includes(p)) order.splice(order.indexOf(p), 1)
      else order.push(p)
    }
    if (k === 'hole') {
      if (marks.includes(i)) marks.splice(marks.indexOf(i), 1)
      else if (marks.length < 3) marks.push(i)
      else {
        feedback.textContent = '再点一次已亮的孔，可以取消。'
        return
      }
      cue('tick')
    }
    if (k === 'cell') {
      if (selected === -1) selected = i
      else {
        ;[cells[i], cells[selected]] = [cells[selected], cells[i]]
        selected = -1
      }
      cue('paper')
    }
    if (k === 'turn') {
      cells[i] = (cells[i] + 3) % 6
      selected = -1
      cue('switch')
    }
    update()
  })
  on(window, 'keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || e.defaultPrevented) return
    if (id === 'breaker' && /^\d$/.test(e.key)) {
      digits[cursor] = Number(e.key)
      rotate((cursor + 1) % 4, 0)
    } else if (id === 'breaker' && ['ArrowUp', 'ArrowDown'].includes(e.key))
      rotate(cursor, e.key === 'ArrowUp' ? 1 : -1)
    else if (id === 'breaker' && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      cursor = (cursor + (e.key === 'ArrowLeft' ? 3 : 1)) % 4
      update()
    } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') attempt()
    else return
    e.preventDefault()
  })
  reset()
  if (mirror)
    glass = wipeMirror(root, {
      cue,
      settings,
      reflection,
      onProgress(n, done) {
        turns = n
        cleared = done
        update()
      },
    })
  return {
    wrong,
    destroy() {
      abort.abort()
      glass?.destroy()
      root.remove()
    },
  }
}
