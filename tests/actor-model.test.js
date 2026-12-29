import test from 'node:test'
import assert from 'node:assert/strict'
import { TextureLoader, Texture, Vector3, Scene } from 'three'
import { prepareSkin, rememberSkin, figure } from '../src/actors/model.js'
import { createActor } from '../src/actors.js'
import { cast } from '../src/render/cast.js'
import { createGame } from '../src/game/engine.js'

test('a reserved teammate survives menu draws, is used once and releases resources on leaving', (t) => {
  t.mock.method(TextureLoader.prototype, 'load', () => new Texture())
  const group = cast({})
  const uniforms = {
    eye: { value: new Vector3(0, 1.56, 0) },
    torchDir: { value: new Vector3(0, 0, -1) },
    bulb: { value: 1 },
    lightOn: { value: 1 },
    flareLight: { value: 0 },
    fadeDark: { value: 1 },
    viewport: { value: 320 },
  }
  const game = createGame({
    roster: [
      { id: '1', name: 'A' },
      { id: '3', name: 'B' },
    ],
  })
  const room = new Scene()
  const render = () => group.frame(room, game, game.players[1], 1 / 60, uniforms, {}, null, true)
  const disposed = []
  function watch(variant) {
    const actor = group.standby(variant)
    actor.body.material.addEventListener('dispose', () => disposed.push(variant))
    return actor
  }
  watch(0)
  group.standby()
  assert.deepEqual(disposed, [0])
  watch(2)
  const reserved = watch(1)
  assert.equal(group.standby(1), undefined)
  const indices = reserved.body.geometry.index.array
  const count = indices.length
  const packet = prepareSkin('ally1')
  structuredClone(packet.data, { transfer: packet.transfer })
  assert.ok(count > 0)
  assert.equal(indices.length, count)
  group.clear()
  assert.deepEqual([...group.actors()], [])
  assert.deepEqual(disposed, [0, 2])
  game.players[3].z = -2
  render()
  assert.ok([...group.actors()][0] === reserved)
  render()
  assert.equal([...group.actors()].length, 1)
  game.players[3].room = 'home'
  render()
  assert.deepEqual([...group.actors()], [])
  assert.deepEqual(disposed, [0, 2, 1])
  watch(3)
  render()
  group.clear()
  assert.deepEqual(disposed, [0, 2, 1, 3])
})

test('worker skins match the rig, including all expressions and the veiled morph', (t) => {
  t.mock.method(TextureLoader.prototype, 'load', () => new Texture())
  for (const id of ['drowned', 'bride', 'patient', 'ally0', 'ally1', 'ally2', 'ally3']) {
    const ally = id.startsWith('ally')
    const type = ally ? 'ally' : id,
      variant = ally ? Number(id.at(-1)) : 0
    const { g } = figure(type, variant)
    const geo = g.geometry()
    const { data, transfer } = prepareSkin(id)
    const cached = structuredClone(data, { transfer })
    assert.ok(transfer.every((b) => b.byteLength === 0))
    rememberSkin(id, cached)
    const second = figure(type, variant)
    assert.equal(second.g.pos.length, 0)
    assert.deepEqual(
      second.g.bones.map((b) => [b.parent?.idInRig, b.position.toArray()]),
      g.bones.map((b) => [b.parent?.idInRig, b.position.toArray()]),
    )
    const actor = createActor(type, variant)
    const next = actor.body.geometry
    assert.equal(next.index.array.length, geo.index.array.length)
    assert.deepEqual(next.index.array, geo.index.array)
    for (const [key, attr] of Object.entries(next.attributes)) {
      assert.deepEqual(attr.array, geo.attributes[key].array)
      assert.equal(attr.normalized, geo.attributes[key].normalized)
    }
    if (type === 'bride') {
      for (const key of ['position', 'normal'])
        assert.deepEqual(next.morphAttributes[key][0].array, geo.morphAttributes[key][0].array)
    }
    const full = next.drawRange.count
    assert.equal(next.drawRange.start, 0)
    actor.detail(7, 720)
    assert.equal(next.drawRange.start, full)
    const far = next.drawRange.count
    assert.equal(far % 3, 0)
    assert.ok(far > 0.165 * full && far < 0.45 * full)
    assert.ok(next.index.array.every((i) => i < geo.attributes.position.count))
    assert.equal(geo.drawRange.start, 0)
    actor.detail(2.65, 720)
    assert.equal(next.drawRange.start, full, 'small camera movements must not toggle a distant mesh')
    actor.detail(0.25, 240)
    assert.equal(next.drawRange.start, 0)
    assert.equal(next.drawRange.count, full)
    actor.dispose()
    geo.dispose()
  }
})

test('neck, wrists and expression return to rest after contorted poses', (t) => {
  t.mock.method(TextureLoader.prototype, 'load', () => new Texture())
  for (const type of ['drowned', 'bride', 'patient']) {
    const actor = createActor(type)
    const bones = actor.body.skeleton.bones
    const pose = (options) => {
      actor.update(0, options)
      actor.root.updateMatrixWorld(true)
      return bones.flatMap((b) => b.matrixWorld.toArray())
    }
    const rest = pose({})
    for (let i = 0; i <= 16; i++) {
      const a = i / 16
      assert.ok(pose({ time: a * 4, backwards: a }).every(Number.isFinite))
      assert.ok(pose({ time: a, attack: 0.46, fear: a, veil: a, snap: a, gazeY: 0.31 }).every(Number.isFinite))
    }
    const bridge = actor.skull.localToWorld(new Vector3(0, 0.096, -0.091))
    const tips = bones.filter((b) => b.children.length === 5)
    assert.equal(tips.length, 2)
    for (const wrist of tips) {
      const p = wrist.getWorldPosition(new Vector3())
      assert.ok(Math.abs(p.x - bridge.x) > 0.14)
      assert.ok(p.distanceTo(bridge) < 0.36)
      assert.ok(p.z - bridge.z > -0.083)
    }
    const recovered = pose({})
    assert.ok(rest.every((v, i) => Math.abs(v - recovered[i]) < 1e-6))
    actor.dispose()
  }
})
