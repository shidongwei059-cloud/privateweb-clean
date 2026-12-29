import './puzzle.css'
import './callback.css'
import { icon } from './icons.js'
import surfaces from '../maps/surfaces.webp'
import wall from '../maps/wall.webp'

// The 1 hole is just above three o'clock. Ten pulses for zero put it
// immediately below the finger stop, almost a full turn from rest.
const holes = Array.from({ length: 10 }, (_, i) => {
  const a = ((-15 - 30 * i) * Math.PI) / 180
  return { digit: String((i + 1) % 10), x: 200 + 151 * Math.cos(a), y: 200 + 151 * Math.sin(a) }
})
const travel = (digit) => 43 + 30 * ((Number(digit) || 10) - 1)

function cord() {
  // Centre line of a spring bending around the left cheek of the case.
  let path = 'M101 95'
  for (let i = 0; i <= 350; i++) {
    const t = i / 350
    const a = Math.PI * 70 * t
    const x = 19 + 290 * (t - 0.45) ** 2 + 12 * Math.cos(a)
    const y = 97 + 367 * t + 6 * Math.sin(a) - 13 * (t - 0.45) * Math.cos(a)
    path += 'L' + x.toFixed(1) + ' ' + y.toFixed(1)
  }
  return path + 'L150 454'
}

// Highlights from the desk lamp on the left and the cold window on the
// right are deliberately asymmetric. Only the ear caps share geometry.
function telephone() {
  const upright = (x) => `<g transform="translate(${x} 80)">
    <rect width="56" height="91" rx="22" fill="#260c09"/>
    <rect x="3" y="4" width="50" height="91" rx="19" fill="url(#cb-edge)"/>
    <rect x="7" y="6" width="39" height="73" rx="17" fill="url(#cb-cap)"/>
    <path d="M10 33Q6 7 26 9" fill="none" stroke="#ffd2a0" stroke-width="2" opacity=".42"/>
  </g>`
  const end = (x) => `<g transform="translate(${x} 82)">
    <ellipse cy="16" rx="79" ry="63" fill="#100b08"/>
    <ellipse cy="9" rx="83" ry="65" fill="url(#cb-edge)"/>
    <ellipse cy="1" rx="84" ry="65" fill="url(#cb-collar)" stroke="#270805" stroke-width="2"/>
    <ellipse rx="80" ry="61" fill="#390b06" stroke="#160908" stroke-width="2"/>
    <ellipse cy="-9" rx="76" ry="62" fill="url(#cb-cap)"/>
    <ellipse cy="-9" rx="76" ry="62" fill="url(#cb-scuffs)" opacity=".12" style="mix-blend-mode:screen"/>
    <path d="M-72 -20A75 61 0 0 1 -31 -62" fill="none" stroke="#ffc089" stroke-width="2" opacity=".4"/>
    <path d="M-57 -38 Q-43 -57 -20 -62" stroke="#ffbc81" opacity=".48" stroke-width="3" fill="none"/>
    <path d="M19 48 Q55 37 60 24" stroke="#ffc7ae" opacity=".28" stroke-width="1.8" fill="none"/>
    <ellipse cx="-39" cy="-45" rx="21" ry="7" transform="rotate(-38 -39 -45)" fill="#ffe6b6" opacity=".26" filter="url(#cb-blur)"/>
  </g>`
  return `<svg class="cb-body" aria-hidden="true" viewBox="0 0 600 600">
    <defs>
      <path id="cb-cord" d="${cord()}"/>
      <filter id="cb-blur" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="3.1"/></filter>
      <pattern id="cb-patina" patternUnits="userSpaceOnUse" width="650" height="650">
        <image id="cb-textures" width="1350" height="1350" x="-688" y="-688"/>
      </pattern>
      <pattern id="cb-scuffs" patternUnits="userSpaceOnUse" width="650" height="650" patternTransform="rotate(23)">
        <use href="#cb-textures" transform="translate(675 0)"/>
      </pattern>
      <linearGradient id="cb-join">
        <stop stop-color="black"/>
        <stop offset=".23" stop-color="white"/>
        <stop offset=".77" stop-color="white"/>
        <stop offset="1" stop-color="black"/>
      </linearGradient>
      <mask id="cb-soft-join"><rect width="515" x="60" height="100" fill="url(#cb-join)"/></mask>
      <linearGradient id="cb-edge">
        <stop stop-color="#2a0906"/><stop offset=".018" stop-color="#b34b2e"/>
        <stop offset=".048" stop-color="#682216"/><stop offset=".09" stop-color="#351009"/>
        <stop offset=".3" stop-color="#5b150e"/><stop offset=".78" stop-color="#310806"/>
        <stop offset=".94" stop-color="#1b0806"/><stop offset=".986" stop-color="#472424"/><stop offset="1" stop-color="#150d0d"/>
      </linearGradient>
      <radialGradient id="cb-face" cx=".38" cy=".48" r=".72">
        <stop stop-color="#b5361b"/><stop offset=".55" stop-color="#952315"/>
        <stop offset=".75" stop-color="#6f1810"/><stop offset=".86" stop-color="#4d0e0a"/>
        <stop offset="1" stop-color="#260907"/>
      </radialGradient>
      <linearGradient id="cb-bevel">
        <stop stop-color="#260907"/><stop offset=".02" stop-color="#88311a"/>
        <stop offset=".035" stop-color="#c9683d"/><stop offset=".043" stop-color="#f6ad6b"/>
        <stop offset=".049" stop-color="#c05a38"/><stop offset=".067" stop-color="#a9351c"/>
        <stop offset=".15" stop-color="#8b211000"/><stop offset=".8" stop-color="#690e0500"/>
        <stop offset=".94" stop-color="#340905"/><stop offset=".971" stop-color="#2a090c"/>
        <stop offset=".987" stop-color="#6b4944"/><stop offset="1" stop-color="#33100c"/>
      </linearGradient>
      <linearGradient id="cb-handle" x2="0" y2="1">
        <stop stop-color="#290b07"/><stop offset=".03" stop-color="#7d2113"/>
        <stop offset=".12" stop-color="#d15a3a"/><stop offset=".17" stop-color="#a7351d"/>
        <stop offset=".29" stop-color="#831e11"/><stop offset=".46" stop-color="#56110c"/>
        <stop offset=".58" stop-color="#3a0906"/><stop offset=".63" stop-color="#64201a"/>
        <stop offset=".65" stop-color="#230704"/><stop offset=".88" stop-color="#170906"/>
        <stop offset="1" stop-color="#551d14"/>
      </linearGradient>
      <linearGradient id="cb-collar" x1=".16" x2=".8" y2="1">
        <stop stop-color="#e4905d"/><stop offset=".29" stop-color="#993c24"/>
        <stop offset=".73" stop-color="#661711"/><stop offset=".83" stop-color="#340c0b"/>
        <stop offset="1" stop-color="#725049"/>
      </linearGradient>
      <radialGradient id="cb-cap" cx=".31" cy=".23" r=".81">
        <stop stop-color="#d06b46"/><stop offset=".17" stop-color="#ab3b22"/>
        <stop offset=".41" stop-color="#8e2113"/><stop offset=".71" stop-color="#58110a"/>
        <stop offset=".92" stop-color="#2d0806"/><stop offset=".98" stop-color="#220a0a"/>
        <stop offset="1" stop-color="#6c3d31"/>
      </radialGradient>
      <path id="cb-shell" d="M75 512Q72 495 78 465L126 173Q137 95 193 94H443Q499 95 510 173L558 465Q574 554 503 557H132Q84 556 75 512Z"/>
      <path id="cb-grip" d="M67 26C150 22 214 3 318 3S486 22 569 26L551 88C427 85 456 65 318 65S209 85 85 88Z"/>
    </defs>
    <g fill="none" stroke-linejoin="round">
      <use href="#cb-cord" stroke="#170905" stroke-width="11"/>
      <use href="#cb-cord" stroke="#6d2116" stroke-width="7"/>
      <use href="#cb-cord" stroke="#cd7148" transform="translate(-1.3 -2)" stroke-width="2" opacity=".68"/>
      <use href="#cb-cord" stroke="#220403" transform="translate(1.6 2.2)" stroke-width="3" opacity=".7"/>
    </g>
    <rect x="91" y="460" width="452" height="133" rx="58" fill="#100e0c" stroke="#201b18" stroke-width="2"/>
    <rect x="74" y="428" width="486" height="154" rx="59" fill="url(#cb-edge)" stroke="#180c08" stroke-width="4"/>
    <use href="#cb-shell" transform="translate(0 9)" fill="#230805" stroke="#190907" stroke-width="3"/>
    <use href="#cb-shell" transform="translate(0 5)" fill="#6a2817"/>
    <use href="#cb-shell" fill="url(#cb-face)"/>
    <use href="#cb-shell" fill="url(#cb-bevel)"/>
    <use href="#cb-shell" fill="url(#cb-patina)" opacity=".53" style="mix-blend-mode:overlay"/>
    <use href="#cb-shell" fill="url(#cb-scuffs)" opacity=".17" style="mix-blend-mode:screen"/>
    <path d="M79 472Q75 548 143 548H493Q538 548 552 517" fill="none" stroke="#ff9878" opacity=".33" stroke-width="2"/>
    <path d="M91 466Q86 532 163 530L465 531" fill="none" stroke="#ffc281" opacity=".22" filter="url(#cb-blur)" stroke-width="5"/>
    <path d="M134 300L149 207Q211 177 248 94H384Q439 183 492 194L505 300Q323 154 134 300" fill="#240906" opacity=".48" filter="url(#cb-blur)"/>
    <path d="M118 191Q166 213 210 189Q272 126 306 146 Q367 135 434 183 Q473 222 515 180L499 122L140 121Z" fill="#210604" opacity=".61" filter="url(#cb-blur)"/>
    <g class="cb-receiver">
      ${end(122)}${end(514)}
      <use href="#cb-grip" fill="url(#cb-handle)" mask="url(#cb-soft-join)"/>
      <path d="M127 23Q233 9 356 12T497 24" fill="none" stroke="#ffd197" stroke-width="4" opacity=".6" filter="url(#cb-blur)"/>
      <use href="#cb-grip" fill="url(#cb-scuffs)" mask="url(#cb-soft-join)" opacity=".16" style="mix-blend-mode:screen"/>
    </g>
    ${upright(177)}${upright(403)}
  </svg>`
}

function dial() {
  // The translucent finger wheel turns over a fixed enamel number plate.
  // Its ten openings are actual cutouts, independent of the hit targets.
  const cutouts = holes.map(({ x, y }) => `M${x - 31} ${y}a31 31 0 1 0 62 0a31 31 0 1 0-62 0Z`).join('')
  return `<div class="cb-dial" role="group" aria-label="旋转拨号盘">
    ${holes
      .map(
        ({ x, y, digit }) =>
          `<button data-role="digit" data-value="${digit}" style="left:${x / 4}%;top:${y / 4}%" aria-label="${digit}"><span>${digit}</span></button>`,
      )
      .join('')}
    <svg viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <linearGradient id="cb-steel" x2=".9" y2=".8">
          <stop stop-color="#967347"/><stop offset=".08" stop-color="#f8e2ab"/>
          <stop offset=".22" stop-color="#875d34"/><stop offset=".48" stop-color="#312013"/>
          <stop offset=".61" stop-color="#a6804d"/><stop offset=".74" stop-color="#eacb8f"/>
          <stop offset=".9" stop-color="#5c391d"/><stop offset="1" stop-color="#bb8851"/>
        </linearGradient>
        <linearGradient id="cb-resin" x1=".11" y1=".04" x2=".9" y2=".9">
          <stop stop-color="#f6d692"/><stop offset=".12" stop-color="#52483f"/><stop offset=".41" stop-color="#211e1a"/>
          <stop offset=".47" stop-color="#100e09"/><stop offset=".51" stop-color="#47433b"/>
          <stop offset=".68" stop-color="#28211a"/><stop offset="1" stop-color="#181411"/>
        </linearGradient>
      </defs>
      <g class="cb-wheel">
        <path fill-rule="evenodd" fill="url(#cb-resin)" fill-opacity=".56" stroke="url(#cb-steel)" stroke-width="4" d="M10 200a190 190 0 1 0 380 0a190 190 0 1 0-380 0Z${cutouts}"/>
        ${holes.map(({ x, y }) => `<circle cx="${x}" cy="${y}" r="34" stroke="url(#cb-steel)" stroke-width="1.5"/>`).join('')}
      </g>
      <path d="M344 206A144 144 0 0 1 321 278l18 -6m-18 6 -1 -18" stroke="#e6c18b" opacity=".87" stroke-width="3.6"/>
    </svg>
    <div class="cb-medallion" aria-hidden="true"><div><svg viewBox="0 0 100 40">
      <path d="M6 13h22l3 4H11Zm6 8h21l3 4H17Zm6 8h19l3 4H23ZM94 13H72l-3 4h20Zm-6 8H67l-3 4h19Zm-6 8H63l-3 4h17Z"/>
      <path d="M50 1l5.3 12 13 .9-10 8.5L61 36l-11-7-11 7 2.7-13.6-10-8.5 13-.9Z"/>
    </svg><span>值班室</span></div></div>
    <div class="cb-stop" aria-hidden="true"></div>
  </div>`
}

// One short buffer per gesture. Starting a new turn cuts off any remaining
// return pulses from the old one without touching the game's AudioContext.
function phoneSound(tone, volume) {
  let source
  function stop() {
    source?.stop()
    source = null
  }
  function play(kind, count = 0, wind = 0) {
    stop()
    const ctx = tone?.()
    const level = volume()
    if (!ctx || !level || document.hidden || ctx.state === 'closed') return
    const rate = 24000
    const busy = kind === 'busy'
    const end = wind + 0.056 + count * 0.038
    const buffer = ctx.createBuffer(1, (busy ? 0.77 : end + 0.13) * rate, rate)
    const samples = buffer.getChannelData(0)
    function click(at, hz, amount) {
      const start = Math.round(rate * at)
      for (let i = 0; i < 0.053 * rate; i++) {
        const t = i / rate
        const body = Math.sin(2 * Math.PI * hz * t)
        const spring = Math.sin(2 * Math.PI * hz * 3.21 * t)
        samples[start + i] +=
          amount *
          level *
          ((body + 0.39 * spring) * Math.exp(-t * 145) + (2 * Math.random() - 1) * Math.exp(-t * 362))
      }
    }
    click(0, kind === 'hang' ? 185 : kind === 'tick' ? 1180 : 418, kind === 'tick' ? 0.063 : 0.137)
    if (kind === 'hang') click(0.04, 274, 0.12)
    if (count) {
      click(wind, 657, 0.064)
      for (let i = 0; i < count; i++) {
        const t = wind + 0.043 + i * 0.038
        click(t, 1280 - i * 13, 0.068)
        click(t + 0.014, 718, 0.039)
      }
      click(end, 337, 0.11)
    }
    if (busy || kind === 'call') {
      for (let i = rate * 0.02; i < samples.length; i++) {
        const t = i / rate - 0.02
        const gate = Math.min(t % 0.5, 0.25 - (t % 0.5), (samples.length - i) / rate)
        if (gate > 0) samples[i] += 0.057 * level * Math.min(1, 150 * gate) * Math.sin(t * Math.PI * 900)
      }
    }
    source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start()
  }
  return { play, stop }
}

const handset =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4l4-2 3 6-2 2q2 4 6 6l2-2 6 3-2 4C11 22 2 13 3 4Z"/></svg>'
const erase =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12l6-7h14v14H8ZM11 9l6 6m0-6-6 6"/></svg>'
const bulb =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 15c0-3-3-3-3-7a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 18h6m-5 3h4M12 15v-4l-2-2m2 2 2-2"/></svg>'

export function mountCallback(container, { extension, submit, tone, volume = () => 1, back, reduced }) {
  const quiet =
    reduced || container.closest('.reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches
  const sound = phoneSound(tone, volume)

  const root = document.createElement('div')
  root.className = 'mechanism callback'
  root.classList.toggle('mk-reduced', !!quiet)
  root.tabIndex = -1
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-modal', 'true')
  root.setAttribute('aria-label', '回拨零线')
  root.style.setProperty('--mk-wall', `url("${wall}")`)
  root.style.setProperty('--mk-surfaces', `url("${surfaces}")`)
  root.innerHTML = `
    <button data-role="close" aria-label="返回值班室">${icon('close')}</button>
    <div class="mk-stage">
      <div class="mk-art"><div class="cb-phone">${telephone()}${dial()}</div></div>
      <div class="mk-detail">
        <div class="mk-location">值班室 · 分机</div>
        <h2>回拨零线</h2>
        <div class="mk-evidence"><div class="mk-paper">
          <div class="mk-document-title">陈有生<small>回拨便笺</small></div>
          <p>先拨 <mark>0</mark>，再拨三位分机号。</p>
          <p class="cb-number" aria-live="polite"></p>
        </div></div>
        <div class="mk-message" role="status"></div>
        <div class="cb-entry">
          <button data-role="hang">${handset}<span>挂断</span></button>
          <output aria-live="polite"><span></span><span></span><span></span><span></span></output>
          <button data-role="erase">${erase}退格</button>
        </div>
        <div class="mk-actions">
          <button data-role="check">${handset}呼叫</button>
          <button data-role="hint" aria-label="提示">${bulb}<span>提示</span><span class="mk-pips"></span></button>
        </div>
      </div>
    </div>`
  const find = (selector) => root.querySelector(selector)
  const all = (selector) => root.querySelectorAll(selector)
  find('#cb-patina image').setAttribute('href', surfaces)
  container.append(root)
  const controller = new AbortController()
  const listen = (el, event, fn) => el.addEventListener(event, fn, { signal: controller.signal })
  const wheel = find('.cb-wheel')
  const plate = find('.cb-dial')
  const display = find('output')
  const hang = find('[data-role="hang"]')
  let entry = '',
    last = '',
    hint = 0,
    pending = false,
    retry = false
  let number, steps, spin, drag
  function message(text = steps[hint], state = hint ? 'help' : '') {
    root.dataset.feedback = state
    find('.mk-message').textContent = text
  }
  function showHint(index) {
    hint = index
    all('.mk-pips i').forEach((el, i) => el.classList.toggle('mk-on', i < hint))
    find('[data-role="hint"] span').textContent = hint === steps.length - 1 ? '收起' : hint ? '再提示' : '提示'
    message()
  }
  // A companion can discover the extension while this player is dialing.
  // Update just the note and hint sequence, never the digits or input focus.
  function setExtension(value) {
    if (controller.signal.aborted || value === number) return
    const next = /^\d{3}$/.test(value) ? String(value) : null
    if (number === next) return
    number = next
    find('.cb-number').innerHTML = number
      ? `外廊寻人启事 · 家属分机 <strong>${number}</strong>`
      : '去外廊找寻人启事，查家属分机号。'
    steps = [
      '点按数字，或顺时针拖到挡片后松手。',
      '先拨下方的 0，接入零线。',
      number ? '接着拨陈有生的三位家属分机号。' : '返回外廊，找寻人启事上的家属分机。',
    ]
    if (number) steps.push('依次拨 0 → ' + [...number].join(' → ') + '，再按呼叫。')
    find('.mk-pips').innerHTML = '<i></i>'.repeat(steps.length - 1)
    showHint(0)
  }
  function update() {
    root.classList.toggle('cb-lifted', !!entry)
    display.querySelectorAll('span').forEach((el, i) => (el.textContent = entry[i] || ''))
    display.setAttribute('aria-label', '已拨号码　' + ([...entry].join(' ') || '空'))
    const recall = !entry && last
    hang.classList.toggle('cb-recall', !!recall)
    hang.querySelector('span').textContent = recall ? '重拨' : '挂断'
    message()
  }
  function stopWheel() {
    spin?.cancel()
    wheel.style.transform = ''
    drag = null
    root.classList.remove('cb-turning')
  }
  function turn(digit, angle = 0) {
    const pulses = Number(digit) || 10
    const to = travel(digit)
    const wind = angle ? 0.035 : 0.087 + 0.011 * pulses
    const total = wind + 0.056 + 0.038 * pulses
    sound.play('dial', pulses, wind)
    if (quiet) return
    spin = wheel.animate(
      [
        { transform: `rotate(${angle}deg)`, easing: 'ease-out' },
        { transform: `rotate(${to}deg)`, offset: wind / total },
        { transform: `rotate(${to}deg)`, offset: (wind + 0.036) / total },
        { transform: 'rotate(0deg)' },
      ],
      { duration: total * 1000 },
    )
  }
  function action(role, digit, angle) {
    if (role === 'close') return back()
    if (pending) return
    stopWheel()
    if (role === 'hint') {
      sound.play('tick')
      return showHint((hint + 1) % steps.length)
    }
    if (role === 'check') {
      if (!number) {
        sound.play('tick')
        return message('分机号还缺三位 · 先去外廊查看寻人启事', 'help')
      }
      if (entry.length < 4) {
        sound.play('tick')
        return message('号码还差 ' + (4 - entry.length) + ' 位。', 'help')
      }
      pending = true
      last = entry
      message('正在接线……')
      sound.play('call')
      return submit(entry)
    }
    if (role === 'digit') {
      if (retry) entry = ''
      if (entry.length === 4) return message('号码已拨满，按呼叫或退格修改。', 'help')
      entry += digit
      turn(digit, angle)
    } else if (role === 'erase') {
      entry = entry.slice(0, -1)
      sound.play('tick')
    } else if (role === 'hang') {
      if (!entry && last) {
        entry = last
        sound.play('tick')
      } else {
        if (entry.length === 4) last = entry
        entry = ''
        sound.play('hang')
      }
    }
    retry = false
    update()
  }

  // Capture on the numbered button. A tap always works, independent of
  // rotation. A deliberate drag must reach the stop to engage the ratchet.
  const angleAt = (e) => (Math.atan2(e.clientY - drag.y, e.clientX - drag.x) * 180) / Math.PI
  let dragged = false
  listen(plate, 'pointerdown', (e) => {
    const button = e.target.closest('button')
    if (pending || !e.isPrimary || e.button || !button) return
    stopWheel()
    dragged = false
    const rect = plate.getBoundingClientRect()
    const digit = button.dataset.value
    drag = {
      id: e.pointerId,
      digit,
      limit: travel(digit),
      startX: e.clientX,
      startY: e.clientY,
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
      turn: 0,
    }
    drag.angle = angleAt(e)
    button.setPointerCapture(drag.id)
  })
  listen(plate, 'pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    if (!dragged && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 8) return
    dragged = true
    root.classList.add('cb-turning')
    const a = angleAt(e)
    const delta = ((a - drag.angle + 540) % 360) - 180
    const next = Math.min(drag.limit, Math.max(0, drag.turn + delta))
    if (Math.floor(next / 30) !== Math.floor(drag.turn / 30)) sound.play('tick')
    drag.angle = a
    drag.turn = next
    if (!quiet) wheel.style.transform = 'rotate(' + next + 'deg)'
  })
  listen(plate, 'pointerup', (e) => {
    if (drag?.id !== e.pointerId) return
    const { turn, limit, digit } = drag
    stopWheel()
    if (!dragged) return
    root.focus({ preventScroll: true })
    if (turn >= limit - 17) return action('digit', digit, turn)
    if (!quiet && turn)
      spin = wheel.animate([{ transform: `rotate(${turn}deg)` }, { transform: 'rotate(0deg)' }], {
        duration: 100 + turn,
      })
    message('还没碰到挡片。顺时针拨到底，或点按数字。', 'help')
  })
  for (const type of ['pointercancel', 'lostpointercapture'])
    listen(plate, type, (e) => {
      if (drag?.id === e.pointerId) stopWheel()
    })
  listen(root, 'click', (e) => {
    const button = e.target.closest('button')
    if (!button) return
    const { role, value } = button.dataset
    if (e.detail > 0 && role === 'digit' && dragged) return
    if (e.detail > 0) root.focus({ preventScroll: true })
    action(role, value)
  })
  listen(root, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    if (e.key === 'Tab') {
      const buttons = [...all('button')]
      if (e.shiftKey && (e.target === root || e.target === buttons[0])) {
        e.preventDefault()
        buttons.at(-1).focus()
      } else if (!e.shiftKey && e.target === buttons.at(-1)) {
        e.preventDefault()
        buttons[0].focus()
      }
      return
    }
    if (e.key === 'Enter' && e.target.tagName === 'BUTTON') return
    const role = /^\d$/.test(e.key) ? 'digit' : { Enter: 'check', Backspace: 'erase', Delete: 'hang' }[e.key]
    if (!role) return
    e.preventDefault()
    if (e.repeat) return
    root.focus({ preventScroll: true })
    action(role, e.key)
  })
  listen(document, 'visibilitychange', () => {
    if (document.hidden) {
      sound.stop()
      stopWheel()
    }
  })
  setExtension(extension ?? null)
  update()
  root.focus({ preventScroll: true })
  return {
    setExtension,
    wrong() {
      if (controller.signal.aborted) return
      pending = false
      retry = true
      message('只有忙音。退格修改，或重新拨号。', 'wrong')
      sound.play('busy')
    },
    destroy() {
      controller.abort()
      sound.stop()
      stopWheel()
      root.remove()
    },
  }
}
