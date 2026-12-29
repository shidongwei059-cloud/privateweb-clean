import { paper } from '../materials.js'

// One atlas for the painted face, the dispatch carbon copy and the lid lining.
// These rectangles are also used when laying out the three planes in the mesh.
export const labels = {
  cover: [0, 0, 768, 416],
  docket: [768, 0, 256, 416],
  lining: [0, 416, 768, 352],
  plaque: [768, 416, 256, 88],
}
const cream = '#e6d69e',
  red = '#922e19',
  ink = '#342a22'

function print(c, text, x, y, size, color = ink) {
  c.fillStyle = color
  c.font = `bold ${size}px "STSong","Songti SC","Noto Serif CJK SC",serif`
  c.fillText(text, x, y, 714)
}

function cover(c) {
  const g = c.createLinearGradient(0, 0, 18, 416)
  g.addColorStop(0, '#253f34')
  g.addColorStop(0.19, '#57796a')
  g.addColorStop(0.75, '#33594f')
  g.addColorStop(1, '#1b302a')
  c.fillStyle = g
  c.fillRect(0, 0, 768, 416)
  c.lineWidth = 4
  c.strokeStyle = '#baa67399'
  c.strokeRect(18, 17, 732, 382)
  print(c, '检 修 板', 383, 83, 79, cream)
  print(c, '回值班室，拨零线', 383, 309, 37, cream)
  print(c, '南 纺 动 力 站      0 — 04', 383, 364, 24, '#b6b287')
  // Scratches fan out from the catch. A thumb has smudged the paper seal.
  c.lineWidth = 2
  for (let i = 0; i < 11; i++) {
    c.beginPath()
    c.moveTo(330 + i * 12, 210)
    c.lineTo(288 + 17 * i, 256 + Math.sin(i * 33) * 16)
    c.strokeStyle = i % 2 ? '#d5b27cbb' : '#1a2724bb'
    c.stroke()
  }
  c.translate(653, 161)
  c.rotate(0.185)
  c.fillStyle = '#c4ac78'
  c.fillRect(-42, -158, 84, 322)
  c.strokeStyle = red
  c.strokeRect(-35, -150, 70, 308)
  print(c, '封', 0, -107, 52, red)
  print(c, '存', 0, -49, 52, red)
  print(c, '陈有生', 0, 132, 21, ink)
  c.translate(-3, 49)
  c.rotate(-0.42)
  c.strokeStyle = '#8a2119bb'
  for (let i = 2; i < 17; i++) {
    c.beginPath()
    c.ellipse(0, i * 0.36, i * 1.86, i * 2.87, 0.06 * i, 0, 5.5 + 0.44 * Math.cos(i))
    c.stroke()
  }
}

function docket(c) {
  c.fillStyle = '#d6c398'
  c.fillRect(0, 0, 256, 416)
  c.strokeStyle = red
  c.lineWidth = 1.5
  c.strokeRect(13, 88, 230, 301)
  c.fillStyle = red
  for (let i = 1; i <= 7; i++) c.fillRect(13, 88 + i * 37.5, 230, 1.5)
  print(c, '派 工 单', 128, 46, 37, red)
  print(c, '第三联   留存    № 0715', 128, 73, 17, red)
  print(c, '七月十五日　防汛调度', 128, 108, 19)
  print(c, '23:38　封闭隔离闸', 128, 145, 21)
  print(c, '切断求救分机', 128, 182, 21)
  print(c, '执行人　陈有生', 128, 219, 22)
  print(c, '23:44　接出林澈', 128, 294, 21)
  c.translate(96, 257)
  c.rotate(-0.14)
  print(c, '拒绝', 0, 0, 39, '#212733')
  c.translate(74, 87)
  c.strokeStyle = '#982215b8'
  c.lineWidth = 4
  for (const r of [49, 41]) {
    c.beginPath()
    c.arc(0, 0, r, 0, Math.PI * 2)
    c.stroke()
  }
  print(c, '调度', 0, 0, 31, red)
}

function lining(c) {
  c.fillStyle = '#283e36'
  c.fillRect(0, 0, 768, 352)
  print(c, '四 楼　 ←　 传 声 管　 →　 零 层', 384, 91, 43, cream)
  c.strokeStyle = '#b89867'
  c.lineWidth = 4
  c.strokeRect(20, 20, 728, 312)
  c.beginPath()
  c.moveTo(104, 227)
  c.lineTo(663, 227)
  c.stroke()
  for (const x of [175, 288, 586]) {
    c.fillStyle = cream
    c.beginPath()
    c.arc(x, 227, 28, 0, Math.PI * 2)
    c.fill()
  }
}

export function hatchLabels() {
  return paper(1024, 768, (c) => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    let seed = 175
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (const [key, draw] of Object.entries({
      cover,
      docket,
      lining,
      plaque: (c) => {
        c.fillStyle = '#c5ac74'
        c.fillRect(0, 0, 256, 88)
        print(c, '传 声 管', 128, 44, 54)
      },
    })) {
      const [x, y, w, h] = labels[key]
      c.save()
      c.translate(x, y)
      c.beginPath()
      c.rect(0, 0, w, h)
      c.clip()
      c.save()
      draw(c)
      c.restore()
      for (let i = 0; i < 1250; i++) {
        const u = random() * w,
          v = random() * h
        const edge = Math.min(u, v, w - u, h - v) < 15
        c.fillStyle = i % 2 ? '#54260c71' : '#c182435d'
        c.fillRect(u, v, random() * (edge ? 21 : 6), random() * (edge ? 12 : 4))
      }
      c.restore()
    }
  })
}
