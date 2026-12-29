import * as T from 'three'

// Profile of a zinc washer with a bevel on each face. The upper lip and
// stamped inside edge can be read even at a few pixels on a phone.
function stamping() {
  const profile = [
    [0.017, -0.004],
    [0.026, -0.004],
    [0.029, -0.002],
    [0.029, 0.002],
    [0.026, 0.004],
    [0.017, 0.004],
    [0.014, 0.002],
    [0.014, -0.002],
    [0.017, -0.004],
  ]
  const g = new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    24,
  )
  const colour = []
  const light = new T.Color()
  for (let i = 0; i < g.attributes.position.count; i++) {
    const rim = i % profile.length
    const k =
      (0.78 + 0.22 * Math.cos((Math.floor(i / profile.length) * Math.PI) / 6)) *
      [0.36, 0.71, 1, 0.97, 1, 0.76, 0.87, 0.27, 0.36][rim]
    light.setHex(rim === 7 ? 0x866244 : 0xffe8b9).multiplyScalar(k)
    colour.push(light.r, light.g, light.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  return g
}
export function thrownWashers() {
  const root = new T.Group(),
    pool = []
  const stamp = stamping()
  const ring = new T.RingGeometry(0.951, 1, 44)
  function prop() {
    const group = new T.Group()
    const metal = new T.Mesh(
      stamp,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true }),
    )
    const echo = () =>
      new T.Mesh(
        ring,
        new T.MeshBasicMaterial({ color: 0xffdda0, side: T.DoubleSide, transparent: true, depthWrite: false }),
      )
    const rings = [echo(), echo()]
    group.add(metal, ...rings)
    root.add(group)
    const model = { group, metal, rings }
    pool.push(model)
    return model
  }
  function place({ group, metal, rings }, a, age, settings) {
    group.visible = true
    const t = Math.min(age, a.t),
      hit = age - a.t
    const u = t / a.t,
      dx = a.x - a.sx,
      dz = a.z - a.sz,
      angle = Math.atan2(dx, dz)
    const floor = a.y < 0.09
    const offset = 0.206 * (1 - u) ** 3
    const x = a.sx + dx * u - Math.cos(angle) * offset
    const z = a.sz + dz * u + Math.sin(angle) * offset
    const flightY = a.sy + a.vy * t - 4.905 * t * t - 0.14 * (1 - u) ** 3
    const rock = hit > 0 ? Math.abs(Math.sin(hit * 17)) * Math.exp(-hit * 7) : 0
    const drop = Math.max(0.009, a.y - 4.905 * hit * hit)
    group.position.set(x, hit < 0 ? flightY : floor ? 0.009 + 0.169 * rock : drop, z)
    metal.rotation.set(0.5 + t * 21, angle + t * 6, 0.36 + t * 12)
    if (hit >= 0 && (floor || drop < 0.018)) metal.rotation.set(0.72 * rock, angle + hit * 7, 0)
    metal.material.opacity = Math.min(1, (2 - hit) * 1.9)
    for (let i = 0; i < rings.length; i++) {
      const m = rings[i],
        f = hit - i * 0.17
      m.visible = f >= 0 && f <= 0.71 && (!i || settings.motion)
      if (!m.visible) continue
      m.rotation.set(floor ? -Math.PI / 2 : 0, floor ? 0 : angle, 0)
      m.scale.setScalar(settings.motion ? 0.066 + f * 0.94 : 0.31)
      m.position.y = a.y - group.position.y + 0.008
      m.material.opacity = (1 - f / 0.71) * (settings.flashes ? 0.59 : 0.32)
    }
  }
  return {
    clear() {
      root.removeFromParent()
    },
    draw(scene, s, p, settings) {
      let n = 0
      for (const other of Object.values(s.players)) {
        const a = other.toss
        if (a?.room !== p.room) continue
        const age = s.time - a.at
        if (age < 0 || age > a.t + 2) continue
        place(pool[n] || prop(), a, age, settings)
        n++
      }
      for (let i = n; i < pool.length; i++) pool[i].group.visible = false
      if (n && root.parent !== scene) scene.add(root)
      else if (!n && root.parent) root.removeFromParent()
    },
  }
}
