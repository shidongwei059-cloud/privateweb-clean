import './puzzle.css'
import './reply.css'
import { icon } from './icons.js'
import surfaces from '../maps/surfaces.webp'
import wall from '../maps/wall.webp'

const screw = '<i class="mk-screw"></i>'
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const pattern = '1101'
const beat = 360 // same spacing as the answering knocks in audio.js
const mark = { 1: '敲', 0: '空' }
const undo =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4 2 10l6 6M2 10h12a6 6 0 0 1 0 12h-3"/></svg>'
const rest = '<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="3" d="M8 5v14M16 5v14"/></svg>'

function hardware() {
  const vents = '<span class="rp-vents">' + '<i></i>'.repeat(4) + '</span>'
  // A perforated screen inside the tube, behind the rolled lip.
  const holes = (n, r) =>
    repeat(n, (i) => {
      const a = (2 * Math.PI * i) / n
      return `<i style="left:${50 + r * Math.cos(a)}%;top:${50 + r * Math.sin(a)}%"></i>`
    })
  return `<div class="rp-housing">
    <div aria-hidden="true">
      <span class="mk-bolts">${screw.repeat(4)}</span>
      <div class="mk-plate">${screw}南纺 · 传声管${screw}</div>
      <div class="rp-lamp"><i class="mk-lamp"></i></div>
      <span class="rp-notches"><i></i><i></i><i></i></span>
      ${vents}${vents}
      <div class="rp-flange">${repeat(8, (i) => `<i style="transform:rotate(${22.5 + i * 45}deg) translateY(-33.5em)"></i>`)}</div>
    </div>
    <button data-role="tube" aria-label="敲击传声管" aria-keyshortcuts="Space">
      <span class="rp-bell" aria-hidden="true">
        <span class="rp-cone">
          <span class="rp-throat">${holes(1, 0)}${holes(6, 19)}${holes(12, 37)}</span>
        </span>
      </span>
    </button>
  </div>`
}

export function mountReply(container, { submit, back, cue, reduced }) {
  const root = document.createElement('div')
  const quiet =
    reduced || container.closest('.reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches
  root.className = 'mechanism reply'
  root.classList.toggle('mk-reduced', !!quiet)
  root.classList.toggle('mk-no-flash', !!container.closest('.no-flash'))
  root.style.setProperty('--mk-wall', `url("${wall}")`)
  root.style.setProperty('--mk-surfaces', `url("${surfaces}")`)
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', '回应姐姐')
  root.innerHTML = `
    <button data-role="close" aria-label="返回零层">${icon('close')}</button>
    <div class="mk-stage">
      <div class="mk-art">${hardware()}</div>
      <div class="mk-detail">
        <div class="mk-location">零层 · 东阀</div>
        <h2>回应姐姐</h2>
        <div class="mk-evidence"><div class="mk-paper">
          <div class="mk-document-title">派工单第三联<small>编号 0715</small></div>
          <p>敲两下，<mark>空一拍</mark>，再敲一下。</p>
          <output class="reply-beats" aria-live="polite">${repeat(4, (i) => `<i data-beat=""><small>${i + 1}</small><b></b></i>`)}</output>
        </div></div>
        <div class="mk-message" role="status"></div>
        <div class="mk-actions">
          <button data-role="knock" aria-keyshortcuts="Space">${icon('grab')}敲一下<kbd aria-hidden="true">空格</kbd></button>
          <button data-role="rest" aria-keyshortcuts="ArrowRight">${rest}空一拍<kbd aria-hidden="true">${icon('next')}</kbd></button>
        </div>
        <div class="rp-assist">
          <button data-role="undo" aria-keyshortcuts="Backspace">${undo}撤回</button>
          <button data-role="demo" aria-pressed="false">${icon('volume')}<span>重听暗号</span></button>
        </div>
      </div>
    </div>`
  container.append(root)
  const find = (selector) => root.querySelector(selector)
  const display = find('.reply-beats')
  const lamp = find('.rp-lamp')
  const demo = find('[data-role=demo]')
  const controller = new AbortController()
  const listen = (el, event, fn) => el.addEventListener(event, fn, { signal: controller.signal })
  let entry = '',
    retry = false,
    sent = false,
    preview = false
  let delay, playback, light, vibration

  function draw(value = entry) {
    Array.from(display.children).forEach((el, i) => {
      el.dataset.beat = value[i] || ''
      el.querySelector('b').textContent = mark[value[i]] || ''
    })
    display.setAttribute(
      'aria-label',
      (preview ? '演示' : '已敲') + '　' + ([...value].map((bit) => mark[bit]).join('，') || '未开始'),
    )
  }
  function message(text = '每次只记一拍，四拍后自动送出。', state = '') {
    root.dataset.feedback = state
    find('.mk-message').textContent = text
  }
  function dark() {
    clearTimeout(light)
    lamp.dataset.active = 'false'
  }
  function sound(bit) {
    dark()
    if (bit === '0') return
    lamp.dataset.active = 'true'
    light = setTimeout(dark, 194)
    cue('tube')
    if (quiet) return
    vibration?.cancel()
    vibration = find('.rp-bell').animate(
      [
        { transform: 'translateY(.67em) scale(.986)' },
        { transform: 'translateY(-.22em) scale(1.004)' },
        { transform: 'translateY(.12em)' },
        { transform: 'none' },
      ],
      { duration: 175, easing: 'ease-out' },
    )
  }
  function stopDemo() {
    clearTimeout(playback)
    dark()
    preview = false
    demo.setAttribute('aria-pressed', 'false')
    demo.querySelector('span').textContent = '重听暗号'
    draw()
    message()
  }
  // Playback is a separate score. Players may interrupt it to continue
  // their own attempt, even in the middle of a silent beat.
  function demonstrate() {
    if (preview) return stopDemo()
    preview = true
    demo.setAttribute('aria-pressed', 'true')
    demo.querySelector('span').textContent = '停止演示'
    function play(i) {
      sound(pattern[i])
      draw(pattern.slice(0, i + 1))
      message(`重听暗号 · 第 ${i + 1} 拍　${pattern[i] === '1' ? '敲一下' : '空一拍'}`, 'help')
      playback = i < pattern.length - 1 ? setTimeout(() => play(i + 1), beat) : setTimeout(stopDemo, beat * 2)
    }
    play(0)
  }
  function act(role) {
    if (role === 'close') return back()
    if (sent) return
    if (role === 'undo') {
      if (preview) stopDemo()
      clearTimeout(delay)
      delay = null
      retry = false
      entry = entry.slice(0, -1)
      dark()
      draw()
      message()
      return
    }
    if (delay) return
    if (role === 'demo') return demonstrate()
    if (preview) stopDemo()
    if (retry) entry = ''
    retry = false
    const bit = role === 'rest' ? '0' : '1'
    entry += bit
    sound(bit)
    draw()
    if (entry.length < 4) return message()
    message('听，管子那头……', 'help')
    // Leave a beat to see the fourth stamp and allow a last undo.
    delay = setTimeout(() => {
      sent = true
      submit(entry)
    }, beat)
  }
  listen(root, 'click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    if (e.detail > 0) root.focus({ preventScroll: true })
    act(button.dataset.role)
  })
  listen(root, 'keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    if (e.key === 'Tab') {
      const buttons = [...root.querySelectorAll('button')]
      if (e.shiftKey && (e.target === root || e.target === buttons[0])) {
        e.preventDefault()
        buttons.at(-1).focus()
      } else if (!e.shiftKey && e.target === buttons.at(-1)) {
        e.preventDefault()
        buttons[0].focus()
      }
      return
    }
    const role = { ' ': 'knock', ArrowRight: 'rest', Backspace: 'undo' }[e.key]
    if (!role) return
    e.preventDefault()
    if (e.repeat) return
    root.focus({ preventScroll: true })
    act(role)
  })
  listen(document, 'visibilitychange', () => {
    if (document.hidden && preview) stopDemo()
  })
  draw()
  message()
  root.focus({ preventScroll: true })
  return {
    wrong() {
      if (controller.signal.aborted) return
      clearTimeout(delay)
      sent = false
      delay = null
      retry = true
      message('暗号没对上。撤回一拍，或从头再敲。', 'wrong')
    },
    destroy() {
      controller.abort()
      clearTimeout(delay)
      clearTimeout(playback)
      dark()
      vibration?.cancel()
      root.remove()
    },
  }
}
