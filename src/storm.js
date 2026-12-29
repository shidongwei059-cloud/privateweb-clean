import * as T from 'three'
import { rainImpacts } from './render/rain.js'

export function weather(scene, u) {
  const sky = new T.Mesh(
    new T.SphereGeometry(85, 24, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: u,
      vertexShader: `varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 v;
    uniform sampler2D grime;
    uniform float clock,flash;
    void main(){
      vec3 r=normalize(v);
      vec2 coord=r.xz/(.4+abs(r.y))*.008;
      float veil=texture2D(grime,coord+.001*clock).x*.48
         +texture2D(grime,coord*4.).x*.26+texture2D(grime,coord*9.).y*.2;
      float a=pow(max(0.,dot(normalize(vec3(-.46,.53,-.75)),r)),22.);
      gl_FragColor=vec4(vec3(.48,.64,.86)*(.17+veil*.62+a*.32+flash*(.48+2.*a)),1.);
    }`,
    }),
  )
  sky.renderOrder = 2
  scene.add(sky)
  // Streaks are distributed throughout the courtyard. Shader wraps their fall.
  const drops = new T.BufferGeometry()
  const positions = new T.Float32BufferAttribute(45000 * 3, 3)
  const seed = new T.Uint8BufferAttribute(45000 * 2, 2, true)
  for (let i = 0; i < positions.count; i += 2) {
    const x = -1.59 - Math.random() ** 1.55 * 10.8
    const y = 19 * Math.random() - 9,
      z = 9 - Math.random() * 33
    const s = Math.random()
    positions.setXYZ(i, x, y, z).setXYZ(i + 1, x, y, z)
    seed.setXY(i, s, 0).setXY(i + 1, s, 1)
  }
  drops.setAttribute('position', positions)
  drops.setAttribute('seed', seed)
  const lines = new T.LineSegments(
    drops,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: u,
      vertexShader: `attribute vec2 seed;
      varying float alpha;
      uniform float clock, flash;
      void main(){
        vec3 pos=position;
        float t=mod(pos.y-clock*(7.+seed.x*3.6),19.)-9.;
        // A gust travels down the courtyard. Both ends use the same wind.
        float gust=.038*sin(clock*1.4+.36*pos.z+.51*pos.x);
        float drift=.083+.064*seed.x+gust;
        pos.y=t+seed.y*(.095+seed.x*.23);
        pos.x+=drift*(1.-pos.y);
        pos.z+=(.062+.03*seed.x+gust)*(pos.y-1.);
        float fade=1.-smoothstep(-1.63,-1.51,pos.x);
        alpha=fade*(.17+seed.x*.92)*(1.+flash)*mix(1.,.14,seed.y)/(1.+distance(cameraPosition,pos)*.26);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
      fragmentShader: `varying float alpha;
      void main(){gl_FragColor=vec4(.59,.74,.99,alpha);}`,
    }),
  )
  scene.add(lines)
  // Skip the small bright spray in the planar reflection as well as the rain.
  const spray = rainImpacts(u)
  lines.add(spray)
  const count = spray.geometry.index.count / 6
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d'),
    grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (let [s, a] of [
    [0, 0.67],
    [0.09, 0.47],
    [0.23, 0.22],
    [0.58, 0.05],
    [1, 0],
  ])
    grad.addColorStop(s, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const map = new T.CanvasTexture(c)
  const tubes = new T.SpriteMaterial({
    color: 0x79faba,
    map,
    blending: T.AdditiveBlending,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  })
  function glow(x, y, z, w, h, mat) {
    const spr = new T.Sprite(mat)
    spr.position.set(x, y, z)
    spr.scale.set(w, h, 1)
    scene.add(spr)
  }
  for (let z of [1, -7, -15]) glow(0, 2.59, z, 2.85, 1.4, tubes)
  glow(
    1.128,
    1.04,
    -3.54,
    1.32,
    2.64,
    new T.SpriteMaterial({
      color: 0xff9937,
      map,
      blending: T.AdditiveBlending,
      opacity: 0.26,
      depthWrite: false,
    }),
  )
  return {
    lines,
    tubes,
    quality(simple, touch) {
      lines.geometry.setDrawRange(0, simple ? 9000 : touch ? 29000 : positions.count)
      // Keep all eight leaks while scaling the randomly distributed sill spray.
      spray.geometry.setDrawRange(0, 6 * (simple ? 284 : touch ? 824 : count))
      u.simpleRain.value = simple
    },
  }
}
