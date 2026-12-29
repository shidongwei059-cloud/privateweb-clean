import { Quaternion, Vector3 } from 'three'

// The floor already projects a world position through the *last* mirror
// matrix. Reuse that matrix and its texture together on intermediate frames.
// Ripples, the player's beam and direct light are still updated every frame.
export function mirrorUpdates(touch) {
  const eye = new Vector3()
  const angle = new Quaternion()
  let last = -Infinity,
    torch,
    bulb,
    exposure,
    flash,
    field
  function reset() {
    last = -Infinity
  }
  function needed(now, camera, u, resting) {
    // A sliver of margin accounts for the slight roll of a running camera.
    if (camera.rotation.x > (camera.fov * Math.PI) / 360 + 0.055) return false
    const interval = resting ? (touch ? 0.115 : 0.082) : touch ? 0.048 : 0.032
    if (
      now - last < interval &&
      eye.distanceToSquared(camera.position) < 0.023 &&
      Math.abs(angle.dot(camera.quaternion)) > 0.99939 &&
      Math.abs(camera.fov - field) < 1 &&
      torch === u.lightOn.value &&
      exposure === u.exposure.value &&
      Math.abs(u.bulb.value - bulb) < 0.25 &&
      Math.abs(u.flash.value - flash) < 0.16 &&
      u.flareLight.value < 0.13
    )
      return false
    last = now
    field = camera.fov
    eye.copy(camera.position)
    angle.copy(camera.quaternion)
    torch = u.lightOn.value
    bulb = u.bulb.value
    exposure = u.exposure.value
    flash = u.flash.value
    return true
  }
  return { needed, reset }
}
