import test from 'node:test'
import assert from 'node:assert/strict'
import { TextureLoader, Texture, Vector3, Scene } from 'three'
import { prepareUsher, rememberUsher, createUsher } from '../src/actors/usher.js'
import { cast } from '../src/render/cast.js'
import { createGame } from '../src/game/engine.js'

function textures(t) {
  const released = []
  t.mock.method(TextureLoader.prototype, 'load', (url) => {
    const texture = new Texture()
    if (url.includes('/usher')) texture.addEventListener('dispose', () => released.push(url))
    return texture
  })
  return released
}

function pose(a, options, dt = 0) {
  a.update(dt, options)
  a.root.updateMatrixWorld(true)
  a.body.skeleton.update()
  return a.skull.localToWorld(new Vector3(0, 0.096, -0.091))
}

test('usher worker data matches the local rig and survives a second transfer', (t) => {
  const packet = prepareUsher()
  const cached = structuredClone(packet.data, { transfer: packet.transfer })
  assert.ok(packet.transfer.every((b) => !b.byteLength))
  const released = textures(t)
  const local = createUsher()
  rememberUsher(cached)
  const a = createUsher()
  const geo = a.body.geometry,
    working = local.body.geometry
  const rig = (actor) => actor.body.skeleton.bones.map((b) => [b.parent?.idInRig, b.rest.toArray()])
  assert.deepEqual(rig(a), rig(local))
  assert.deepEqual(geo.index.array, working.index.array)
  assert.equal(geo.index.array, cached.index)
  for (const [key, attr] of Object.entries(geo.attributes)) {
    assert.deepEqual(attr.array, working.attributes[key].array)
    assert.equal(attr.normalized, working.attributes[key].normalized)
    assert.ok(attr.array.every(Number.isFinite), key)
  }
  const { position, skinIndex, skinWeight } = geo.attributes
  assert.ok(position.count < 65536)
  assert.ok(geo.index.array.every((i) => i < position.count))
  const boneCount = a.body.skeleton.bones.length
  assert.ok(skinIndex.array.every((i) => i < boneCount))
  const weights = skinWeight.array
  for (let i = 0; i < weights.length; i += 4)
    assert.equal(weights[i] + weights[i + 1] + weights[i + 2] + weights[i + 3], 65535)

  const full = geo.drawRange.count
  a.detail(7, 720)
  assert.equal(geo.drawRange.start, full)
  assert.equal(geo.drawRange.count % 3, 0)
  assert.ok(geo.drawRange.count > full * 0.15 && geo.drawRange.count < full * 0.4)
  assert.equal(working.drawRange.start, 0)
  a.detail(2.65, 720)
  assert.equal(geo.drawRange.start, full)
  a.detail(0.29, 320)
  assert.deepEqual(geo.drawRange, { start: 0, count: full })

  const again = prepareUsher()
  structuredClone(again.data, { transfer: again.transfer })
  assert.ok(geo.index.array.length > full)
  const scene = new Scene()
  scene.add(a.root)
  let disposed = 0
  for (const mesh of [a.body, a.shadow])
    for (const resource of [mesh.material, mesh.geometry])
      resource.addEventListener('dispose', () => disposed++)
  a.dispose()
  a.dispose()
  assert.equal(disposed, 4)
  assert.equal(a.root.parent, null)
  assert.ok(pose(local, {}).y > 1.8)
  assert.equal(released.length, 0)
  local.dispose()
  assert.equal(new Set(released).size, 2, 'release the skin and ticket atlases with the last usher')
})

test('the light holds the exact stride while the head trembles, then breaks into a sprint', (t) => {
  textures(t)
  const a = createUsher()
  const { body, skull } = a
  const hip = skull.parent.parent
  const feet = body.skeleton.bones.filter((b) => b.rest.y < 0.16)
  const planted = () => [hip, ...feet].flatMap((b) => b.matrixWorld.toArray())
  const soleIndices = []
  const { position } = body.geometry.attributes
  for (let i = 0; i < position.count; i++) if (position.getY(i) < 0.13) soleIndices.push(i)
  const point = new Vector3()
  const stride = (speed, enraged, start = 0) => {
    for (let i = 0; i < 45; i++) {
      pose(a, { time: start + i / 45, speed, enraged }, 1 / 45)
      let lowest = Infinity
      for (const j of soleIndices) lowest = Math.min(lowest, body.getVertexPosition(j, point).y)
      assert.ok(Math.abs(lowest) < 0.001, 'one sole must contact the floor')
    }
  }
  stride(1.64, 0)
  const moving = planted()
  pose(a, { time: 1, frozen: 0.01 }, 1 / 60)
  assert.deepEqual(planted(), moving)
  const paused = skull.rotation.z
  let quiet = 0,
    warning = 0
  for (let i = 0; i < 50; i++) {
    pose(a, { time: 1 + i / 25, speed: 0, gazeX: 0.42, frozen: 0.02 + (0.98 * i) / 49 }, 1 / 25)
    assert.deepEqual(planted(), moving)
    const shake = Math.abs(skull.rotation.z - paused)
    if (i < 18) quiet = Math.max(quiet, shake)
    if (i > 38) warning = Math.max(warning, shake)
  }
  assert.ok(quiet < 0.02 && warning > 0.12)
  pose(a, { time: 3, frozen: 0.96, hit: 0.58 }, 1 / 30)
  assert.deepEqual(planted(), moving, 'a bar cannot knock the feet out of the held pose')
  pose(a, { time: 3.04, enraged: 1 }, 1 / 30)
  const windup = pose(a, { time: 3.2, enraged: 1 }, 1 / 30)
  const charging = pose(a, { time: 3.62, enraged: 1 }, 1 / 30)
  assert.ok(windup.z - charging.z > 0.14)
  stride(2.99, 1, 3.64)
  assert.notDeepEqual(planted(), moving)
  a.dispose()
})

test('jaw opens for the lunge, hands bracket the face and the flare drops the head', (t) => {
  textures(t)
  const a = createUsher()
  const { body, skull } = a
  const jaw = skull.children[0]
  const chin = () => skull.worldToLocal(jaw.localToWorld(new Vector3(0, -0.049, -0.063))).y
  const rest = pose(a, {})
  const closed = chin()
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    pose(a, { time: t * 3, attack: 0.52, fear: t, snap: t, gazeY: 0.3 })
    assert.ok(body.skeleton.boneMatrices.every(Number.isFinite))
  }
  assert.ok(closed - chin() > 0.041)
  const bridge = pose(a, { fear: 1, attack: 0.53, enraged: 1 })
  assert.ok(rest.z - bridge.z > 0.23)
  const wrists = body.skeleton.bones.filter((b) => b.children.length === 5)
  assert.equal(wrists.length, 2)
  for (const wrist of wrists) {
    const point = wrist.getWorldPosition(new Vector3())
    assert.ok(Math.abs(point.x - bridge.x) > 0.15)
    assert.ok(point.z - bridge.z > -0.083)
    assert.ok(point.distanceTo(bridge) < 0.36)
  }
  assert.ok(pose(a, { stunned: 1 }).y < rest.y - 0.21)
  assert.ok(pose(a, {}).distanceTo(rest) < 1e-6)
  assert.ok(Math.abs(chin() - closed) < 1e-6)
  a.dispose()
})

test('the cinema strike reaches the player without moving the floor shadow or clipping the camera', (t) => {
  textures(t)
  const events = []
  const group = cast({
    lunge() {
      events.push('lunge')
    },
    land() {
      events.push('land')
    },
  })
  const game = createGame({ mode: 'film' })
  const me = game.players[1]
  Object.assign(me, { room: 'cinema', x: 0, z: 5, yaw: 0, pitch: 0, torch: true })
  game.time = 11.62
  game.enemies = [
    {
      id: 2,
      type: 'usher',
      room: me.room,
      x: 0,
      z: 3.9,
      yaw: Math.PI,
      speed: 0,
      hit: 0,
      prey: me.id,
      born: 2,
      strike: 11,
      temper: 12,
    },
  ]
  const camera = new Vector3(0, 1.565, 5)
  const u = {
    eye: { value: camera },
    torchDir: { value: new Vector3(0, 0, -1) },
    bulb: { value: 1 },
    lightOn: { value: 1 },
    flareLight: { value: 0 },
    fadeDark: { value: 1 },
    viewport: { value: 720 },
  }
  const scene = new Scene()
  const frame = () => group.frame(scene, game, me, 1 / 60, u, { frights: true }, null, true)
  frame()
  frame()
  assert.deepEqual(events, ['lunge', 'land'])
  const [a] = group.actors()
  scene.updateMatrixWorld(true)
  a.body.skeleton.update()
  const bridge = a.skull.localToWorld(new Vector3(0, 0.096, -0.091))
  assert.ok(bridge.distanceTo(camera) > 0.2 && bridge.distanceTo(camera) < 0.35)
  assert.ok(Math.abs(bridge.y - camera.y) < 0.06)
  assert.ok(Math.abs(a.shadow.getWorldPosition(new Vector3()).y) < 0.01)
  const point = new Vector3()
  let nearest = Infinity
  for (let i = 0; i < a.body.geometry.attributes.position.count; i++) {
    a.body.getVertexPosition(i, point)
    point.applyMatrix4(a.body.matrixWorld)
    nearest = Math.min(nearest, camera.z - point.z)
  }
  assert.ok(nearest > 0.038)
  group.clear()
  assert.equal(a.root.parent, null)
})
