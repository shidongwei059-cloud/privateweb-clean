import * as T from 'three'

// One small shadow map for the local hand light, shared by the hall, all
// rooms and their reflections. Only the moving skin casts in this pass.
// Static fixtures already have baked lighting. Never render into the map
// from the TV, a reflected camera or a flashlight held by a partner.
const channel = 5

export function silhouettes(renderer, u, touch) {
  const lens = new T.PerspectiveCamera(82, 1, 0.14, 16)
  lens.layers.set(channel)
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
  // The sampler remains active even when the shader skips the shadow
  // branch. Clear its depth to the far plane now, rather than making the
  // driver initialise it inside the first draw (including after recovery).
  const empty = new T.DepthTexture(1, 1)
  empty.compareFunction = T.LessEqualCompare
  const blank = new T.WebGLRenderTarget(1, 1, { depthTexture: empty })
  function initializeDepth() {
    const prior = renderer.getRenderTarget()
    try {
      renderer.setRenderTarget(blank)
      renderer.clear()
    } finally {
      renderer.setRenderTarget(prior)
    }
  }
  initializeDepth()
  renderer.domElement.addEventListener('webglcontextrestored', initializeDepth)
  u.casterDepth.value = empty
  const follow = new T.Vector3(),
    delta = new T.Vector3()
  const lastAim = new T.Vector3(),
    lastEye = new T.Vector3()
  let map,
    lastScene,
    last = -Infinity
  function reset() {
    last = -Infinity
    lastScene = null
    u.casting.value = 0
    u.casterDepth.value = empty
  }
  function draw(scene, actors, now, enabled) {
    const eye = u.eye.value,
      beam = u.torchDir.value
    if (!enabled || !u.lightOn.value) return reset()
    let count = 0
    for (const { body, root, shadow, response } of actors) {
      const to = delta.copy(root.position).sub(eye)
      to.y += 1
      const d = to.length()
      if (root.visible && shadow.visible && d < 11 && response.y < 0.38 && to.dot(beam) > 0.72 * d - 0.75) {
        count++
        body.layers.enable(channel)
      } else body.layers.disable(channel)
    }
    if (!count) return reset()
    if (
      scene === lastScene &&
      now - last < (touch ? 0.048 : 0.032) &&
      lastEye.distanceToSquared(eye) < 0.008 &&
      lastAim.dot(beam) > 0.9992
    )
      return
    if (!map) {
      const size = 256
      const z = new T.DepthTexture(size, size)
      z.minFilter = z.magFilter = T.LinearFilter
      z.compareFunction = T.LessEqualCompare
      map = new T.WebGLRenderTarget(size, size, { depthTexture: z })
      map.texture.generateMipmaps = false
    }
    lastScene = scene
    last = now
    lastAim.copy(beam)
    lastEye.copy(eye)
    // The emitter is below and to the right of the eye. Toe it in toward
    // the centre of the real torch cone at an ordinary reading distance.
    lens.position.set(eye.x - 0.336 * beam.z, eye.y - 0.25, eye.z + 0.336 * beam.x)
    lens.lookAt(follow.copy(eye).addScaledVector(beam, 3.6))
    const prior = renderer.getRenderTarget()
    const material = scene.overrideMaterial
    try {
      scene.overrideMaterial = depth
      renderer.setRenderTarget(map)
      renderer.render(scene, lens)
    } finally {
      renderer.setRenderTarget(prior)
      scene.overrideMaterial = material
    }
    u.casterVP.value.multiplyMatrices(lens.projectionMatrix, lens.matrixWorldInverse)
    u.casterDepth.value = map.depthTexture
    u.casting.value = 1
  }
  return { draw, reset }
}
