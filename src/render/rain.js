import * as T from 'three'
import impactVertex from './rain-impact.glsl?raw'

export const sillPots = [-6.44, -10.2, 2.56, -13.1]

// One leak per four-metre beam bay, plus the cold pipe opposite 404.
// x, z, seconds between drops, phase. Both the particles and the wet
// floor use the exact time at which a bead reaches the ground.
const leaks = [
  [0.55, 4.91, 1.71, 1.21],
  [-0.755, 1.54, 1.26, 0.2],
  [0.22, -3.07, 0.98, 0.35],
  [-0.755, -5.96, 1.32, 0.92],
  [0.59, -10.92, 1.84, 0.26],
  [-0.755, -15.96, 1.05, 0.52],
  [-0.755, -18.46, 1.63, 0.81],
  [-0.755, -2.57, 0.87, 0.76],
]

export function rainImpacts(u) {
  u.simpleRain = { value: false }
  u.leaks = { value: new Float32Array(leaks.flat()) }
  const events = [],
    velocity = []
  function impact(site, count) {
    // A negative y velocity marks the surface ring, zero the incoming drop.
    events.push(...site, ...site)
    velocity.push(0, -1, 0, 0, 0, 0)
    const start = Math.random() * 6.28
    for (let i = 0; i < count; i++) {
      const a = start + i * 2.4
      const speed = 0.13 + Math.random() * 0.52
      events.push(...site)
      velocity.push(Math.cos(a) * speed, 0.32 + Math.random() * 0.73, Math.sin(a) * speed)
    }
  }
  for (const site of leaks) impact(site, 6)
  // Leave gaps for the concrete columns and the pots on the sill.
  for (let i = 0; i < 345; i++) {
    const z = Math.random() * 24 - 18.5
    if (Math.abs(z - 1 - Math.round((z - 1) / 4) * 4) < 0.23) continue
    if (sillPots.some((pot) => Math.abs(z - pot) < 0.16)) continue
    impact([-1.454 + Math.random() * 0.184, z, 0.35 + Math.random() * 0.29, Math.random()], 3)
  }

  // Each event shares one clock across the falling streak and a fan of
  // ballistic splash beads. All are drawn together with no per-frame uploads.
  // Expand the four corners once. A single indexed batch avoids hundreds
  // of tiny instances on software WebGL drivers. Signed shorts fit the
  // full jet velocity range, including the two reserved y values.
  const geometry = new T.BufferGeometry()
  const count = events.length / 4
  const index = new Uint16Array(count * 6)
  const position = new Int8Array(count * 12)
  const sites = new Float32Array(count * 16)
  const speeds = new Int16Array(count * 12)
  for (let i = 0; i < count; i++) {
    const k = i * 4
    index.set([k, k + 1, k + 2, k, k + 2, k + 3], 6 * i)
    position.set([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 12 * i)
    for (let j = 0; j < 4; j++) {
      for (let c = 0; c < 4; c++) sites[(k + j) * 4 + c] = events[k + c]
      for (let c = 0; c < 3; c++) speeds[(k + j) * 3 + c] = Math.round(velocity[i * 3 + c] * 29000)
    }
  }
  geometry.setIndex(new T.BufferAttribute(index, 1))
  geometry.setAttribute('position', new T.BufferAttribute(position, 3))
  geometry.setAttribute('site', new T.BufferAttribute(sites, 4))
  geometry.setAttribute('jet', new T.BufferAttribute(speeds, 3))
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: u,
      vertexShader: impactVertex,
      fragmentShader: `varying vec3 st;
      varying vec3 tint;
      void main(){
        float mask = (1.-st.x*st.x) * (1.-smoothstep(.54,1.,abs(st.y)));
        if(st.z>0.) mask=max(0.,1.-abs(length(st.xy)-.78)*5.4)*(.65+.35*st.x);
        gl_FragColor=vec4(tint,mask);
      }`,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}
