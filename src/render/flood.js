import * as T from 'three'
import { waterline } from '../game/memory.js'
import fragmentShader from './flood.frag?raw'

const leaks = [
  [-0.36, 2.82, 1.08, 1.32, 0],
  [1.13, 2.88, -3.48, 1.57, 0.37],
  [-2.83, 2.66, -0.75, 1.18, 0.83],
]
const vertexShader = `
uniform float seconds;
varying vec3 pt;
void main() {
  pt=(modelMatrix*vec4(position,1.)).xyz;
  pt.y+=.007*sin(dot(pt.xz,vec2(.94,5.51))-2.82*seconds)
        +.0045*sin(dot(pt.xz,vec2(-4.,2.86))-1.85*seconds)
        +.0016*sin(dot(pt.xz,vec2(1.94,16.9))-3.48*seconds);
  gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
}`

export function floodWater(scene, shared, layout) {
  const { exposure, bulb, mirror, mirrorVP, grime } = shared
  const wake = Array.from({ length: 4 }, () => new T.Vector3(0, 0, -100))
  const uniforms = {
    exposure,
    bulb,
    mirror,
    mirrorVP,
    grime,
    quality: { value: 1 },
    seconds: { value: 0 },
    wake: { value: wake },
    lamps: { value: layout.lights.map(([x, y, z]) => new T.Vector3(x, y, z)) },
    lampColors: {
      value: layout.lights.map(([, , , hex, strength]) => {
        const c = new T.Color(hex).convertLinearToSRGB()
        return new T.Vector3(c.r, c.g, c.b).multiplyScalar(strength)
      }),
    },
  }
  const mesh = new T.Mesh(
    new T.PlaneGeometry(8, 11, 58, 80).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader }),
  )
  mesh.frustumCulled = false
  scene.add(mesh)
  const drops = new T.BufferGeometry()
  const coords = new T.BufferAttribute(new Float32Array(6 * leaks.length), 3).setUsage(T.DynamicDrawUsage)
  drops.setAttribute('position', coords)
  const lines = new T.LineSegments(
    drops,
    new T.LineBasicMaterial({ color: 0xb5dfeb, transparent: true, opacity: 0.45, depthWrite: false }),
  )
  lines.frustumCulled = false
  scene.add(lines)
  let foot = 0,
    lastX = 0,
    lastZ = 0,
    next = 0
  function update(s, p, settings, lo) {
    const height = waterline(s, p)
    mesh.position.y = height
    const clock = settings.motion ? s.time : s.time * 0.35
    uniforms.seconds.value = clock
    uniforms.quality.value = lo ? 0 : 1
    if (p.speed > 0.05 && s.time >= next && Math.hypot(lastX - p.x, lastZ - p.z) > 0.35) {
      const dx = foot % 2 ? 0.119 : -0.119
      wake[foot++ % 4].set(p.x + dx * Math.cos(p.yaw), p.z - dx * Math.sin(p.yaw), clock)
      lastX = p.x
      lastZ = p.z
      next = s.time + 0.32
    }
    for (let i = 0; i < leaks.length; i++) {
      const [x, h, z, period, offset] = leaks[i]
      const t = Math.max(0, 0.7 - period + ((clock + offset) % period))
      const y = h - (h - height) * (t / 0.7) ** 2
      coords.setXYZ(2 * i, x, y, z)
      coords.setXYZ(2 * i + 1, x, y + t * 0.154, z)
    }
    coords.needsUpdate = true
  }
  return {
    mesh,
    update,
    dispose() {
      for (const m of [mesh, lines]) {
        m.removeFromParent()
        m.geometry.dispose()
        m.material.dispose()
      }
    },
  }
}

// Make the water surface the near plane of the reflected camera. Otherwise
// the submerged bed rails are accidentally reflected over the empty sky.
const plane = new T.Plane(),
  clip = new T.Vector4(),
  corner = new T.Vector4()
export function clipBelowWater(mirrorCam, height) {
  plane.setComponents(0, 1, 0, -height + 0.006).applyMatrix4(mirrorCam.matrixWorldInverse)
  clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
  const e = mirrorCam.projectionMatrix.elements
  corner.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14])
  clip.multiplyScalar(2 / clip.dot(corner))
  e[2] = clip.x
  e[6] = clip.y
  e[10] = clip.z + 1
  e[14] = clip.w
}
