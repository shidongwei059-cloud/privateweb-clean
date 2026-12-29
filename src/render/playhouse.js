import { makeupGlass, litBulb, vanityLamps } from '../rooms/wings.js'
import { reelAxis, beamPath } from '../rooms/booth.js'
import * as T from 'three'
import { actuators } from './mechanics.js'
import { playbills } from '../rooms/playhouse-print.js'

const x = new T.Vector3(1, 0, 0),
  y = new T.Vector3(0, 1, 0),
  z = new T.Vector3(0, 0, 1)
const { smoothstep } = T.MathUtils

// Condensation and two rain depths on the street windows. The facades,
// wires and neon signs outside remain separate, so they shift behind the
// wet glass as the player walks past. Both walls share a single draw.
function rain(scene, u) {
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        -5.52, 0.84, -4.75, -5.52, 3.51, -4.75, -5.52, 0.84, 5, -5.52, 3.51, 5, -5.5, 0.57, 5.027, -5.5, 3.49,
        5.027, 5.5, 0.57, 5.027, 5.5, 3.49, 5.027,
      ],
      3,
    ),
  )
  g.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7])
  const time = { value: 0 }
  const m = new T.ShaderMaterial({
    uniforms: {
      rainTime: time,
      grime: u.grime,
      flash: u.flash,
      exposure: u.exposure,
      torchDir: u.torchDir,
      lightOn: u.lightOn,
    },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;
      uniform float rainTime,flash,exposure,lightOn;
      uniform vec3 torchDir;
      uniform sampler2D grime;
      void main(){
        bool west=p.x<-5.51;
        vec3 view=normalize(p-cameraPosition);
        vec2 q=vec2(west?p.z:p.x,p.y);
        vec2 slant=vec2(q.x+(west?view.z:view.x)*.53+.13*q.y,q.y+view.y*.79);
        vec3 near=texture2D(grime,slant*vec2(.19,.009)+vec2(0.,rainTime*.048)).rgb;
        vec3 far=texture2D(grime,(slant+q)*vec2(.17,.012)+vec2(0.,rainTime*.13)).rgb;
        float rain=smoothstep(.72,.96,near.r)*.82+smoothstep(.76,.93,far.r)*.65;
        vec3 dirt=texture2D(grime,q*.324).rgb;
        vec3 fog=texture2D(grime,q*.048).rgb;
        float trail=texture2D(grime,q*vec2(.26,.0049)+vec2(fog.b*.007,rainTime*.001)).g;
        float drip=smoothstep(.62,.92,trail);
        float bloom=pow(max(dot(view,torchDir),0.),36.)*lightOn;
        float neon=1.-smoothstep(.0,1.7,abs(q.x-(west?-1.62:2.65)));
        float bead=smoothstep(.76,.96,dirt.g)*drip;
        float s=.21+.22*fog.r+.14*trail+.21*dirt.r;
        vec3 tint=mix(vec3(.064,.116,.146),vec3(.154,.066,.053),neon*.52);
        vec3 air=vec3(.47,.72,.96)*(.89+.61*flash);
        tint+=air*(rain*.61+drip*.118+.34*bead+.067*fog.g+.135*flash);
        tint+=vec3(.5,.46,.37)*bloom*(.12+.13*dirt.r);
        gl_FragColor=vec4(exposure*tint,clamp(s+.43*rain+.21*bead,0.,.92));
      }`,
  })
  const mesh = new T.Mesh(g, m)
  scene.add(mesh)
  return {
    time,
    dispose() {
      mesh.removeFromParent()
      g.dispose()
      m.dispose()
    },
  }
}

// Flags are authoritative on reload. Only ease a transition if its action
// happened after this player entered the room.
function amount(s, p, motion, key, duration) {
  if (!s.flags[key]) return 0
  const start = s[key === 'projected' ? 'projectAt' : key + 'At']
  return motion && start >= p.entered ? smoothstep(s.time - start, 0, duration) : 1
}

function foyer(scene, u, room) {
  const storm = rain(scene, u)
  footprints(room)
  let gone = false
  const lights = []
  for (let i = -10; i <= 10; i++)
    if (i !== -7 && i !== 4 && i !== 5) lights.push([-2.85 + i * 0.21, 2.366, -2.462, 0.427])
  for (const s of [-1, 1]) lights.push([1.67 + 1.5 * s, 2.42, -4.896, 0.942])
  const glow = filaments(scene, u, lights)
  const { move, lamp } = actuators(room.geometry, room.joints)
  const rgb = room.uniforms.lampRGB.value,
    rest = rgb.map((v) => v.clone())
  const update = (s, p, settings, lo) => {
    const motion = settings.motion !== false
    glow.points.visible = !lo
    storm.time.value = motion ? u.clock.value : 0
    const power = amount(s, p, motion, 'power', 0.42)
    if (s.flags.power || p.z > 4.03 || Math.hypot(p.x + 2.316, p.z - 6.438) < 3.14) gone = true
    move('arrival', y, gone || settings.frights === false ? -7 : 0)
    lamp('gateLamp', power > 0.53)
    move('tin', x, -1.86 * amount(s, p, motion, 'openBox', 0.64))
    move('knife', z, -Math.PI * power)
    for (const side of [-1, 1]) lamp('pilot' + side, power > 0.59)
    rgb[0].copy(rest[0]).multiplyScalar(0.83 + 0.17 * power)
    rgb[1].copy(rest[1]).multiplyScalar(0.73 + 0.45 * power)
    rgb[2].copy(rest[2]).multiplyScalar(0.89 + 0.13 * power)
  }
  update.dispose = () => {
    storm.dispose()
    glow.dispose()
  }
  return update
}

export function createPlayhouse(id, scene, u, room) {
  const update =
    id === 'foyer' ? foyer(scene, u, room) : id === 'booth' ? booth(scene, u, room) : wings(scene, u, room)
  // The same seed regenerates the showtime, running order and punch cards,
  // even if a co-op snapshot replaces the whole case object.
  let printed = null,
    powered = false
  return Object.assign(
    (s, p, settings = {}, lo) => {
      if (printed !== s.seed || (id === 'foyer' && powered !== !!s.flags.power)) {
        playbills(room, s, printed === s.seed)
        printed = s.seed
        powered = !!s.flags.power
      }
      update(s, p, settings, lo)
    },
    {
      dispose() {
        update.dispose?.()
      },
    },
  )
}

function projectionBeam(scene, u) {
  const a = new T.Vector3(...beamPath[0]),
    b = new T.Vector3(...beamPath[1])
  const axis = b.clone().sub(a)
  const g = new T.CylinderGeometry(0.187, 0.089, axis.length(), 20, 1, true)
  const gain = { value: 0 },
    time = { value: 0 }
  const m = new T.ShaderMaterial({
    uniforms: { gain, dustTime: time, grime: u.grime },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 st; varying vec3 N, V;
      void main(){
        st=uv;N=mat3(modelMatrix)*normal;
        vec4 p=modelMatrix*vec4(position,1.);
        V=cameraPosition-p.xyz;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `varying vec2 st; varying vec3 N,V;
      uniform float gain,dustTime;uniform sampler2D grime;
      void main(){
        float edge=abs(dot(normalize(N),normalize(V)));
        vec2 q=st*vec2(.11,.028);
        float grain=texture2D(grime,q+vec2(dustTime*.026,0.)).r;
        float haze=(.66+.47*grain)*pow(edge,.73);
        float tail=1.-.57*st.y;
        gl_FragColor=vec4(1.,.855,.645,gain*haze*tail*.47);
      }`,
  })
  const mesh = new T.Mesh(g, m)
  mesh.position.lerpVectors(a, b, 0.5)
  mesh.quaternion.setFromUnitVectors(y, axis.normalize())
  scene.add(mesh)
  return {
    mesh,
    gain,
    time,
    dispose() {
      mesh.removeFromParent()
      g.dispose()
      m.dispose()
    },
  }
}

function booth(scene, u, room) {
  const { move, lamp } = actuators(room.geometry, room.joints)
  const axis = new T.Vector3(...reelAxis)
  const beam = projectionBeam(scene, u)
  const rgb = room.uniforms.lampRGB.value,
    rest = rgb[1].clone(),
    lit = new T.Vector4(3.36, 2.76, 1.98, 0)
  const update = (s, p, settings, lo) => {
    const motion = settings.motion !== false
    const open = amount(s, p, motion, 'locker', 0.82)
    const joined = amount(s, p, motion, 'loaded', 0.51)
    const run = amount(s, p, motion, 'projected', 0.57)
    const fps = lo ? 16 : 27
    const elapsed = run && motion ? Math.floor(Math.max(0, s.time - (s.projectAt ?? 0)) * fps) / fps : 0
    for (const side of [-1, 1]) {
      move('shutter' + side, x, 0.505 * side * open)
      move('reel' + side, axis, -elapsed * (side < 0 ? 1.36 : 3.592))
    }
    move('splice', z, -0.368 * (1 - joined))
    move('thread', y, joined > 0.33 ? 0 : -5)
    move('arc', y, run > 0.05 ? 0 : -5)
    lamp('start', joined > 0.59)
    rgb[1].lerpVectors(rest, lit, run)
    beam.time.value = motion ? u.clock.value : 0
    beam.mesh.visible = run > 0
    beam.gain.value = run * (settings.flashes !== false && motion ? 0.95 + 0.05 * Math.sin(s.time * 31) : 1)
  }
  update.dispose = beam.dispose
  return update
}

// Separate the ink from the condensation. The local clue is genuinely gone
// before the player wipes the glass, including on low quality.
function lipstick() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 384
  const c = canvas.getContext('2d')
  c.translate(256, 194)
  c.rotate(-0.077)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = 'bold 56px STKaiti, KaiTi, "Noto Serif CJK SC", serif'
  c.fillStyle = '#a70e0b'
  c.strokeStyle = '#961009'
  c.lineWidth = 1.86
  for (const [i, line] of ['散场收箱', '最后上场的', '最先进箱'].entries()) {
    let j = 0
    for (const glyph of line) {
      c.save()
      c.translate((j - (line.length - 1) * 0.5) * 62, (i - 1) * 86 + 5 * Math.sin(j * 4 + i * 2))
      c.rotate(0.074 * Math.cos(j + i * 7))
      c.fillText(glyph, 0, 0)
      c.strokeText(glyph, 0, 0)
      c.restore()
      j++
    }
  }
  c.lineWidth = 6
  c.beginPath()
  c.moveTo(-132, 132)
  c.bezierCurveTo(-56, 121, 33, 134, 148, 128)
  c.stroke()
  c.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 150; i++) {
    c.globalAlpha = 0.2 + 0.17 * Math.cos(i * 23)
    c.fillRect(-124 + Math.sin(i * 3) * 94, Math.sin(i * 7) * 153, 91, 1.2)
  }
  return new T.CanvasTexture(canvas)
}

function lookingGlass(scene, u) {
  const { x: cx, y: cy, z: cz, w, h } = makeupGlass
  const target = new T.WebGLRenderTarget(320, 252)
  const lens = new T.PerspectiveCamera()
  const prev = new T.Vector3(0, 0, 100)
  const ink = lipstick(),
    geometry = new T.PlaneGeometry(w, h)
  const reveal = { value: 0 },
    reflected = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: {
      glass: { value: target.texture },
      grime: u.grime,
      ink: { value: ink },
      reveal,
      reflected,
      flash: u.flash,
      exposure: u.exposure,
    },
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
    uniform sampler2D glass,grime,ink;
    uniform float reveal,reflected,flash,exposure;
    void main(){
      vec3 frost=texture2D(grime,st*.049).rgb;
      vec3 grain=texture2D(grime,st*.72).rgb;
      float drops=texture2D(grime,st*vec2(.39,.006)+.004*frost.r).r;
      vec2 p=(st-.5)*2.;
      float edge=max(abs(p.x),abs(p.y));
      float silver=smoothstep(.88,1.23,edge+.22*grain.g);
      float streak=smoothstep(.48,.93,drops);
      vec3 image=texture2D(glass,vec2(1.-st.x,st.y)+.007*(frost.rg-.5)+.001*streak).rgb;
      vec3 fog=vec3(.27,.34,.34)*(.54+.46*frost.r+.19*grain.r+.24*streak);
      fog+=vec3(.29,.224,.125)*(p.y+.36)*smoothstep(.39,1.,edge);
      float wipe=1.-smoothstep(.57,1.,length(p)+.18*(frost.g-.5));
      float clear=reveal*wipe;
      float level=.64-.48*clear;
      vec3 metal=mix(vec3(.089,.103,.116),image*.93,reflected);
      vec3 col=mix(metal,fog*exposure,level);
      col+=vec3(.083,.099,.121)*flash;
      col=mix(col,vec3(.205,.155,.079)*grain.g,silver);
      float writing=texture2D(ink,st).a*reveal*(.8+.21*grain.r);
      col=mix(col,vec3(.807,.058,.025)*(.71+.4*frost.g),writing);
      gl_FragColor=vec4(col,1.);
    }`,
  })
  const plane = new T.Mesh(geometry, material)
  plane.position.set(cx, cy, cz)
  scene.add(plane)
  let last = -Infinity,
    low = false
  // Project from behind the glass, using the four mirror edges themselves
  // as an off-axis near plane. Ignore reflections and the shadow-map pass.
  // The small target is cached while stationary and outside reading range.
  plane.onBeforeRender = (renderer, world, camera) => {
    if (renderer.getRenderTarget() || world.overrideMaterial) return
    const eye = camera.position,
      d = eye.z - cz
    if (d < 0.19 || d > (low ? 2.48 : 4.62) || Math.abs(eye.x - cx) > 3.16) {
      reflected.value = 0
      return
    }
    const age = u.clock.value - last
    if (
      reflected.value &&
      (age < (low ? 0.213 : 0.068) || (age < 0.48 && prev.distanceToSquared(eye) < 0.00081))
    )
      return
    last = u.clock.value
    prev.copy(eye)
    lens.position.set(eye.x, eye.y, cz - d)
    lens.rotation.y = Math.PI
    const a = eye.x - cx,
      b = cy - eye.y
    lens.near = d + 0.006
    lens.far = 22
    lens.projectionMatrix.makePerspective(a - w / 2, a + w / 2, b + h / 2, b - h / 2, lens.near, lens.far)
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
    plane.visible = false
    renderer.setRenderTarget(target)
    try {
      renderer.render(world, lens)
      reflected.value = 1
    } finally {
      renderer.setRenderTarget(null)
      plane.visible = true
    }
  }
  return {
    update(s, lo) {
      low = lo
      reveal.value = s.notes?.includes('reflection') ? 1 : 0
    },
    dispose() {
      plane.removeFromParent()
      geometry.dispose()
      material.dispose()
      ink.dispose()
      target.dispose()
    },
  }
}

function wings(scene, u, room) {
  const mirror = lookingGlass(scene, u)
  const lights = []
  vanityLamps((a, b, i) => {
    if (litBulb(i)) lights.push([makeupGlass.x + a, makeupGlass.y + b, -5.043, 0.433])
  })
  const glow = filaments(scene, u, lights)
  const { move } = actuators(room.geometry, room.joints)
  const rgb = room.uniforms.lampRGB.value,
    rest = rgb[1].clone(),
    lit = new T.Vector4(2.14, 1.138, 0.813, 0)
  const update = (s, p, settings, lo) => {
    const motion = settings.motion !== false
    const curtain = amount(s, p, motion, 'curtain', 1.46)
    for (const side of [-1, 1]) {
      move('drape' + side, z, side * 1.338 * curtain)
      move('binding' + side, z, side * 1.338 * curtain)
      move('pull' + side, y, -side * 0.541 * curtain)
    }
    move('sheave', x, curtain * 2.292)
    move('letter', y, -2.61 * smoothstep(curtain, 0.43, 0.918) ** 2)
    move('lid', x, -1.52 * amount(s, p, motion, 'trunk', 0.843))
    rgb[1].lerpVectors(rest, lit, curtain)
    move('observer', y, settings.frights !== false && s.notes?.includes('reflection') ? -1.387 : 0)
    glow.points.visible = !lo
    mirror.update(s, lo)
  }
  update.dispose = () => {
    mirror.dispose()
    glow.dispose()
  }
  return update
}

// One attenuated point batch for the blooms on the row of glass bulbs.
// The six lighting uniforms remain the only sources illuminating the set.
function filaments(scene, u, lights) {
  const positions = [],
    sizes = []
  for (const [a, b, c, d] of lights) {
    positions.push(a, b, c)
    sizes.push(d)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { viewport: u.viewport, bulb: u.bulb, fadeDark: u.fadeDark, exposure: u.exposure },
    vertexShader: `attribute float size;uniform float viewport;
      void main(){
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        gl_PointSize=clamp(viewport*projectionMatrix[1][1]*size*.5/gl_Position.w,1.,232.);
      }`,
    fragmentShader: `uniform float bulb,fadeDark,exposure;
      void main(){
        float a=1.-min(1.,length((gl_PointCoord-.5)*2.));
        vec3 tint=mix(vec3(.86,.256,.043),vec3(1.,.742,.372),pow(a,6.));
        gl_FragColor=vec4(tint,.81*pow(a,3.8)*bulb*fadeDark*exposure);
      }`,
  })
  const points = new T.Points(geometry, material)
  scene.add(points)
  return {
    points,
    dispose() {
      points.removeFromParent()
      geometry.dispose()
      material.dispose()
    },
  }
}

// One set of adult boot prints, losing water as it winds round the
// registration table. The missing outside corner of the right heel will
// reappear on the negative. Reuse the baked-contact canvas and floor UVs.
function footprints({ uniforms, layout }) {
  const texture = uniforms.shade.value
  const c = texture.image.getContext('2d')
  const [left, top, right, bottom] = layout.bounds
  c.save()
  c.scale(texture.image.width / (right - left), texture.image.height / (bottom - top))
  c.translate(-left, -top)
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? 1 : -1
    const turn = smoothstep(i, 8, 13)
    c.save()
    c.translate(-0.247 + side * 0.104 - 1.635 * turn, 4.593 - i * 0.532 + 0.059 * Math.sin(i * 4))
    c.rotate(-0.109 * side - 0.744 * Math.sin(turn * Math.PI))
    c.scale(side, 1)
    c.fillStyle = 'rgba(8,9,9,' + (0.72 - 0.02 * i) + ')'
    c.beginPath()
    c.ellipse(0, -0.049, 0.051, 0.083, 0.084, 0, Math.PI * 2)
    c.fill()
    c.beginPath()
    c.moveTo(-0.041, 0.058)
    c.lineTo(0.04, 0.058)
    c.lineTo(0.04, side === 1 ? 0.078 : 0.125)
    c.lineTo(side === 1 ? 0.007 : 0.025, 0.131)
    c.lineTo(-0.037, 0.127)
    c.closePath()
    c.fill()
    for (let j = 0; j < 4; j++) c.fillRect(-0.038, 0.024 * j - 0.109, 0.079, 0.006)
    for (let j = 0; j < 5; j++)
      c.fillRect(0.083 * Math.sin(j * 251 + i), 0.134 * Math.cos(j * 167 + i), 0.023, 0.013)
    c.restore()
  }
  c.restore()
  texture.needsUpdate = true
}
