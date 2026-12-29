import * as T from 'three'
import { part, batch } from './batch.js'

const tau = 2 * Math.PI
const { sin, cos } = Math
const smooth = T.MathUtils.smoothstep

// Cut the robe and veil as rings of pleated cloth. Creases run down the
// whole panel, including the loose, uneven hem over the open light well.
function cloth(rings, veil) {
  const n = 36
  const cloth = new T.PlaneGeometry(1, 1, n, rings.length - 1)
  const points = cloth.attributes.position
  for (const [j, [y, w, d, tail = 0]] of rings.entries()) {
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * tau
      const u = j / (rings.length - 1)
      const fold = 0.095 * sin(9 * a + u) + 0.06 * cos(5 * a - u * 3)
      const edge = u * u * (0.052 * sin(6 * a) + 0.044 * cos(11 * a))
      const extra = veil ? 0.26 * u * Math.max(0, -cos(a)) : 0
      points.setXYZ(
        i + j * (n + 1),
        w * sin(a) * (1 + fold),
        y + edge - extra,
        d * cos(a) * (1 + fold) - tail * (0.57 - 0.43 * cos(a)),
      )
    }
  }
  cloth.computeVertexNormals()
  return cloth
}

function figures() {
  const parts = []
  const matrix = new T.Matrix4()
  const ball = new T.SphereGeometry(1, 12, 10)
  const rod = new T.CylinderGeometry(1, 1, 1, 8)
  const up = new T.Vector3(0, 1, 0)
  const sleeve = cloth([
    [0, 0.074, 0.068],
    [-0.14, 0.085, 0.1],
    [-0.28, 0.12, 0.1],
    [-0.52, 0.13, 0.12],
  ])
  const robe = cloth([
    [-0.14, 0.064, 0.064],
    [-0.205, 0.229, 0.11],
    [-0.285, 0.24, 0.12],
    [-0.51, 0.196, 0.12],
    [-0.67, 0.17, 0.115],
    [-0.89, 0.205, 0.164, 0.065],
    [-1.15, 0.232, 0.197, 0.18],
    [-1.38, 0.28, 0.211, 0.36],
    [-1.64, 0.29, 0.23, 0.58],
    [-1.79, 0.32, 0.24, 0.77],
  ])
  const veil = cloth(
    [
      [0.168, 0.065, 0.065],
      [0.126, 0.138, 0.12],
      [0.005, 0.151, 0.152],
      [-0.144, 0.18, 0.16, 0.02],
      [-0.25, 0.246, 0.168, 0.036],
      [-0.38, 0.266, 0.19, 0.11],
    ],
    true,
  )
  // Soft-sided paper lantern, two dark brass caps, a wooden grip and a silk tassel.
  const paper = new T.LatheGeometry(
    [
      [0.075, -0.18],
      [0.115, -0.158],
      [0.154, -0.089],
      [0.16, 0],
      [0.154, 0.089],
      [0.115, 0.158],
      [0.075, 0.18],
    ].map(([x, y]) => new T.Vector2(x, y)),
    32,
  )
  const cap = new T.CylinderGeometry(0.077, 0.087, 0.035, 16)
  for (let i = 0; i < 5; i++) {
    const bride = i === 2
    const gown = bride ? 0x9d1512 : [0x657677, 0x434f57, 0, 0x586b70, 0x475153][i]
    function add(shape, color, material, pos = [0, 0, 0], scale = [1, 1, 1], rotation = new T.Quaternion()) {
      matrix.compose(new T.Vector3(...pos), rotation, new T.Vector3(...scale))
      parts.push(part(shape, matrix, color, material, i))
    }
    function bar(a, b, r, c, m = 0) {
      const axis = new T.Vector3(...b).sub(new T.Vector3(...a))
      const middle = new T.Vector3(...a).addScaledVector(axis, 0.5)
      const len = axis.length()
      add(rod, c, m, middle.toArray(), [r, len, r], new T.Quaternion().setFromUnitVectors(up, axis.normalize()))
    }
    add(robe, gown, 0)
    add(sleeve, gown, 0, [-0.209, -0.243, 0.009], [0.82, 1.39, 0.89])
    add(
      ball,
      gown,
      0,
      [0.214, -0.312, 0.093],
      [0.102, 0.125, 0.184],
      new T.Quaternion().setFromAxisAngle(up, 0.31),
    )
    add(sleeve, gown, 0, [0.255, -0.258, 0.22])
    bar([0.19, -0.277, 0.056], [0.306, -0.21, 0.352], 0.071, gown)
    bar([0.31, -0.218, 0.277], [0.319, -0.189, 0.423], 0.034, 0xb8a591)
    add(ball, 0xbcaa95, 0, [0.319, -0.177, 0.431], [0.048, 0.046, 0.051])
    bar([0.319, -0.174, 0.35], [0.319, -0.174, 0.638], 0.011, 0x4f3221)
    bar([0.319, -0.181, 0.578], [0.319, -0.345, 0.578], 0.006, 0x452318, 3)
    for (const s of [-1, 1]) add(cap, 0x916438, 3, [0.319, -0.52 + s * 0.178, 0.578])
    add(paper, 0xe1340d, 4, [0.319, -0.52, 0.578])
    bar([0.319, -0.713, 0.578], [0.319, -0.888, 0.578], 0.015, 0xa82812, 3)
    add(ball, 0xe9ae5c, 3, [0.319, -0.728, 0.578], [0.022, 0.022, 0.022])
    if (bride) {
      add(veil, 0xce1c0e, 2)
      for (let j = -2; j <= 2; j++) {
        add(ball, 0xa5170c, 1, [0.111, 0.125, 0.038 * j], [0.035, 0.036, 0.028])
        bar([0.113, 0.111, 0.038 * j], [0.155, -0.032 - 0.032 * cos(j * 2), 0.047 * j], 0.004, 0xeaa63b, 1)
      }
    } else {
      // Dark hair, a blank paper face and a red flower from the ward.
      add(ball, 0x14141b, 1, [0, 0.018, -0.017], [0.128, 0.159, 0.141])
      add(ball, 0xbbac93, 1, [0, -0.022, 0.061], [0.097, 0.123, 0.091])
      for (const side of [-1, 1]) {
        add(ball, 0x120f16, 1, [side * 0.04, -0.015, 0.141], [0.023, 0.012, 0.009])
        add(ball, 0x11121a, 1, [side * 0.095, -0.095, -0.011], [0.046, 0.22, 0.113])
      }
      for (let strand = -2; strand <= 2; strand++) {
        const x = 0.035 * strand
        const z = 0.144 - 0.004 * strand * strand
        bar([x, 0.083, z - 0.033], [x + 0.014, 0.043 - 0.019 * sin(i + strand), z], 0.012, 0x0d0f13, 1)
      }
      add(ball, 0x45342c, 1, [0, -0.085, 0.138], [0.022, 0.005, 0.006])
      add(ball, 0xc01d12, 1, [0.115, 0.051, 0.066], [0.035, 0.043, 0.05])
    }
    // Funeral streamers trail through the wind behind each figure.
    for (let k = 0; k < 2; k++) {
      const ribbon = new T.PlaneGeometry(1, 1, 1, 15)
      const a = ribbon.attributes.position
      for (let j = 0; j < a.count; j++) {
        const t = Math.floor(j / 2) / 15
        const y = -0.302 - 0.45 * k - t * (0.38 + k * 0.21) + cos(t * 12 + i) * 0.055
        a.setXYZ(
          j,
          0.14 - 0.3 * k + t * 0.18 * sin(i + 8 * t),
          y + 0.046 * (j % 2),
          0.01 - t * (1.02 + 0.06 * i),
        )
      }
      ribbon.computeVertexNormals()
      add(ribbon, bride ? 0xaa130e : 0xc5b49b, 5)
    }
  }
  return batch(parts)
}

function build({ exposure, grime }) {
  const root = new T.Group()
  const waypoints = Array.from({ length: 5 }, () => new T.Vector4())
  const lamps = waypoints.map(() => new T.Vector3())
  const uniforms = {
    walk: { value: waypoints },
    light: { value: lamps },
    age: { value: 0 },
    motion: { value: 0 },
    exposure,
    grime,
  }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `attribute vec2 info;
    attribute vec3 tint;
    uniform vec4 walk[5];
    uniform vec3 light[5];
    uniform float age, motion;
    varying vec3 hue, N, lamp, loc;
    varying vec2 tex, id;
    varying float opacity;
    void main(){
      vec3 q=position;
      N=normal;
      float phase=age*2.36+info.y*2.47;
      vec4 anchor=walk[int(info.y)];
      vec3 centre=light[int(info.y)];
      if(info.x==1.||info.x==2.){
        float turn=.29+motion*1.15*smoothstep(2.1,2.94,age-.23*info.y);
        mat2 rot=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));
        q.xz=rot*q.xz;
        N.xz=rot*N.xz;
      }else if(info.x==0.||info.x==5.){
        float drag=max(0.,-q.y-.78)+max(0.,-q.z-.11);
        q.x+=.057*sin(phase+q.z*4.-q.y)*drag*motion;
        q.y+=.071*sin(phase*1.2+q.z*5.)*drag*motion;
      }else{
        q+=(centre-anchor.xyz-vec3(.319,-.52,.578))*clamp((-q.y-.173)*5.9,0.,1.);
      }
      hue=tint;
      id=info;
      loc=q;
      tex=uv;
      opacity=anchor.w;
      lamp=centre-anchor.xyz-q;
      gl_Position=projectionMatrix*viewMatrix*vec4(q+anchor.xyz,1.);
    }`,
    fragmentShader: `varying vec3 hue, N, lamp, loc;
    varying vec2 tex, id;
    varying float opacity;
    uniform float exposure;
    uniform sampler2D grime;
    void main(){
      // The outline unravels in strips. Cutouts still occlude the lanterns
      // and accept rain passing in front of or behind the procession.
      float fray=.5+.5*sin(loc.z*46.+sin(loc.y*55.+loc.x*41.)*2.1+loc.x*92.);
      float edge=.035-.21*loc.y+.15*fray+.23*abs(loc.z);
      if(opacity<max(.018,edge)) discard;
      vec3 n=normalize(gl_FrontFacing?N:-N);
      float fall=1./(1.+dot(lamp,lamp)*6.);
      float side=max(0.,dot(n,normalize(lamp)));
      float rim=max(0.,dot(n,vec3(-.66,.71,.24)));
      vec3 color=hue*(vec3(.093,.13,.17)+vec3(.32,.41,.53)*rim);
      color+=hue*vec3(1.,.26,.092)*(.36+side*2.55)*fall;
      color+=vec3(.012,.018,.032);
      float layer=floor(id.x+.5);
      vec3 grain=texture2D(grime,tex*vec2(1.,.42)).rgb-.5;
      color*=1.+.36*grain.g;
      if(layer==4.){
        float ribs=.53+.47*smoothstep(.0,.47,abs(sin(tex.x*50.2655)));
        ribs*=.92+.08*sin(tex.y*56.)+.17*grain.r;
        float core=1.-smoothstep(.0,.18,abs(lamp.y));
        float band=1.-smoothstep(.0,.007,abs(abs(lamp.y)-.137));
        color=ribs*(hue*(.32+core)+vec3(.31,.14,.026)*core*core);
        color+=vec3(.54,.34,.097)*band;
      }else if(layer==2.){
        float border=1.-smoothstep(.01,.023,abs(tex.y-.138));
        float thread=step(.82,cos(113.1*tex.x+1.1*sin(tex.y*37.)));
        color+=vec3(.74,.32,.087)*(.44*border+.19*thread);
        color+=hue*.16;
      }else if(layer==0.){
        float stains=smoothstep(.39,.99,-loc.y+.18*grain.g);
        color*=1.-.41*stains;
        color+=vec3(.33,.45,.49)*.042*sin(tex.x*169.+tex.y*4.);
      }else if(layer==1.){
        float streak=1.-smoothstep(.003,.011,abs(abs(loc.x)-.041));
        color*=1.-.49*streak*smoothstep(.017,.04,-loc.y);
        color*=1.-.4*smoothstep(-.02,.045,loc.y);
      }
      gl_FragColor=vec4(color*exposure,1.);
    }`,
  })
  const people = new T.Mesh(figures(), material)
  people.frustumCulled = false
  root.add(people)
  const halos = new T.InstancedMesh(
    new T.PlaneGeometry(1.59, 1.59),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform vec4 walk[5];
    uniform vec3 light[5];
    varying vec2 offset;
    varying float glow;
    void main(){
      vec3 point=light[gl_InstanceID];
      vec4 pos=viewMatrix*vec4(point,1.);
      pos.xyz+=vec3(position.xy,.185);
      gl_Position=projectionMatrix*pos;
      offset=2.*uv-1.;
      glow=smoothstep(.27,.69,walk[gl_InstanceID].w);
    }`,
      fragmentShader: `varying vec2 offset;
    varying float glow;
    void main(){
      float weight=max(0.,1.-length(offset));
      gl_FragColor=vec4(1.,.132,.028,weight*weight*weight*glow*.77);
    }`,
    }),
    5,
  )
  halos.frustumCulled = false
  root.add(halos)
  return { root, waypoints, lamps, uniforms }
}

export function procession(hall, u) {
  let group
  return function draw(s, motion) {
    // Keep the full pass visible if a second investigator triggers a
    // different room's haunting mid-shot. Use simulation time so it pauses.
    const start = s?.flags.eprocession && s.events.find((e) => e.type === 'echo' && e.key === 'procession')?.at
    const age = typeof start === 'number' ? s.time - start : 10
    if (age < 0 || age > 6.55) {
      if (group?.root.parent) group.root.removeFromParent()
      u.courtyard.value.w = 0
      return
    }
    group ??= build(u)
    const { root, lamps, waypoints, uniforms } = group
    if (!root.parent) hall.add(root)
    const amount = motion ? 1 : 0
    uniforms.age.value = age
    uniforms.motion.value = amount
    for (let i = 0; i < 5; i++) {
      const phase = age * 2.36 + i * 2.47
      const x = -4.87 + 0.29 * cos(i * 1.77) + amount * 0.055 * sin(phase)
      const y = 2.05 + (i === 2 ? 0.225 : 0.13 * sin(i * 9.3)) + amount * 0.071 * sin(phase * 0.8)
      const z = -6.49 - (i - 2) * 1.26 + amount * (age - 3.22) * 1.035
      const fade =
        smooth(age, 0.09 + i * 0.29, 0.91 + i * 0.29) * (1 - smooth(age, 4.54 + i * 0.23, 5.61 + i * 0.23))
      waypoints[i].set(x, y, z, fade)
      lamps[i].set(x + 0.319, y - 0.52 + amount * 0.018 * sin(phase), z + 0.578 + amount * 0.083 * cos(phase))
    }
    u.courtyard.value.set(
      lamps[2].x,
      lamps[2].y,
      lamps[2].z,
      smooth(age, 0, 1.7) * (1 - smooth(age, 4.78, 6.54)),
    )
  }
}
