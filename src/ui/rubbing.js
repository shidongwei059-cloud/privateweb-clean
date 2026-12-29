// The tablet is fixed in paper coordinates. A swipe with 3 events should
// discover the same text as a slow pencil stroke at 120 Hz.
export const sheetWidth = 960,
  sheetHeight = 292
const radius = 66
export function graphiteCoverage() {
  const points = []
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 4; j++) points.push({ x: 77 + i * 47.4, y: 55 + j * 59, seen: false })
  let count = 0
  return (from, to) => {
    const dx = to.x - from.x,
      dy = to.y - from.y
    const length = dx * dx + dy * dy
    for (const pt of points) {
      if (pt.seen) continue
      const dot = (pt.x - from.x) * dx + (pt.y - from.y) * dy
      const u = length ? Math.max(0, Math.min(1, dot / length)) : 0
      if ((from.x + u * dx - pt.x) ** 2 + (from.y + u * dy - pt.y) ** 2 <= radius * radius) {
        pt.seen = true
        count++
      }
    }
    return Math.min(1, count / 43)
  }
}

// Waxed carbon paper preserves the pen indentations. Drag over a negative
// relief cut from a charcoal field with short strokes following the fold.
function impression() {
  const layer = document.createElement('canvas')
  layer.width = sheetWidth
  layer.height = sheetHeight
  const ctx = layer.getContext('2d')
  let seed = 1538
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pencil = ctx.createLinearGradient(0, 0, 0, sheetHeight)
  for (const [stop, level] of [
    [0, 0],
    [0.09, 0.65],
    [0.31, 0.84],
    [0.53, 0.77],
    [0.71, 0.82],
    [0.9, 0.66],
    [1, 0],
  ])
    pencil.addColorStop(stop, 'rgba(47,43,42,' + level + ')')
  ctx.fillStyle = pencil
  ctx.fillRect(0, 0, sheetWidth, sheetHeight)
  ctx.strokeStyle = '#201f1e'
  for (let i = 0; i < 4100; i++) {
    const x = rand() * 1140 - 180,
      y = rand() * 347
    const span = 28 + rand() * 185
    ctx.lineWidth = rand() * 2 + 0.5
    ctx.globalAlpha = 0.06 + rand() * 0.38
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + span, y - 11 - rand() * 49)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  ctx.save()
  ctx.translate(59, 104)
  ctx.rotate(-0.019)
  const script = (x, y, size, words) => {
    ctx.font = '700 ' + size + 'px "Kaiti SC",KaiTi,"Noto Serif CJK SC",serif'
    ctx.textAlign = 'left'
    ctx.fillStyle = '#13100f'
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillText(words, x + 2, y + 3, 838 - x)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillText(words, x, y, 838 - x)
  }
  script(0, 3, 55, '23:36　西闸尚有六人未撤')
  script(47, 110, 58, '调度长　许志城　签收')
  ctx.restore()
  const mask = ctx.createLinearGradient(0, 0, sheetWidth, 0)
  for (const [step, alpha] of [
    [0, 1],
    [0.06, 0],
    [0.94, 0],
    [1, 1],
  ])
    mask.addColorStop(step, 'rgba(0,0,0,' + alpha + ')')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = mask
  ctx.fillRect(0, 0, sheetWidth, sheetHeight)
  ctx.globalAlpha = 0.34
  ctx.fillStyle = 'black'
  for (let i = 0; i < 26500; i++)
    ctx.fillRect(rand() * sheetWidth, rand() * sheetHeight, rand() * 2 + 0.55, rand() * 1.35 + 0.6)
  return layer
}

export function graphite(canvas) {
  const ctx = canvas.getContext('2d')
  const pattern = ctx.createPattern(impression(), 'no-repeat')
  ctx.strokeStyle = pattern
  ctx.fillStyle = pattern
  ctx.lineCap = 'round'
  let count
  function clear() {
    count = graphiteCoverage()
    ctx.clearRect(0, 0, sheetWidth, sheetHeight)
  }
  clear()
  function stroke(a, b) {
    ctx.beginPath()
    ctx.lineWidth = radius * 1.94
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x + 0.001, b.y)
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.beginPath()
    for (let i = 0; i < 20; i++) {
      const t = ((i % 2) * 2 - 1) * (radius + Math.random() * 9 - 3)
      ctx.moveTo(a.x + t * 0.15, a.y + t)
      ctx.lineTo(b.x + t * 0.15, b.y + t + Math.random() * 10 - 5)
    }
    ctx.stroke()
    return count(a, b)
  }
  function full() {
    ctx.clearRect(0, 0, sheetWidth, sheetHeight)
    ctx.fillRect(0, 0, sheetWidth, sheetHeight)
  }
  return { stroke, clear, full }
}
