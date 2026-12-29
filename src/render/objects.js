import * as T from 'three'
import { builder } from './kit.js'
import { paper } from '../materials.js'

// One shared model for each pickup type. Duplicate instances share GPU buffers.
function model(type, photos) {
  const kit = builder()
  const { box: b, rod: r, ell: e, wire } = kit
  const black = 0x1b1919,
    gold = 0xbd8748,
    red = 0xd63820
  let top,
    height = 0.02
  if (type === 'gun') {
    // Flare pistol resting on its side on top of the equipment case.
    r([-0.04, 0.043, -0.028], [0.215, 0.043, -0.028], 0.036, red, 'steel', 0.044, 0.52, 18)
    for (const x of [-0.046, 0.021, 0.177, 0.218])
      r([x, 0.043, -0.028], [x + 0.011, 0.043, -0.028], 0.047, x < 0 ? red : black, 'steel', 0.047, 0.44, 16)
    r([0.227, 0.043, -0.028], [0.229, 0.043, -0.028], 0.037, black)
    b(-0.002, 0.049, -0.096, 0.087, 0.047, 0.09, red)
    b(-0.081, 0.041, 0.048, 0.079, 0.064, 0.215, black, 'paint', [0, -0.26, 0])
    for (let i = 0; i < 7; i++)
      b(-0.07 - i * 0.005, 0.074, 0.029 + i * 0.016, 0.066, 0.004, 0.004, 0x504036, 'paint', [0, -0.26, 0])
    wire(
      [
        [-0.056, 0.04, 0.077],
        [0.036, 0.04, 0.079],
        [0.04, 0.04, 0],
      ],
      0.006,
      black,
    )
    for (let i = 0; i < 2; i++) {
      const z = 0.06 + 0.049 * i
      r([0.102, 0.02, z], [0.206, 0.02, z], 0.02, red)
      r([0.092, 0.02, z], [0.116, 0.02, z], 0.022, gold)
    }
    height = 0.09
  } else if (type === 'ammo') {
    b(0, 0.045, 0, 0.19, 0.09, 0.122, 0x93291a)
    b(0, 0.088, 0, 0.198, 0.023, 0.127, 0xd94529)
    b(0, 0.094, 0, 0.076, 0.014, 0.094, 0xeee0a8)
    for (const i of [-1, 0, 1]) {
      const x = i * 0.043
      r([x, 0.075, -0.024], [x, 0.123, -0.024], 0.018, gold)
      r([x, 0.123, -0.024], [x, 0.13, -0.024], 0.02, 0xeeb96a)
      r([x, 0.13, -0.024], [x, 0.132, -0.024], 0.005, black)
    }
    height = 0.135
  } else if (type === 'med') {
    b(0, 0.052, 0, 0.238, 0.094, 0.16, 0xb8af91)
    b(0, 0.102, 0, 0.246, 0.024, 0.169, 0xf1dfb1)
    for (const z of [0, 0.082]) {
      if (!z) {
        b(0, 0.117, 0, 0.109, 0.005, 0.031, red)
        b(0, 0.118, 0, 0.031, 0.005, 0.104, red)
      } else {
        b(0, 0.054, z, 0.077, 0.019, 0.006, red)
        b(0, 0.055, z, 0.021, 0.074, 0.006, red)
      }
    }
    for (const x of [-0.085, 0.085]) b(x, 0.078, 0.083, 0.029, 0.04, 0.011, 0x645445)
    height = 0.122
  } else if (type === 'tape') {
    b(0, 0.024, 0, 0.244, 0.041, 0.159, 0xc12a1b)
    b(0, 0.046, 0, 0.203, 0.006, 0.091, 0xd7c8a9)
    b(0, 0.052, -0.03, 0.171, 0.004, 0.015, red)
    for (const x of [-0.058, 0.058]) {
      r([x, 0.049, 0.011], [x, 0.055, 0.011], 0.027, black)
      r([x, 0.055, 0.011], [x, 0.059, 0.011], 0.014, 0xdcccbb)
      r([x, 0.059, 0.011], [x, 0.06, 0.011], 0.008, black)
    }
    height = 0.07
  } else if (type === 'box') {
    b(0, 0.08, 0, 0.43, 0.16, 0.28, 0x41676a)
    b(0, 0.17, 0, 0.441, 0.05, 0.29, 0x597270)
    b(0, 0.128, 0.146, 0.067, 0.097, 0.013, gold)
    b(0, 0.133, 0.154, 0.022, 0.043, 0.012, 0x533b27)
    for (const x of [-0.2, 0.2]) for (const z of [-0.139, 0.139]) b(x, 0.083, z, 0.024, 0.18, 0.013, 0x543d27)
    r([-0.11, 0.215, 0], [0.12, 0.215, 0], 0.022, 0xe7ddbf)
    for (const x of [-0.109, 0.097]) r([x, 0.215, 0], [x + 0.026, 0.215, 0], 0.026, gold)
    height = 0.231
  } else if (type === 'note' || type === 'photo') {
    const photo = type === 'photo'
    b(0, 0.009, 0, photo ? 0.315 : 0.24, 0.011, photo ? 0.261 : 0.315, 0xdfcdab)
    if (!photo) b(-0.042, 0.002, -0.024, 0.262, 0.014, 0.332, 0xa58e63, 'paint', [0, -0.13, 0])
    const map = photo
      ? photos.clone()
      : paper(192, 256, (c) => {
          c.fillStyle = '#ddcfb1'
          c.fillRect(0, 0, 192, 256)
          c.fillStyle = '#7e281d'
          c.fillRect(24, 19, 144, 6)
          c.fillStyle = '#493731'
          for (let i = 0; i < 12; i++) c.fillRect(19, 42 + 14 * i, 102 + ((73 * i) % 48), 3)
          c.strokeStyle = '#913728'
          c.lineWidth = 4
          c.beginPath()
          c.arc(145, 196, 28, 0, Math.PI * 2)
          c.stroke()
          c.fillStyle = '#9c3634'
          c.font = 'bold 24px serif'
          c.fillText('印', 133, 204)
        })
    if (photo) {
      map.repeat.set(0.491, 0.491)
      map.offset.set(0.004, 0.505)
      map.needsUpdate = true
    }
    map.colorSpace = T.SRGBColorSpace
    top = new T.Mesh(
      new T.PlaneGeometry(photo ? 0.283 : 0.224, photo ? 0.218 : 0.298),
      new T.MeshLambertMaterial({ map, emissive: 0x16120f }),
    )
    top.rotation.x = -Math.PI / 2
    top.position.y = 0.016
  }
  const mesh = kit.finish().geometry.surface
  const tint = mesh.getAttribute('tint')
  const color = new T.Color()
  for (let j = 0; j < tint.count; j++) {
    color.fromBufferAttribute(tint, j).convertSRGBToLinear()
    tint.setXYZ(j, color.r, color.g, color.b)
  }
  mesh.setAttribute('color', tint)
  const body = new T.Mesh(
    mesh,
    new T.MeshPhongMaterial({ vertexColors: true, specular: 0x332f27, shininess: 26, emissive: 0x0d0907 }),
  )
  if (top) body.add(top)
  return { body, height }
}
export function collectibles(atlas) {
  const cache = new Map()
  const active = new Map()
  const sparkle = paper(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 31)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.13, '#ffc979b0')
    g.addColorStop(0.42, '#f9c98631')
    g.addColorStop(1, '#de9c6500')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const glint = new T.SpriteMaterial({ map: sparkle, depthWrite: false, blending: T.AdditiveBlending })
  return function update(scene, options, time) {
    const ids = new Set()
    for (const o of options) {
      if (!o.item) continue
      const id = o.item + '-' + o.key
      ids.add(id)
      let part = active.get(id)
      if (!part) {
        if (!cache.has(o.item)) cache.set(o.item, model(o.item, atlas))
        const { body, height } = cache.get(o.item)
        const obj = body.clone()
        const glow = new T.Sprite(glint)
        glow.position.set(0, height + 0.038, 0)
        obj.add(glow)
        part = { obj, glow }
        active.set(id, part)
      }
      part.obj.position.set(o.x, o.y + 0.003, o.z)
      part.obj.rotation.y = o.yaw
      const size = 0.052 + 0.094 * Math.pow(Math.max(0, Math.sin(time * 2 + o.z * 0.7)), 5)
      part.glow.scale.setScalar(size)
      if (part.obj.parent !== scene) scene.add(part.obj)
    }
    for (const [key, { obj }] of active)
      if (!ids.has(key)) {
        obj.removeFromParent()
        active.delete(key)
      }
  }
}
