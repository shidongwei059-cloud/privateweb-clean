// Reuse the room's 8-column type atlas. Each original print occupies the
// cell reserved for its title by kit.sign(), at the aspect of its real paper.
// There is no separate sprite for the showtime, tickets or puzzle order.
const paper = '#e7cf94',
  vermilion = '#a02218',
  ink = '#242128',
  soot = '#141921'
const posters = ['河岸人家', '渡口来信', '归雁']
function press(c) {
  const box = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const oval = (x, y, w, h, color) => {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  const shape = (color, path) => {
    c.fillStyle = color
    c.fill(new Path2D(path))
  }
  const line = (color, thick, path) => {
    c.strokeStyle = color
    c.lineWidth = thick
    c.stroke(new Path2D(path))
  }
  const type = (s, x, y, size, color, w = 246) => {
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 ' + size + 'px "STKaiti","KaiTi","Noto Serif CJK SC",serif'
    c.fillText(s, x, y, w)
  }
  return { box, oval, shape, line, type }
}
function poster(c, title) {
  const { box, oval, shape, line, type } = press(c)
  c.scale(1, 256 / 376)
  box(0, 0, 256, 376, paper)
  c.save()
  c.beginPath()
  c.rect(6, 6, 244, 364)
  c.clip()
  const dawn = '#e89742',
    plum = '#682422',
    jade = '#1b4948'
  if (title === '渡口来信') {
    // A solitary figure under an umbrella, cut out against a blood-red moon.
    box(6, 6, 244, 364, '#132a38')
    oval(156, 129, 98, 98, '#ba3025')
    oval(155, 123, 87, 87, '#d64e34')
    for (let i = 0; i < 44; i++) box((43 * i) % 211, 97 + Math.sin(i) * 70, 25, 1, '#d18a5860')
    for (let i = 0; i < 15; i++) {
      const h = 19 + ((41 * i) % 47)
      box(i * 19, 241 - h, 18, h, jade)
      for (let j = 0; j < 3; j++) box(i * 19 + 3 + j * 4, 247 - h, 2, 4, dawn)
    }
    box(6, 239, 244, 131, '#26666c')
    shape(soot, 'M0 235L256 226V245L0 247Z')
    for (let i = 0; i < 52; i++)
      box((i * 53) % 240, 245 + ((i * 17) % 90), 9 + (i % 35), 1.9, i % 4 ? ink : '#ae6448')
    shape(plum, 'M135 238L186 237L206 309H136Z')
    // Perspective wharf.
    shape(soot, 'M112 245L163 245L255 370H-25Z')
    for (let i = 0; i < 9; i++) box(112 - i * 12, 251 + i * i * 1.34, 56 + i * 19, 1.1, '#986443')
    for (let i = 0; i < 4; i++) {
      const x = 20 + i * 29,
        y = 233 + i * 2
      box(x, y, 10 - i * 2, 65 - i * 13, soot)
      box(x, y, 10 - i * 2, 3, dawn)
    }
    shape(
      soot,
      'M117 126Q151 115 165 145L162 164L190 181L178 189L160 184L172 252H150L145 288H134L131 250H124L116 285H104L104 248H91L109 179L97 199L92 222H83L82 194L101 152L120 144Z',
    )
    oval(130, 126, 18, 24, soot)
    shape(
      soot,
      'M66 122Q83 71 152 70Q207 71 239 117Q223 110 207 119Q174 111 159 120Q129 111 107 122Q87 114 66 122',
    )
    line(soot, 4, 'M152 62L169 186')
    line('#ad6645', 2, 'M108 115Q121 87 149 73 M153 73Q185 85 206 114 M151 71L160 113')
    shape(paper, 'M72 213L102 220L96 236L67 230Z')
    line(vermilion, 2, 'M72 215L84 226L101 220')
    for (let i = 0; i < 95; i++) {
      const x = (i * 39) % 277,
        y = (i * 73) % 321
      line('#e3c19250', 1, 'M' + x + ' ' + y + 'l-7 29')
    }
    c.save()
    c.rotate(-0.055)
    for (const [i, char] of [...title].entries()) {
      type(char, 42, 45 + i * 48, 48, soot)
      type(char, 39, 42 + i * 48, 48, paper)
    }
    c.restore()
    type('七 月  ·  夜 场', 137, 330, 18, '#dd6845')
  } else if (title === '河岸人家') {
    box(6, 6, 244, 364, dawn)
    oval(72, 97, 47, 47, '#f6d580')
    shape('#ba5233', 'M-1 129Q42 99 91 131Q142 88 190 108L256 88V208H0Z')
    shape('#5b6a55', 'M-1 139L100 164L256 103V233H0Z')
    box(0, 218, 256, 158, jade)
    for (let i = 0; i < 4; i++) {
      const x = 4 + i * 71,
        h = 148 - 15 * Math.cos(i)
      box(x, h, 72, 215 - h, i % 2 ? paper : '#be7843')
      shape(soot, 'M' + (x - 5) + ' ' + h + 'l21 -23h47l15 23Z')
      box(x + 18, h + 15, 17, 205 - h, plum)
      for (let j = 0; j < 3; j++) box(x + 42 + j * 6, h + 13, 4, 19, soot)
    }
    for (let i = 0; i < 30; i++) box(7 + ((i * 19) % 231), 226 + i * 0.98, 15 + (i % 20), 1.7, paper)
    shape(soot, 'M0 0H265Q213 30 190 23Q131 62 76 41L99 40Q145 37 158 17Q96 23 0 10Z')
    for (let i = 0; i < 38; i++) {
      const x = 96 + i * 4.5
      line(
        i % 2 ? jade : soot,
        2.45,
        'M' + x + ' ' + (18 + ((i * 19) % 18)) + 'q-1 24 -12 ' + (40 + ((21 * i) % 49)),
      )
    }
    shape(soot, 'M2 246Q109 266 219 231L179 266H27Z')
    shape(plum, 'M53 249Q65 183 132 198Q159 201 169 242Z')
    shape('#db9b59', 'M68 246Q71 208 99 202Q79 216 82 244Z')
    line(soot, 3, 'M189 174L187 227L198 246 M166 190L212 213L235 238')
    oval(185, 184, 8, 8, soot)
    shape(soot, 'M168 181L185 170L201 181ZM180 198L172 221H201L191 191Z')
    type(title, 126, 309, 49, ink)
    type(title, 124, 306, 49, paper)
    type('彩 色  ·  故 事 片', 127, 43, 12, '#fff1c6')
  } else {
    box(6, 6, 244, 364, '#9e261c')
    oval(86, 122, 86, 86, '#ffc476')
    for (let i = 0; i < 7; i++) {
      const x = 11 + ((i * 37) % 128),
        y = 72 + i * 15
      shape(
        ink,
        'M' + x + ' ' + y + 'q15 -9 28 5q16 -20 35 -16q-18 5 -34 24Q' + (x + 16) + ' ' + y + ' ' + x + ' ' + y,
      )
    }
    shape(plum, 'M0 223L56 178L117 211L181 143L256 184V302H0Z')
    shape(soot, 'M0 197L34 228L96 204L148 240L256 194V390H0Z')
    for (let i = 0; i < 7; i++) {
      const x = 13 + i * 26,
        y = 233 - i * i * 0.7
      line(soot, 4, 'M' + x + ' ' + y + 'v-34m-6 6h13')
    }
    shape('#bf6637', 'M122 266H142L222 370H26Z')
    for (let i = 0; i < 8; i++) box(53 + i * 9, 360 - i * 12, 161 - i * 18, 7 - i * 0.68, soot)
    // A train heading out over the embankment.
    for (let i = 0; i < 8; i++) {
      const x = 150 + i * 15.9
      oval(x, 211 - i * 9, 13 + i * 2, 16 + i, '#c28d61')
    }
    box(89, 215, 72, 67, ink)
    box(99, 206, 57, 11, soot)
    box(126, 194, 13, 18, soot)
    for (const x of [97, 134]) box(x, 222, 18, 16, dawn)
    oval(124, 250, 17, 17, soot)
    oval(124, 252, 8, 8, '#efbd73')
    type('归', 183, 66, 73, soot)
    type('归', 180, 61, 73, paper)
    type('雁', 187, 136, 73, soot)
    type('雁', 184, 131, 73, paper)
  }
  box(0, 345, 256, 30, soot)
  type('南 纺 工 人 礼 堂    特 别 放 映', 128, 358, 12, paper)
  c.restore()
}

function ticket(c, showtime, stub) {
  const { box, type } = press(c)
  c.scale(1, 256 / 103)
  box(0, 0, 256, 103, stub ? '#d5bf93' : '#d99978')
  for (const y of [6, 35, 94]) box(5, y, 246, 2, vermilion)
  type('南 纺 工 人 礼 堂', 105, 22, 17, vermilion)
  type('渡口来信', 104, 54, 21, ink)
  type(stub ? '夜场  ' + showtime : '七排四座   叁角', 104, 80, 18, vermilion)
  for (let i = 0; i < 12; i++) box(206, 8 * i + 4, 2, 4, vermilion)
  type(stub ? '副' : '入', 228, 35, 23, vermilion)
  type(stub ? '券' : '场', 228, 66, 23, vermilion)
}

function register(c, cues) {
  const { box, type, oval } = press(c)
  box(0, 0, 256, 256, '#dfc891')
  const title = cues ? '舞 台 值 班 表' : '安 置 人 员 登 记 簿'
  type(title, 128, 26, 24, vermilion)
  type('南纺工人礼堂    1997.07.15', 128, 51, 13, ink)
  for (const x of [11, 66, 158, 245]) box(x, 68, 1, 157, vermilion)
  const rows = cues ? 4 : 9
  for (let i = 0; i <= rows; i++) {
    const y = 68 + (i * 156) / rows
    box(11, y, 234, 1, vermilion)
    if (i === rows) continue
    if (cues) {
      type(['壹', '贰', '叁', '肆'][i], 37, y + 21, 20, ink)
      type(cues[i], 111, y + 20, 31, vermilion)
      type('已交接', 201, y + 21, 17, ink)
    } else if (i < 6) {
      for (let j = 0; j < 19; j++)
        box(
          16 + j * 11 + (j > 3 ? 9 : 0) + (j > 10 ? 15 : 0),
          y + 4 + Math.sin(i + j * 2.4),
          5 + ((i + j) % 4),
          4,
          ink,
        )
    }
  }
  oval(208, 215, 28, 27, vermilion)
  oval(208, 215, 25, 24, '#ccad7b')
  type('★', 208, 214, 26, vermilion)
}

export function playbills({ labels, uniforms }, s, lockOnly = false) {
  const texture = uniforms.posters.value
  const c = texture.image.getContext('2d')
  let marked = false
  const showtime = s.case.showtime
  for (const [i, { text, bg, fg }] of labels.entries()) {
    if (lockOnly && text !== '配电闸码') continue
    const film = posters.includes(text)
    const stub = text === '副券'
    const ticketed = stub || text === '渡口来信 • 票根'
    const duty = text === '舞台值班表'
    const frame = text.startsWith('帧 · ')
    const log = text === '修片簿内页'
    const port = text === '放映孔远景'
    const lock = text === '配电闸码'
    const seat = ['七排二座', '七排四座'].indexOf(text)
    const schedule = text === '夜场  开映'
    const book = duty || text === '登记簿内页'
    if (!(seat !== -1 || lock || log || port || frame || film || ticketed || book || schedule)) continue
    c.save()
    c.translate((i % 8) * 256, Math.floor(i / 8) * 256)
    c.beginPath()
    c.rect(0, 0, 256, 256)
    c.clip()
    if (lock) {
      c.clearRect(0, 0, 256, 256)
      const { box, type } = press(c)
      c.scale(1, 256 / 59)
      const digits = s.flags.power ? showtime.replace(':', '') : '0000'
      for (let j = 0; j < 4; j++) {
        box(j * 64 + 6, 2, 52, 55, '#c7b582')
        type(digits[j], j * 64 + 32, 32, 43, fg)
      }
    } else if (seat !== -1) punched(c, text, s.case.tickets?.[seat])
    else if (frame) sketch(c, text.at(-1))
    else if (log) logbook(c)
    else if (port) aperture(c)
    else if (film) poster(c, text)
    else if (ticketed) ticket(c, showtime, stub)
    else if (book) register(c, duty ? s.case.cues : null)
    else {
      const { box, type } = press(c)
      box(0, 0, 256, 256, bg)
      c.scale(1, 256 / 59)
      type('夜场  ' + showtime, 128, 31, 38, fg)
    }
    c.restore()
    marked = true
  }
  if (marked) texture.needsUpdate = true
}

// The three repair sketches use the same silhouettes on the logbook and
// the clipped paper below the light box. Their pale strip is the soundtrack.
function sketch(c, event) {
  const { box, oval, shape, line } = press(c)
  c.save()
  c.scale(1, 256 / 160)
  box(0, 0, 256, 160, '#26221d')
  box(5, 7, 246, 136, '#ad9567')
  for (let j = 0; j < 16; j++) {
    box(13 * j + 21, 14 + j * 3, 2, 56, '#675337')
  }
  if (event === '伞') {
    shape(ink, 'M16 87Q59 12 122 21Q211 11 241 88Q201 68 172 84Q152 70 122 84Q84 69 61 83Q43 73 16 87Z')
    line(ink, 8, 'M122 12V116Q121 142 103 131L96 120')
    line(paper, 2, 'M107 25Q71 42 64 76 M130 24Q188 37 184 76')
  } else if (event === '门') {
    box(48, 27, 168, 115, soot)
    box(72, 37, 108, 102, paper)
    shape(ink, 'M74 35L119 48V138H74ZM179 36L147 52V137H181Z')
    line(ink, 6, 'M188 114L112 63L119 51')
    oval(110, 94, 5, 5, paper)
  } else {
    shape(
      soot,
      'M77 143L77 94L44 58L49 51L83 72L73 27L82 21L100 66L108 15L120 15L122 64L143 20L152 23L144 75L170 45L179 49L155 101L153 143Z',
    )
    line('#e1b466', 11, 'M71 116L159 107L196 129')
  }
  box(7, 145, 241, 6, paper)
  c.restore()
}

function logbook(c) {
  const { box, type, oval } = press(c)
  box(0, 0, 256, 256, '#d4bd8c')
  box(126, 0, 5, 256, '#a08760')
  for (let j = 0; j < 2; j++) {
    const x = 133 * j
    type(j ? '声带向下' : '放映修片簿', x + 60, 21, 19, vermilion, 106)
    for (let i = 0; i < 18; i++) box(11 + x, 42 + 11 * i, 103, 1, '#956e41')
    for (let i = 0; i < 8; i++) box(x + 12, 44 + 11 * i, 54 + ((i * 19) % 44), 5, ink)
    if (!j) {
      oval(75, 189, 25, 28, vermilion)
      oval(75, 189, 22, 24, paper)
      type('★', 75, 188, 26, vermilion)
    }
  }
  c.save()
  c.translate(148, 52)
  c.scale(0.329, 0.33)
  sketch(c, '手')
  c.restore()
}

function aperture(c) {
  const { box, oval, shape } = press(c)
  box(0, 0, 256, 256, '#141f2a')
  box(64, 56, 128, 97, '#c1c6bb')
  box(87, 62, 88, 88, '#d9d5be')
  for (const x of [38, 196]) {
    box(x, 30, 22, 145, '#57201c')
    for (let i = 0; i < 4; i++) box(x + i * 6, 33, 2, 143, '#882a1b')
  }
  for (let i = 0; i < 6; i++) oval(58 + i * 28, 34, 5, 6, '#bf7746')
  for (let j = 0; j < 4; j++) {
    const step = 13 + 3 * j
    for (let i = -7; i <= 7; i++) {
      if (!i) continue
      oval(128 + i * step, 174 + j * step, step * 0.42, 8 + j * 2, j % 2 ? '#431616' : '#30131e')
    }
  }
  shape(soot, 'M0 0H256L215 27H39Z')
}

function punched(c, seat, holes = []) {
  const { box, oval, type } = press(c)
  c.scale(1, 256 / 103)
  box(0, 0, 256, 103, '#da9d70')
  for (const y of [6, 94]) box(5, y, 246, 2, vermilion)
  type('渡口来信', 62, 26, 21, ink)
  type(seat, 62, 54, 24, vermilion)
  type('南纺工人礼堂', 62, 81, 13, ink)
  for (let j = 0; j < 15; j++)
    oval(142 + (j % 5) * 23, 27 + Math.floor(j / 5) * 23, 7, 7, holes.includes(j) ? soot : paper)
}
