import * as T from 'three'
import { cinemaPrints } from './cinema-print.js'
import { createNewsreel } from './cinema-film.js'

const vertexShader = `
  varying vec2 st;
  varying vec3 world;
  void main(){
    st=uv;
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

// Silver grains are fixed to individual frames. Stains, old fold lines and
// stitching belong to the stretched cloth and do not jump with the gate.
const fabric = `
  uniform sampler2D film,grime,finishes;
  uniform float reelTime,gate,flutter,fright,exposure,flash,lightOn;
  uniform vec3 eye,torchDir;
  varying vec2 st;
  varying vec3 world;

  float hash(float n){return fract(sin(n*38.41)*3694.19);}
  void main(){
    vec2 q=st*2.-1.;
    vec2 edge=1.-abs(q);
    float band=min(edge.x,edge.y);
    float vig=clamp(1.-.146*dot(q,q)-.127*dot(q*q,q*q),.42,1.);
    vec2 canvas=st*vec2(2.,1.);
    vec3 warp=texture2D(grime,canvas*.017).rgb-.5;
    vec2 stain=vec2(.07,.19)+vec2(st.x*.81+.059*st.y,st.y*.742-.129*st.x)+warp.rg*.027;
    vec3 plaster=texture2D(finishes,.514+.466*stain).rgb;
    float crease=smoothstep(.487,.499,abs(fract(st.x*6.+.0035*warp.x)-.5));
    float streak=texture2D(grime,vec2(st.x*.176,st.y*.012)).r;
    float damp=1.-smoothstep(.00,.39,edge.y+.16*warp.x+.15*streak-.09);
    float weave=.97-.081*crease+.055*warp.z-.43*damp*streak;
    vec3 delta=world-eye;
    float torch=lightOn*(1.-smoothstep(.1,.47,length(normalize(delta)-torchDir)))/(.83+.17*dot(delta,delta));
    vec3 col;
    if(gate<1.5){
      float spot=exp(-dot(q*vec2(1.3,.94),q*vec2(1.3,.94)));
      vec3 raw=(.755+plaster*.49)*vec3(.74,.81,.79);
      col=raw*(.31+.34*spot+.13*flash)*(gate<.5?.54:1.);
      col+=vec3(.19,.053,.024)*pow(abs(q.x),4.);
      // The water has penetrated the lining from below.
      col*=1.-.47*smoothstep(.86,1.07,-q.y+.16*warp.y+.19*streak);
    }else{
      float frame=floor(reelTime*12.)*flutter;
      vec2 jump=(vec2(hash(frame+1.),hash(frame))-.5)*vec2(.003,.007)*flutter;
      vec2 uv=st+jump;
      float stock=texture2D(grime,canvas*1.12+fract(frame*.4142)).r-.5;
      vec3 image=texture2D(film,uv).rgb;
      float luma=dot(image,vec3(.29,.59,.12));
      float yellow=smoothstep(.052,.38,image.r-image.b);
      image=mix(vec3(luma),image,.42+yellow*.49);
      image=pow(max(image,vec3(0.)),vec3(.925));
      col=image*vec3(.85,.921,.94)+vec3(.061,.068,.062);
      float scratch=texture2D(grime,vec2(uv.x*.87,uv.y*.0015+floor(frame/9.)*.126)).x;
      float line=smoothstep(.962,.994,scratch)+1.-smoothstep(.008,.016,scratch);
      float nick=smoothstep(.488,.5,abs(fract(uv.y+hash(frame)+warp.x*.004)-.5));
      col+=.097*stock+.141*line+.033*nick;
      col*=1.-.027*hash(frame+2.)*flutter;
      col*=.55+.45*smoothstep(.004,.018,band);
      if(gate>2.5&&reelTime>16.41&&flutter*fright>.5){
        // Oxidized emulsion curls away from a hot spot at the edge.
        float burn=smoothstep(16.41,18.,reelTime);
        vec2 p=uv*vec2(1.868,1.);
        vec3 blisters=texture2D(grime,p*.079).rgb-.5;
        vec2 warped=p+.121*warp.xy+.043*blisters.rg;
        float radius=length(warped-vec2(.061,.963));
        radius=min(radius,length(warped-vec2(.46,.577))+.37);
        radius=min(radius,length(warped-vec2(.242,.15))+.68);
        radius=min(radius,length(warped-vec2(1.823,.026))+.44);
        radius=min(radius,length(warped-vec2(1.477,.514))+.73);
        float front=radius-1.01*burn+.017*blisters.b+.013*stock;
        col=mix(col,vec3(.121,.072,.042),1.-smoothstep(.009,.046,front));
        col+=vec3(.492,.196,.014)*(1.-smoothstep(.0,.055,abs(front+.013)));
        col=mix(col,vec3(.846,.713,.511)+.048*stock,1.-smoothstep(-.05,-.019,front));
      }
    }
    col*=vig*weave;
    col+=vec3(.47,.412,.302)*torch;
    col*=.62+.38*smoothstep(.0,.02,band);
    gl_FragColor=vec4(col*exposure,1.);
  }`

// Clip a view ray analytically against the four sides of the rectangular
// projection cone. Its exit is the rasterized back face. Sampling between
// the entry and exit also works when the eye is inside the beam on stage.
const haze = `
  uniform sampler2D film,grime;
  uniform float gate,drift,exposure;
  varying vec3 world;
  vec3 cone(vec3 p){
    float z=(9.101-p.z)/18.056;
    return vec3(p.x/4.3,(p.y-4.551+1.101*z)/2.3,z);
  }
  float enter(float a,float b){
    return a>=0.?0.:min(1.,-a/max(.00001,b-a));
  }
  void main(){
    vec3 a=cone(cameraPosition),b=cone(world);
    float t=enter(1.-a.z,1.-b.z);
    t=max(t,enter(a.z-a.x,b.z-b.x));
    t=max(t,enter(a.z+a.x,b.z+b.x));
    t=max(t,enter(a.z-a.y,b.z-b.y));
    t=max(t,enter(a.z+a.y,b.z+b.y));
    float path=(1.-t)*length(world-cameraPosition);
    vec3 start=mix(a,b,t);
    float light=0.;
    for(int j=0;j<4;j++){
      vec3 p=mix(start,b,(.5+float(j))*.25);
      vec2 uv=p.xy/max(p.z,.001);
      float strength=1.-smoothstep(.82,1.,max(abs(uv.x),abs(uv.y)));
      vec3 sampleLight=texture2D(film,uv*.5+.5).rgb;
      float luminance=gate>1.5?.23+.71*dot(sampleLight,vec3(.33)):.34;
      float fog=texture2D(grime,(uv+p.xz)*.016+drift*.00047).r;
      light+=(.74+.38*fog)*luminance*strength/(.119+.774*p.z);
    }
    // Looking across the projector shaft leaves more contrast than
    // looking through the haze at the bright screen.
    float intensity=(1.-exp(-.012*path*light))*(.37+.61*(1.-smoothstep(.73,1.,b.z)));
    vec3 color=mix(vec3(.48,.66,.82),vec3(.81,.9,1.),min(1.,light*.22));
    gl_FragColor=vec4(color*exposure,intensity);
  }`

function volume(uniforms) {
  const g = new T.BufferGeometry()
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 4.551, 9.101, -4.3, 5.75, -8.955, -4.3, 1.15, -8.955, 4.3, 1.15, -8.955, 4.3, 5.75, -8.955],
      3,
    ),
  )
  g.setIndex([1, 4, 3, 1, 3, 2, 4, 1, 0, 3, 4, 0, 2, 3, 0, 1, 2, 0])
  return new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: haze,
      side: T.BackSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
}

// A single points pass for lamp halos, small reflected pools below the
// seats and drifting particles suspended within the projector frustum.
function motes(uniforms) {
  const pos = [],
    seed = [],
    tint = []
  function glow(x, y, z, size, strength, color, kind = 0) {
    pos.push(x, y, z)
    seed.push(size, strength, kind)
    tint.push(color >> 16, (color >> 8) & 255, color & 255)
  }
  glow(0, 4.551, 8.954, 3.65, 0.78, 0xb8dfff, 1)
  glow(0, 4.551, 8.976, 0.66, 1.3, 0xf3fbff, 1)
  glow(0, 4.551, 8.962, 1.85, 0.73, 0xacc5ee, 1)
  for (const [x, z] of [
    [0, 9.19],
    [-4.75, 9.19],
    [6.475, -5.61],
  ])
    glow(x, 2.8, z, 1.791, 0.183, 0x42dfbb)
  for (const [x, z] of [
    [-5.81, 4.1],
    [5.945, -2.1],
  ])
    glow(x, 2.318, z, 1.71, 0.211, 0xffca81)
  for (const s of [-1, 1]) {
    for (const z of [-3.65, 0, 3.65]) {
      if (z || s > 0) glow(6.387 * s, 2.34, z, 1.47, 0.45, 0xfea052)
      const lit = z !== 0 && s < 0 === z > 0
      if (lit) glow(3.237 * s, 4.107, z, 2.34, 0.47, 0xffd09e)
    }
    for (let j = 0; j < 7; j++) {
      const z = -2.04 + 1.28 * j
      if (j !== 3 || s > 0) glow(0.978 * s, 0.127, z, 0.75, 0.246, 0xff8a34)
    }
  }
  for (let j = -4; j <= 4; j++) if (j !== -1 && j !== 2) glow(1.404 * j, 0.27, -7.528, 1.25, 0.313, 0xff872f)
  const lights = seed.length / 3
  const random = (i) => Math.abs(Math.sin(i * 168.977) * 14366.78) % 1
  const particles = 935
  for (let j = 0; j < particles; j++) {
    const z = 0.029 + 0.96 * random(j + 61)
    glow(
      z * (random(j + 2481) - 0.5) * 8.6,
      4.551 + z * (4.6 * (random(j + 1241) - 0.5) - 1.101),
      9.101 - z * 18.056,
      0.008 + random(j + 3777) * 0.029,
      0.126 + 0.42 * random(j + 789),
      0xe8f6ff,
      2,
    )
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('seed', new T.Float32BufferAttribute(seed, 3))
  geometry.setAttribute('tint', new T.Uint8BufferAttribute(tint, 3, true))
  const material = new T.ShaderMaterial({
    uniforms,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 seed,tint;
      uniform float viewport,gate,drift,exposure;
      varying vec3 col;
      varying float strength,dust;
      void main(){
        dust=step(1.5,seed.z);
        vec3 p=position;
        strength=seed.y;
        if(dust>.5){
          float t=drift*.4;
          p+=.082*vec3(sin(t+p.x+p.z),cos(t*.7+p.z),sin(t*.41+p.y));
          strength*=.71+.29*sin(p.y*4.+t+p.z);
        }
        if(seed.z>.5)strength*=gate<.5?0.:gate<1.5?.37:1.;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp(seed.x*viewport/max(gl_Position.w,.1),1.,dust>.5?6.:378.);
        col=tint*exposure;
      }`,
    fragmentShader: `
      varying vec3 col;
      varying float strength,dust;
      void main(){
        float d=length(2.*gl_PointCoord-1.);
        float glow=pow(max(0.,1.-d),3.);
        gl_FragColor=vec4(col,strength*mix(glow,1.-smoothstep(.13,1.,d),dust));
      }`,
  })
  const points = new T.Points(geometry, material)
  function quality(lo) {
    geometry.setDrawRange(0, lights + (lo ? 155 : particles))
  }
  return { points, quality }
}

export function createScreening(scene, u) {
  const reel = createNewsreel(navigator.maxTouchPoints > 0)
  const film = new T.CanvasTexture(reel.output)
  film.generateMipmaps = false
  film.minFilter = T.LinearFilter
  const shared = {
    ...u,
    film: { value: film },
    gate: { value: 0 },
    reelTime: { value: 0 },
    drift: { value: 0 },
    flutter: { value: 1 },
    fright: { value: 1 },
  }
  const screen = new T.Mesh(
    new T.PlaneGeometry(8.6, 4.6),
    new T.ShaderMaterial({ uniforms: shared, vertexShader, fragmentShader: fabric }),
  )
  screen.position.set(0, 3.45, -8.98)
  const prints = cinemaPrints(u)
  const beam = volume(shared)
  const { points, quality } = motes(shared)
  scene.add(screen, prints, beam, points)
  function update(s, p, settings = {}, lo) {
    const f = s.flags
    const motion = settings.motion !== false
    const frights = settings.frights !== false
    const stage = f.projected ? 3 : f.loaded ? 2 : f.power ? 1 : 0
    const t = Math.max(0, s.time - (s.projectAt ?? 0)) % 18
    shared.gate.value = stage
    shared.reelTime.value = f.projected ? t : 0
    shared.drift.value = motion ? s.time : 0
    shared.fright.value = Number(frights)
    shared.flutter.value = Number(motion && settings.flashes !== false)
    const paper = f.mic && !f.returned && (!motion || s.time - (s.micAt ?? -3) >= 0.91)
    prints.material.uniforms.fishVisible.value = paper ? 1 : 0
    beam.visible = stage > 0
    quality(lo)
    if (stage > 1 && reel.advance(f.projected ? t : -1, motion, frights, lo)) film.needsUpdate = true
  }
  update.dispose = () => {
    for (const part of [screen, prints, beam, points]) {
      part.removeFromParent()
      part.material.dispose()
      part.geometry.dispose()
    }
    prints.material.uniforms.leaflets.value.dispose()
    film.dispose()
  }
  return update
}
