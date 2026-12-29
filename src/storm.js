import * as T from 'three'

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
  const drops = new T.BufferGeometry(),
    positions = [],
    seed = []
  for (let i = 0; i < 22500; i++) {
    const x = -1.41 - Math.random() ** 1.7 * 10.8
    const y = 19 * Math.random() - 9,
      z = 9 - Math.random() * 33
    const s = Math.random()
    positions.push(x, y, z, x, y, z)
    seed.push(s, 0, s, 1)
  }
  drops.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  drops.setAttribute('seed', new T.Float32BufferAttribute(seed, 2))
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
        pos.y=t+seed.y*(.115+seed.x*.26);
        pos.x+=.016*(1.-pos.y);
        pos.z+=.022*pos.y;
        alpha=(.14+seed.x*.94)*(1.0+flash)*(.21+.79*seed.y)/(1.+distance(cameraPosition,pos)*.28);
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
      fragmentShader: `varying float alpha;
      void main(){gl_FragColor=vec4(.59,.74,.99,alpha);}`,
    }),
  )
  scene.add(lines)
  // Small bright, short-lived splashes on the exposed parapet cap.
  const g = new T.BufferGeometry(),
    p = []
  for (let j = 0; j < 980; j++) p.push(-1.44 + Math.random() * 0.21, Math.random(), Math.random() * 24 - 18.5)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  scene.add(
    new T.Points(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: u,
        vertexShader: `uniform float clock;
    varying float opacity;
    void main(){
      float t=fract(position.y+clock*2.);
      vec3 coord=vec3(position.x+.083*(position.y-.5)*t, .985+.06*position.y*4.*t*(1.-t), position.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(coord,1.);
      opacity=.66*(1.-t);
      gl_PointSize=clamp(5./gl_Position.w,1.,2.);
    }`,
        fragmentShader: `varying float opacity;
    void main(){gl_FragColor=vec4(.67,.85,1.,opacity);}`,
      }),
    ),
  )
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
  return { lines, tubes }
}
