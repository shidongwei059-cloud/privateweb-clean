import * as T from 'three'
import { breech, muzzle } from './flare-model.js'

const { sin, cos, exp } = Math
const { smoothstep } = T.MathUtils

// Only the small, near-field effects live here. The room's combat
// particles continue the flare's path and handle its impact on scenery.
export function flareSmoke(scene, arm, rest, released) {
  const u = arm.material.uniforms
  const haze = 0,
    glow = 1,
    flame = 2,
    spark = 3
  const geo = new T.BufferGeometry()
  const count = 6 + 4 + 11 // Muzzle smoke, core and sparks. Breech vapor follows later.
  const points = new T.BufferAttribute(new Float32Array(count * 12), 3).setUsage(T.DynamicDrawUsage)
  const info = new T.BufferAttribute(new Float32Array(count * 16), 4).setUsage(T.DynamicDrawUsage)
  const uv = [],
    index = []
  for (let i = 0; i < count * 4; i += 4) {
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
    uv.push(-1, -1, 1, -1, 1, 1, -1, 1)
  }
  geo.setAttribute('position', points)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('info', info)
  geo.setIndex(index)
  const material = new T.ShaderMaterial({
    uniforms: { grain: u.grain, opacity: u.opacity },
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    vertexShader: `
      attribute vec4 info;
      varying vec4 mist;
      varying vec2 st;
      void main(){
        mist=info;
        st=uv;
        gl_Position=projectionMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D grain;
      uniform float opacity;
      varying vec4 mist;
      varying vec2 st;
      void main(){
        float alpha=mist.y*opacity;
        float r=dot(st,st);
        vec3 heat=vec3(1.,.307,.042);
        if(mist.x<.5||abs(mist.x-2.)<.5){
          vec2 p=st*.011+mist.z;
          vec2 a=texture2D(grain,p).rg;
          vec2 b=texture2D(grain,p*2.56+mist.w*.016).gr;
          float c=texture2D(grain,p*5.56+.007*a).r;
          float cloud=.41*a.r+.28*b.g+.18*c+.13*a.g;
          float edge=1.-smoothstep(.04,.87,r+.43*(cloud-.5));
          if(mist.x<.5){
            float smoke=alpha*edge*smoothstep(.21,.67,cloud);
            vec3 tint=mix(vec3(.46,.48,.51),vec3(.97,.51,.27),mist.w);
            gl_FragColor=vec4(tint*smoke,smoke);
          }else{
            float fire=alpha*edge*smoothstep(.11,.59,cloud);
            vec3 center=vec3(1.,.91,.66);
            gl_FragColor=vec4(mix(heat,center,edge*cloud)*fire,0.);
          }
        }else{
          float flare=mist.x<1.5?max(0.,exp(-5.7*r)-.0034):1.-smoothstep(.01,.87,r);
          vec3 color=mist.x<1.5?heat:vec3(1.,.62,.19);
          gl_FragColor=vec4(color*flare*alpha,0.);
        }
      }`,
  })
  const mesh = new T.Mesh(geo, material)
  mesh.renderOrder = 1
  mesh.frustumCulled = false
  scene.add(mesh)
  let offset
  function quad(kind, v, w, h, angle, opacity, seed = 0, temperature = 0) {
    const a = cos(angle),
      b = sin(angle)
    for (let j = 0; j < 4; j++) {
      const x = j === 1 || j === 2 ? w : -w,
        y = j >= 2 ? h : -h
      points.setXYZ(offset, v.x + a * x - b * y, v.y + b * x + a * y, v.z)
      info.setXYZW(offset, kind, opacity, seed, temperature)
      offset++
    }
  }
  const gas = new T.Vector3(),
    port = new T.Vector3(),
    high = new T.Vector3(),
    v = new T.Vector3()
  return function draw(attack, flight, progress, quiet, reduced, lo, seed) {
    mesh.visible = false
    if (reduced || attack === Infinity) return
    offset = 0
    if (attack < 0.46 && progress < 0.3) {
      const t = attack
      gas.copy(muzzle).applyMatrix4(u.barrel.value).applyQuaternion(arm.quaternion).add(arm.position)
      port.copy(muzzle).applyQuaternion(rest.quaternion).add(rest.position)
      high.copy(muzzle).applyQuaternion(released.quaternion).add(released.position)
      // Project the bore direction, including perspective at the edge
      // of the screen. The flash follows it while sparks fly free.
      v.set(0, 0, -1).applyQuaternion(arm.quaternion)
      const angle = Math.atan2(gas.y * v.z - v.y * gas.z, gas.x * v.z - v.x * gas.z)
      gas.z += 1.9
      // A few rolling puffs at the muzzle. Earlier smoke rises away
      // from the sight as the wrist settles after recoil.
      for (let i = 0; i < 6; i += lo ? 2 : 1) {
        const life = t - 0.014 * i
        if (life <= 0) break
        const age = life / (0.36 + 0.04 * sin(i * 1.68))
        if (age >= 1) continue
        const radius = 1.84 + age * 3.26
        const power =
          0.28 *
          smoothstep(life, 0, 0.034) *
          (1 - smoothstep(age, 0.15, 1)) *
          (1 - smoothstep(progress, 0.135, 0.3))
        v.lerpVectors(port, high, smoothstep(i, 0, 4.55))
        v.x += 0.36 * i + age * (2.8 + 2.61 * sin(i * 7.95 + seed))
        v.y += 0.19 * i + age * (5.61 + 0.97 * cos(i * 17.2))
        v.z -= i * 0.54
        quad(haze, v, radius, radius * 1.13, i * 1.2 + age, power, 0.076 * i + seed, quiet ? 0 : exp(-t * 17))
      }
      if (!quiet && t < 0.185) {
        const power = 1 - smoothstep(t, 0.036, 0.163)
        v.copy(gas)
        v.x += 1.62 * cos(angle)
        v.y += 1.62 * sin(angle)
        const r = 12.63 + 6.7 * smoothstep(t, 0, 0.135)
        quad(glow, v, r, r, 0, 0.93 * power)
        for (let i = 0; i < 3; i++) {
          v.x += 1.16 * cos(angle)
          v.y += 1.16 * sin(angle) + 0.54 * sin(i * 3.94)
          quad(
            flame,
            v,
            4.4 + t * 12,
            2.53 + t * 11,
            angle + 0.42 * sin(i * 2.76),
            power * 1.2,
            seed + i * 0.41,
            t * 3,
          )
        }
        for (let i = 0; i < 11; i += lo ? 2 : 1) {
          const a = 0.36 + 1.23 * sin(i * 8.64 + seed)
          const d = (0.62 + sin(i * 7.621) * 0.22) * (4.1 + t * 146)
          v.copy(port)
          v.x += cos(a) * d
          v.y += sin(a) * d - 66 * t * t
          quad(spark, v, 0.56 + 0.58 * cos(i * 1.78) ** 2, 0.107, a, 1.43 * (1 - smoothstep(t, 0.023, 0.185)))
        }
      }
    }
    if (flight > 0 && flight < 0.29 && progress < 0.59) {
      // Vapor escapes from the open breech even on the last round.
      port.copy(breech).applyMatrix4(u.barrel.value).applyMatrix4(released.matrix)
      for (let i = 0; i < 4; i += lo ? 2 : 1) {
        const t = flight - i * 0.023
        if (t <= 0) break
        const age = t / 0.23
        const radius = 1.03 + age * 2.51
        const alpha =
          0.33 *
          smoothstep(age, 0, 0.16) *
          (1 - smoothstep(age, 0.17, 1)) *
          (1 - smoothstep(progress, 0.45, 0.59))
        v.copy(port)
        v.y += age * 7.38
        v.x -= age * (1.26 + 1.65 * sin(i * 7.89))
        v.z += 0.41
        quad(haze, v, radius, radius * 1.29, age + i, alpha, 0.24 * i + seed)
      }
    }
    if (!offset) return
    geo.setDrawRange(0, offset * 1.5)
    points.needsUpdate = info.needsUpdate = true
    mesh.visible = true
  }
}
