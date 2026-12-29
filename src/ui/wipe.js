// Track area in glass coordinates, independent of device pixel density.
// A single fast swipe is a capsule, not two isolated endpoint samples.
export function mirrorTrace() {
  const points = []
  for (let i = 0; i < 19; i++) for (let j = 0; j < 7; j++) points.push([94 + 34 * i, 104 + 38 * j, false])
  let total = 0
  return (a, b) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      span = dx * dx + dy * dy
    for (const v of points) {
      if (v[2]) continue
      const d = span ? Math.min(1, Math.max(0, ((v[0] - a.x) * dx + (v[1] - a.y) * dy) / span)) : 0
      if (Math.hypot(v[0] - a.x - d * dx, v[1] - a.y - d * dy) < 63) {
        total++
        v[2] = true
      }
    }
    return Math.min(1, total / 81)
  }
}
function steam(ctx, w, h) {
  const grd = ctx.createRadialGradient(0.45 * w, 0.45 * h, 0.1 * h, 0.51 * w, 0.55 * h, 0.63 * w)
  grd.addColorStop(0, '#879b91')
  grd.addColorStop(0.65, '#5c7874')
  grd.addColorStop(1, '#24363a')
  ctx.fillStyle = grd
  ctx.fillRect(0, 0, w, h)
  const rng = () => Math.random()
  let wet = ctx.getImageData(0, 0, w, h)
  for (let i = 0; i < wet.data.length; i += 4) {
    const d = (rng() - 0.5) * 14
    for (let j = 0; j < 3; j++) wet.data[i + j] += d
    wet.data[i + 3] = 244 + rng() * 11
  }
  ctx.putImageData(wet, 0, 0)
  for (let i = 0; i < 1000; i++) {
    const x = rng() * w,
      y = rng() * h,
      r = 0.4 + rng() ** 4 * 4
    ctx.fillStyle = '#1a292c56'
    ctx.beginPath()
    ctx.ellipse(x, y, r, r * 1.34, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#ddf1eaa6'
    ctx.beginPath()
    ctx.arc(x - r * 0.3, y + r * 0.39, r * 0.39, 0, Math.PI * 2)
    ctx.fill()
    if (i % 22 === 0) {
      ctx.strokeStyle = '#1a292c45'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - 1, y - 8)
      ctx.lineTo(x + 3, y - 30 - rng() * 54)
      ctx.stroke()
    }
  }
}

export function wipeMirror(root, { cue, settings, onProgress, reflection }) {
  const glass = root.querySelector('.mirror-view')
  const canvas = root.querySelector('.fog')
  const ctx = canvas.getContext('2d')
  const rect = root.querySelector('.glass')
  const trace = mirrorTrace()
  const enabled = !!(settings.frights && settings.motion)
  const view = reflection?.(glass, enabled)
  let hand,
    last,
    done = false,
    raf,
    prev,
    age = -1,
    lastSound = -500,
    shouted = false
  view?.draw()
  steam(ctx, 800, 440)
  function draw(t) {
    if (document.hidden) {
      prev = t
      raf = requestAnimationFrame(draw)
      return
    }
    const dt = Math.min(0.15, Math.max(0, (t - (prev ?? t)) / 1000))
    if (dt < 0.032 && prev !== undefined) {
      raf = requestAnimationFrame(draw)
      return
    }
    prev = t
    age += dt
    if (age >= 0.49 && !shouted) {
      shouted = true
      cue('tear', -0.3, 0.92)
    }
    view?.draw(age, dt)
    if (age < 1.77) raf = requestAnimationFrame(draw)
    else rect.classList.remove('visitor')
  }
  function reveal() {
    if (done) return
    done = true
    hand = null
    ctx.clearRect(0, 0, 800, 440)
    rect.classList.add('wiped')
    if (enabled && view) {
      cue('punching', 0.3)
      age = 0
      rect.classList.add('visitor')
      raf = requestAnimationFrame(draw)
    }
    onProgress(1, true)
  }
  const point = (e) => {
    const b = canvas.getBoundingClientRect()
    return { x: (800 * (e.clientX - b.left)) / b.width, y: (440 * (e.clientY - b.top)) / b.height }
  }
  function wipe(e) {
    if (hand !== e.pointerId || done) return
    const p = point(e)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    for (const w of [166, 147, 119]) {
      ctx.strokeStyle = w > 120 ? 'rgba(0,0,0,.24)' : '#000'
      ctx.lineWidth = w
      ctx.beginPath()
      ctx.moveTo(last.x, last.y)
      ctx.lineTo(p.x + 0.01, p.y)
      ctx.stroke()
    }
    if (e.timeStamp - lastSound > 125) {
      cue('graphite', 0, 0.68)
      lastSound = e.timeStamp
    }
    const amount = trace(last, p)
    if (amount >= 1) reveal()
    else onProgress(amount, false)
    last = p
  }
  canvas.onpointerdown = (e) => {
    if (done || e.button !== 0 || hand != null) return
    hand = e.pointerId
    canvas.setPointerCapture(hand)
    last = point(e)
    wipe(e)
  }
  canvas.onpointermove = wipe
  canvas.onlostpointercapture = (e) => {
    if (e.pointerId === hand) hand = null
  }
  return {
    clear: reveal,
    destroy() {
      cancelAnimationFrame(raf)
      view?.dispose()
      canvas.onpointerdown = canvas.onpointermove = canvas.onlostpointercapture = null
    },
  }
}
