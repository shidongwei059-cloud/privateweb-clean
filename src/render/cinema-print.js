import * as T from 'three'

const { PI, sin, cos } = Math
const type = '"STSong","Songti SC","Noto Serif CJK SC",serif'
const red = '#8c261a',
  ink = '#341e14',
  cream = '#e6c891'
const ticket = [8, 8, 480, 272],
  fish = [520, 8, 480, 272]
const ferry = [8, 300, 342, 470],
  notice = [366, 300, 342, 470],
  geese = [724, 300, 292, 400]
const signs = [
  [8, 790, 316, 84],
  [345, 790, 316, 84],
  [682, 790, 316, 84],
]
const stub = [8, 898, 236, 108]

function print(c, text, x, y, px, col = ink, w = 480) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = col
  c.font = 'bold ' + px + 'px ' + type
  c.fillText(text, x, y, w)
}

function paperTicket(c) {
  c.fillStyle = cream
  c.fillRect(0, 0, 480, 272)
  c.strokeStyle = red
  c.lineWidth = 3
  c.strokeRect(12, 12, 456, 248)
  c.lineWidth = 1.5
  c.strokeRect(17, 17, 446, 238)
  c.fillStyle = red
  c.fillRect(36, 65, 322, 4)
  c.fillRect(36, 188, 322, 2)
  for (let i = 0; i < 18; i++) c.fillRect(388, 17 + i * 14, 3, 7)
  print(c, '南 纺 工 人 礼 堂', 202, 43, 31, red)
  print(c, '渡口来信', 202, 118, 75, red)
  print(c, '1997年7月15日　夜场', 202, 168, 26)
  print(c, '七 排 四 座', 202, 222, 44)
  print(c, '叁', 428, 104, 42, red)
  print(c, '角', 428, 165, 42, red)
}

function cutout(c) {
  c.save()
  const outline = new Path2D('M14 127 Q125 5 337 102 L470 12 432 138 451 220 332 168 Q117 261 14 127Z')
  c.clip(outline)
  paperTicket(c)
  c.fillStyle = '#c58631a3'
  c.fillRect(0, 0, 480, 272)
  c.strokeStyle = '#1d3040'
  c.lineWidth = 7
  c.stroke(outline)
  c.beginPath()
  c.arc(88, 119, 16, 0, 2 * PI)
  c.moveTo(136, 79)
  c.quadraticCurveTo(174, 118, 137, 183)
  c.moveTo(32, 147)
  c.quadraticCurveTo(52, 166, 71, 148)
  c.moveTo(205, 116)
  c.lineTo(259, 144)
  c.lineTo(211, 156)
  c.stroke()
  c.fillStyle = '#16212d'
  c.beginPath()
  c.arc(85, 121, 8, 0, 2 * PI)
  c.fill()
  c.restore()
}

function poster(c, autumn) {
  const bg = autumn ? '#8a3b17' : '#24474a'
  c.fillStyle = autumn ? '#deb873' : '#d1b883'
  c.fillRect(0, 0, 342, 470)
  c.fillStyle = bg
  c.fillRect(14, 14, 314, 442)
  c.fillStyle = autumn ? '#e6ae54' : '#bd6438'
  c.beginPath()
  c.arc(autumn ? 127 : 223, 143, 104, 0, 2 * PI)
  c.fill()
  for (let j = 0; j < 3; j++) {
    c.fillStyle = ['#917246', '#534327', '#222a26'][j]
    c.beginPath()
    c.moveTo(14, 242)
    for (let i = 0; i <= 50; i++) {
      const x = 14 + i * 6.28
      c.lineTo(x, 178 + j * 22 + 16 * sin(x * 0.031 + j * 3) + 4 * cos(2 * i + 8 * j))
    }
    c.lineTo(328, 248)
    c.lineTo(14, 248)
    c.fill()
  }
  if (autumn) {
    c.strokeStyle = '#2c1b14'
    for (let j = 0; j < 6; j++) {
      c.save()
      c.translate(99 + 35 * j, 128 - 58 * sin(j * 0.72))
      c.scale(1 - j * 0.09, 1 - j * 0.09)
      c.lineWidth = 6
      c.beginPath()
      c.moveTo(-29, -12)
      c.quadraticCurveTo(-12, -8, 0, 8)
      c.quadraticCurveTo(8, -7, 28, -13)
      c.stroke()
      c.restore()
    }
  } else {
    c.fillStyle = '#1d2829'
    c.fillRect(83, 228, 212, 20)
    for (let i = 0; i < 12; i++) c.fillRect(90 + i * 18, 221 - (i % 2) * 4, 3, 23)
    c.fillRect(78, 165, 6, 96)
    c.fillRect(74, 158, 14, 14)
    c.fillStyle = cream
    for (let j = 0; j < 16; j++)
      c.fillRect(206 + 22 * sin(j * 3) - j * 2, 247 + j * 4, 27 + 25 * sin(j * 0.35), 1.4)
    c.fillStyle = '#17201c'
    c.fill(new Path2D('M28 269 Q93 284 182 259 L143 286 69 292Z M53 266 L60 246 110 237 132 258Z'))
    c.fillRect(149, 201, 4, 76)
    c.fill(new Path2D('M145 208 L111 228 145 237Z'))
  }
  print(c, autumn ? '归 雁' : '渡口来信', 171, 351, autumn ? 94 : 67, '#efcf8e', 298)
  print(c, '南纺电影队　献映', 171, 430, 20, cream)
  c.fillStyle = cream
  c.fillRect(54, 405, 234, 2)
}

function placement(c) {
  c.fillStyle = '#d6bf91'
  c.fillRect(0, 0, 342, 470)
  c.strokeStyle = red
  c.lineWidth = 3
  c.strokeRect(11, 12, 320, 446)
  print(c, '南纺工人礼堂', 171, 53, 31, red)
  c.fillStyle = red
  c.fillRect(29, 86, 284, 5)
  print(c, '临时安置点', 171, 151, 54, red, 284)
  print(c, '职工及家属', 171, 228, 34)
  print(c, '入场请先登记', 171, 283, 36)
  print(c, '照看好身边的孩子', 171, 337, 27)
  print(c, '南纺厂工会', 207, 387, 21)
  print(c, '一九九七年七月十五日', 180, 417, 20)
  c.save()
  c.translate(241, 392)
  c.rotate(-0.29)
  c.strokeStyle = '#ac221aad'
  c.beginPath()
  c.arc(0, 0, 52, 0, PI * 2)
  c.stroke()
  print(c, '★', 0, 0, 62, '#ac221aa3')
  c.restore()
}

function createAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  const draw = ([x, y, w, h], paint) => {
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.rect(0, 0, w, h)
    c.clip()
    paint(c)
    c.restore()
  }
  draw(ticket, paperTicket)
  draw(fish, cutout)
  draw(ferry, (ctx) => poster(ctx, false))
  draw(notice, placement)
  draw(geese, (ctx) => {
    ctx.scale(292 / 342, 400 / 470)
    poster(ctx, true)
  })
  for (const [i, rect] of signs.entries())
    draw(rect, (ctx) => {
      ctx.fillStyle = '#0a674c'
      ctx.fillRect(0, 0, 316, 84)
      ctx.strokeStyle = '#59be95'
      ctx.lineWidth = 2
      ctx.strokeRect(4, 4, 308, 76)
      print(ctx, ['前 厅', '放 映 间', '后 台'][i], 158, 42, 53, '#ecffe4')
    })
  draw(stub, (ctx) => {
    ctx.fillStyle = '#dcbb81'
    ctx.fillRect(0, 0, 236, 108)
    ctx.strokeStyle = red
    ctx.lineWidth = 4
    ctx.strokeRect(6, 6, 224, 96)
    print(ctx, '南纺礼堂', 120, 31, 25, red)
    print(ctx, '副  券', 98, 72, 41)
    print(ctx, '叁角', 196, 73, 21, red)
  })
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 4
  return tex
}

// Folded ticket stubs, printed notices and backlit signs all share a draw.
// Keep the fish in the same batch, but reveal it only once the seat is down.
export function cinemaPrints(u) {
  const position = [],
    uv = [],
    ink = [],
    index = []
  function place([ax, ay, w, h], x, y, z, width, height, rotation, base, fill = 0, mode = 0, curl = 0) {
    const turn = new T.Euler(...rotation)
    const v = new T.Vector3()
    const cols = curl ? 6 : 1
    const first = position.length / 3
    for (let j = 0; j <= 1; j++)
      for (let i = 0; i <= cols; i++) {
        const t = i / cols
        v.set((t - 0.5) * width, (j - 0.5) * height, curl * (t ** 4 + 0.28 * (1 - t) ** 6)).applyEuler(turn)
        position.push(x + v.x, y + v.y, z + v.z)
        uv.push((ax + 1 + t * (w - 2)) / 1024, 1 - (ay + 1 + (1 - j) * (h - 2)) / 1024)
        ink.push(base + curl * 24 * (t - 0.5), fill, mode)
        if (j > 0 && i > 0) {
          const a = first + i - 1,
            b = a + cols + 1
          index.push(a, a + 1, b, a + 1, b + 1, b)
        }
      }
  }
  place(ticket, 1.911, 0.908, 5.979, 0.273, 0.157, [0, 0, 0], 0.59, 0.38)
  place(fish, 1.955, 0.459, 5.477, 0.267, 0.152, [-PI / 2 + 0.028, 0, 0.28], 0.88, 0.21, 1, 0.006)
  for (const [rect, x, z, yaw] of [
    [ferry, -2.453, 9.311, PI],
    [notice, 2.596, 9.311, PI],
    [geese, -6.611, -1.81, PI / 2],
    [ferry, 6.611, 1.81, -PI / 2],
  ])
    place(rect, x, 1.964, z, 0.942, 1.3, [0, yaw, 0], 0.31, 0.662)
  for (const [i, x, z, yaw] of [
    [0, 0, 9.255, PI],
    [1, -4.75, 9.255, PI],
    [2, 6.555, -5.61, -PI / 2],
  ]) {
    place(signs[i], x, 2.8, z, 1.119, 0.293, [0, yaw, 0], 0.94, 0.108, 2)
  }
  // Most stubs are blown against one side of the aisle by the emergency door.
  for (let i = 0; i < 55; i++) {
    const a = 92.703 * i
    const s = i % 3 ? 1 : -1
    let x = 0.26 * sin(a) + 0.497 * s,
      z = 0.961 + 6.188 * sin(a * 0.2162)
    if (i >= 21) {
      x = s * (5.367 + 0.495 * sin(a))
      z = 1.241 + 6.53 * sin(a * 0.491)
    }
    if (i >= 43) {
      x = 3.5 * cos(a)
      z = 7.354 + 0.853 * sin(a * 0.57)
    }
    if (i >= 49) {
      x = -4.43 + 0.723 * cos(a)
      z = -4.622 + 0.809 * sin(a)
    }
    const scale = 0.063 + 0.094 * (0.5 + 0.5 * cos(i * 0.613))
    place(
      stub,
      x,
      0.006 + 0.0004 * (i % 8),
      z,
      scale,
      scale * 0.48,
      [-PI / 2, 0, a],
      0.29 + 0.12 * sin(i),
      0.7,
      0,
      0.012 * (0.5 + 0.5 * cos(a)),
    )
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('ink', new T.Float32BufferAttribute(ink, 3))
  geometry.setIndex(index)
  const print = new T.ShaderMaterial({
    uniforms: { ...u, leaflets: { value: createAtlas() }, fishVisible: { value: 0 } },
    vertexShader: `
      attribute vec3 ink;
      varying vec3 pigment, world;
      varying vec2 st;
      void main(){
        pigment=ink;world=position;st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D leaflets,grime;
      uniform float fishVisible,exposure,lightOn;
      uniform vec3 eye,torchDir;
      varying vec3 pigment,world;
      varying vec2 st;
      void main(){
        vec4 decal=texture2D(leaflets,st);
        if(decal.a<.54 || (abs(pigment.z-1.)<.5 && fishVisible<.5))discard;
        vec3 q=world-eye;
        float beam=lightOn*(1.-smoothstep(.12,.47,length(normalize(q)-torchDir)))/(1.+.11*dot(q,q));
        float age=texture2D(grime,st*1.2).r-.5;
        float level=pigment.x+pigment.y*beam+.09*age;
        if(pigment.z>1.5)level*=.92+.07*sin(st.x*84.);
        gl_FragColor=vec4(decal.rgb*level*exposure,1.);
      }`,
  })
  return new T.Mesh(geometry, print)
}
