// Original 18-second newsreel. All movement follows the simulation clock, so
// late arrivals and the projectionist see the same splice.
const { PI, sin, cos } = Math
const width = 960,
  height = 514
const dark = '#141516',
  paper = '#edeae0',
  navy = '#35444c'
const type = '"STSong","Songti SC","Noto Serif CJK SC",serif'
function sequence(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function ease(a, b, x) {
  const d = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return d * d * (3 - 2 * d)
}
function rect(c, color, ...q) {
  c.fillStyle = color
  c.fillRect(...q)
}
function ellipse(c, color, x, y, w, h, rotation = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, rotation, 0, 2 * PI)
  c.fill()
}
function ink(c, color, d) {
  c.fillStyle = color
  c.fill(new Path2D(d))
}
function line(c, color, w, ...points) {
  c.strokeStyle = color
  c.lineWidth = w
  c.beginPath()
  c.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1])
  c.stroke()
}
function curve(c, color, w, d) {
  c.strokeStyle = color
  c.lineWidth = w
  c.stroke(new Path2D(d))
}
function gradient(c, top, bottom, from = 0, to = height) {
  const g = c.createLinearGradient(0, from, 0, to)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  return g
}
function nimbus(c, x, y, w, h) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  g.addColorStop(0, '#fffcf4ed')
  g.addColorStop(0.27, '#fffefb7b')
  g.addColorStop(1, '#edece100')
  rect(c, g, -1, -1, 2, 2)
  c.restore()
}
function rain(c, t, heavy) {
  const random = sequence(1507)
  c.beginPath()
  for (let i = 0; i < (heavy ? 513 : 274); i++) {
    const speed = 330 + random() * 352
    const y = (random() * 563 + t * speed) % 563
    const x = random() * 1090 - 34 - y * 0.127
    c.moveTo(x, y)
    c.lineTo(x + speed * 0.004, y - speed * 0.033)
  }
  c.lineWidth = heavy ? 1.4 : 1
  c.strokeStyle = heavy ? '#ecf5ff61' : '#ecf5ff48'
  c.stroke()
}

function skyline(c) {
  const random = sequence(97)
  rect(c, gradient(c, '#555f64', '#f3f0e9', 0, 335), 0, 0, 960, 514)
  // The high stack, water tower, and sawtooth roofs of the textile mill.
  for (const [x, y] of [
    [251, 97],
    [316, 61],
    [560, 153],
  ]) {
    c.fillStyle = '#686e6e'
    c.beginPath()
    c.moveTo(x, 348)
    c.lineTo(x + 7, y)
    c.lineTo(x + 19, y)
    c.lineTo(x + 27, 348)
    c.fill()
    for (let j = 0; j < 6; j++) rect(c, '#898e8a', x + 4 - j * 0.61, y + 15 + j * 23, 18 + j * 1.21, 9)
    rect(c, '#555958', x + 5, y - 3, 17, 6)
  }
  ink(
    c,
    '#83847e',
    'M401 327L411 168 420 168 421 331 M467 324L449 168 455 168 477 325 M397 173V144L434 136 474 144V173L451 183H425Z',
  )
  for (let i = 0; i < 6; i++) line(c, '#727777', 3, 416, 178 + 21 * i, 456, 199 + 21 * i, 414, 199 + 21 * i)
  for (let k = 0; k < 10; k++) {
    c.save()
    c.translate(k * 79 - 140, 0)
    ink(c, '#5e605d', 'M0 326V238L79 208V326Z')
    line(c, '#373d3c', 3, 0, 238, 80, 207, 80, 245)
    for (let j = 0; j < 4; j++) rect(c, random() < 0.65 ? '#b4b7b4' : '#424746', j * 18, 255, 12, 22)
    c.restore()
  }
  rect(c, gradient(c, '#eeeeea00', '#ebeae5d9', 177, 322), 0, 125, 960, 211)
  nimbus(c, 465, 286, 232, 190)
  for (const [x, y] of [
    [183, 116],
    [525, 213],
    [96, 55],
  ]) {
    rect(c, '#252a2a', x, y, 9, 312 - y)
    for (let i = 0; i < 2; i++) {
      rect(c, '#202626', x - 28, y + 13 + 17 * i, 65, 5)
      for (let j = -1; j < 2; j++) rect(c, '#333739', x + j * 21 + 1, y + 6 + 17 * i, 5, 10)
    }
  }
  for (let k = 0; k < 3; k++) {
    c.save()
    c.translate(0, k * 10)
    curve(
      c,
      '#1a1d1c',
      1.5,
      'M-12 129Q87 157 193 126Q391 235 528 211Q741 249 904 169 M0 15Q181 98 394 57T968 139',
    )
    c.restore()
  }
  for (let j = 0; j < 3; j++) {
    const cx = [53, 265, 567][j],
      cy = [188, 264, 244][j]
    const leaves = j ? '#3e4441' : '#252b2a'
    line(c, leaves, 8, cx + 9, 314, cx, cy)
    for (let k = 0; k < 9; k++) {
      const tx = cx + cos(k * 5.8) * (j ? 42 : 98)
      const ty = cy - 32 + sin(k * 5.8) * (j ? 31 : 72)
      line(c, leaves, 3, cx, cy + 55, tx, ty)
      for (let i = 0; i < 36; i++) {
        const x = tx + (random() - 0.5) * (j ? 49 : 81),
          y = ty + (random() - 0.55) * (j ? 37 : 78)
        ellipse(c, leaves, x, y, random() * 9 + 3, random() * 10 + 3)
      }
    }
  }
  rect(c, gradient(c, '#c5c9bf', '#494e52', 304, 497), 0, 308, 960, 208)
  for (let i = 0; i < 597; i++) {
    const y = random() * 213 + 307
    const x = random() * 960
    rect(
      c,
      Math.abs(x - 421) < 164 || Math.abs(x - 670) < 23 ? '#f4f5ef5b' : '#151d1b59',
      x,
      y,
      random() ** 3 * 84 + 7,
      random() ** 3 * 4 + 0.6,
    )
  }
  // Iron railings reflected in standing water.
  for (let i = 0; i < 23; i++) {
    const x = i * 15
    rect(c, '#242a2a', x, 226, 6, 136)
    line(c, '#252a2b', 3, x - 3, 229, x + 3, 217, x + 8, 229)
    for (let k = 0; k < 10; k++) rect(c, '#16232046', x + random() * 6, 365 + random() * 95, 9, 4)
  }
  for (const y of [246, 316]) rect(c, '#222629', 0, y, 356, 8)
  rect(c, '#393d3e', 0, 335, 374, 27)
  rect(c, dark, 0, 357, 374, 4)
  for (let j = 0; j < 7; j++) line(c, '#a9a69d88', 1, 0, 335 + j * 3, 334, 335 + j * 3)
  rect(c, '#4c5150', 316, 217, 55, 151)
  rect(c, '#282d2d', 308, 203, 72, 16)
  rect(c, '#777b77', 316, 221, 9, 147)
  nimbus(c, 350, 199, 86, 86)
  ellipse(c, paper, 350, 191, 14, 14)
  // A nearer gatepost, battered enamel plate, and unlit guard room.
  ink(c, gradient(c, '#0c0f10', '#41413c'), 'M674 133L960 37V442L676 365Z')
  ink(c, dark, 'M696 99L960 0V54L689 143Z')
  for (let i = 0; i < 5; i++) {
    rect(c, gradient(c, '#747671', '#353b39', 129, 259), 774 + 42 * i, 124 - i * 9, 36, 142 + i * 9)
    rect(c, '#171b1d', 772 + 42 * i, 183, 43, 5)
  }
  for (let i = 0; i < 3; i++) line(c, '#787979', 2, 740, 287 + i * 31, 965, 309 + i * 35)
  rect(c, '#3e4140', 621, 68, 123, 333)
  rect(c, '#202222', 697, 68, 48, 333)
  rect(c, '#151818', 601, 56, 156, 24)
  rect(c, '#a3a497', 605, 51, 151, 7)
  for (let i = 0; i < 11; i++) {
    line(c, '#1f2423', 2, 623, 91 + i * 27, 746, 91 + i * 27)
    rect(c, '#75796f', 621, 91 + i * 27, 5, 27)
    rect(c, '#1f2323', 625 + (i % 2) * 55, 93 + i * 27, 2, 25)
  }
  rect(c, '#202421', 631, 93, 72, 276)
  rect(c, '#c7c5b4', 633, 97, 63, 266)
  c.font = 'bold 39px ' + type
  c.fillStyle = '#1e2221'
  for (const [i, ch] of Array.from('南纺工人礼堂').entries()) c.fillText(ch, 645, 135 + i * 43)
  nimbus(c, 649, 79, 83, 100)
  rect(c, '#f1eee2', 620, 75, 62, 6)
  rect(c, '#161e20', 775, 291, 185, 61)
  c.fillStyle = '#c6c5b5'
  c.font = 'bold 28px ' + type
  c.fillText('临时安置点', 789, 329)
  line(c, '#b0b1a9', 6, 831, 361, 791, 361, 803, 350)
  line(c, '#b0b1a9', 6, 791, 361, 803, 371)
  const g = c.createLinearGradient(0, 0, 306, 0)
  g.addColorStop(0, '#0a0b0ab2')
  g.addColorStop(1, '#0a0b0a00')
  rect(c, g, 0, 0, 307, 514)
}

function umbrella(c, x, y, r, opened) {
  c.save()
  c.translate(x, y - 32 * opened)
  c.rotate(-0.126)
  c.scale(r / 110, r / 110)
  const span = 0.111 + 0.889 * opened
  line(c, dark, 5, 0, -66, 0, 52)
  line(c, '#a8afa9', 1, -2, -66, -2, 54)
  curve(c, dark, 5, 'M0 50 Q0 70 14 60')
  c.scale(span, 1 + (1 - opened) * 0.83)
  ink(
    c,
    gradient(c, '#15181b', '#06090a', -53, 14),
    'M-114 5Q-92-50 0-55Q87-53 113 4Q86-4 68 8Q38-1 12 10Q-11 1-39 9Q-57-1-78 8Q-100-1-114 5Z',
  )
  ink(c, '#b5b9b332', 'M-113 3Q-87-49 0-55Q-76-26-78 7Q-96-2-113 3Z')
  for (const end of [-79, -39, 11, 69]) {
    c.beginPath()
    c.moveTo(0, -55)
    c.quadraticCurveTo(end * 0.83, -38, end, 8)
    c.lineWidth = 1.6
    c.strokeStyle = '#9da4a780'
    c.stroke()
  }
  curve(c, '#b1b5b4', 1.7, 'M-113 4Q-92-50 0-55Q87-53 113 4')
  c.restore()
}

function coat(c) {
  // A wet work jacket seen from behind, with a yoke, centre seam and belt.
  ink(
    c,
    '#172127',
    'M-43 4Q-35-8-13-17L11-17Q39-6 44 1L37 33 39 69Q40 83 45 91L24 97 -36 96 -43 90 -37 74 -40 68 -37 43Z',
  )
  ink(c, navy, 'M-43 5L-14-13 14-12 36-1 25 12 20 41 25 68 -18 74 14 77 -36 85 -33 11Z')
  ink(c, '#65777d', 'M-42 4L-27-6 1-17 34-2 8-9 -11-6 -22 2 -29 20 -30 3Z')
  line(c, '#8d9995', 1.2, -31, 14, -3, 15, 29, 11)
  line(c, '#1a282d', 1.4, -29, 16, -4, 17, 26, 13)
  line(c, '#75858b', 1, -4, 15, -1, 69)
  ink(c, '#1d3036', 'M-37 64L-25 57 16 60 -26 53 -22 51 -32 44Z M22 15L17 37 25 31 31 11Z')
  line(c, '#101618', 4, -35, 80, 8, 77, 33, 74)
  for (let i = -2; i <= 2; i++) line(c, '#737d82', 1, i * 12, 82, i * 12 - 6, 90)
  ink(c, '#0c1214', 'M-19-17L-13-22 10-22 20-13 11-8 -19-10Z')
}

function walking(c, t, returning = false) {
  const walk = ease(0.6, 5.7, t)
  const x = returning ? 511 - 74 * walk : 226 + 307 * walk,
    y = 454 - 75 * walk
  const opened = ease(0.33, 1.97, t)
  const phase = t * 6.8
  const stride = sin(phase) * ease(0.36, 1.1, t)
  const sway = 2 * cos(phase * 2)
  const size = 1.22 - 0.44 * walk
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  ellipse(c, '#19232793', 0, 5, 69, 7)
  for (let i = 0; i < 12; i++) {
    rect(c, '#14171970', -23 + 8 * cos(i * 9 + t * 2), 9 + 5 * i, 42 + 17 * sin(5 * i), 3)
  }
  for (const s of [-1, 1]) {
    const step = stride * s,
      knee = 3 + step * 11
    const foot = s * 17 + step * 13,
      lift = Math.max(0, -s * cos(phase)) * 17
    line(c, '#14181b', 32, s * 16, -116, knee + s * 16, -63, foot, -8 - lift)
    line(c, '#343b3c', 11, s * 16 - 5, -102, knee + s * 16 - 7, -61, foot - 6, -15 - lift)
    line(c, '#727873', 2, s * 16 - 14, -100, knee + s * 16 - 14, -62, foot - 14, -21 - lift)
    if (s === 1) {
      c.save()
      c.translate(foot, -lift)
      ink(c, '#0c1010', 'M-16-9Q-13-17 7-17L20-10 19-3 9-4 6 1 -14 0Z')
      c.restore()
    } else ellipse(c, '#0c1010', foot + 2, -7 - lift, 17, 9)
    if (lift < 4) ellipse(c, '#edece69c', foot - 14, 1, 13, 1)
  }
  c.translate(0, -189 + sway)
  ellipse(c, '#121517', -3, -29, 18, 23)
  ink(c, '#080c0e', 'M-23-33Q-20-57-3-54Q14-53 17-36L12-23 -18-21Z')
  curve(c, '#979e9c', 2, 'M-22-36Q-15-61 6-52')
  const hand = -51 + stride * 6
  if (returning) {
    const wave = ease(1.04, 1.72, t) - ease(3, 4.5, t)
    const elbow = -48 - 38 * wave,
      wrist = hand - 65 * wave,
      high = 95 - 149 * wave
    line(c, '#192329', 24, -33, 6, elbow, 47 - 34 * wave, wrist, high)
    line(c, '#43525b', 10, -41, 6, elbow - 6, 44 - 34 * wave, wrist - 4, high)
    c.save()
    c.translate(wrist, high)
    c.rotate(PI * (1 - wave) + 0.16 * sin(9 * t))
    c.lineCap = 'round'
    ellipse(c, '#302e29', 0, -5, 9, 12)
    for (let i = -2; i < 3; i++) line(c, '#22241e', 3.4, i * 3, -9, i * 6 - 1, -22 + i * i)
    c.restore()
  } else {
    line(c, '#192329', 24, -33, 6, -48, 47, hand, 95)
    line(c, '#43525b', 10, -41, 6, -54, 44, hand - 4, 87)
    line(c, '#a2ada9', 1.7, -42, 3, -58, 44, hand - 9, 84)
    ellipse(c, '#44433d', hand, 99, 8, 13)
    // The end of the pry bar trails beside his wet sleeve.
    line(c, '#141819', 5, hand + 13, 58, hand - 19, 153, hand - 28, 159)
    line(c, '#9a9286', 1.2, hand + 11, 58, hand - 22, 153)
  }
  line(c, '#1b2b33', 22, 33, 6, 53, 43, 41, 19 - 22 * opened)
  line(c, '#515f66', 4, 33, 0, 55, 37)
  coat(c)
  umbrella(c, 26, -28, 129, opened)
  ellipse(c, '#7b7d75', 36, 26 - 37 * opened, 6, 9, -0.21)
  c.restore()
}

function arrival(c, t) {
  for (let j = 0; j < 6; j++) {
    const x = 392 + j * 34 + sin(t + j) * 11
    const h = 59 + sin(j * 2.2) * 12
    const y = 336 - h - (j % 2) * 11
    c.save()
    c.translate(x, y)
    c.scale(h / 93, h / 93)
    for (const s of [-1, 1]) line(c, '#2e3434', 9, s * 5, 46, s * (7 + 4 * cos(t * 7 + j)), 91)
    ellipse(c, '#212426', 1, 4, 7, 10)
    ink(c, '#232728', 'M-12 14 Q-2 7 12 13L14 36 17 59 4 56 -15 61 -11 39Z')
    line(c, '#394040', 8, -8, 16, -14, 31, -17, 48)
    line(c, '#555854', 4, 10, 16, 19, 31, 24, 24)
    if (j % 2 === 0) umbrella(c, 16, 0, 42, 1)
    c.restore()
  }
  rain(c, t, false)
  walking(c, t)
  const random = sequence(44)
  for (let j = 0; j < 40; j++) {
    const phase = (t + random()) % 1
    c.strokeStyle = 'rgba(219,225,220,' + 0.62 * (1 - phase) + ')'
    c.lineWidth = 0.91
    c.beginPath()
    c.ellipse(random() * 960, 357 + random() * 157, 4 + phase * 31, 1 + phase * 3, 0, 0, PI * 2)
    c.stroke()
  }
  rain(c, t * 1.41, true)
}

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

function leader(c) {
  rect(c, '#c7c1ad', 0, 0, width, height)
  c.fillStyle = '#afa897'
  c.fill(new Path2D('M480 257V0H960V367Z'))
  line(c, dark, 3, 0, 257, 960, 257)
  line(c, dark, 3, 480, 0, 480, 514)
  for (const r of [211, 187]) {
    c.strokeStyle = '#eceadc'
    c.lineWidth = 5
    c.beginPath()
    c.arc(480, 257, r, 0, 2 * PI)
    c.stroke()
  }
  c.fillStyle = '#181a17'
  c.font = 'bold 350px serif'
  c.fillText('7', 391, 379)
}

// A raincoat in the crush on the other side of the door. Features vanish
// only on the damaged strip, and only with the stronger scares enabled.
function crowd(c, x, y, s, variant, blank) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.rotate(sin(variant * 31) * 0.12)
  const coat = ['#333d41', '#515353', '#252b2d', '#61645e'][variant % 4]
  ink(
    c,
    '#181d1f',
    'M-43 212L-54 73Q-56 40-38 29L-23 24Q-24 17-23 4Q-22-31 1-31Q29-29 25 22L46 35Q55 42 54 72L46 212Z',
  )
  ink(c, coat, 'M-38 194L-47 45 -27 31 -9 27 14 22 46 41 41 194Z')
  ink(c, '#161f22', 'M-30 26L-6 72 1 48 7 63 26 22 17 30 -5 44Z')
  if (variant % 2) ink(c, '#495359', 'M-26 5Q-24-29 1-27Q26-22 27 8L23 28 2 42 -26 28Z')
  ellipse(c, blank ? '#acaeaa' : '#999b92', 1, 3, 16, 22)
  ink(c, '#22282a', 'M-19 14Q-26-22-2-24Q26-24 18 12L9-13Q0-6-12-8Z')
  if (!blank) {
    line(c, '#404641', 3, -13, -1, -6, 0, -2, -1)
    line(c, '#48514e', 3, 5, -1, 11, 0, 15, -1)
    line(c, '#65635d', 2, 1, 0, 0, 8, 4, 8)
    line(c, dark, 1.8, -6, 14, 0, 13, 7, 14)
    ink(c, '#20232446', 'M9-9L17 2 10 20 2 22 7 10Z')
  }
  line(c, '#e6e4d6', 1.4, -48, 54, -42, 38, -22, 25)
  line(c, '#758387', 2, 0, 51, 2, 168)
  line(c, '#161b1c', 2.8, 11, 79, 33, 75, 33, 101, 15, 106)
  for (let i = 0; i < 5; i++) ellipse(c, '#151617', -5, 61 + 21 * i, 2.5, 2.5)
  c.restore()
}

function entrance(c, frights) {
  rect(c, gradient(c, '#8c9699', '#fcf9ed', 0, 226), 0, 0, width, height)
  nimbus(c, 706, 130, 270, 244)
  for (let j = 0; j < 4; j++) {
    const x = 568 + j * 111
    umbrella(c, x, 221 + (j % 2) * 42, 87, 1)
  }
  for (let j = 0; j < 6; j++) crowd(c, 513 + 89 * j, 248 + cos(j * 4) * 27, 1.16, j, frights)
  for (let j = 0; j < 3; j++) crowd(c, 591 + 137 * j, 303 + cos(j * 5) * 33, 1.81, j + 1, frights && j !== 1)
}

function doorLeaf(c, left) {
  const w = left ? 557 : 407
  const panels = left ? 6 : 4
  const random = sequence(left ? 124 : 214)
  c.save()
  rect(c, gradient(c, '#252626', '#666359'), 0, -100, w, 832)
  for (let j = 0; j < panels; j++) {
    const x = (j * w) / panels
    rect(c, ['#413d38', '#4d4b44', '#353531'][j % 3], x, 0, w / panels - 3, 603)
    rect(c, '#232420', x, 0, 4, 600)
    rect(c, '#797261', x + 5, 0, 2, 600)
  }
  for (let j = 0; j < 323; j++) {
    const x = random() * w
    rect(c, j % 2 ? '#e1dfc616' : '#090c0c23', x, random() * 512, random() * 6 + 1, random() ** 3 * 143 + 4)
  }
  // Wired transoms and the steel straps across the doors.
  rect(c, '#101516', 57, -42, w - 119, 214)
  rect(c, gradient(c, '#535c5b', '#aaab9d', 0, 187), 68, -30, w - 142, 189)
  for (let j = 1; j < 5; j++) rect(c, '#2c3333', 68 + (j * (w - 142)) / 5, -37, 7, 201)
  for (const y of [48, 98]) rect(c, '#303634', 68, y, w - 142, 6)
  for (let i = 0; i < 68; i++)
    rect(c, '#e6eae03b', 68 + random() * (w - 144), random() * 122, random() * 3, random() * 73)
  for (const y of [211, 425]) {
    rect(c, '#191c1d', 0, y, w, 41)
    rect(c, '#6f7065', 0, y, w, 3)
    for (let x = 26; x < w; x += 74) {
      ellipse(c, '#0e1010', x, y + 20, 7, 8)
      ellipse(c, '#666761', x - 1, y + 17, 5, 4)
    }
  }
  if (!left) {
    c.translate(205, 155)
    c.rotate(-0.043)
    rect(c, '#191c1f', -107, -44, 218, 95)
    rect(c, '#98998b', -105, -42, 209, 83)
    rect(c, '#262c2b', -102, -39, 203, 77)
    c.fillStyle = '#d9d7c5'
    c.font = 'bold 54px ' + type
    c.fillText('侧 门', -63, 18)
    c.translate(-205, -155)
  }
  c.restore()
}

function lever(c, angle, x, y) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  line(c, dark, 17, 0, -268, 0, 23, -11, 58, -31, 71)
  line(c, '#aeaa9c', 3, -6, -262, -6, 22, -16, 54, -33, 64)
  line(c, '#5d372c', 17, 0, -252, 0, -112)
  line(c, '#7b5947', 5, -4, -252, -4, -112)
  for (let i = 1; i <= 4; i++) line(c, '#170f0c', 3, -9, -248 + 17 * i, 8, -250 + 17 * i)
  c.restore()
}

function opening(c, t) {
  rain(c, t, false)
  const swing = ease(1.63, 3.924, t)
  const pull = ease(0.415, 1.624, t)
  const slack = ease(1.591, 2.542, t)
  const edge = 557 + 346 * swing
  doorLeaf(c, true)
  c.save()
  c.translate(edge, 39 * swing)
  c.transform((961 - edge) / 404, -0.094 * swing, 0, 1, 0, 0)
  doorLeaf(c, false)
  // The handle and keeper travel with the right panel.
  rect(c, '#222827', 4, 264, 101, 58)
  rect(c, '#65665e', 0, 262, 112, 6)
  line(c, '#1d2021', 23, 125, 287, 142, 287, 142, 407, 125, 407)
  line(c, '#aeaa97', 5, 125, 283, 138, 283, 138, 409)
  c.restore()
  rect(c, '#141814', edge - 7, 0, 15, height)
  rect(c, '#9e9b86', edge - 8, 0, 3, height)
  if (swing > 0.003) nimbus(c, 553 + 65 * swing, 192, 162 * swing, 228)
  rect(c, '#101517', 248, 248, 278, 91)
  const bolt = 302 - 143 * pull
  rect(c, '#72746b', bolt, 269, 356, 35)
  rect(c, '#b9b8ac', bolt, 269, 356, 4)
  rect(c, '#212322', bolt, 294, 356, 11)
  for (const x of [287, 443]) {
    rect(c, '#2c3330', x, 256, 45, 71)
    rect(c, '#989a8d', x, 262, 4, 47)
  }
  rect(c, '#242b2b', bolt + 221, 288, 23, 68)
  // Wrist follows the lever, the elbow bends on the outside of the arc.
  const rock = 0.061 * sin(t * 14) * (1 - slack)
  const angle = 0.673 - 0.72 * pull + 0.368 * slack + rock
  const px = 581 - 83 * pull - 41 * slack,
    py = 288 + 347 * slack
  const hx = px + sin(angle) * 196,
    hy = py - cos(angle) * 196
  const x = 301 + 51 * (1 - pull) - 96 * swing
  const y = 239 + 18 * sin(t * 5) * (1 - slack) + 43 * slack
  const ax = x + 91,
    ay = y + 4
  const dx = hx - ax,
    dy = hy - ay,
    len = Math.hypot(dx, dy)
  const bend = Math.sqrt(Math.max(520, 183 * 183 - 0.25 * len * len)) / len
  const ex = ax + dx * 0.5 - dy * bend,
    ey = ay + dy * 0.5 + dx * bend
  line(c, '#11191d', 86, ax, ay, ex, ey, hx, hy)
  line(c, navy, 66, ax, ay, ex, ey, hx, hy)
  line(c, '#536870', 12, ax, ay - 27, ex - 16, ey - 21, hx - 18, hy)
  line(c, '#839094', 3, ax, ay - 39, ex - 31, ey - 16, hx - 28, hy)
  lever(c, angle, px, py)
  c.save()
  c.translate(hx, hy)
  c.rotate(angle)
  ink(c, '#726859', 'M-18 28 Q-35 14-27-3 L-7-29 Q1-31 8-24 Q25-23 22-4 L24 30 Q2 53-18 28Z')
  c.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const d = i * 12 - 18
    line(c, '#29201d', 12, -9 + i * 2, d, 15, d - 5, 18, d)
    line(c, '#b5a78d', 10, -10 + i * 2, d - 1, 10, d - 6, 17, d - 5)
    line(c, '#625348', 1, 5, d - 5, 7, d)
  }
  ink(c, '#a1937a', 'M-21 12Q-36 1-21-16L-3-35Q3-37 7-30L-8-13Q-12-2-21 12Z')
  c.restore()
  c.save()
  c.translate(x, y)
  c.scale(3.13, 3.13)
  c.rotate(0.153 - 0.23 * pull)
  ellipse(c, '#4a4942', 1, -29, 19, 24)
  ink(c, '#0b1011', 'M-22-32Q-19-58 8-55Q24-51 21-29L14-31 8-22 4-19 -18-21Z')
  curve(c, '#a5a69b', 1.3, 'M-19-42Q-12-58 9-55Q22-51 21-32')
  ellipse(c, '#7e7667', 16, -31, 2.7, 5.2)
  line(c, '#1b292d', 23, -29, 5, -53, 38, -65, 105)
  line(c, '#465860', 8, -34, 1, -58, 34, -72, 104)
  coat(c)
  c.restore()
  rain(c, t * 1.21, false)
}

function shelter(c, frights) {
  rect(c, gradient(c, '#353b3b', '#ebe8da', 0, 241), 0, 0, width, height)
  ink(c, '#25292a', 'M0 0H960V64L0 20Z')
  for (const x of [112, 398, 867]) {
    line(c, dark, 4, x, 0, x, 78)
    nimbus(c, x, 116, 145, 177)
    ellipse(c, '#f7f6ec', x, 100, 19, 28)
    line(c, dark, 9, x - 45, 87, x, 68, x + 45, 87)
  }
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 14; i++) {
      const x = 41 + i * (76 + j * 24) - j * 51
      const id = j * 14 + i
      crowd(c, x, 179 + j * 59 + 18 * cos(id * 13), 1.24 + j * 0.63, id, frights)
    }
    if (j !== 2) rect(c, gradient(c, '#eadfc000', '#eff0df5b', 165, 398), 0, 150, 960, 251)
  }
  rect(c, gradient(c, '#0c111100', '#0c1111ed', 336, 536), 0, 0, width, height)
  nimbus(c, 419, 121, 337, 217)
}

// The hand is lit by the open side door. Each finger bends at its
// knuckle as the palm receives the scarf.
function palm(c, close) {
  const fingers = [
    [-35, -75, -43, -121, -52, -167, 10],
    [-12, -81, -16, -136, -19, -187, 11],
    [10, -76, 13, -128, 15, -170, 10],
    [29, -71, 41, -111, 49, -143, 8],
  ]
  c.lineJoin = 'round'
  c.lineCap = 'round'
  for (const [bx, by, kx, ky, tx, ty, r] of fingers) {
    const x = tx - 11 * close,
      y = ty + 61 * close
    const knuckle = ky + 19 * close
    line(c, '#51483e', 2 * r + 2, bx, by, kx, knuckle, x, y)
    line(c, '#bfb59e', 2 * r - 2, bx, by, kx, knuckle, x, y)
    line(c, '#ecdfc1', 2, bx - r * 0.67, by, kx - r * 0.63, knuckle, x - r * 0.71, y)
    for (const k of [0, 3]) line(c, '#857860', 1.4, kx - 6, knuckle + k, kx + 4, knuckle + k + 2)
  }
  ink(c, '#645a4b', 'M-25 22L-28 1Q-57-28-46-83Q-22-113 37-79Q44-43 27-8L29 18Z')
  ink(
    c,
    gradient(c, '#bfb59e', '#998d79', -101, 11),
    'M-24 21L-28 1Q-55-24-44-88Q-14-105 36-81Q43-51 27-5L28 14Z',
  )
  curve(c, '#665b4f', 1.8, 'M-35-72Q-17-62 24-63 M-28-54Q-4-39 17-32 M-39-56Q-9-34-14-3')
  curve(c, '#e8d8bb', 2.3, 'M-30-4Q-46-26-43-49 M-19-49Q-3-42 2-40')
  c.save()
  c.translate(-33, -35)
  c.rotate(0.52 * close)
  ink(c, '#af9f88', 'M7 23Q-14 11-24-7L-54-36Q-57-44-42-44L-21-31 6-20Z')
  curve(c, '#d1c3a8', 3.5, 'M2 21Q-16 6-25-8L-52-37')
  c.restore()
}

function aunt(c, t, reach) {
  c.save()
  c.translate(706 - 61 * reach, 183 - 16 * reach + 2 * sin(t * 3))
  c.scale(1 + 0.133 * reach, 1 + 0.133 * reach)
  // Damp bob, turned-up collar and a sliver of reflected light under the brow.
  ink(c, '#101619', 'M-99 132Q-85 78-92 13Q-107-117-18-123Q96-142 90 6L111 113 46 151Z')
  ink(c, '#363d3e', 'M-53 55L-44 93 -97 116 2 202 67 121 31 96 34 29Z')
  ink(c, gradient(c, '#716f62', '#cbc2ae', -32, 86), 'M-65-54L47-63Q58-9 41 32Q22 81-24 84Q-61 61-70 22L-78-6Z')
  ink(c, '#625d50', 'M-25 16L-39 39 -14 36 -23 32Z M33-34L50-34 37 39 18 55 23 21 11 4Z')
  ink(c, '#101719', 'M-82 23Q-78-94-25-94L61-72 61 17Q40-11 23-53Q-8-19-69-16L-78 36Z')
  ink(c, '#3e4140', 'M-82-67Q-11-156 47-85Q24-98-9-89Q-76-52-81-14Z')
  for (const x of [-48, 6]) {
    curve(c, '#343939', 4, 'M' + (x - 16) + '-8 q14-7 28 2')
    ellipse(c, '#292d2c', x, 7, 11, 3, 0.124)
    ellipse(c, '#1a2020', x - 3, 9, 5, 5)
    ellipse(c, '#e8d9ba', x - 5, 7, 1.6, 1.6)
  }
  ink(c, '#4b3731', 'M-42 55Q-28 49-13 54L-7 55Q-26 63-42 55Z')
  curve(c, '#eee4c9', 1.7, 'M-78-4Q-80-120 0-123 M-71-8Q-70 52-30 81')
  for (let i = 0; i < 7; i++) curve(c, '#7f827c', 1, 'M' + (-58 + 12 * i) + '-88 q-17 7 -23 52')
  // Sleeve reaching past the camera-side shoulder.
  ink(c, '#1b2326', 'M-51 59L-96 88 -178 131 -245 342 211 351 171 155 55 92 35 55 -18 123Z')
  ink(c, '#414e50', 'M-38 106L-98 92 -164 151 -194 345 76 372 117 136 40 84 -5 140Z')
  ink(c, '#111a1c', 'M-56 62L-97 122 -48 113 -68 142 2 229 28 157 62 118 41 58 -3 134Z')
  line(c, '#889397', 2, -142, 116, -93, 89, -62, 70)
  for (let i = 0; i < 3; i++) ellipse(c, dark, 9, 225 + 48 * i, 6, 6)
  c.restore()
}

function scarf(c, t) {
  const wave = 7 * sin(t * 3)
  c.save()
  c.translate(wave, 5 * sin(t * 2))
  ink(c, '#654723', 'M-28-12L26-6Q10 23 4 91L58 199 -6 224 -45 127 -31 29Z')
  ink(c, '#ce9a39', 'M-32-11L22-2Q6 41 5 99L51 197 -2 217 -43 127 -29 25Z')
  ink(c, '#f3c059', 'M-25 21L-2 21 -28 114 10 206 5 209 -38 124Z')
  ink(c, '#855f27', 'M-8 39L-3 85 -17 121 28 204 22 201 -25 124Z')
  line(c, '#795428', 4, -11, 196, 34, 178)
  line(c, '#8a3124', 2, -14, 186, 30, 169)
  for (let i = 0; i < 16; i++)
    line(c, '#c19247', 2.5, -2 + i * 3.4, 215 - i * 1.21, 6 + i * 3.4, 235 - i * 1.41 + sin(i) * 8)
  c.restore()
  ink(c, '#c68c32', 'M-43-2Q-15 6 30-22L36 10 66 27 31 32Q5 49-38 33Z')
  curve(c, '#face6a', 6, 'M-42 1Q-11 8 28-13 M-33 28Q-5 32 18 9')
  curve(c, '#77572c', 3, 'M-41 17Q-1 22 23 0 M35 18L47 26')
  c.fillStyle = '#872a19'
  c.font = 'bold 18px serif'
  c.fillText('★', -23, 24)
}

function handoff(c, t) {
  const reach = ease(0.065, 2.484, t)
  const close = 0.54 * ease(2.36, 3.34, t)
  const take = ease(4.42, 5.66, t)
  aunt(c, t, reach)
  // Chen turns sideways to leave as Fang takes his daughter.
  c.save()
  c.translate(104 - 177 * take, 299)
  c.scale(3.15, 3.15)
  ellipse(c, dark, 0, -32, 23, 30)
  coat(c)
  c.restore()
  c.save()
  c.lineCap = 'round'
  const x = 688 - 171 * reach + 88 * take,
    y = 650 - 327 * reach + 54 * take
  line(c, '#151b1d', 114, 809, 337, 815, 494, x, y)
  line(c, navy, 92, 806, 334, 813, 483, x, y)
  line(c, '#697573', 9, 776, 320, 790, 449, x - 9, y - 32)
  c.translate(x, y)
  c.rotate(-0.175 - 0.49 * reach + 0.4 * take)
  c.scale(1.11, 1.11)
  palm(c, close)
  c.restore()
  // The gold scarf follows Chen’s fist until it meets the other hand.
  // After a short overlap his hand opens and withdraws, empty.
  const pass = ease(0.61, 2.43, t)
  const release = ease(2.28, 2.95, t)
  const pullBack = ease(3.08, 4.21, t)
  const hx = 228 + 189 * pass - 255 * pullBack - 150 * take
  const hy = 442 - 49 * pass + 238 * pullBack + 7 * sin(3 * t)
  const elbowX = 168 + 75 * pass - 128 * pullBack - 129 * take
  const elbowY = 541 - 42 * pass + 29 * pullBack
  const shoulder = 196 - 177 * take
  c.save()
  c.lineCap = 'round'
  line(c, '#142027', 126, shoulder, 354, elbowX, elbowY, hx - 43, hy + 13)
  line(c, navy, 109, shoulder, 349, elbowX, elbowY, hx - 42, hy + 12)
  line(c, '#525f65', 15, shoulder - 34, 341, elbowX - 36, elbowY - 47, hx - 66, hy - 13)
  line(c, '#8c9590', 3, shoulder - 42, 332, elbowX - 44, elbowY - 51, hx - 59, hy - 20)
  c.restore()
  c.save()
  c.translate((hx + 104) * (1 - release) + x * release, (hy - 52) * (1 - release) + y * release)
  c.rotate(-0.27 - 0.395 * pass + 0.4 * take)
  c.scale(1.11, 1.11)
  scarf(c, t)
  c.restore()
  c.save()
  c.translate(hx, hy)
  c.rotate(-0.391)
  ink(c, '#152326', 'M-52-61L-5-58 9 42 -36 49Z')
  ink(
    c,
    '#a3927b',
    'M-9-40L22-54 87-48Q105-44 96-29L125-19Q136-11 123 0L128 12 121 23 103 26 94 38 49 42 -2 24Z',
  )
  for (let i = 0; i < 3; i++) line(c, '#6f604d', 4, 64, -22 + i * 19, 118, -21 + i * 19)
  c.lineCap = 'round'
  for (let j = 0; j < 4; j++) {
    const fingerX = 104 + release * (36 - j * 3)
    const fingerY = -29 + j * 16 + 9 * release
    line(c, '#645849', 16, 78, -29 + j * 17, fingerX, fingerY)
    line(c, '#baa98d', 13, 78, -29 + j * 17, fingerX, fingerY)
    line(c, '#e1cfaa', 2, 89, -32 + j * 17, fingerX, fingerY - 3)
  }
  c.restore()
  // Fang catches the child in front of his wife. The raised scarf stays
  // visible in the gap between them.
  const catchChild = ease(2.98, 4.29, t)
  const carry = ease(4.21, 5.68, t)
  const fx = 1183 - 452 * catchChild + 123 * carry
  const fy = 287 - 9 * catchChild - 27 * carry
  collector(c, fx, fy, catchChild)
  c.save()
  c.translate(237 + 340 * ease(2.43, 4.27, t) + 145 * carry, 654 - 219 * ease(2.63, 3.84, t) - 102 * carry)
  ink(c, '#6c7169', 'M-93 188L-68 83 -27 42 54 28 104 62 149 182Z')
  line(c, '#bebcaa', 13, -45, 78, 16, 68, 54, 45)
  ellipse(c, '#101416', 0, 0, 78, 84)
  ellipse(c, '#111617', -66, -36, 29, 19, -0.67)
  ellipse(c, '#111617', 68, -37, 29, 20, 0.6)
  curve(c, '#adb9ba', 2, 'M-75-26Q-41-121 48-66')
  curve(c, '#687778', 3, 'M-58-45Q-34-81 8-76 M-56-39Q-21-71 3-69')
  line(c, '#b29067', 7, -66, -43, -52, -24)
  line(c, '#7e5039', 6, 69, -44, 56, -23)
  c.restore()
  c.save()
  c.translate(fx, fy - 81 * carry)
  line(c, '#1b2934', 91, 81, 216, 16, 257, -144, 225)
  line(c, '#415d6e', 72, 81, 199, 12, 238, -144, 214)
  line(c, '#758991', 4, 69, 179, 2, 201, -127, 184)
  ink(c, '#a6957b', 'M-115 252L-150 246 -204 226 -217 194 -204 167 -165 183 -123 169Z')
  for (let i = 0; i < 4; i++) line(c, '#776854', 4, -207, 177 + 11 * i, -173, 191 + 10 * i)
  c.restore()
  rain(c, t, false)
}

// A short peaked cap and the sleeve badge distinguish the ticket collector
// from the mill worker, even when only the lower half of the film is visible.
function collector(c, x, y, reach) {
  c.save()
  c.translate(x, y)
  c.rotate(0.18 * (1 - reach))
  ink(c, '#111a22', 'M-144 314L-116 137Q-111 95-64 69L-4 23 95 65Q135 67 154 122L167 312Z')
  ink(c, '#355266', 'M-128 295L-121 131 -45 51 5 55 58 81 89 140 147 295Z')
  ink(c, '#203341', 'M-72 65L-4 103 49 54 72 94 19 154 -43 139Z')
  ink(c, '#92a4a8', 'M-22 87L20 118 38 70 52 71 37 114 -8 139Z')
  ink(c, '#252d31', 'M-41 72L22 139 -15 162 -55 113Z')
  for (let j = 0; j < 3; j++) ellipse(c, '#968467', -10 + j * 4, 164 + 36 * j, 6, 6)
  ink(c, '#29405a', 'M135 105Q93 65 64 109L48 178 59 265 146 262 154 183Z')
  line(c, '#6b828c', 4, 56, 155, 66, 112, 96, 94, 117, 100)
  c.save()
  c.translate(98, 156)
  c.rotate(-0.126)
  rect(c, '#322429', -47, -22, 98, 48)
  rect(c, '#704335', -46, -20, 95, 43)
  c.fillStyle = '#e8d8ae'
  c.font = 'bold 28px ' + type
  c.fillText('检票', -27, 12)
  c.restore()
  // Turned profile. His eye remains fixed on the child throughout the lift.
  c.rotate(-0.38 + 0.09 * reach)
  ink(c, '#5d554b', 'M-68-36L12-63 69 26 49 89 13 113 -34 80Z')
  ink(c, '#0e161b', 'M-53-22Q-83-103 32-88Q114-71 65 52L12 29Z')
  ink(
    c,
    gradient(c, '#5b564f', '#bead92', -28, 78),
    'M-62-38L23-51 32-13 25 19 19 66 -34 91 -59 80 -66 39 -84 29 -71 8Z',
  )
  ink(c, '#302d2a', 'M-58 48L-34 44 -47 55 -63 55 M-68-4L-34-6 -44-14 -65-12Z')
  line(c, '#363334', 4, -66, 7, -52, 10, -38, 7)
  line(c, '#666055', 2, -51, 16, -32, 14, -26, 9)
  line(c, '#827461', 3, -64, 64, -43, 59)
  ink(c, '#20282a', 'M-33-36L11-42 11-24 18-1 27 16 44 28 32-54Z')
  ellipse(c, '#877965', 34, 9, 14, 22, 0.4)
  curve(c, '#cac3af', 2, 'M23 0Q56-27 36 20 M-80 31L-71 13 -62-26')
  ink(c, '#1c2c3c', 'M-87-55L-94-101Q-34-139 96-106L70-43 24-22Z')
  ink(c, '#415565', 'M-93-101L-36-117 67-106 13-91 -72-65Z')
  ink(c, '#121c22', 'M-82-59L51-77 51-47 19-35 -151-9 -158-17Z')
  line(c, '#95805d', 5, -78, -59, 11, -69, 59, -72)
  ellipse(c, '#a69465', -61, -75, 11, 14)
  ellipse(c, '#4b4135', -61, -75, 6, 9)
  c.restore()
}

function courtyard(c) {
  rect(c, gradient(c, '#b6bdb4', '#f1efe3', 0, 310), 0, 0, 960, 514)
  // Four-storey worker housing across the flooded yard.
  ink(c, '#373c3e', 'M0 0H960V303H0Z')
  const random = sequence(274)
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < 13; j++) {
      const x = j * 80 - 35,
        y = k * 75 - 14
      rect(c, '#1b2123', x, y, 54, 64)
      rect(c, random() > 0.58 ? '#d5d1b6' : '#515958', x + 3, y + 3, 47, 43)
      rect(c, '#21272a', x + 24, y + 2, 4, 61)
      rect(c, '#21272a', x + 3, y + 21, 49, 3)
    }
    rect(c, dark, 0, 57 + k * 75, 960, 6)
    for (let j = 0; j < 100; j++) rect(c, '#101517', j * 10, 31 + k * 75, 3, 26)
    rect(c, '#161919', 0, 30 + k * 75, 960, 4)
  }
  rect(c, '#242929', 270, 0, 100, 286)
  rect(c, '#c5bfaa', 280, 49, 80, 109)
  rect(c, '#303b3c', 284, 53, 72, 101)
  c.fillStyle = paper
  c.font = 'bold 87px serif'
  c.fillText('4', 299, 130)
  rect(c, '#121a1c', 391, 176, 206, 135)
  rect(c, '#d1cdbf', 392, 188, 162, 115)
  rect(c, '#171c1b', 372, 167, 255, 15)
  rect(c, gradient(c, '#d5d6c9', '#4b4e4d', 301, 485), 0, 301, 960, 213)
  for (let i = 0; i < 623; i++) {
    const y = 302 + random() * 214
    const x = random() * 960
    rect(c, x > 386 && x < 575 ? '#fffeef91' : '#222b2c58', x, y, random() ** 3 * 95 + 3, 1 + random() * 3)
  }
  nimbus(c, 474, 205, 191, 234)
  for (const x of [261, 797]) nimbus(c, x, 213, 69, 155)
}

function returnToFlood(c, t, frights) {
  rain(c, t, false)
  for (let j = 0; j < 10; j++) {
    const s = j % 2 ? -1 : 1
    const x = 467 + s * (198 + 38 * j + 7 * cos(7 * t + j))
    crowd(c, x, 237 + 19 * j + 2 * sin(6 * t + j), 1.59 + 0.31 * j, j, frights)
  }
  walking(c, 1.33 + 1.526 * t, true)
  rain(c, t, true)
  c.save()
  c.globalAlpha = 0.87 * ease(0.13, 0.53, t)
  c.translate(817, 445)
  c.scale(-1, 1)
  c.rotate(0.017)
  c.fillStyle = paper
  c.font = '43px "KaiTi","STKaiti","Noto Serif CJK SC",serif'
  c.shadowColor = '#0a1214'
  c.shadowBlur = 5
  c.shadowOffsetY = 2
  c.fillText('放完这一场，让她自己走出去。', 0, 0, 775)
  c.restore()
}

// Freeze each shot on its narrative action when reduced motion is selected.
// Keep the cuts on the same clock for everyone sharing a screening.
export function reelFrame(t, motion, low) {
  const shot = t < 0 ? 0 : t < 5.5 ? 1 : t < 10 ? 2 : t < 15.5 ? 3 : 4
  const fps = low ? 8 : 12
  const frame = motion ? Math.floor(t * fps) / fps : [0, 2.53, 8.97, 14.31, 16.47][shot]
  return { shot, frame }
}

export function createNewsreel(small = false) {
  // Retain one matte for the current shot. Foreground ink, figures and rain
  // are re-drawn at film cadence, never on every display refresh.
  const scale = small ? 0.5 : 1
  const output = canvas(width * scale, height * scale)
  const matte = canvas(width * scale, height * scale)
  const c = output.getContext('2d', { alpha: false })
  const back = matte.getContext('2d', { alpha: false })
  back.scale(scale, scale)
  c.scale(scale, scale)
  let last = -1,
    lastFrame = -1
  function advance(t, motion, frights, low) {
    const { shot, frame } = reelFrame(t, motion, low)
    const key = shot + 5 * Number(frights) + 10 * Number(motion)
    if (last === key && lastFrame === frame) return false
    if (last !== key) {
      back.save()
      if (!shot) leader(back)
      if (shot === 1) skyline(back)
      if (shot === 2) entrance(back, frights)
      if (shot === 3) shelter(back, frights)
      if (shot === 4) courtyard(back)
      back.restore()
      last = key
    }
    lastFrame = frame
    c.save()
    c.lineJoin = 'round'
    c.drawImage(matte, 0, 0, width, height)
    if (shot === 1) arrival(c, frame)
    if (shot === 2) opening(c, frame - 5.5)
    if (shot === 3) handoff(c, frame - 10)
    if (shot === 4) returnToFlood(c, frame - 15.5, frights)
    c.restore()
    return true
  }
  return { output, advance }
}
