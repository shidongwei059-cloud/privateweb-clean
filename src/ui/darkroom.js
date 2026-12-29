import { photoReady, filePrint, recollections } from '../game/save.js'
import { icon } from './icons.js'
import photo from '../maps/july.webp'
import './darkroom.css'

const button = (key, label, primary = false) =>
  `<button type="button" class="action${primary ? ' primary' : ''}" data-print="${key}">${label}</button>`

const details = {
  nurse: ['林晚', '“我姐第二天出嫁，这天还来替人顶班。她让我把照相机拿稳。我一按快门，她就笑了。”'],
  worker: ['陈有生', '“爸爸每次去照相馆都要换一件白衬衣。还是这身工作服像他。左边口袋的扣子，又没扣。”'],
  star: ['红布星星', '“我小时候把围巾挂在了铁丝上。林晚姐姐从做喜花的布头里，剪了颗星星遮住那个洞。”'],
  soda: ['半瓶汽水', '“瓶子底下压着三毛钱。等我把空瓶子还到小卖部，正好够再给小雨买一瓶。”'],
}
function backOfPrint(book) {
  const location = book.endings.includes('floodlight')
    ? '礼堂对面，放电影的白墙旁。'
    : '县城照相馆，取相的窗口。'
  const kept = book.endings.includes('witness') ? '原件夹进派工单的存根。' : '原件收在旧相册的第一页。'
  return `<div class="print-note">
    <div>南 纺 照 相 室 <i>№ 0714-36</i></div>
    <p>一九九七年七月十四日　四号楼</p>
    <p>阿澈头一回照相。洗两张，<br>一张给小雨，一张留给他。</p>
    <strong>林晚</strong>
    <small>补印　2017.07.17　　两份</small>
  </div><div class="print-post">
    <b>七月十七日</b>${location}<br>${kept}另一张，陈雨拿走了。
  </div>`
}
const frontTools = button('again', '重洗') + button('flip', '翻到背面' + icon('flip'), true)
const field = `<div class="print-details">${Object.entries(details)
  .map(
    ([key, [name]]) =>
      `<button type="button" data-print="${key}" aria-label="查看${name}" aria-pressed="false"><i></i></button>`,
  )
  .join('')}</div>`

// A single physical print lives on the enlarger, then in the developer,
// then in the archive. Progress is local, even after an online ending.
export function mountDarkroom(screen, { audio, voice, prefs, closed }) {
  const book = recollections()
  if (!photoReady(book)) return null
  const root = document.createElement('dialog')
  root.className = 'darkroom' + (prefs.motion ? '' : ' still')
  root.setAttribute('aria-labelledby', 'dark-title')
  root.innerHTML = `
    <button type="button" class="icon-btn dark-close" data-print="close" aria-label="离开暗房">${icon('close')}</button>
    <div class="dark-bench">
      <div class="enamel">
        <div class="print-tray">
          <div class="print-paper">
            <div class="print-front">
              <div class="print-image">
                <img src="${photo}" alt="林晚和陈有生在四号楼的外廊缝补黄围巾" draggable="false"/>
                <div class="print-overlay"></div>
                ${field}
              </div>
              <small>36　◆　1997.07.14</small>
            </div>
            <div class="print-back">${backOfPrint(book)}</div>
          </div>
        </div>
        <span class="print-tag">南纺照相室　/　135</span>
      </div>
      <section class="print-work">
        <header><small></small><h2 id="dark-title"></h2></header>
        <div class="print-story" aria-live="polite"></div>
        <div class="print-tasks"></div>
        <footer></footer>
      </section>
    </div>`
  screen.append(root)
  const $ = (s) => root.querySelector(s)
  const tray = $('.print-tray'),
    work = $('.print-work'),
    story = $('.print-story')
  const tasks = $('.print-tasks'),
    tools = $('footer')
  let phase,
    id,
    startedAt,
    cursor,
    progress = 0,
    changed = false,
    closedAlready = false,
    automatic = false,
    previousBand,
    tipTime = -1
  const off = new AbortController()
  function on(el, name, fn) {
    el.addEventListener(name, fn, { signal: off.signal })
  }
  function close() {
    if (closedAlready) return
    closedAlready = true
    off.abort()
    cancelAnimationFrame(id)
    voice.stop()
    root.close()
    root.remove()
    closed(changed)
  }
  function page(name, sub, title, description, controls = '', actions = '') {
    phase = root.dataset.stage = name
    $('header small').textContent = '南纺照相室　·　' + sub
    $('h2').textContent = title
    story.innerHTML = description
    tasks.innerHTML = controls
    tools.innerHTML = actions
    work.scrollTop = 0
    cursor = null
    automatic = false
    root.style.removeProperty('--tilt')
    voice.stop()
  }
  const focusMark = 68
  function focus(value) {
    const error = Math.abs(value - focusMark)
    const clear = error <= 5
    root.style.setProperty(
      '--defocus',
      clear ? '0px' : Math.min(14, 0.2 * error, tray.clientWidth * 0.018) + 'px',
    )
    const band = Math.floor(value / 5)
    if (previousBand != null && band !== previousBand) audio.cue('tick', -0.19, 0.25)
    previousBand = band
    const label = clear ? '星星上的针脚都能数清了' : error < 15 ? '快了，再轻轻挪一点' : '红布星星还看不清'
    $('output').textContent = label
    $('input').setAttribute('aria-valuetext', label)
    $('[data-print=expose]').disabled = !clear
  }
  function start() {
    audio.cue('paper', -0.26, 0.67)
    page(
      'focus',
      '01　对焦',
      '第三十六格',
      '清理旧物时，从一台傻瓜相机里取出的底片。<br>拖动调焦轮，看清围巾上的星星。',
      `<label class="focus-dial"><input type="range" min="0" max="100" step="1" value="8" aria-label="对焦"/><output></output></label>`,
      button('focus', '自动对焦') + button('expose', '曝光' + icon('next'), true),
    )
    previousBand = null
    focus(8)
  }
  function expose() {
    audio.cue('switch', -0.28, 0.78)
    page(
      'wet',
      '02　显影',
      '显影盘',
      '按住托盘左右轻晃，直到相纸上的人显出来。',
      '<div class="bath-track" role="progressbar" aria-label="显影" aria-valuemin="0" aria-valuemax="100"><i></i></div><output></output>',
      button('auto', '自动显影') + button('rock', '轻晃一次', true),
    )
    progress = 0
    settle(0)
  }
  function settle(delta, dir = 0) {
    if (phase !== 'wet') return
    const old = progress
    progress = Math.min(1, progress + delta)
    const percent = Math.round(progress * 100)
    root.style.setProperty('--inked', Math.pow(progress, 1.23).toFixed(3))
    root.style.setProperty('--wave', (dir * 0.08 + 0.49) * 100 + '%')
    root.style.setProperty('--tilt', (prefs.motion ? 3 * dir : 0) + 'deg')
    $('.bath-track').setAttribute('aria-valuenow', percent)
    $('.bath-track i').style.width = percent + '%'
    $('output').textContent = '显影　' + percent + '%'
    if (Math.floor(old * 6) !== Math.floor(progress * 6) && performance.now() - tipTime > 170) {
      audio.cue('developerTray', dir * 0.5, 0.9)
      tipTime = performance.now()
    }
    if (progress >= 1) {
      audio.cue('drip', -0.15, 0.62)
      front(true)
    }
  }
  function auto() {
    if (automatic) return
    automatic = true
    cursor = null
    if (!prefs.motion) return settle(1)
    startedAt = performance.now()
    const remaining = 1 - progress
    tools.querySelectorAll('button').forEach((b) => (b.disabled = true))
    function tick(now) {
      if (phase !== 'wet' || closedAlready) return
      const t = Math.max(0, now - startedAt) / 3250
      settle(Math.min(1, 1 - remaining + t) - progress, Math.sin(t * Math.PI * 6))
      if (phase === 'wet') id = requestAnimationFrame(tick)
    }
    id = requestAnimationFrame(tick)
  }
  function front(fresh = false) {
    page(
      'front',
      '1997.07.14',
      '雨落下来以前',
      '“原来那天，爸爸这么早就下班了。阿澈，这张照片是谁拍的？”',
      '<small>点照片上的标记，看看他们记得的细节。</small>',
      frontTools,
    )
    for (const el of root.querySelectorAll('.print-details button')) el.setAttribute('aria-pressed', 'false')
    if (fresh) voice.perform('printYu', null, 420)
    else audio.cue('paper', 0.1, 0.5)
  }
  function flip() {
    page(
      'back',
      '2017.07.17',
      '拍照的人',
      '“我拍的。姐姐说，两个人都得照进去。我往后退了三步。”',
      `<details><summary>放大背面文字</summary><p>一九九七年七月十四日　四号楼<br>阿澈头一回照相。洗两张，一张给小雨，一张留给他。　林晚</p><p>${$('.print-post').innerHTML}</p></details><small>照片已收入调查档案。</small>`,
      button('front', icon('flip') + '看正面') +
        button('hear', icon('volume') + '重听') +
        button('close', '收好', true),
    )
    if (!book.photo && !changed) {
      filePrint()
      changed = true
    }
    audio.cue('paper', 0.27, 0.64)
    voice.perform('printReply', null, 185)
  }
  on(root, 'input', (e) => {
    if (phase === 'focus' && e.target.matches('input')) focus(+e.target.value)
  })
  on(root, 'click', (e) => {
    const target = e.target.closest('[data-print]')
    if (!target) return
    const key = target.dataset.print
    if (key === 'close') return close()
    if (phase === 'focus') {
      if (key === 'focus') {
        $('input').value = focusMark
        focus(focusMark)
        audio.cue('button', -0.19, 0.68)
      } else if (key === 'expose' && !target.disabled) expose()
    } else if (phase === 'wet') {
      if (key === 'auto') auto()
      else if (key === 'rock' && !automatic) settle(0.2, Math.round(progress * 5) % 2 ? -0.91 : 0.91)
    } else if (phase === 'front') {
      if (key === 'again') start()
      else if (key === 'flip') flip()
      else if (details[key]) {
        voice.stop()
        audio.cue('tick', 0, 0.54)
        for (const el of root.querySelectorAll('.print-details button'))
          el.setAttribute('aria-pressed', String(el === target))
        $('h2').textContent = details[key][0]
        story.textContent = details[key][1]
        tasks.innerHTML = '<small>还可以继续翻看其他细节。</small>'
      }
    } else if (phase === 'back') {
      if (key === 'hear') voice.perform('printYu', 'printReply')
      if (key === 'front') front()
    }
  })
  on(tray, 'pointerdown', (e) => {
    if (phase !== 'wet' || automatic || !e.isPrimary || e.button !== 0) return
    tray.setPointerCapture(e.pointerId)
    cursor = { id: e.pointerId, x: e.clientX, width: Math.max(1, tray.clientWidth) }
  })
  on(tray, 'pointermove', (e) => {
    if (cursor?.id !== e.pointerId || phase !== 'wet' || automatic) return
    const dx = (e.clientX - cursor.x) / cursor.width
    if (!dx) return
    cursor.x = e.clientX
    settle(Math.min(0.09, Math.abs(dx) * 0.37), Math.sign(dx))
  })
  on(tray, 'lostpointercapture', () => {
    cursor = null
    root.style.removeProperty('--tilt')
  })
  on(root, 'keydown', (e) => {
    e.stopPropagation()
    if (['Escape', 'KeyE', 'KeyJ'].includes(e.code)) {
      e.preventDefault()
      if (!e.repeat) close()
    } else if (e.code === 'Space' && !e.target.closest('button,input') && phase === 'wet') {
      e.preventDefault()
      if (!e.repeat) auto()
    }
  })
  on(root, 'cancel', (e) => {
    e.preventDefault()
    close()
  })
  root.showModal()
  if (book.photo) front()
  else start()
  return { close }
}
