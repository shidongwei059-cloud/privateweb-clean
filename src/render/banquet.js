import * as T from 'three'
import { paper } from '../materials.js'
import { batch, part } from './batch.js'

const { PI, sin, cos } = Math
const tau = 2 * PI
const sides = [-1, 1]
const identity = new T.Matrix4()
const point = ([x, y, z]) => new T.Vector3(x, y, z)

// Keep the paper fibres and the painted porcelain identical on re-entry.
function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// One draw per physical object, including the cords, knots and garnishes.
function assemble(draw) {
  const parts = []
  draw((g, kind, tint = 0xffffff, value = 0) => {
    parts.push(part(g, identity, tint, kind, value))
  })
  return batch(parts)
}

function surface(nx, ny, map) {
  const g = new T.PlaneGeometry(1, 1, nx, ny)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    position.setXYZ(i, ...map(uv.getX(i), uv.getY(i)))
  }
  g.computeVertexNormals()
  return g
}

function line(points, radius, steps, radial = 6) {
  const path = new T.CatmullRomCurve3(points.map(point))
  path.arcLengthDivisions = steps * 3
  return new T.TubeGeometry(path, steps, radius, radial, false)
}

const vertexShader = `
attribute vec3 tint;
attribute vec2 info;
varying vec3 local,world,n,dye;
varying vec2 st,tag;
void main(){
  local=position;
  world=(modelMatrix*vec4(position,1.)).xyz;
  n=mat3(modelMatrix)*normal;
  dye=tint;
  tag=info;
  st=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`

function finish(u, print, shade) {
  print.anisotropy = 4
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      print: { value: print },
      exposure: u.exposure,
      bulb: u.bulb,
      eye: u.eye,
      torchDir: u.torchDir,
      lightOn: u.lightOn,
      grain: u.grime,
    },
    vertexShader,
    fragmentShader: `
    varying vec3 local,world,n,dye;
    varying vec2 st,tag;
    uniform sampler2D print,grain;
    uniform float exposure,lightOn,bulb;
    uniform vec3 eye,torchDir;
    float sat(float a){return clamp(a,0.,1.);}
    void main(){
      vec3 N=normalize(n);
      if(!gl_FrontFacing) N=-N;
      vec3 V=normalize(cameraPosition-world);
      vec3 R=reflect(-V,N);
      vec3 delta=eye-world;
      vec3 beam=normalize(delta);
      float torch=lightOn*(1.-smoothstep(.11,.52,length(beam+torchDir)))*
        (.17+.46*sat(dot(N,beam)))/(1.+.11*dot(delta,delta));
      float k=floor(tag.x+.5);
      vec3 color=dye;
      ${shade}
      gl_FragColor=vec4(color*exposure,1.);
    }`,
  })
}

function oval(c, x, y, rx, ry, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, tau)
  c.fill()
}

const script = '"STKaiti","KaiTi","Kaiti SC","STSong","Songti SC","Noto Serif CJK SC",serif'

function inscriptions() {
  const rng = random(1997)
  return paper(1024, 352, (c) => {
    for (const s of sides) {
      const red = s > 0
      const gold = red ? '#ffdc8e' : '#f8dfa4'
      c.save()
      c.translate(red ? 512 : 0, 0)
      c.beginPath()
      c.rect(0, 0, 512, 352)
      c.clip()
      const dye = c.createLinearGradient(0, 0, 59, 350)
      dye.addColorStop(0, red ? '#db3f22' : '#368789')
      dye.addColorStop(0.35, red ? '#ba291a' : '#226365')
      dye.addColorStop(1, red ? '#7e1d15' : '#104849')
      c.fillStyle = dye
      c.fillRect(0, 0, 512, 352)
      // Water wicking upwards, with the lower edge of the ink slightly bled.
      for (let j = 0; j < 4; j++) {
        c.fillStyle = 'rgba(30,20,16,.105)'
        c.beginPath()
        c.moveTo(0, 352)
        for (let x = 0; x <= 514; x += 3) {
          c.lineTo(
            x,
            302 - 8 * j + 12 * sin(0.049 * x + j) + 9 * sin(0.094 * x) + 14 * sin(0.021 * x + j) + 3 * rng(),
          )
        }
        c.lineTo(512, 352)
        c.fill()
      }
      c.lineCap = 'round'
      c.lineJoin = 'round'
      for (let i = 0; i < 534; i++) {
        const x = rng() * 512,
          y = rng() * 352
        c.fillStyle = i % 3 ? 'rgba(248,208,136,.105)' : 'rgba(32,13,10,.15)'
        oval(c, x, y, 1 + rng() * 5, 0.22 + rng() * 0.49, rng() * PI)
      }
      c.fillStyle = '#f3cc7e'
      c.strokeStyle = '#e3b467'
      c.lineWidth = 3.5
      c.strokeRect(12, 13, 488, 326)
      c.lineWidth = 1.4
      c.strokeRect(19, 20, 474, 312)
      for (const sx of sides)
        for (const sy of sides) {
          c.save()
          c.translate(sx > 0 ? 490 : 22, sy > 0 ? 329 : 23)
          c.scale(-sx, -sy)
          c.beginPath()
          c.lineWidth = 3
          for (const [x, y] of [
            [55, 0],
            [55, 17],
            [33, 17],
            [33, 33],
            [17, 33],
            [17, 55],
            [0, 55],
          ])
            c.lineTo(x, y)
          c.stroke()
          c.rotate(PI / 4)
          c.fillRect(13, -5, 10, 10)
          c.restore()
        }
      // A plum blossom flanked by the fine lines of the gilt border.
      for (const y of [46, 305]) {
        c.save()
        c.translate(256, y)
        for (let i = 0; i < 5; i++) {
          c.rotate(tau / 5)
          oval(c, 0, -9, 4.3, 5.7)
        }
        c.restore()
        for (const x of [81, 287]) c.fillRect(x, y - 1, 144, 2)
        for (const x of [70, 442]) oval(c, x, y, 3, 3)
      }
      c.fillStyle = gold
      c.font = 'bold ' + (red ? 143 : 119) + 'px ' + script
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = 'rgba(35,12,6,.68)'
      c.shadowOffsetY = 3
      c.shadowBlur = 4
      c.fillText(red ? '林晚' : '陈有生', 256 + 41 * s, 179, red ? 302 : 337)
      c.shadowBlur = 0
      c.shadowOffsetY = 0
      c.translate(256 - 178 * s, 177)
      c.rotate(-0.057 * s)
      c.fillStyle = red ? '#f6ce77' : '#af3021'
      c.fillRect(-35, -70, 70, 140)
      c.lineWidth = 2
      c.strokeStyle = gold
      c.strokeRect(-38, -73, 76, 146)
      c.fillStyle = red ? '#8f2217' : '#fff0b3'
      c.font = 'bold 59px ' + script
      c.fillText('代', 0, -30)
      c.fillText(red ? '席' : '班', 0, 33)
      c.restore()
    }
  })
}

// The paper tongue slides under the foot of each cup. Two ruled surfaces
// share a folded ridge with a slight sag where the paper has been soaked.
function slip(side) {
  const dye = side > 0 ? 0x932219 : 0x216064
  return assemble((add) => {
    const face = (u, v) => {
      const t = u * 2 - 1,
        edge = Math.abs(t) ** 11
      return [
        t * 0.143 + edge * 0.0009 * sin(39 * v + side),
        0.199 * v + 0.004 * t * t * v + 0.0007 * sin(103 * u) * (1 - v),
        0.071 * (1 - v) + 0.008 * cos(PI * t) * v * (1 - v) + 0.003 * t * v + 0.005 * edge * sin(6 * v),
      ]
    }
    add(surface(32, 12, face), 1, 0xffffff, side > 0 ? 1 : 0)
    add(
      surface(32, 6, (u, v) => {
        const [x, y, z] = face(1 - u, v)
        return [x, y, z - 0.131 * (1 - v)]
      }),
      2,
      dye,
    )

    add(new T.BoxGeometry(0.248, 0.0008, 0.104).translate(-0.17 * side, 0.0004, -0.014), 4, dye)
    for (const edge of sides)
      add(
        new T.BoxGeometry(0.22, 0.0003, 0.0016).translate(-0.163 * side, 0.001, -0.014 + edge * 0.045),
        4,
        0xae8446,
      )
    // A knotted silk cord through a reinforced eye on the outer corner.
    const x = 0.118 * side
    const [, y, z] = face(0.5 + x / 0.286, 0.806)
    add(new T.TorusGeometry(0.009, 0.002, 5, 16).rotateX(-0.342).translate(x, y, z + 0.002), 3, 0xc89546)
    add(new T.CircleGeometry(0.008, 14).rotateX(-0.342).translate(x, y, z + 0.001), 2, 0x21180e)
    const thread = side > 0 ? 0xca812e : 0xc13118
    add(
      line(
        [
          [x, y, z],
          [0.136 * side, y + 0.017, z + 0.023],
          [0.16 * side, 0.148, 0.039],
          [0.156 * side, 0.112, 0.041],
        ],
        0.0026,
        15,
      ),
      3,
      thread,
    )
    add(
      line(
        [
          [x, y, z],
          [0.137 * side, y + 0.009, z + 0.006],
          [0.151 * side, 0.148, 0.035],
          [0.156 * side, 0.11, 0.041],
        ],
        0.0022,
        14,
      ),
      3,
      thread,
    )
    add(new T.SphereGeometry(0.0085, 10, 7).translate(0.156 * side, 0.112, 0.041), 3, 0xe9b15d)
    add(new T.CylinderGeometry(0.004, 0.007, 0.012, 9).translate(0.156 * side, 0.101, 0.041), 3, 0x832310)
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7
      add(
        line(
          [
            [0.156 * side, 0.101, 0.041],
            [0.156 * side + 0.004 * cos(a), 0.089, 0.041 + 0.004 * sin(a)],
            [0.155 * side + 0.008 * cos(a), 0.039 + 0.005 * sin(3 * a), 0.044 + 0.008 * sin(a)],
          ],
          0.0023,
          4,
          5,
        ),
        3,
        j % 3 ? thread : 0xe0ac53,
      )
    }
  })
}

const paperShader = `
  vec3 lamp=normalize(vec3(.74*sign(world.x),1.82,-5.5)-world);
  vec3 sun=normalize(vec3(0.,1.93,-5.23)-world);
  float grainy=texture2D(grain,st*.72).r;
  float border=min(min(st.x,1.-st.x),min(st.y,1.-st.y));
  float wet=0.;
  if(k==1.){
    color=texture2D(print,vec2(.5*(.004+.992*st.x+tag.y),st.y)).rgb;
    vec3 pulp=texture2D(grain,st*vec2(.058,.029)).rgb;
    float water=st.y+.109*(pulp.r-.5)+.037*(grainy-.5);
    wet=(1.-smoothstep(.178,.205,water))*(1.-.72*tag.y);
    float worn=border+.023*(pulp.g-.5)+.009*(grainy-.6);
    color=mix(color,vec3(.88,.748,.465),1.-smoothstep(-.002,.005,worn));
    color*=.805+.211*grainy+.156*pulp.b-.175*wet;
    color+=vec3(.034,.112,.122)*wet*pulp.g;
    color*=1.-.235*(1.-smoothstep(.001,.009,abs(water-.197)))*(1.-tag.y);
    color+=.055*(1.-smoothstep(0.,.006,abs(st.x-.596)))*smoothstep(.54,.97,st.y);
  }
  if(k==2.) color*=mix(.36,.93,smoothstep(.04,.2,local.y));
  if(k==4.){
    float foot=length(vec2(abs(world.x)-.471,world.z+5.336));
    float ao=smoothstep(.052,.1,foot)*smoothstep(.129,.17,abs(local.x));
    color*= (.27+.54*ao)*(.891+.29*grainy);
  }
  float weave=k==3.?(.06+.16*pow(sat(dot(lamp,R)),7.)):.047*wet*sat(.58+dot(R,sun));
  float light=.62+.37*sat(dot(N,sun))+.19*sat(dot(N,lamp));
  color=color*(light*vec3(1.11,1.02,.921)*(.68+.32*bulb)+torch*.43);
  color+=vec3(1.,.76,.41)*weave*sat(.84+N.y);
`

function cards(u) {
  const print = inscriptions()
  const mat = finish(u, print, paperShader)
  const fx = air(u, false)
  const pair = sides.map((s) => {
    const mesh = new T.Mesh(slip(s), mat)
    mesh.position.set(0.747 * s, 1.2056, -5.274)
    mesh.rotation.y = -0.159 * s
    mesh.add(s < 0 ? fx : fx.clone())
    return mesh
  })
  return { pair, mat, print, fx }
}

// One strip of hand-painted cobalt wraps twice around the porcelain. The
// second half of this sheet is an overhead view of the stock below the noodles.
function glaze() {
  const rng = random(715)
  return paper(1024, 512, (c) => {
    c.fillStyle = '#e1ece5'
    c.fillRect(0, 0, 1024, 256)
    const cobalt = '#1b477c'
    c.strokeStyle = cobalt
    c.fillStyle = cobalt
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (const [y, h] of [
      [4, 7],
      [18, 3],
      [57, 3],
      [199, 3],
      [210, 6],
      [240, 5],
    ])
      c.fillRect(0, y, 1024, h)
    for (let i = 0; i < 32; i++) {
      c.save()
      c.translate(i * 32, 25)
      c.lineWidth = 3.5
      c.beginPath()
      for (const [x, y] of [
        [0, 24],
        [27, 24],
        [27, 1],
        [5, 1],
        [5, 15],
        [18, 15],
        [18, 9],
      ])
        c.lineTo(x, y)
      c.stroke()
      c.restore()
      oval(c, i * 32 + 17, 227, 4, 7, PI * 0.28)
      oval(c, i * 32 + 6, 227, 4, 7, -PI * 0.28)
    }
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(128 + i * 256, 129)
      c.lineWidth = 3.5
      for (const dir of sides) {
        c.save()
        c.scale(dir, dir)
        c.beginPath()
        c.moveTo(31, 7)
        c.bezierCurveTo(60, 52, 120, 51, 129, -2)
        c.moveTo(57, 32)
        c.bezierCurveTo(82, 30, 108, -19, 82, -26)
        c.bezierCurveTo(57, -32, 58, -4, 76, -7)
        c.stroke()
        for (const [x, y, a] of [
          [51, -17, -1.82],
          [70, -47, -0.54],
          [99, -38, -1.26],
          [102, 11, -1.1],
          [109, -16, 0.59],
          [49, 48, 0.41],
          [78, 53, -0.1],
          [111, 36, -0.86],
        ]) {
          c.save()
          c.translate(x, y)
          c.rotate(a)
          c.fillStyle = rng() < 0.42 ? '#416f9d' : cobalt
          c.beginPath()
          c.moveTo(-17, 2)
          c.bezierCurveTo(-12, -9, 10, -11, 19, -3)
          c.bezierCurveTo(8, -2, 5, 9, -17, 2)
          c.fill()
          c.restore()
        }
        c.restore()
      }
      for (let j = 0; j < 10; j++) {
        c.rotate(tau / 10)
        c.fillStyle = j % 2 ? '#759ab4' : '#32629a'
        c.lineWidth = 2.6
        c.beginPath()
        c.moveTo(0, -6)
        c.bezierCurveTo(-9, -16, -24, -46, -7, -47)
        c.quadraticCurveTo(0, -55, 7, -48)
        c.bezierCurveTo(23, -49, 11, -14, 0, -6)
        c.fill()
        c.stroke()
        c.fillStyle = '#d8e7e4'
        oval(c, -1, -25, 3.1, 11, 0.04)
      }
      c.fillStyle = cobalt
      oval(c, 0, 0, 15, 15)
      for (let j = 0; j < 6; j++) {
        c.rotate(PI / 3)
        c.fillStyle = '#eaf2ee'
        oval(c, 1, 9, 2.8, 2.8)
      }
      c.restore()
    }
    const broth = c.createRadialGradient(130, 380, 27, 130, 380, 133)
    broth.addColorStop(0, '#cd711c')
    broth.addColorStop(0.69, '#a54c10')
    broth.addColorStop(0.98, '#692b0a')
    c.fillStyle = broth
    c.fillRect(0, 256, 1024, 256)
    for (let i = 0; i < 225; i++) {
      const x = rng() * 256,
        y = rng() * 256 + 256,
        r = 0.5 + rng() ** 3 * 6
      c.fillStyle = 'rgba(255,179,46,.49)'
      oval(c, x, y, r, r)
      c.lineWidth = 0.9
      c.strokeStyle = '#ffcd66'
      c.beginPath()
      c.arc(x, y, r, 3.3, 4.71)
      c.stroke()
    }
  })
}

function porcelain(add) {
  const profile = [
    [0.068, 0],
    [0.075, 0.002],
    [0.075, 0.011],
    [0.071, 0.017],
    [0.087, 0.022],
    [0.108, 0.031],
    [0.127, 0.044],
    [0.143, 0.06],
    [0.155, 0.08],
    [0.164, 0.104],
    [0.171, 0.124],
    [0.177, 0.134],
    [0.176, 0.138],
    [0.173, 0.14],
    [0.17, 0.138],
    [0.168, 0.132],
    [0.164, 0.124],
    [0.159, 0.11],
    [0.145, 0.08],
    [0.104, 0.036],
    [0, 0.028],
  ]
  add(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      52,
    ),
    1,
  )
  // A slight meniscus rises where the stock meets the glaze.
  add(
    surface(48, 3, (u, v) => {
      const r = 0.163 * (1 - v)
      return [r * sin(u * tau), 0.115 + 0.003 * (1 - v) ** 8, r * cos(u * tau)]
    }),
    2,
  )
}

// Long strands follow loose coils outside and cross through the centre.
// Both ends of each curl drop into the broth.
function longevityNoodles(add) {
  const samples = []
  const steps = 54
  const rim = 5
  for (let j = 0; j < 16; j++) {
    const points = []
    const outer = j < 6
    const turn = outer ? j * 2.074 : j * 0.727
    const strand = j % 5
    const phase = 0.51 * j + 0.3 * strand
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        t = tau * u
      // Neighbouring strands share a bend and separate as they turn under.
      const x = outer
        ? (0.14 - 0.0051 * j) * sin(t) + 0.009 * cos(3 * t + phase)
        : (0.093 - 0.002 * j + 0.019 * cos(3 * t + phase)) * sin(t) + 0.015 * sin(j)
      const z = outer
        ? (0.132 - 0.0048 * j) * cos(t) + 0.008 * sin(4 * t - phase)
        : (0.095 - 0.0035 * j + 0.014 * cos(3 * t + phase)) * cos(t) + 0.035 + 0.008 * cos(2 * t + phase)
      const h = 0.121 + 0.0047 * cos(4 * t + phase) + 0.0043 * sin(3 * t - j * 1.368) - 0.015 * (u * 2 - 1) ** 8
      points.push([x * cos(turn) + z * sin(turn), h + (outer ? 0 : 0.003), z * cos(turn) - x * sin(turn)])
    }
    // These paths have shallow slopes. Sweep a vertical section along the
    // sampled centreline directly, without resampling an arc-length spline.
    const g = new T.PlaneGeometry(1, 1, rim, steps)
    const { position, normal } = g.attributes
    const radius = 0.00373 + 0.00034 * cos(j)
    for (let i = 0; i <= steps; i++) {
      const p = points[Math.max(0, i - 1)],
        q = points[Math.min(steps, i + 1)]
      const [x, y, z] = points[i]
      const a = Math.atan2(q[2] - p[2], q[0] - p[0])
      for (let k = 0; k <= rim; k++) {
        const b = (k * tau) / rim + sin(j)
        const nx = sin(a) * cos(b),
          ny = sin(b),
          nz = -cos(a) * cos(b)
        const index = (steps - i) * (rim + 1) + k
        position.setXYZ(index, x + nx * radius, y + ny * radius, z + nz * radius)
        normal.setXYZ(index, nx, ny, nz)
      }
    }
    samples.push(...points)
    add(g, 3, j % 3 ? 0xffdc9c : 0xf8c576)
  }
  // Set small toppings on the highest strand beneath them, or on the stock.
  return (x, z) => {
    let h = 0.115
    for (const p of samples) {
      if ((p[0] - x) ** 2 + (p[2] - z) ** 2 < 0.011 ** 2) h = Math.max(h, p[1] + 0.004)
    }
    return h
  }
}

function friedEgg(add) {
  const centre = [0.043, 0.138, 0.028]
  const outline = (a) => 1 + 0.073 * sin(5 * a) + 0.066 * cos(7 * a) + 0.026 * sin(13 * a) + 0.03 * cos(21 * a)
  const position = (a, r) => {
    const w = r * (1 + (outline(a) - 1) * r * r)
    return [
      centre[0] + 0.074 * w * sin(a),
      centre[1] -
        0.012 * r ** 5 +
        0.006 * r ** 3 * cos(5 * a) +
        0.002 * sin(13 * a) * r +
        0.002 * r * cos(7 * a + 8 * r),
      centre[2] + 0.067 * w * cos(a),
    ]
  }
  add(
    surface(72, 8, (u, v) => position(u * tau, 1 - v)),
    4,
  )
  // Set the yolk into the white with a rolled, slightly darker edge.
  const shape = [
    [0.039, 0],
    [0.037, 0.005],
    [0.033, 0.015],
    [0.026, 0.022],
    [0.015, 0.026],
    [0, 0.027],
  ]
  add(
    new T.LatheGeometry(
      shape.map(([r, h]) => new T.Vector2(r, h)),
      27,
    )
      .scale(1, 0.93, 0.94)
      .translate(0.047, 0.138, 0.031),
    5,
  )
  const rng = random(97)
  for (let i = 0; i < 19; i++) {
    const a = rng() * tau,
      r = 0.76 + 0.202 * rng()
    const [x, y, z] = position(a, r)
    const size = 0.0016 + 0.0027 * rng()
    add(new T.SphereGeometry(size, 6, 4).scale(1, 0.76, 1).translate(x, y, z), 6, i % 4 ? 0xfde3ac : 0xdc822b)
  }
}

function greens(add, top) {
  // Curled bok choy leaves. The stem follows the midrib down into the soup.
  for (const j of [-1, 0, 1]) {
    const a = 0.16 + j * 0.59
    const leaf = (u, v) => {
      const t = u * 2 - 1
      const w = (0.028 + 0.004 * cos(8 * v)) * (0.092 + 1.37 * sin(PI * v) ** 0.57 * v ** 0.51)
      const x = -0.041 - v * (j ? 0.079 : 0.095)
      const z = w * t * (1 + 0.134 * sin(17 * v))
      return [
        x * cos(a) - z * sin(a),
        0.119 + 0.014 * sin(v * PI) + 0.005 * v + 0.008 * t * t + 0.004 * cos(15 * v + u * 4),
        x * sin(a) + z * cos(a) + 0.019,
      ]
    }
    add(surface(6, 14, leaf), 7, j ? 0x4f9034 : 0x3c772e)
    add(
      surface(2, 12, (u, v) => {
        const [x, y, z] = leaf(0.5 + (u - 0.5) * (0.33 - 0.315 * v), v)
        return [x, y + 0.0021, z]
      }),
      7,
      0xd6dc7e,
    )
  }
  const rng = random(7)
  for (let j = 0; j < 27; j++) {
    const a = j * 2.388
    const r = 0.046 + 0.088 * rng()
    const x = r * sin(a),
      z = r * cos(a)
    if ((x + 0.055) ** 2 + (z - 0.013) ** 2 < 0.00179 && x < -0.04) continue
    const onEgg = (x - 0.043) ** 2 / 0.074 ** 2 + (z - 0.028) ** 2 / 0.067 ** 2 < 1
    if (onEgg && (x - 0.047) ** 2 + (z - 0.031) ** 2 < 0.0022) continue
    const y = onEgg ? 0.138 : top(x, z)
    if (j % 4 === 1) {
      add(new T.SphereGeometry(0.006, 7, 4).scale(1, 0.67, 1.83).rotateY(a).translate(x, y, z), 6, 0xcd3216)
    } else {
      add(
        new T.TorusGeometry(0.005 + rng() * 0.003, 0.0022, 4, 9)
          .scale(1, 0.73, 1)
          .rotateX(1.13 + rng() * 0.85)
          .rotateY(a)
          .translate(x, y, z),
        8,
        j % 3 ? 0x75b236 : 0x407336,
      )
    }
  }
}

function chopsticks(add) {
  for (const s of sides) {
    // Tips sit lightly on one side of the rim, lacquered handles on the other.
    const profile = [
      [0, -0.179],
      [0.0027, -0.178],
      [0.0032, -0.147],
      [0.005, 0.048],
      [0.0055, 0.125],
      [0.0057, 0.177],
      [0.005, 0.179],
      [0, 0.179],
    ]
    const g = new T.LatheGeometry(
      profile.map((q) => new T.Vector2(...q)),
      9,
    )
    g.rotateZ(-PI / 2)
      .translate(0.018, 0.1438, -0.115 + 0.01 * s)
      .rotateY(-0.44 + 0.009 * s)
    add(g, 9)
  }
}

function dinner() {
  return assemble((add) => {
    porcelain(add)
    const top = longevityNoodles(add)
    friedEgg(add)
    greens(add, top)
    chopsticks(add)
  })
}

const servingShader = `
  vec3 key=normalize(vec3(-.61,1.,.5));
  vec3 rim=normalize(vec3(.735,.57,-.83));
  float noise=texture2D(grain,local.xz+vec2(.71,.29)).r;
  float gloss=.39;
  float occlusion=1.;
  float h=local.y;
  float radius=length(local.xz);
  if(k==1.){
    float v=sat((h-.016)/.118);
    vec2 uv=vec2(2.*st.x,.506+.487*v);
    color=texture2D(print,uv).rgb;
    if(h<.017) color=vec3(.72,.81,.799);
    if(h>.135) color=vec3(.91,.95,.89);
    if(st.y>.69){
      color=mix(vec3(.859,.902,.92),vec3(.051,.184,.34),1.-smoothstep(.001,.002,abs(h-.124)));
      float arc=abs(fract(28.*st.x)-.5);
      float mark=length(vec2(arc,(h-.124)*29.));
      float pattern=1.-smoothstep(.028,.079,abs(mark-.274));
      color=mix(color,vec3(.024,.162,.398),pattern);
      occlusion*=.68+.32*smoothstep(.112,.135,h);
    }
    occlusion*=.5+.5*smoothstep(.003,.09,h);
    gloss=.66;
  }else if(k==2.){
    color=texture2D(print,vec2(.125,.25)+local.xz*vec2(.764,-1.52)).rgb;
    occlusion=.65;
    gloss=.81;
  }else if(k==3.){
    color*=mix(vec3(.69,.42,.23),vec3(1.),smoothstep(.112,.129,h));
    occlusion*=.68+.32*sat(N.y);
    gloss=.43;
  }else if(k==4.){
    float crisp=smoothstep(.73,.96,1.-st.y+.147*noise);
    color=mix(vec3(1.,.969,.876),vec3(.69,.336,.054),crisp)*(.956+.073*noise);
    occlusion=.82+.18*smoothstep(.031,.06,distance(local.xz,vec2(.047,.031)));
    gloss=.12;
  }else if(k==5.){
    color=mix(vec3(.89,.265,.008),vec3(1.,.729,.046),smoothstep(.137,.166,h));
    gloss=1.03;
  }else if(k==7.){
    color=mix(vec3(.76,.845,.381),color,smoothstep(.04,.099,radius));
    float branch=abs(fract(st.y*5.5-abs(st.x-.5)*1.27+.2)-.5);
    color*=.9+.185*noise+.19*(1.-smoothstep(.0,.055,branch));
    gloss=.24;
  }else if(k==8.){
    color*=.84+.32*abs(N.y);
    gloss=.18;
  }else if(k==9.){
    float d=dot(local.xz,vec2(.90475,.42594));
    color=d>.039?vec3(.58,.087,.041):vec3(.877,.576,.261);
    if(abs(d-.172)<.005||abs(abs(d-.049)-.005)<.0016||abs(d-.149)<.002)color=vec3(.974,.776,.304);
    gloss=.5;
  }
  if(k==2.||k==3.){
    float egg=distance(local.xz,vec2(.045,.026));
    float choy=distance(local.xz,vec2(-.084,.016));
    occlusion*=.56+.44*smoothstep(.06,.081,egg);
    occlusion*=.68+.32*smoothstep(.042,.073,choy);
  }
  if(k>=2. && k<9.){
    float under=abs(dot(local.xz,vec2(-.42594,.90475))+.108);
    occlusion*=.67+.33*smoothstep(.005,.024,abs(under-.01));
  }
  // Candle in the front, the cold window catching the opposite side.
  float bounce=pow(sat(1.-N.y),2.);
  vec3 warm=vec3(1.,.837,.651);
  vec3 cool=vec3(.61,.82,1.);
  vec3 light=vec3(.339,.266,.197)+.59*warm*sat(dot(N,key))+.38*cool*sat(dot(N,rim))
    +.164*sat(N.y)+vec3(.24,.059,.029)*bounce;
  light*=.82+.18*bulb;
  float gleam=pow(sat(dot(R,key)),48.);
  float edge=pow(1.-sat(dot(N,V)),3.);
  float window=pow(sat(dot(R,rim)),26.);
  vec3 shine=warm*gleam+cool*(window*.81+.44*edge);
  shine+=vec3(1.,.91,.71)*pow(sat(R.y),122.)*.51;
  color=(color*(light+torch*.56)+shine*gloss)*occlusion;
`

function supper(u) {
  const print = glaze()
  print.wrapS = T.RepeatWrapping
  const mat = finish(u, print, servingShader)
  const geometry = dinner()
  const fx = air(u, true)
  const pair = sides.map((s) => {
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.set(s < 0 ? -1.05 : 1.055, 0.5774, s < 0 ? -2.49 : -2.65)
    mesh.rotation.y = s < 0 ? 0.283 : -0.404
    mesh.add(s < 0 ? fx : fx.clone())
    return mesh
  })
  return { pair, mat, print, fx }
}

// These transparent surfaces sit just above the existing brocade. In the
// bowl version several upright wisps share this draw and the depth buffer.
// Their centres are fixed in 3D and only the ribbon widths face the camera.
function air(u, served) {
  const g = assemble((add) => {
    add(new T.PlaneGeometry(served ? 0.564 : 0.661, served ? 0.489 : 0.322).rotateX(-PI / 2), 0)
    if (served)
      for (const layer of [1, 3, 2]) add(new T.PlaneGeometry(0.43, 0.764).translate(0, 0.546, 0), layer)
  })
  const uniforms = {
    grain: u.grime,
    exposure: u.exposure,
    seconds: { value: 0 },
    rise: { value: 1 },
  }
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
    attribute vec2 info;
    varying vec2 st;
    varying vec3 pos;
    varying float seed;
    void main(){
      st=uv;
      vec3 origin=modelMatrix[3].xyz;
      float hand=sign(origin.x);
      pos=position;
      seed=0.;
      if(info.x>.5){
        float j=info.x-2.;
        seed=9.1+2.8*j+hand*4.7;
        vec3 right=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);
        pos=right*position.x+vec3(j*.052,position.y,.048*sin(seed));
      }else if(origin.y>1.){
        pos.x-=.086*hand;
        pos.z-=.054;
      }
      pos+=origin;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
    fragmentShader: `
    varying vec2 st;
    varying vec3 pos;
    varying float seed;
    uniform float seconds,rise,exposure;
    uniform sampler2D grain;
    vec3 flow(vec2 p) {
      vec2 q=floor(p)+smoothstep(0.,1.,fract(p));
      return texture2D(grain,(q+.5)/512.).rgb-.5;
    }
    void main(){
      if(seed==0.){
        if(pos.y>1.){
          vec2 c=vec2(abs(pos.x)-.747,pos.z+5.274);
          vec2 d=abs(mat2(.987,-.158,.158,.987)*c)-vec2(.136,.062);
          float shade=.64*(1.-smoothstep(-.011,.026,max(d.x,d.y)));
          shade+=.58*(1.-smoothstep(.049,.115,distance(c,vec2(-.276,-.062))));
          gl_FragColor=vec4(.079,.023,.014,shade);
        }else{
          float r=length((st-.5)*vec2(.564,.489));
          float shadow=1.-smoothstep(.071,.19,r);
          float warm=.185*(1.-smoothstep(.151,.243,r));
          gl_FragColor=vec4(mix(vec3(.99,.429,.086)*exposure,vec3(.021,.006,.004),shadow),
             mix(warm,.84,shadow));
        }
        return;
      }
      float y=st.y;
      float t=seconds*(.31+.034*sin(seed));
      float a=sin(17.*y-9.4*t+seed);
      float bend=(.031+.134*y)*(sin(10.*y-4.*t+seed)+.52*a);
      float x=(st.x-.5)-bend;
      vec2 field=vec2(seed+2.94*x+.22*t,4.5*(y-t)+seed);
      vec3 eddy=flow(field);
      vec3 swirl=flow(field*2.39+1.2*eddy.rg);
      x+=(.16+.27*y)*eddy.x+.087*swirl.y;
      float width=.066+.119*y+eddy.z*.052;
      float core=exp(-x*x/(width*width));
      float ribbon=x+.022*sin(25.*y-8.*t+seed)+.051*swirl.z;
      float fine=exp(-ribbon*ribbon*1768.);
      float strand=x+.071*swirl.x+.067*sin(6.*t-15.*y+seed);
      float wisp=exp(-strand*strand*1140.);
      float vapor=.32*sqrt(core)+.37*core*core+.38*fine+.29*wisp;
      float mask=(1.-smoothstep(.36,.5,abs(st.x-.5)))*
        smoothstep(0.,.075,y)*(1.-smoothstep(.16,.98,y));
      float plume=.223+.135*eddy.g+.182*swirl.r;
      float height=1.-smoothstep(rise*.97,rise*.97+.19,y);
      vec3 color=mix(vec3(1.,.834,.631),vec3(.827,.875,.901),smoothstep(.0,.56,y));
      gl_FragColor=vec4(color*exposure,plume*vapor*mask*height);
    }`,
  })
  return new T.Mesh(g, m)
}

// Flags may arrive in either order, together on a checkpoint load, or from a
// teammate. Unplayed visits allocate no GPU resources and draw nothing.
export function banquet(scene, u) {
  let slips, food
  function update(s, _p, settings, lo) {
    const { blueCup, redCup } = s.flags
    const served = !!(blueCup && redCup)
    if (!slips && (blueCup || redCup)) {
      slips = cards(u)
      scene.add(...slips.pair)
    }
    if (slips) {
      slips.pair[0].visible = !!blueCup
      slips.pair[1].visible = !!redCup
    }
    if (!food && served) {
      food = supper(u)
      scene.add(...food.pair)
    }
    if (food) {
      for (const obj of food.pair) obj.visible = served
      const { seconds, rise } = food.fx.material.uniforms
      const motion = settings?.motion !== false
      seconds.value = motion ? s.time : 2.2
      rise.value = motion && s.feastAt != null ? T.MathUtils.smoothstep(s.time - s.feastAt, -0.11, 1.18) : 1
      food.fx.geometry.setDrawRange(0, lo ? 18 : 24)
    }
  }
  update.dispose = () => {
    for (const item of [slips, food]) {
      if (!item) continue
      const [a, b] = item.pair
      item.fx.geometry.dispose()
      item.fx.material.dispose()
      a.removeFromParent()
      b.removeFromParent()
      a.geometry.dispose()
      if (a.geometry !== b.geometry) b.geometry.dispose()
      item.mat.dispose()
      item.print.dispose()
    }
    slips = food = null
  }
  return update
}
