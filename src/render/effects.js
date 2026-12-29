import * as T from 'three'
import { clamp, clear, free } from '../game/world.js'

const { sin, cos, exp, PI, min, max } = Math
const { smoothstep } = T.MathUtils
const vec = (x, y, z) => new T.Vector3(x, y, z)
const up = vec(0, 1, 0)
const fire = [1, 0.145, 0.026],
  amber = [1, 0.58, 0.21],
  ice = [0.61, 0.84, 0.91]
const silk = [1, 0.085, 0.03],
  ash = [0.55, 0.58, 0.6]
const core = [1, 0.87, 0.54],
  soot = [0.52, 0.14, 0.11],
  smoke = [0.94, 0.43, 0.265]
const streak = 0,
  glow = 1,
  vapor = 2,
  ripple = 3,
  spill = 4

// The same world-space geometry is used by the main view and its reflection.
// Premultiplied blending lets translucent smoke and emissive filaments share
// one instanced draw. The streaks are expanded perpendicular to their projected
// direction, so a spark can still be seen coming straight at the camera.
function particles() {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const capacity = 512,
    stride = 13
  const data = new T.InstancedInterleavedBuffer(new Float32Array(capacity * stride), stride)
  data.setUsage(T.DynamicDrawUsage)
  const attr = (name, size, offset) =>
    g.setAttribute(name, new T.InterleavedBufferAttribute(data, size, offset))
  attr('origin', 3, 0)
  attr('axis', 3, 3)
  attr('shape', 3, 6)
  attr('tint', 4, 9)
  const uniforms = { grime: { value: null }, viewport: { value: 720 }, gain: { value: 1 } }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
    attribute vec3 origin,axis,shape;
    attribute vec4 tint;
    uniform float viewport,gain;
    varying vec4 ink;
    varying vec2 uvFX;
    varying vec2 mode;
    void main(){
      vec2 q=position.xy;
      uvFX=q;
      mode=shape.xz;
      vec3 p=(viewMatrix*vec4(origin,1.)).xyz;
      float r=min(shape.y,max(.018,-p.z*.56));
      ink=vec4(tint.rgb*gain,tint.a*smoothstep(.065,.2,-p.z));
      if(shape.x<.5){
        vec3 b=(viewMatrix*vec4(axis,1.)).xyz;
        vec2 d=p.xy*(-b.z)-b.xy*(-p.z);
        vec2 dir=length(d)<.000001?vec2(0.,1.):normalize(d);
        float f=.5+.5*q.y;
        p=mix(b,p,f);
        r=max(r,-1.35*p.z/viewport);
        p.xy+=r*(dir*q.y+vec2(dir.y,-dir.x)*q.x*(.43+.57*f));
      }else if(shape.x<2.5){
        p.xy+=q*r;
      }else{
        vec3 x=normalize(cross(axis,abs(axis.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.)));
        p=(viewMatrix*vec4(origin+r*(x*q.x+cross(axis,x)*q.y),1.)).xyz;
      }
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
    fragmentShader: `
    varying vec4 ink;
    varying vec2 uvFX,mode;
    uniform sampler2D grime;
    void main(){
      vec2 q=uvFX;
      float f,opacity=0.;
      float r=length(q);
      if(mode.x<.5){
        f=(1.-smoothstep(.03,1.,abs(q.x)))*smoothstep(-1.,.64,q.y)*(1.-smoothstep(.6,1.,q.y));
      }else if(mode.x<1.5){
        f=pow(max(0.,1.-r),3.6);
      }else if(mode.x<2.5){
        vec2 t=.01*q+mode.y;
        vec2 flow=texture2D(grime,t).rg-.5;
        float n=texture2D(grime,t*2.3+.002*flow).b;
        float fog=.48+flow.r*.58+flow.g*.37+n*.38;
        f=fog*(1.-smoothstep(.0,.92,length(q+.21*flow)));
        opacity=.68;
      }else if(mode.x<3.5){
        float noise=texture2D(grime,q*.03+mode.y).r;
        f=(1.-smoothstep(.0,.069,abs(r-.86+.024*noise)))*noise;
        f+=.28*(1.-smoothstep(.0,.08,abs(r-.66)))*(1.-noise);
      }else{
        f=pow(max(0.,1.-r),2.)*(.68+.57*texture2D(grime,q*.146).r);
      }
      gl_FragColor=vec4(ink.rgb,opacity)*(ink.a*f);
    }`,
  })
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  let n = 0
  function draw(kind, pos, r, color, a, axis = up, phase = 0) {
    if (a < 0.002 || n >= capacity || pos.y < 0) return
    const i = stride * n++,
      b = data.array
    pos.toArray(b, i)
    axis.toArray(b, i + 3)
    b[i + 6] = kind
    b[i + 7] = r
    b[i + 8] = phase
    b[i + 9] = color[0]
    b[i + 10] = color[1]
    b[i + 11] = color[2]
    b[i + 12] = a
  }
  function finish(scene, u, reduced) {
    if (!n) {
      mesh.removeFromParent()
      return
    }
    uniforms.grime.value = u.grime.value
    uniforms.viewport.value = u.viewport.value
    uniforms.gain.value = u.exposure.value * (reduced ? 0.29 : 1)
    g.instanceCount = n
    data.clearUpdateRanges()
    data.addUpdateRange(0, n * stride)
    data.needsUpdate = true
    if (mesh.parent !== scene) scene.add(mesh)
    n = 0
  }
  return { draw, finish, mesh }
}

// The hall and interiors bake world space triangles in prop order. Skip whole
// ranges of unrelated props on a shot. Cache bounds only for rooms we shoot in.
const ranges = new WeakMap()
function groupTriangles(g) {
  const indices = g.index.array,
    xyz = g.attributes.position.array
  const batches = []
  for (let start = 0; start < indices.length; start += 288) {
    const stop = min(indices.length, start + 288)
    let x = Infinity,
      y = Infinity,
      z = Infinity,
      u = -Infinity,
      v = -Infinity,
      w = -Infinity
    for (let i = start; i < stop; i++) {
      const j = indices[i] * 3
      x = min(x, xyz[j])
      u = max(u, xyz[j])
      y = min(y, xyz[j + 1])
      v = max(v, xyz[j + 1])
      z = min(z, xyz[j + 2])
      w = max(w, xyz[j + 2])
    }
    const box = new T.Box3(vec(x, y, z), vec(u, v, w))
    batches.push({ start, stop, box })
  }
  ranges.set(g, batches)
  return batches
}
function trace(scene, from, end) {
  const ray = new T.Ray(from, end.clone().sub(from).normalize())
  const a = vec(),
    b = vec(),
    c = vec(),
    point = vec()
  let distance = from.distanceToSquared(end),
    normal
  for (const { geometry: g } of scene.children) {
    if (!g?.attributes.info || !g.index) continue
    const pos = g.attributes.position,
      indices = g.index.array
    const batches = ranges.get(g) ?? groupTriangles(g)
    for (const { start, stop, box } of batches) {
      if (!ray.intersectsBox(box)) continue
      for (let i = start; i < stop; i += 3) {
        a.fromBufferAttribute(pos, indices[i])
        b.fromBufferAttribute(pos, indices[i + 1])
        c.fromBufferAttribute(pos, indices[i + 2])
        if (!ray.intersectTriangle(a, b, c, false, point)) continue
        const d = point.distanceToSquared(from)
        if (d >= distance) continue
        distance = d
        end.copy(point)
        normal = T.Triangle.getNormal(a, b, c, normal ?? vec())
      }
    }
  }
  return normal
}

// Capture the endpoints once, including misses. Aim from the sight first, then
// check the actual line from the left hand in case it grazes nearby cover.
function shot(scene, s, event, me, u) {
  const p = s.players[event.id]
  if (!p || p.room !== me.room || p.entered > event.at) return
  const victim = s.enemies.find((e) => e.id === event.target && e.room === p.room)
  const local = me.id === p.id
  const eye = local ? u.eye.value : vec(p.x, 1.575, p.z)
  const rotation = new T.Euler(p.pitch, p.yaw, 0, 'YXZ')
  const aim = vec(0, 0, -1).applyEuler(rotation)
  const end = eye.clone().addScaledVector(aim, 23)
  if (victim) {
    const y = victim.type === 'bride' ? 1.39 : 1.29
    const rise = 1.84 * max(0, 1 - (event.at - victim.born) * 2.1) ** 3
    end.set(victim.x, max(0.08, y - rise), victim.z)
  }
  // The signal pistol is in the left hand. Keep the starting point inside the
  // player's collision radius even when firing with a shoulder against a wall.
  const aspect = globalThis.innerWidth / globalThis.innerHeight || 1.78
  const from = local
    ? vec(-0.056 * min(2.25, aspect), aspect < 1 ? -0.074 : -0.037, -0.147)
    : vec(-0.115, -0.36, -0.13)
  from.applyEuler(rotation)
  if (!local) from.setLength(0.18)
  from.add(eye)
  const surface = !victim && trace(scene, eye, end)
  const hit = trace(scene, from, end) || surface
  const dir = end.clone().sub(from).normalize()
  end.addScaledVector(dir, -min(from.distanceTo(end) * 0.45, hit ? 0.027 : victim ? 0.21 : 0))
  const normal = hit || dir.negate()
  if (hit && normal.dot(dir) > 0) normal.negate()
  const duration = clamp(0.035 + from.distanceTo(end) * 0.011, 0.044, 0.155)
  return { from, end, normal, duration, at: event.at, seed: event.seq, wall: !!hit, contact: !!(hit || victim) }
}

export function combatEffects() {
  const { draw, finish, mesh } = particles()
  const a = vec(),
    b = vec(),
    c = vec()
  const shots = [],
    splashes = []
  let scene,
    seed,
    prev = -1,
    seq = -1,
    entered,
    room
  function reset() {
    mesh.removeFromParent()
    scene = null
    shots.length = splashes.length = 0
    prev = seq = -1
  }
  function flare(f, age, lo, reduced) {
    const { from, end, duration, normal } = f
    const t = age - duration
    if (age < 0) return
    if (t < 0.066) {
      a.lerpVectors(from, end, min(1, age / duration))
      b.lerpVectors(from, end, clamp((age - 0.052) / duration, 0, 1))
      const power = exp(-max(0, t) * 58)
      draw(streak, a, 0.024, fire, 0.73 * power, b)
      draw(streak, a, 0.0065, core, 1.13 * power, b)
      draw(glow, a, 0.145, fire, 1.18 * power)
      draw(glow, a, 0.047, core, 1.8 * power)
    }
    // Thin cooling trail left in the air behind the flare.
    if (!reduced && age < 0.5) {
      for (let i = 1; i <= 12; i += lo ? 2 : 1) {
        const u = i / 13,
          dt = age - u * duration
        if (dt < 0) break
        a.lerpVectors(from, end, u)
        a.y += dt * (0.18 + 0.074 * sin(i * 7))
        a.x += 0.05 * dt * sin(i * 13)
        draw(
          vapor,
          a,
          0.019 + dt * 0.26,
          dt < 0.073 ? fire : ash,
          0.18 * exp(-dt * 6),
          up,
          i * 0.23 + dt * 0.002,
        )
      }
    }
    if (!f.contact || t < 0) return
    const heat = exp(-t * 8)
    draw(glow, end, 0.71, fire, 0.87 * heat)
    draw(glow, end, 0.225, amber, 1.54 * exp(-t * 14))
    if (f.wall) draw(spill, end, 0.64, fire, 0.76 * heat, normal)
    const ground = c.set(end.x, 0.014, end.z)
    if (!f.wall && free(room, end.x, end.z, 0.06)) draw(spill, ground, 1.08, fire, 0.21 * heat)
    // Deterministic fan of incandescent grains. Reflect the launch velocity
    // out of the struck surface and apply ballistic drop to both ends.
    const count = reduced ? 9 : lo ? 19 : 37
    for (let i = 1; i <= count; i++) {
      const j = i + f.seed * 11,
        angle = j * 2.4
      const life = 0.42 + 0.3 * sin(j * 43)
      if (t >= life) continue
      const speed = 1.32 + 0.91 * sin(j * 71)
      c.set(cos(angle) * speed, 0.72 + 2.39 * sin(j * 17), sin(angle) * speed)
      c.addScaledVector(normal, 0.12 - 2 * min(0, c.dot(normal)))
      const trail = max(0, t - 0.028)
      a.copy(end).addScaledVector(c, t)
      b.copy(end).addScaledVector(c, trail)
      a.y -= 4.9 * t * t
      b.y -= 4.9 * trail * trail
      if (a.y <= 0.01 || a.y > 3.1 || !clear(room, end, a)) continue
      if (!f.wall && !free(room, a.x, a.z, 0.015)) continue
      const k = (1 - t / life) * smoothstep(t, 0, 0.017)
      draw(streak, a, 0.0049 + 0.003 * sin(j * 5), k > 0.61 ? amber : fire, k * 1.34, b)
      if (!lo && !reduced) draw(glow, a, 0.053, fire, 0.33 * k)
    }
    for (let i = 0; i < (lo || reduced ? 4 : 8); i++) {
      const age = t - 0.042 * i
      if (age < 0) break
      a.copy(end).addScaledVector(normal, 0.039 + age * 0.14)
      a.x += 0.17 * age * sin(5 * i + age * 3)
      a.y += age * (0.55 + 0.32 * cos(i * 31))
      a.z += 0.17 * age * cos(i * 5)
      const level = 0.19 * smoothstep(age, 0, 0.125) * (1 - smoothstep(age, 0.21, 1.24))
      draw(vapor, a, 0.092 + 0.42 * age, age < 0.17 ? smoke : ash, level, up, 0.13 * i + 0.002 * age)
    }
  }
  function splash(s, t, lo) {
    const { x, z, size } = s
    a.set(x, 0.014, z)
    draw(ripple, a, size * (0.045 + 0.57 * t), ice, 0.33 * (1 - t / 0.64) ** 2, up, x)
    if (t > 0.36) return
    for (let i = 0; i < (lo ? 6 : 13); i++) {
      const speed = size * (0.52 + 0.32 * cos(61 * i))
      a.set(speed * cos(i * 11), 0.98 + 0.82 * sin(29 * i), speed * sin(i * 11))
      b.copy(a).multiplyScalar(t - 0.023)
      a.multiplyScalar(t)
      a.x += x
      a.z += z
      a.y += 0.012 - 4.9 * t * t
      b.x += x
      b.z += z
      b.y += 0.012 - 4.9 * (t - 0.023) ** 2
      if (a.y > 0.01 && free(room, a.x, a.z, 0.01)) draw(streak, a, 0.005, ice, 0.48 * (1 - t / 0.36), b)
    }
  }
  // Gold thread and flecks of scarlet lift from the robe as light builds,
  // then rise through a column of vapour while the figure sinks away.
  function bride(e, t, lo, reduced) {
    const age = e.dead ? t - e.dead : 0
    const power = e.light * (1 - smoothstep(age, 0.44, 1.45))
    if (power < 0.05) return
    const count = reduced ? 10 : lo ? 23 : 46
    for (let i = 0; i < count; i++) {
      const j = i + e.id * 11
      const cycle = (0.37 * (t - age) + j * 0.618) % 1
      const h = cycle * 1.62 + age * (0.32 + 0.56 * cos(j) * cos(j))
      const r = 0.285 + 0.13 * cos(17 * j) + 0.22 * age
      const angle = j * 2.4 + t * 1.55 + age * 1.1
      a.set(e.x + cos(angle) * r, 0.15 + h, e.z + sin(angle) * r)
      if (!free(room, a.x, a.z, 0.01) || !clear(room, e, a)) continue
      const k = power * sin(PI * cycle) * (0.43 + age)
      b.set(e.x + cos(angle - 0.085) * r, a.y - 0.04 - age * 0.063, e.z + sin(angle - 0.085) * r)
      draw(streak, a, 0.007 + 0.004 * cos(j * 43), i % 4 ? silk : amber, k, b)
      if (!lo && !reduced && i % 2) draw(glow, a, 0.096, silk, 0.24 * k)
    }
    if (!e.dead) return
    for (let i = 0; i < 9; i += lo || reduced ? 2 : 1) {
      const y = 0.12 + 0.18 * i
      a.set(e.x + 0.19 * sin(i + age), y + 0.3 * age, e.z + 0.14 * cos(i * 2))
      draw(
        vapor,
        a,
        0.32 + 0.34 * age,
        i % 3 ? ash : soot,
        0.3 * power * smoothstep(age, 0, 0.31),
        up,
        0.16 * i + 0.002 * age,
      )
    }
  }
  function frame(next, s, p, u, lo, dt, prefs = {}) {
    const t = s.time
    if (
      next !== scene ||
      p.room !== room ||
      p.entered !== entered ||
      seed !== s.seed ||
      prev > t ||
      seq > s.seq
    ) {
      reset()
      scene = next
      seed = s.seed
      room = p.room
      entered = p.entered
    }
    const reduced = prefs.flashes === false || prefs.motion === false
    if (seq !== s.seq) {
      for (const event of s.events) {
        if (
          event.seq <= seq ||
          event.type !== 'shot' ||
          event.room !== room ||
          event.at < entered ||
          t - event.at > 0.42
        )
          continue
        const f = shot(scene, s, event, p, u)
        if (f) shots.push(f)
      }
      seq = s.seq
    }
    for (let i = shots.length - 1; i >= 0; i--) {
      const f = shots[i],
        age = t - f.at
      if (age > 1.78) shots.splice(i, 1)
      else flare(f, age, lo, reduced)
    }
    for (const e of s.enemies) {
      if (e.room !== room || e.born > t || (e.dead && e.dead < entered)) continue
      const ghost = e.type === 'bride'
      if (ghost && e.light) bride(e, t, lo, reduced)
      if (reduced || prev === t) continue
      const age = t - e.born
      const land = e.dead ? e.dead + (ghost ? 0.66 : 0.57) : e.born
      if (land <= t && land > prev && land >= entered && t - land < 0.48)
        splashes.push({ x: e.x, z: e.z, size: 1.57, time: land })
      if (ghost || e.dead || e.speed < 0.32 || age < 0.52) continue
      // Use the nominal stride, not the transient velocity as pathfinding
      // rounds a corner. A changing period would replay steps on the spot.
      const period = s.difficulty === 'nightmare' ? 0.35 : s.difficulty === 'calm' ? 0.56 : 0.435
      const step = Math.floor(age / period),
        at = e.born + step * period
      if (at > prev && t - at < 0.13) {
        const side = step % 2 ? 0.091 : -0.091
        const x = e.x + side * cos(e.yaw) - 0.21 * sin(e.yaw)
        const z = e.z - side * sin(e.yaw) - 0.21 * cos(e.yaw)
        if (free(room, x, z, 0.025)) splashes.push({ x, z, size: 0.73, time: at })
      }
    }
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i],
        age = t - s.time
      if (reduced || age > 0.64) splashes.splice(i, 1)
      else splash(s, age, lo)
    }
    prev = t
    finish(scene, u, reduced)
  }
  return { frame, clear: reset }
}
