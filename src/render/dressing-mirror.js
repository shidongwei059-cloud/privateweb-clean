import * as T from 'three'
import { createUsher } from '../actors/usher.js'

// A second lens faces out from the glass. It sees the same props, light
// levels and other players as the room, plus one local, harmless visitor.
// Read only this small rectangle while the mirror is being examined.
export function mirrorView(renderer, room, canvas, enabled, software) {
  if (room?.id !== 'wings') return
  const w = software ? 512 : 800,
    h = Math.round(w * 0.55)
  const glass = new T.PerspectiveCamera(57, w / h, 0.045, 24)
  glass.position.set(-1.9, 1.66, -5.087)
  glass.rotation.set(-0.048, Math.PI, 0, 'YXZ')
  const target = new T.WebGLRenderTarget(w, h, { depthBuffer: true })
  const pixels = new Uint8Array(w * h * 4)
  const frame = new ImageData(new Uint8ClampedArray(pixels.buffer), w, h)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const visitor = enabled ? createUsher() : null
  const spot = new T.PointLight(0xe8ba88, 1.9, 5, 1.45)
  // A light on the visitor's side gives the ticket holes depth, without
  // changing any of the baked light on the geometry behind him.
  spot.position.copy(glass.position)
  spot.position.x += 0.49
  spot.position.y += 0.18
  spot.position.z += 0.13
  const container = new T.Group()
  if (visitor) {
    container.add(visitor.root, spot)
    visitor.shadow.visible = false
    visitor.detail(0.55, h)
  }
  let gone = false
  const step = (x, a, b) => T.MathUtils.smoothstep(x, a, b)
  function draw(age = -1, dt = 0) {
    if (gone || renderer.getContext().isContextLost()) return
    const before = renderer.getRenderTarget()
    try {
      if (visitor && age >= 0 && age < 1.74) {
        const bend = step(age, 0.12, 0.55)
        const leap = step(age, 0.52, 0.81) * (1 - step(age, 1.21, 1.55))
        const collapse = step(age, 1.26, 1.71)
        const reach = 1.93 - 0.63 * bend - 0.93 * leap + 0.21 * collapse
        visitor.root.visible = true
        visitor.root.position.set(
          -1.9 - 0.51 + 0.23 * bend + 0.26 * leap,
          -0.12 - 0.22 * collapse,
          glass.position.z + reach,
        )
        visitor.root.rotation.y = -0.32 + 0.27 * leap
        visitor.response.set(1, collapse)
        visitor.update(dt, {
          time: age,
          speed: 0,
          attack: 0.25 + 0.54 * leap,
          fear: leap,
          snap: leap,
          gazeX: -0.12,
          gazeY: -0.18,
          frozen: age < 0.36 ? 1 : 0,
        })
        room.scene.add(container)
      }
      renderer.setRenderTarget(target)
      renderer.render(room.scene, glass)
      renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels)
      // The framebuffer origin supplies the vertical flip. CSS reflects
      // the other axis, leaving ticket letters in the glass backwards.
      ctx.putImageData(frame, 0, 0)
    } finally {
      renderer.setRenderTarget(before)
      container.removeFromParent()
    }
  }
  return {
    draw,
    dispose() {
      if (gone) return
      gone = true
      visitor?.dispose()
      target.dispose()
      spot.dispose()
      container.clear()
    },
  }
}
