import * as T from 'three'
import { paper } from '../materials.js'
const rng = (a, b) => a + (b - a) * Math.random()
function pool() {
  const map = paper(128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    glow.addColorStop(0, '#fff')
    glow.addColorStop(0.095, '#ffffff91')
    glow.addColorStop(0.31, '#ffffff4c')
    glow.addColorStop(0.72, '#ffffff0d')
    glow.addColorStop(1, '#ffffff00')
    c.fillStyle = glow
    c.fillRect(0, 0, 128, 128)
  })
  return map
}
let map
function glow(x, y, z, w, h, color, opacity) {
  const spr = new T.Sprite(
    new T.SpriteMaterial({
      map: (map ??= pool()),
      color,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
      transparent: true,
    }),
  )
  spr.position.set(x, y, z)
  spr.scale.set(w, h, 1)
  spr.userData.alpha = opacity
  return spr
}

export function mist(room, id, u) {
  const { scene, layout } = room
  const [l, t, r, b] = layout.bounds
  const effects = new T.Group()
  const halos = []
  scene.add(effects)
  function halo(...args) {
    const spr = glow(...args)
    halos.push(spr)
    effects.add(spr)
  }
  for (const [x, y, z, c, level, len] of layout.lights) {
    const blue = c % 256 > (c >> 16) * 1.23
    const size = Math.min(4.5, len * 0.68)
    if (!blue || id === 'zero') halo(x, y, z, size, size * 0.8, c, Math.min(0.17, level * 0.077))
    else if (id !== 'office' || x > 2) halo(x, y, z, size * 1.43, size * 1.41, c, 0.082)
  }
  if (id === 'ward') {
    halo(0, 2.52, -5.97, 1.15, 0.72, 0xff170c, 0.54)
    halo(0, 2.85, -2.21, 3.8, 1.27, 0x7dffc9, 0.27)
  }
  if (id === 'zero') {
    halo(0.02, 2.41, -3.25, 2.19, 1.33, 0xff291b, 0.53)
    halo(0.01, 2.96, 1.22, 3.86, 1.89, 0xa6ffd2, 0.44)
  }
  if (id === 'home') halo(-0.222, 1.59, 0.13, 0.96, 0.88, 0xff7c29, 0.22)
  if (id === 'wedding') {
    for (const s of [-1, 1]) halo(s * 1.96, 2.61, -3.12, 2.46, 2.38, 0xff3012, 0.29)
  }
  const coords = []
  for (let i = 0; i < (id === 'zero' ? 850 : 440); i++) coords.push(rng(l, r), rng(0, 3.6), rng(t, b))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  const dust = new T.Points(
    g,
    new T.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock,viewport,lightOn;
     uniform vec3 eye,torchDir;
     varying float vis;
     void main(){
       float t=clock*.35;
       vec3 p=position+.12*vec3(sin(position.y+t),sin(position.z*.83+t*.71),cos(t*.88+position.x));
       vec3 delta=p-eye;
       float d=length(delta);
       float beam=smoothstep(.89,.99,dot(normalize(delta),torchDir));
       vis=(.13+.64*beam*lightOn)*smoothstep(.3,.7,d)*(1.-smoothstep(.7,4.,d))*(.67+.33*sin(5.*t+p.x*5.));
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       gl_PointSize=clamp(.005*viewport/max(.1,gl_Position.w),1.,4.);
     }`,
      fragmentShader: `varying float vis;
     void main(){
       gl_FragColor=vec4(.99,.87,.71,vis*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));
     }`,
    }),
  )
  effects.add(dust)
  // Sheer particles here catch light entering through a barred window. Use a
  // local floor of haze rather than a global blue tint in the lamp-lit rooms.
  const beams =
    {
      ward: [
        [-3.28, 2.35, 1.4],
        [-3.28, 2.5, -4.04],
      ],
      wedding: [[4.18, 2.63, -1.97]],
      home: [
        [3.3, 2.25, 0.83],
        [3.25, 2.1, -4.2],
      ],
      archive: [[3.88, 2.28, -5.9]],
      office: [[3.33, 2.13, -1.52]],
    }[id] || []
  for (const [x, y, z] of beams) {
    const v = Math.sign(x)
    const geom = new T.BufferGeometry()
    const coords = []
    const alpha = []
    for (let j = -2; j <= 2; j++) {
      const a = x - v * 0.16,
        c = z + j * 0.284
      const pt = (u, h) => [a - v * u * 4.46, y + h * (0.84 + 0.47 * u) - u * 1.61, c + u * 0.65]
      for (const [u, h] of [
        [0, -0.46],
        [0, 0.46],
        [1, 0.46],
        [0, -0.46],
        [1, 0.46],
        [1, -0.46],
      ]) {
        coords.push(...pt(u, h))
        alpha.push(u, h, j * 0.37)
      }
    }
    geom.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geom.setAttribute('seed', new T.Float32BufferAttribute(alpha, 3))
    const mat = new T.ShaderMaterial({
      uniforms: u,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 seed;varying vec3 v;
       void main(){v=seed;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float flash;varying vec3 v;
       void main(){float shade=pow(1.-v.x,2.)*smoothstep(0.,.11,v.x);
       shade*=1.-smoothstep(.05,.46,abs(v.y));
       gl_FragColor=vec4(.45,.66,1.,(.043+.19*flash)*shade*(1.-abs(v.z)*.66));}`,
    })
    effects.add(new T.Mesh(geom, mat))
  }
  const steam = []
  if (id === 'zero') {
    for (let i = 0; i < 22; i++) {
      const spr = glow(rng(-6.5, 6.5), 0.23, rng(-12, 4), 5.4, 1.45, 0x7faead, 0.16)
      steam.push(spr)
      effects.add(spr)
    }
  }
  return {
    update(low, time, lit) {
      effects.visible = !low
      for (const h of halos) h.material.opacity = h.userData.alpha * lit
      for (const [i, m] of steam.entries()) {
        m.position.y = 0.15 + 0.23 * Math.sin(time * 0.47 + i)
        m.material.opacity = 0.14 + 0.054 * Math.sin(time * 0.58 + i * 13)
      }
    },
    dispose() {
      effects.traverse((m) => {
        if (!m.isSprite) m.geometry?.dispose()
        m.material?.dispose()
      })
    },
  }
}
