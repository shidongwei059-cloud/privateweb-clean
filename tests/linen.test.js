import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, Scene } from 'three'
import { act, createGame } from '../src/game/engine.js'
import { targeting } from '../src/game/actions.js'
import { furnish } from '../src/rooms/laundry.js'
import { buildRoom } from '../src/render/room-model.js'
import { createLinen } from '../src/render/linen.js'

const laundry = buildRoom('laundry', furnish)
const original = laundry.geometry.cloth.index.array
const expected = ['linenTug', 'linenPalm', 'linenMouth', 'linenDrop']

function fixture({ low = true, witnessed = new Set(), viewport = 720 } = {}) {
  const s = createGame({ seed: 127 })
  const p = s.players[1]
  Object.assign(p, { room: 'laundry', x: -0.728, z: -0.416, yaw: 0.047, pitch: 0.167 })
  const scene = new Scene()
  const cloth = new Mesh(laundry.geometry.cloth.clone(), new MeshBasicMaterial())
  scene.add(cloth)
  const room = { geometry: { cloth: cloth.geometry }, joints: laundry.joints }
  const settings = { frights: true, motion: true, flashes: true }
  const cues = []
  const linen = createLinen(
    scene,
    { viewport: { value: viewport } },
    room,
    (...args) => cues.push(args),
    witnessed,
  )
  function read() {
    assert.equal(targeting(s, p)?.key, 'omen')
    act(s, p.id, { type: 'use', target: 'omen' })
    assert.ok(s.notes.includes('laundry-omen'))
  }
  function tick(n = 1, dt = 0.09) {
    for (let i = 0; i < n; i++) linen.update(s, p, settings, low, dt)
  }
  function restored() {
    assert.equal(linen.active, false)
    assert.equal(scene.children.length, 1)
    assert.equal(scene.children[0], cloth)
    assert.deepEqual(cloth.geometry.index.array, original)
  }
  return { s, p, scene, cloth, linen, settings, cues, witnessed, tick, read, restored }
}

test('the coat waits for the note to close and the witness to look at its front', () => {
  const { p, s, settings, tick, read, restored, linen, cues } = fixture()
  tick(16)
  restored()
  read()
  tick(99, 0)
  restored()
  for (const change of [
    { yaw: Math.PI },
    { z: 2.1 },
    { z: -2.1, yaw: Math.PI },
    { pitch: -1 },
    { down: true },
    { hidden: true },
    { offline: true },
  ]) {
    const original = { ...p }
    Object.assign(p, change)
    tick(5)
    restored()
    Object.assign(p, original)
  }
  settings.frights = false
  tick(20)
  restored()
  settings.frights = true
  s.enemies.push({ room: 'laundry', born: s.time + 1, dead: 0 })
  tick(20)
  restored()
  s.enemies.length = 0
  tick(2)
  assert.equal(linen.active, true)
  p.yaw = Math.PI
  tick()
  restored()
  assert.deepEqual(cues, [])
})

test('a shared clue still requires each witness to face the garment and never makes it track them', () => {
  const fixed = fixture()
  const moving = fixture()
  for (const { s, p, tick, restored } of [fixed, moving]) {
    s.team = true
    s.players[2] = { ...p, id: '2' }
    p.yaw = Math.PI
    act(s, '2', { type: 'use', target: 'omen' })
    assert.ok(s.notes.includes('laundry-omen'))
    tick(6)
    restored()
    p.yaw = 0.047
    tick(9)
  }
  Object.assign(moving.p, { x: -1.3, yaw: Math.PI })
  for (const witness of [fixed, moving]) witness.tick(8)
  assert.equal(fixed.scene.children.length, 3)
  for (const i of [1, 2]) {
    const positions = ({ scene }) => scene.children[i].geometry.attributes.position.array
    assert.deepEqual(positions(fixed), positions(moving))
  }
  fixed.linen.dispose()
  moving.linen.dispose()
})

test('the wet cloth follows the room material, stays inside the rack and settles even on slow frames', () => {
  const { s, scene, cloth, witnessed, tick, read, restored, cues } = fixture({ low: false })
  read()
  const snapshot = structuredClone(s)
  tick(15, 0.7)
  assert.deepEqual(
    cues.map(([name]) => name),
    expected.slice(0, 3),
  )
  assert.ok(witnessed.has('coat'))
  const [, face, hand] = scene.children
  const shapes = [face.geometry, hand.geometry]
  const before = shapes.map((g) => g.attributes.position.array.slice())
  tick(18, 0)
  for (let i = 0; i < 2; i++) assert.deepEqual(shapes[i].attributes.position.array, before[i])
  const lite = new MeshBasicMaterial()
  cloth.material = lite
  tick()
  assert.equal(face.material, lite)
  assert.equal(hand.material, lite)
  const disposed = []
  for (const [i, g] of shapes.entries()) {
    g.addEventListener('dispose', () => disposed.push(g))
    const { position, normal } = g.attributes
    const width = g.index.getX(1)
    let front = -Infinity
    for (let n = 0; n < position.count; n++) {
      front = Math.max(position.getZ(n), front)
      assert.ok(
        Number.isFinite(position.getX(n) + position.getY(n) + normal.getX(n) + normal.getY(n) + normal.getZ(n)),
      )
      if (n < width || n >= position.count - width || n % width === 0 || n % width === width - 1)
        for (let k = 0; k < 3; k++) assert.equal(position.array[n * 3 + k], before[i][n * 3 + k])
    }
    assert.ok(front > (i ? -1.2 : -1.11))
    assert.ok(front < -1.023)
  }
  assert.notDeepEqual(cloth.geometry.index.array, original)
  tick(100, 0.7)
  assert.deepEqual(
    cues.map(([name]) => name),
    expected,
  )
  assert.equal(disposed.length, 2)
  assert.deepEqual(s, snapshot)
  restored()
  const reentry = fixture({ witnessed })
  reentry.read()
  reentry.tick(60)
  reentry.restored()
  assert.deepEqual(reentry.cues, [])
})

test('an enemy arriving, leaving the room or disabling scares immediately restores both original panels', () => {
  for (const action of ['enemy', 'leave', 'disable', 'down', 'dispose']) {
    const { s, p, linen, settings, tick, read, restored, cues } = fixture()
    read()
    tick(9)
    assert.equal(cues.length, 2)
    if (action === 'enemy') s.enemies.push({ room: 'laundry', dead: 0 })
    if (action === 'leave') p.room = 'hall'
    if (action === 'disable') settings.frights = false
    if (action === 'down') p.down = true
    if (action === 'dispose') linen.dispose()
    tick()
    restored()
    assert.equal(cues.length, 2)
    linen.dispose()
    restored()
  }
})

test('small viewports retain the impression with fewer triangles and a steady reduced-motion pose', () => {
  const { settings, read, tick, scene, restored, cues } = fixture({ low: false, viewport: 390 })
  settings.motion = false
  settings.flashes = false
  read()
  tick(18)
  const shapes = scene.children.slice(1).map((m) => m.geometry)
  assert.equal(shapes.length, 2)
  assert.ok(shapes.reduce((sum, g) => sum + g.index.count / 3, 0) < 25000)
  const before = shapes.map((g) => g.attributes.position.array.slice())
  tick(5)
  for (const [i, g] of shapes.entries()) {
    assert.deepEqual(g.attributes.position.array, before[i])
    const info = g.attributes.info
    for (let j = 0; j < info.count; j++) assert.ok(info.getY(j) < 2.3)
  }
  tick(36)
  assert.deepEqual(
    cues.map(([name]) => name),
    expected,
  )
  assert.ok(cues.every(([, pos, volume]) => Number.isFinite(pos.x + pos.y + pos.z) && volume < 0.6))
  restored()
})
