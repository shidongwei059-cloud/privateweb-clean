import * as T from 'three'
import { builder } from './kit.js'
import { corner } from '../rooms/workshop.js'
import { corsage, layout } from '../rooms/refuge.js'
import { paper } from '../materials.js'

// The orange soda and its marked crown share one small label sheet. Only
// visible when revisiting 1997. The neck, shoulder, embossing and crimped
// lip are part of the lathed silhouette, even in the low quality renderer.
function wrapper() {
  return paper(512, 512, (c) => {
    c.fillStyle = '#dfbc78'
    c.fillRect(0, 0, 512, 512)
    c.textAlign = 'center'
    for (const x of [0, 256, 512]) {
      c.fillStyle = '#c64a16'
      c.beginPath()
      c.arc(x, 133, 111, 0, 2 * Math.PI)
      c.fill()
      c.lineWidth = 5
      c.strokeStyle = '#ffecab'
      c.stroke()
      for (let i = 0; i < 8; i++) {
        c.beginPath()
        c.moveTo(x, 136)
        c.lineTo(x + Math.sin((i * Math.PI) / 4) * 98, 136 + Math.cos((i * Math.PI) / 4) * 98)
        c.stroke()
      }
      c.fillStyle = '#264641'
      c.fillRect(x - 119, 90, 238, 99)
      c.fillStyle = '#ffe5a4'
      c.font = 'bold 52px serif'
      c.fillText('橘子汽水', x, 157)
    }
    c.fillStyle = '#9f2b0b'
    for (const y of [3, 13, 240, 250]) c.fillRect(0, y, 512, 5)
    c.fillStyle = '#e5bc67'
    c.fillRect(0, 256, 512, 256)
    c.strokeStyle = '#533729'
    c.beginPath()
    c.lineCap = 'round'
    c.lineWidth = 8
    c.moveTo(174, 428)
    c.bezierCurveTo(204, 421, 298, 434, 309, 390)
    c.bezierCurveTo(319, 337, 349, 354, 337, 389)
    c.lineTo(320, 426)
    c.lineTo(170, 428)
    c.moveTo(250, 389)
    for (let i = 0; i <= 100; i++) {
      const a = (i / 100) * 13.8
      c.lineTo(245 + Math.sin(a) * a * 4, 386 + Math.cos(a) * 4 * a)
    }
    c.moveTo(315, 362)
    c.lineTo(306, 334)
    c.moveTo(327, 356)
    c.lineTo(342, 331)
    c.stroke()
  })
}

function glass(u, print) {
  const points = [
    [0, 0],
    [0.029, 0],
    [0.035, 0.003],
    [0.038, 0.012],
    [0.038, 0.019],
    [0.037, 0.025],
    [0.037, 0.144],
    [0.038, 0.15],
    [0.038, 0.157],
    [0.035, 0.168],
    [0.027, 0.179],
    [0.019, 0.194],
    [0.016, 0.209],
    [0.014, 0.245],
    [0.016, 0.248],
    [0.016, 0.252],
    [0.014, 0.255],
    [0.014, 0.26],
    [0.018, 0.261],
    [0.018, 0.269],
    [0.016, 0.273],
    [0, 0.273],
  ]
  const g = new T.LatheGeometry(
    points.map((q) => new T.Vector2(...q)),
    64,
    -Math.PI,
  )
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0.259 && pos.getY(i) < 0.27) {
      const a = Math.atan2(pos.getZ(i), pos.getX(i))
      const r = 1 + 0.077 * Math.cos(21 * a)
      pos.setXYZ(i, pos.getX(i) * r, pos.getY(i), pos.getZ(i) * r)
    }
  }
  g.computeVertexNormals()
  const uniforms = { exposure: u.exposure, clock: u.clock, print: { value: print } }
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec3 local,world,n;
    varying vec2 st;
    void main() {
      local=position;st=uv;
      n=normalize(mat3(modelMatrix)*normal);
      world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    }`,
    fragmentShader: `varying vec3 local,world,n;
    varying vec2 st;
    uniform sampler2D print;
    uniform float clock,exposure;
    void main() {
      vec3 N=normalize(n);
      vec3 V=normalize(cameraPosition-world);
      vec3 L=normalize(vec3(-.86,1.36,2.87)-world);
      vec3 R=reflect(-V,N);
      float f=1.-abs(dot(N,V));
      float h=local.y;
      float band=step(.047,h)*(1.-step(.127,h));
      float crown=step(.2595,h);
      vec3 label=texture2D(print,vec2(st.x,.5+(h-.047)*6.25)).rgb;
      vec3 cap=texture2D(print,vec2(.5,.25)+local.xz*vec2(15.35,-14.5)).rgb;
      vec3 base=h>.201?vec3(.12,.21,.19):vec3(.86,.279,.031);
      base=mix(base,label,band);
      base=mix(base,cap,crown);
      float light=.62+.42*max(dot(N,L),0.)+.14*max(N.y,0.);
      float glare=pow(max(0.,dot(R,L)),39.)+.54*pow(max(0.,R.y),16.);
      float strip=pow(abs(R.x*.73+R.z*.66),86.);
      float waterLine=1.-smoothstep(.0002,.0015,abs(h-.201));
      vec3 col=base*light+mix(vec3(1.,.86,.58),vec3(.57,.83,.93),f)*
        (glare+.71*strip+.44*pow(f,2.8)+.24*waterLine)*(1.-.8*band);
      gl_FragColor=vec4(col*exposure,1.);
    }`,
  })
  const m = new T.Mesh(g, mat)
  const [x, y, z] = layout.spots.bottle
  m.position.set(x, y + 0.001, z)
  m.scale.setScalar(1.16)
  m.rotation.y = 0.6
  return m
}

function ribbon(u) {
  const kit = builder()
  corsage(corner(kit, 0, 0, 0), 0, 0, 0)
  const blossom = new T.Group()
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { exposure: u.exposure },
    vertexShader: `attribute vec3 tint;
      varying vec3 albedo,n;
      void main(){albedo=tint;n=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 albedo,n;
      uniform float exposure;
      void main(){
        vec3 N=normalize(n);
        float satin=.54+.55*abs(dot(N,normalize(vec3(-.35,1.,.56))))+.1*N.z;
        gl_FragColor=vec4((satin*albedo+vec3(.09,.042,.019)*pow(1.-abs(N.y),9.))*exposure,1.);
      }`,
  })
  for (const g of Object.values(kit.finish().geometry)) blossom.add(new T.Mesh(g, mat))
  return blossom
}

export function keepsakes(scene, u) {
  const print = wrapper()
  const soda = glass(u, print)
  const loose = ribbon(u)
  const [x, y, z] = layout.spots.flower
  loose.position.set(x, y + 0.065, z)
  loose.rotation.set(-1.06, 0.23, -0.8)
  const tied = loose.clone()
  const [a, b, c] = layout.spots.petal
  tied.position.set(a, b + 0.012, c)
  tied.rotation.y = -0.94
  scene.add(soda, loose, tied)
  const update = (s, settings) => {
    soda.visible = !s.flags.bottle
    loose.visible = !s.flags.flower
    tied.visible = !!s.flags.petal
    const t = s.time - (s.petalAt ?? -10)
    const swing = settings.motion ? Math.exp(-2.46 * t) * Math.sin(t * 9.32) : 0
    tied.rotation.z = 0.19 + 0.66 * swing
    tied.rotation.x = 0.12 + 0.24 * swing
    tied.scale.setScalar(0.994 + 0.05 * swing)
  }
  update.dispose = () => {
    soda.removeFromParent()
    loose.removeFromParent()
    tied.removeFromParent()
    soda.geometry.dispose()
    soda.material.dispose()
    for (const m of loose.children) m.geometry.dispose()
    loose.children[0].material.dispose()
    print.dispose()
  }
  return update
}
