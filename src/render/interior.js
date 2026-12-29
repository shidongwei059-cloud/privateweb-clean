import * as T from 'three'
import { buildRoom } from './room-model.js'
import { mechanisms } from './mechanics.js'
import { paper, withTeamLights } from '../materials.js'
import vs from '../light.vert?raw'
import fs from './room.frag?raw'

const maps = import.meta.glob('../maps/ao/*.webp', { eager: true, import: 'default' })
function labelMap(labels) {
  // Individual cells let even densely furnished rooms render in a few draw calls.
  // Keep the original resolution of each label, but drop empty atlas rows.
  return paper(2048, Math.max(1, Math.ceil(labels.length / 8)) * 256, (c) => {
    for (const [i, { text, fg, bg, aspect }] of labels.entries()) {
      c.save()
      c.translate((i % 8) * 256, Math.floor(i / 8) * 256)
      c.beginPath()
      c.rect(0, 0, 256, 256)
      c.clip()
      c.fillStyle = bg
      c.fillRect(0, 0, 256, 256)
      c.fillStyle = fg
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const lines = text.split('\n')
      const size = Math.min(
        (0.78 * 256) / lines.length,
        (0.9 * 256 * aspect) / Math.max(...lines.map((l) => l.length), 1),
      )
      c.font = 'bold ' + size + 'px "STSong", "Songti SC","Noto Serif CJK SC",serif'
      c.translate(128, 128)
      c.scale(1 / aspect, 1)
      for (const [idx, line] of lines.entries()) {
        c.fillText(line, 0, 3 + (idx + 0.5 - lines.length / 2) * size * 1.08, 236 * aspect)
      }
      c.restore()
    }
  })
}
function contactMap(id, layout, contacts) {
  return paper(1024, 1024, (c) => {
    c.fillStyle = 'white'
    c.fillRect(0, 0, 1024, 1024)
    const [l, t, r, b] = layout.bounds
    c.scale(1024 / (r - l), 1024 / (b - t))
    c.translate(-l, -t)
    for (const [x, z, w, h, a] of contacts) {
      c.save()
      c.translate(x, z)
      c.scale(w * 0.5, h * 0.5)
      const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      shade.addColorStop(0, 'rgba(0,0,0,' + a + ')')
      shade.addColorStop(0.46, 'rgba(0,0,0,' + a * 0.62 + ')')
      shade.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = shade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    if (id === 'home' || id === 'ward' || id === 'zero') {
      for (let j = 0; j < 14; j++) {
        c.save()
        const side = 1 - 2 * (j % 2)
        c.translate((id === 'home' ? 1.41 : 0.28) + 0.11 * side + 0.08 * Math.sin(j * 0.7), 3.48 - 0.52 * j)
        c.scale(side, 1)
        c.rotate(0.09 + 0.12 * Math.sin(j * 2))
        c.fillStyle = 'rgba(28,17,12,' + (0.53 + 0.2 * Math.cos(j * 3.6)) + ')'
        const oval = (x, y, w, h) => {
          c.beginPath()
          c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
          c.fill()
        }
        oval(0.0, 0.078, 0.035, 0.05)
        oval(0.02, 0.006, 0.02, 0.06)
        oval(0.003, -0.052, 0.048, 0.057)
        for (let k = 0; k < 5; k++)
          oval(-0.035 + 0.019 * k, -0.122 + 0.0022 * k * k, 0.013 - 0.001 * k, 0.016 - 0.0015 * k)
        c.restore()
      }
    }
  })
}
function candle(scene, flames, joints, u) {
  if (!flames.length) return
  const coords = [],
    attrs = []
  const wicks = [joints.wick0?.wick, joints.wick1?.wick, joints.wick2?.wick]
  for (const [index, [x, y, z, size]] of flames.entries()) {
    coords.push(x, y, z)
    const slot = wicks.indexOf(index)
    attrs.push(size, index * 2.4, slot === -1 ? 3 : slot)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(attrs, 3))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: u,
    vertexShader: `attribute vec3 seed;
    uniform float wickTime;
    uniform vec4 wicks;
    uniform float viewport;
    varying float rnd,lit;
    void main(){
      lit=wicks[int(seed.z)];
      rnd=sin(wickTime*9.2+seed.y)*.6+.4*sin(wickTime*14.7+seed.y*5.);
      vec3 center=position+vec3(.009*rnd,.018+.01*rnd,.0);
      gl_Position=projectionMatrix*viewMatrix*vec4(center,1.);
      gl_PointSize=clamp(seed.x*lit*viewport*2.55*(1.+.1*rnd)/gl_Position.w,2.,156.);
    }`,
    fragmentShader: `varying float rnd,lit;
    void main(){
      vec2 q=(gl_PointCoord-.5)*2.;
      q.x+=rnd*.063*q.y;
      vec2 shape=vec2(q.x*7.,q.y*2.5);
      float flame=1.-smoothstep(.07,.59,length(shape));
      float glow=pow(1.-min(1.,length(q)),4.);
      vec3 l=flame*vec3(1.,.95,.71)+glow*vec3(1.,.35,.075);
      gl_FragColor=vec4(l,lit);
    }`,
  })
  scene.add(new T.Points(geometry, material))
  return () => {
    geometry.dispose()
    material.dispose()
  }
}
const fillColors = {
  ward: [0.13, 0.184, 0.182],
  home: [0.185, 0.161, 0.161],
  office: [0.144, 0.178, 0.17],
  wedding: [0.185, 0.136, 0.128],
  zero: [0.115, 0.153, 0.169],
  refuge: [0.112, 0.168, 0.19],
  archive: [0.147, 0.136, 0.129],
  foyer: [0.173, 0.171, 0.159],
  cinema: [0.139, 0.14, 0.162],
  booth: [0.144, 0.158, 0.167],
  wings: [0.174, 0.147, 0.145],
}
export function interior(id, { layout, furnish }, shared, prepared, programs) {
  const scene = new T.Scene()
  const { geometry, labels, contacts, flames, joints } = prepared ?? buildRoom(id, furnish)
  const mapURL = maps['../maps/ao/' + id + '.webp']
  const amount = { value: 0 }
  const baked = mapURL
    ? new T.TextureLoader().load(mapURL, () => {
        amount.value = 0.66
      })
    : null
  if (baked) {
    baked.format = T.RedFormat
    baked.minFilter = T.LinearFilter
    baked.generateMipmaps = false
  }
  const lamps = [],
    lampRGB = []
  for (let i = 0; i < 6; i++) {
    const [x, y, z, hex, gain, r] = layout.lights[i] ?? [0, 3, 0, 0, 0, 1]
    lamps.push(new T.Vector4(x, y, z, 1 / r))
    const c = new T.Color(hex).convertLinearToSRGB().multiplyScalar(gain)
    lampRGB.push(new T.Vector4(c.r, c.g, c.b, 0))
  }
  const stickers = labelMap(labels)
  const shade = contactMap(id, layout, contacts)
  shade.format = T.RedFormat
  const uniforms = {
    ...shared,
    wickTime: { value: 0 },
    wicks: { value: new T.Vector4(1, 1, 1, 1) },
    occlusion: { value: baked },
    bakeIntensity: amount,
    viewport: shared.viewport ?? { value: 720 },
    ambient: { value: new T.Vector3(...(fillColors[id] || fillColors.zero)) },
    decor: { value: id === 'home' ? 1 : 0 },
    lamps: { value: lamps },
    lampRGB: { value: lampRGB },
    posters: { value: stickers },
    labelRows: { value: stickers.image.height / 256 },
    shade: { value: shade },
    bounds: { value: new T.Vector4(...layout.bounds) },
  }
  let floor
  const meshes = []
  for (const [name, g] of Object.entries(geometry)) {
    function mat(quick) {
      // Only one interior is resident. Rebind the per-room uniforms in
      // place so the renderer can keep the programs for the next door.
      const key = name + (quick ? '-lite' : '')
      const existing = programs?.get(key)
      if (existing) {
        Object.assign(existing.uniforms, uniforms)
        return existing
      }
      const defines = { INDOOR: 1 }
      if (quick) defines.QUICK = 1
      if (quick && name !== 'floor') defines.VERTEX_LAMPS = 1
      if (name === 'floor') defines.PLANE = 1
      if (name === 'cloth') defines.CLOTH = 1
      const material = new T.ShaderMaterial({
        vertexShader: vs,
        fragmentShader: withTeamLights(fs),
        defines,
        uniforms,
        side: name === 'cloth' ? T.DoubleSide : T.FrontSide,
      })
      programs?.set(key, material)
      return material
    }
    const full = mat(false),
      lite = mat(true)
    const mesh = new T.Mesh(g, full)
    scene.add(mesh)
    meshes.push({ mesh, full, lite })
    if (name === 'floor') floor = mesh
  }
  const disposeCandles = candle(scene, flames, joints, uniforms)
  return {
    scene,
    floor,
    layout,
    geometry,
    labels,
    joints,
    uniforms,
    mechanisms: mechanisms(id, geometry, joints, uniforms),
    quality(fast) {
      for (const { mesh, full, lite } of meshes) mesh.material = fast ? lite : full
    },
    dispose() {
      for (const { mesh, full, lite } of meshes) {
        mesh.geometry.dispose()
        if (!programs) {
          full.dispose()
          lite.dispose()
        }
      }
      baked?.dispose()
      disposeCandles?.()
      shade.dispose()
      stickers.dispose()
    },
  }
}
