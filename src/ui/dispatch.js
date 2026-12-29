import { icon } from './icons.js'
import { recollections, signDispatch } from '../game/save.js'
import { graphite, sheetWidth, sheetHeight } from './rubbing.js'
import './dispatch.css'

const action = (key, label, primary = false) =>
  '<button type="button" class="action' +
  (primary ? ' primary' : '') +
  '" data-tool="' +
  key +
  '">' +
  label +
  '</button>'
function dispatchForm(meal) {
  return `<div class="form-tablet">
    <section class="form-sheet" aria-label="一九九七年七月十五日防汛派工单">
      <div class="form-perfs"></div>
      <div class="form-bind">第 一 联　 ·　 调 度 室 存 查</div>
      <div class="form-copy">
        <small>南纺总厂　后勤科　/　存根联 <b>№　0715</b></small>
        <strong>防汛派工单</strong>
        <div class="form-date"><span>一九九七年　七月十五日</span><time>23 时 38 分</time></div>
        <p><b>指　令</b><em>临时病房已清空。立即封闭西闸。</em></p>
        <p><b>签　发</b><em>调度长　许志城</em></p>
        <p><b>执　行</b><em>陈有生 <i>拒绝执行</i></em></p>
        <div class="form-mark">南纺总厂<br><b>★</b><br>调 度 室</div>
        <div class="form-trace">
          <canvas width="${sheetWidth}" height="${sheetHeight}" aria-label="用手指或鼠标涂抹有凹痕的部分"></canvas>
          <span class="trace-tip" aria-hidden="true"><i></i>来回涂抹<i></i></span>
        </div>
        <div class="form-sign"><span>调查组 · 证人签名</span><em>林　澈</em><i>收讫　2017.07.16</i></div>
      </div>
      <div class="form-clip"></div>
    </section>
    <aside class="form-letter">
      <em>阿澈，</em>
      <p>枪和撬棍，是搜救队交还的。<br>那盘带子，是你爸托我捎给你的。</p>
      <strong>陈　雨</strong>
      ${meal ? '<div class="meal-stub"><b>南纺食堂　·　面票</b><i>贰市两</i></div><div class="meal-stub back"><b>这顿我请，趁热吃。</b><i>林晚</i></div>' : ''}
    </aside>
    <div class="form-pencil" aria-hidden="true"><i></i><span>中华　·　绘图铅笔　　　2 B</span></div>
  </div>`
}
const chapters = {
  trace: {
    heading: '纸上的凹痕',
    sub: '七月十六日　·　清晨六点十分',
    text: '陈师傅的女儿把这张存根交给了我。<br><br>她指着下面的空白。有人垫着这张纸写过两行字，笔尖压出了凹痕。',
    buttons: action('auto', '自动拓印'),
  },
  proof: {
    heading: '早了两分钟',
    sub: '七月十五日　·　二十年前',
    text: '<blockquote>23:36　西闸尚有六人未撤<br>调度长　许志城　签收</blockquote>两分钟后，他却签发了“已清空”的派工单。<br><br>“谁能证明还有第六个人？”',
    buttons: action('sign', '签上我的名字' + icon('next'), true),
  },
  filed: {
    heading: '门开了',
    sub: '陈师傅的女儿　·　陈雨',
    text: '阿澈，昨晚把工具袋挂在门上的人，是我。<br><br>有人敲了两下。停了一会儿，又敲了一下。是我爸下夜班的敲法。<br><br>这一次，我给他开了门。',
    buttons:
      action('again', '重新拓印') + action('listen', icon('volume') + '重听') + action('close', '收好', true),
  },
}

export function mountDispatch(screen, { audio, voice, prefs, closed }) {
  const archive = recollections()
  const root = document.createElement('dialog')
  root.className = 'dispatch'
  root.setAttribute('aria-labelledby', 'dispatch-title')
  root.innerHTML = `<button type="button" class="icon-btn form-exit" data-tool="close" aria-label="收起存根">${icon('close')}</button>
    <div class="form-desk">
      ${dispatchForm(archive.meal)}
      <section class="dispatch-story">
        <header><small></small><h2 id="dispatch-title"></h2></header>
        <div class="dispatch-text" aria-live="polite"></div>
        <div class="trace-progress"><div><i></i></div><span></span></div>
        <div class="form-tools"></div>
      </section>
    </div>`
  screen.append(root)
  const $ = (q) => root.querySelector(q)
  const surface = $('canvas'),
    panel = $('.dispatch-text')
  const drawing = graphite(surface)
  const off = new AbortController()
  const on = (element, event, fn) => element.addEventListener(event, fn, { signal: off.signal })
  let pointer,
    from,
    raf,
    lastCue = -Infinity,
    phase,
    alive = true
  const play = () => voice.perform('parcelback', ['aftershift', 'opened'], 330)
  function show(id, focus = true) {
    pointer = null
    phase = root.dataset.phase = id
    const stage = chapters[id]
    $('.dispatch-story small').textContent = stage.sub
    $('h2').textContent = stage.heading
    panel.innerHTML = stage.text
      .split('<br><br>')
      .map((text) => '<div>' + text + '</div>')
      .join('')
    panel.scrollTop = 0
    $('.form-tools').innerHTML = stage.buttons
    if (id === 'trace') {
      drawing.clear()
      progress(0)
    } else drawing.full()
    if (focus) $('.form-tools button').focus({ preventScroll: true })
  }
  function progress(amount) {
    $('.trace-progress i').style.width = amount * 100 + '%'
    $('.trace-progress span').textContent = amount
      ? '显影　' + Math.floor(amount * 100) + '%'
      : '用铅笔涂出纸上的字迹'
    root.classList.toggle('marking', amount > 0)
    if (amount >= 1) {
      cancelAnimationFrame(raf)
      raf = 0
      audio.cue('paper', -0.08, 0.65)
      show('proof')
    }
  }
  function draw(to) {
    const mark = drawing.stroke(from || to, to)
    const t = performance.now()
    if (t - lastCue > 93) {
      lastCue = t
      audio.cue('graphite', -0.48 + (0.42 * to.x) / sheetWidth, 0.83)
    }
    from = to
    progress(mark)
  }
  function automatic() {
    if (phase !== 'trace' || raf) return
    if (!prefs.motion) return progress(1)
    const began = performance.now()
    $('.form-tools button').disabled = true
    from = null
    const tick = (now) => {
      if (!alive || phase !== 'trace') return
      const amount = Math.max(0, Math.min(1, (now - began) / 1570))
      const swing = amount * 4
      draw({
        x: sheetWidth * (0.5 - 0.47 * Math.cos(Math.PI * swing)),
        y: sheetHeight * (0.135 + 0.73 * amount),
      })
      if (phase === 'trace') {
        if (amount >= 1) progress(1)
        else raf = requestAnimationFrame(tick)
      }
    }
    raf = requestAnimationFrame(tick)
  }
  function move(e) {
    if (e.pointerId !== pointer || phase !== 'trace') return
    const box = surface.getBoundingClientRect()
    draw({
      x: ((e.clientX - box.left) / box.width) * sheetWidth,
      y: ((e.clientY - box.top) / box.height) * sheetHeight,
    })
  }
  function close() {
    if (!alive) return
    alive = false
    off.abort()
    cancelAnimationFrame(raf)
    voice.stop()
    root.close()
    root.remove()
    closed()
  }
  on(surface, 'pointerdown', (e) => {
    if (e.button || pointer != null || phase !== 'trace' || raf) return
    e.preventDefault()
    pointer = e.pointerId
    surface.setPointerCapture(pointer)
    from = null
    move(e)
  })
  on(surface, 'pointermove', move)
  on(surface, 'lostpointercapture', (e) => {
    if (e.pointerId === pointer) pointer = null
  })
  on(root, 'click', (e) => {
    const key = e.target.closest('button')?.dataset.tool
    if (key === 'close') return close()
    if (key === 'auto') return automatic()
    if (key === 'sign' && phase === 'proof') {
      signDispatch()
      audio.cue('stamp', -0.12)
      show('filed')
      play()
    }
    if (key === 'listen' && phase === 'filed') play()
    if (key === 'again' && phase === 'filed') {
      voice.stop()
      audio.cue('paper')
      show('trace')
    }
  })
  on(root, 'keydown', (e) => {
    e.stopPropagation()
    if (['Escape', 'KeyE', 'KeyJ'].includes(e.code)) {
      e.preventDefault()
      if (!e.repeat) close()
    } else if (e.code === 'Space' && phase === 'trace') {
      e.preventDefault()
      if (!e.repeat) automatic()
    }
  })
  on(root, 'cancel', (e) => {
    e.preventDefault()
    close()
  })
  voice.stop()
  root.showModal()
  audio.cue('paper')
  show(archive.dispatch ? 'filed' : 'trace')
  return { close }
}
