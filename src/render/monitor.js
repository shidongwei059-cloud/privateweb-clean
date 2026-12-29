// A camera high in the corner of 404 shows the actual player. Its tape
// contains one extra person. Neither figure is added to the player's view.
import * as T from 'three'
import { createActor } from '../actors.js'
import { clamp, dist, bearing, free, wrap } from '../game/world.js'

const tv = { x: -1.723, z: 0.044 }
const cameraSite = { x: -3.21, z: -0.39 }
const corners = [
  [1.44, 2.18],
  [1.25, 3.62],
  [0.61, 4.24],
  [-0.27, 4.19],
  [-1.5, 3.76],
  [-1.94, 2.52],
  [-1.96, 1.73],
  [-0.77, 0.69],
  [1.44, 0.35],
  [1.72, 1.68],
]
  .map(([x, z]) => ({ x, z }))
  .filter((o) => free('home', o.x, o.z, 0.25))

function stalkerSpot(p) {
  // The figure stands to one side of the viewer and further into the room.
  // Keep a distinct silhouette even at the back wall, beside the door.
  const from = bearing(cameraSite, p)
  let best = 0,
    spot = corners[0]
  for (const candidate of corners) {
    const d = dist(candidate, p)
    if (d < 0.87) continue
    const delta = Math.abs(wrap(bearing(cameraSite, candidate) - from))
    const score = 7 - Math.abs(delta - 0.27) * 8 - 0.8 * Math.abs(d - 1.35) + (candidate.z > p.z ? 0.68 : 0)
    if (score > best) {
      best = score
      spot = candidate
    }
  }
  return spot
}

export function cameraTape(renderer, u, software) {
  let lens,
    screen,
    person,
    visitor,
    frozen = '',
    previous = -100,
    seed = null
  const focus = new T.Vector3()
  function setup(p) {
    lens = new T.PerspectiveCamera(55, 4 / 3, 0.05, 16)
    lens.position.set(cameraSite.x, 2.64, cameraSite.z)
    screen = new T.WebGLRenderTarget(448, 336, { depthBuffer: true })
    person = createActor('ally', p.variant)
    visitor = createActor('bride')
    // The security feed is a linear render target, unlike the display canvas.
    // Compensate on the two figures to match the room's display-space shader.
    for (const actor of [person, visitor]) {
      const material = actor.root.children.find((part) => part.isSkinnedMesh)?.material
      if (material)
        material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <colorspace_fragment>',
            'gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.)),vec3(.61));',
          )
        }
    }
  }
  function clear() {
    u.tapeOn.value = 0
    u.tape.value = null
    if (!lens) return
    person.dispose()
    visitor.dispose()
    screen.dispose()
    lens = screen = person = visitor = null
    previous = -100
  }
  function update(scene, s, p, lo, force = false) {
    if (seed !== s.seed) {
      frozen = ''
      seed = s.seed
    }
    if (p.room !== 'home' || p.hidden || p.down || s.mode !== 'story') return false
    if (!force) {
      if (
        p.z < 0.11 ||
        dist(p, tv) > 6 ||
        Math.abs(wrap(bearing(p, tv) - p.yaw)) > 1.33 ||
        Math.abs(p.pitch) > 1.28
      )
        return false
      if (s.time >= previous && s.time - previous < (software ? 0.83 : lo ? 0.375 : 0.142)) return false
    }
    if (!lens) setup(p)
    const dt = clamp(s.time - previous, 0, 0.27)
    previous = s.time
    const ghost = stalkerSpot(p)
    const center = force ? 0.46 : 0.28
    focus.set(p.x + (ghost.x - p.x) * center, 1.04, p.z + (ghost.z - p.z) * center)
    lens.lookAt(focus)
    lens.fov = clamp(46 + 18 * (3.7 - dist(focus, cameraSite)), 37, 72)
    lens.updateProjectionMatrix()
    person.root.position.set(p.x, 0, p.z)
    person.root.rotation.y = p.yaw
    person.update(dt, { time: s.time, speed: p.speed, pitch: p.pitch, torch: p.torch })
    visitor.root.position.set(ghost.x, 0, ghost.z)
    visitor.root.rotation.y = bearing(ghost, cameraSite)
    visitor.update(dt, { time: s.time, speed: 0, attack: 0.1 })
    visitor.root.visible =
      force || s.notes.includes('home') || s.notes.includes('home-omen') || s.time - p.entered > 3.6
    scene.add(person.root, visitor.root)
    const prior = renderer.getRenderTarget()
    // Sampling an active render target is invalid, even for a hidden TV.
    u.tapeOn.value = 0
    u.tape.value = null
    try {
      renderer.setRenderTarget(screen)
      renderer.render(scene, lens)
    } finally {
      renderer.setRenderTarget(prior)
      person.root.removeFromParent()
      visitor.root.removeFromParent()
      u.tapeOn.value = 1
      u.tape.value = screen.texture
    }
    return true
  }
  function capture(scene, s, p) {
    if (!update(scene, s, p, false, true)) return ''
    const { width: w, height: h } = screen
    const pixels = new Uint8Array(w * h * 4)
    renderer.readRenderTargetPixels(screen, 0, 0, w, h, pixels)
    const image = document.createElement('canvas')
    image.width = w
    image.height = h
    const ctx = image.getContext('2d')
    const out = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (x + (h - y - 1) * w) * 4,
          j = (x + y * w) * 4
        const scan = y % 3 === 1 ? 0.83 : 1
        const r = pixels[i],
          g = pixels[i + 1],
          b = pixels[i + 2]
        const level = (r * 0.39 + g * 0.48 + b * 0.13) * 1.16
        const noise = Math.random() * 10
        out.data[j] = (0.6 * r + 0.59 * level) * scan + noise
        out.data[j + 1] = (0.53 * g + 0.67 * level) * scan + noise
        out.data[j + 2] = (0.52 * b + 0.62 * level) * scan + noise
        out.data[j + 3] = 255
      }
    ctx.putImageData(out, 0, 0)
    ctx.font = 'bold 17px monospace'
    ctx.fillStyle = '#d9e7d8'
    ctx.fillText('CAM 04', 19, 29)
    ctx.fillText('1997 07 15   23:47', 18, h - 19)
    ctx.fillStyle = '#e16843'
    ctx.fillRect(w - 31, 18, 11, 11)
    frozen = image.toDataURL('image/jpeg', 0.86)
    return frozen
  }
  return {
    update,
    capture,
    clear,
    get still() {
      return frozen
    },
  }
}
