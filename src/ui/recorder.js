import { recording, position } from '../game/recordings.js'
import { formatTime } from '../game/story.js'
import { icon, esc } from './icons.js'
import { tapeTransport } from './tape-transport.js'
import './recorder.css'

const symbol = {
  prev: '<path d="M4 5h2v14H4zm3 7 12-7v14z"/>',
  next: '<path d="M20 5h-2v14h2zm-3 7L5 5v14z"/>',
  play: '<path d="M5 4v16l15-8z"/>',
  pause: '<path d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
}
const key = (
  id,
  text,
) => `<button type="button" class="deck-${id}" data-key="${id}" aria-label="${text}" title="${text}">
    <svg aria-hidden="true" viewBox="0 0 24 24">${symbol[id]}</svg></button>`
function machine() {
  const hub = `<div class="deck-reel"><i></i></div>`
  const screws = '<i class="deck-screw"></i>'.repeat(4)
  return `<div class="machine">
    <div class="deck-casing">
      <div class="deck-top" aria-hidden="true">
        <span><b>南纺</b>　NF · 404</span><i></i>
        <div class="deck-vu">
          <svg viewBox="0 0 132 43">
            <path d="M7 25 Q66 -10 125 25" fill="none" stroke="#482110" stroke-width="5" stroke-dasharray="1 2.2"/>
            <path d="M92 13 Q111 17 125 25" fill="none" stroke="#c6301d" stroke-width="6" stroke-dasharray="2 1"/>
            <text x="20" y="30">20　 10　 5　 3　 0　 +3</text>
            <text x="57" y="39">VU</text>
          </svg>
          <em></em>
        </div>
      </div>
      <div class="deck-glass" aria-hidden="true">
        <div class="deck-shell">${screws}
          <div class="deck-paper">
            <div class="deck-caption"><b></b><span></span><time></time></div>
            <div class="deck-band"><div class="deck-hubs">${hub}<i></i>${hub}</div></div>
            <div class="deck-type">NORMAL POSITION　/　TYPE I　 <b>60</b></div>
          </div>
          <div class="deck-bridge"><i></i><i></i><i></i><i></i></div>
        </div>
      </div>
      <div class="deck-keys">
        ${key('prev', '上一段')}${key('play', '播放')}${key('next', '下一段')}
        <i aria-hidden="true"></i>
      </div>
    </div>
    <div class="deck-time">
      <output>00:00</output><input type="range" aria-label="录音进度" step=".01" min="0" max="1" value="0"/><time>00:00</time>
    </div>
  </div>`
}

export function mountRecorder(screen, { audio, voice, prefs, canFlip, count = 0, first = 0, closed }) {
  const root = document.createElement('dialog')
  root.className = 'recorder'
  root.setAttribute('aria-label', count ? '回收的留言' : '工具袋里的答录带')
  root.innerHTML = `<section class="deck-layout">
    <button type="button" aria-label="收起录音机" class="icon-btn deck-close" data-key="close">${icon('close')}</button>
    ${machine()}
    <article class="deck-transcript">
      <header><span></span><h2></h2></header>
      <div class="deck-lines"></div>
      <footer></footer>
    </article>
  </section>`
  screen.append(root)
  const find = (q) => root.querySelector(q)
  const [left, right] = root.querySelectorAll('.deck-reel i')
  const needle = find('.deck-vu em')
  const slider = find('input'),
    toggle = find('.deck-play'),
    list = find('.deck-lines')
  const cue = (name) => audio.cue(name, -0.08, 0.62)
  const transport = tapeTransport(audio, voice, prefs, show)
  const played = find('output'),
    head = find('header span'),
    total = find('.deck-time time')
  const silent = () => prefs.muted || prefs.volume === 0
  let side, counted, entry, word, anim, previous, scrolling, working
  let tape,
    script,
    alive = true,
    lastDraw = 0
  const off = new AbortController()
  const listen = (elem, event, fn) => elem.addEventListener(event, fn, { signal: off.signal })

  function show(data) {
    tape = data
    list.innerHTML = tape.tracks
      .map(
        ({ speaker, time, words }, i) => `
      <button type="button" data-track="${i}" aria-pressed="false">
        <span>${esc(speaker)} <time>${formatTime(time)}</time></span>
        <strong>${words.map(([, line]) => '<i>' + esc(line) + '</i>').join('')}</strong>
      </button>`,
      )
      .join('')
    slider.max = data.duration
    slider.disabled = false
    total.textContent = formatTime(data.duration)
    root.dataset.ready = 'true'
    updateHeading()
    list.scrollTop = 0
  }
  function updateHeading() {
    const silentTrack = silent() || !tape?.tracks.some((row) => row.buffer)
    head.textContent =
      (count ? '红色磁带　/　' + count + ' 盘' : '家用答录带　/　' + side + ' 面') +
      (silentTrack ? '　·　静音' : '')
  }
  function load(next, index = 0) {
    side = next
    tape = entry = word = previous = working = null
    counted = -1
    slider.disabled = true
    root.dataset.ready = 'false'
    root.dataset.side = side
    script = recording(side, count)
    find('h2').textContent = script.title
    find('.deck-caption b').textContent = count ? '●' : side
    find('.deck-caption span').textContent = script.label
    find('.deck-caption time').textContent = script.date
    find('footer').innerHTML =
      count || canFlip ? `<span>${script.notes}</span>` : '<span>胶布上写着，敢再敲门的时候，就听背面。</span>'
    if (!count && canFlip)
      find('footer').insertAdjacentHTML(
        'beforeend',
        `<button type="button" data-key="flip">${icon('swap')} 翻到 ${side === 'A' ? 'B' : 'A'} 面</button>`,
      )
    list.replaceChildren()
    cue('swap')
    transport.load(script.clips, index)
  }
  function paint(frame = 0) {
    if (!alive) return
    anim = requestAnimationFrame(paint)
    if (!tape || frame - lastDraw < 1000 / 32) return
    lastDraw = frame
    const { t, playing, level } = transport.sample()
    if (working && !playing) needle.style.transform = ''
    if (playing !== working) {
      working = playing
      root.dataset.play = String(playing)
      toggle.setAttribute('aria-label', playing ? '暂停' : '播放')
      toggle.title = playing ? '暂停' : '播放'
      toggle.firstElementChild.innerHTML = symbol[playing ? 'pause' : 'play']
    }
    if (previous === t && !playing) return
    previous = t
    const pct = t / tape.duration
    if (!scrolling) slider.value = t
    slider.style.setProperty('--elapsed', 100 * pct + '%')
    if (prefs.motion) {
      left.style.transform = 'rotate(' + t * (0.91 + pct * 0.29) + 'turn)'
      right.style.transform = 'rotate(' + t * (1.42 - pct * 0.25) + 'turn)'
      if (playing) needle.style.transform = 'rotate(' + (-47 + level * 94) + 'deg)'
    }
    if (Math.floor(t) !== counted) {
      played.textContent = formatTime(t)
      counted = Math.floor(t)
    }
    const pos = position(tape.tracks, t)
    if (entry !== pos.index) {
      list.children[entry]?.setAttribute('aria-pressed', 'false')
      list.querySelector('.reading')?.classList.remove('reading')
      word = null
      entry = pos.index
      const active = list.children[entry]
      active.setAttribute('aria-pressed', 'true')
      const top = active.offsetTop
      if (top < list.scrollTop || top + active.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = top - 4
    }
    if (word !== pos.word) {
      const lines = list.children[entry].querySelectorAll('i')
      lines[word]?.classList.remove('reading')
      word = pos.word
      lines[word]?.classList.add('reading')
    }
  }
  function action(id) {
    if (id === 'close') return close()
    if (id === 'flip' && canFlip && !count) {
      if (prefs.motion)
        find('.deck-shell').animate([{ transform: 'rotateX(64deg)' }, { transform: 'rotateX(0)' }], {
          duration: 320,
          easing: 'ease-out',
        })
      return load(side === 'A' ? 'B' : 'A')
    }
    if (!tape) return
    const { t, playing } = transport.sample()
    const i = position(tape.tracks, t).index
    let start
    if (id === 'play') {
      if (playing) transport.stop()
      else transport.seek(t, true)
    } else {
      if (id === 'prev') start = tape.tracks[Math.max(0, i - 1)].time
      else if (id === 'next') start = tape.tracks[(i + 1) % tape.tracks.length].time
      else if (typeof id === 'number') start = tape.tracks[id]?.time
      if (start === undefined) return
      transport.seek(start, true)
    }
    cue('dry')
  }
  function close() {
    if (!alive) return
    alive = false
    off.abort()
    cancelAnimationFrame(anim)
    transport.destroy()
    root.close()
    root.remove()
    closed()
  }
  listen(root, 'click', (e) => {
    const btn = e.target.closest('button')
    if (btn) action(btn.dataset.key ?? Number(btn.dataset.track))
  })
  listen(root, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Escape' || e.code === 'KeyJ' || e.code === 'KeyE') {
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) close()
    } else if (e.target !== slider && ['ArrowRight', 'ArrowLeft', 'Space'].includes(e.code)) {
      e.preventDefault()
      if (!e.repeat) action({ ArrowRight: 'next', ArrowLeft: 'prev', Space: 'play' }[e.code])
    }
  })
  listen(root, 'cancel', (e) => {
    e.preventDefault()
    close()
  })
  listen(slider, 'input', () => {
    if (!scrolling) scrolling = { resume: transport.sample().playing }
    transport.seek(slider.valueAsNumber, false)
  })
  const settle = () => {
    if (!scrolling) return
    transport.seek(slider.valueAsNumber, scrolling.resume && slider.valueAsNumber < Number(slider.max))
    scrolling = null
  }
  listen(slider, 'change', settle)
  listen(slider, 'blur', settle)
  listen(document, 'visibilitychange', () => {
    if (document.hidden) transport.stop()
    transport.gain()
  })
  root.showModal()
  voice.stop()
  load(count ? 'red' : first === 'B' && canFlip ? 'B' : 'A', count ? first : 0)
  paint()
  return {
    close,
    sync() {
      transport.gain()
      updateHeading()
    },
  }
}
