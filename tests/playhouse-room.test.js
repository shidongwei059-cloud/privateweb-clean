import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector4 } from 'three'
import { createGame } from '../src/game/engine.js'
import { filmAnswer, props } from '../src/game/film.js'
import { rooms, navigation, free, radius } from '../src/game/world.js'
import { buildRoom } from '../src/render/room-model.js'
import { createPlayhouse } from '../src/render/playhouse.js'

const venues = ['foyer', 'booth', 'wings']
test('there is no isolated walkable space behind the ticket office, projectors or costume rails', () => {
  for (const id of venues) {
    const [x, z] = rooms[id].layout.spawn
    const grid = navigation(id)
    const nodes = new Set([grid.near({ x, z })])
    for (const node of nodes) for (const next of node.next) nodes.add(next)
    assert.equal(nodes.size, grid.pool.length, id)
  }
})

// Record only text in the puzzle cells. The fixed illustrations use Path2D
// in the browser and have no effect on the solutions.
function canvas(text = []) {
  const ctx = {
    fillText(value) {
      text.push(value)
    },
  }
  for (const key of [
    'save',
    'restore',
    'translate',
    'scale',
    'rotate',
    'beginPath',
    'rect',
    'clip',
    'ellipse',
    'fill',
    'fillRect',
    'clearRect',
    'moveTo',
    'lineTo',
    'bezierCurveTo',
    'closePath',
    'stroke',
    'strokeText',
  ])
    ctx[key] = () => {}
  return { width: 2048, height: 2048, getContext: () => ctx }
}

function cameraClearance(id, geometry) {
  // Reserve an extra margin around eye height for head bob and the near plane.
  for (const g of Object.values(geometry)) {
    assert.ok(g.index.array instanceof Uint16Array)
    const { position } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i)
      if (y < 1.48 || y > 1.71) continue
      const x = position.getX(i),
        z = position.getZ(i)
      if (free(id, x, z, radius - 0.063)) assert.fail(id + ' intersects the camera at ' + [x, y, z])
    }
  }
}

test('the set follows the case on load and leaves headroom through each moving prop', (t) => {
  globalThis.document = { createElement: () => canvas() }
  t.after(() => {
    delete globalThis.document
  })
  for (const id of venues) {
    const { layout, furnish } = rooms[id]
    const room = buildRoom(id, furnish)
    assert.ok(layout.lights.length <= 6)
    assert.ok(room.labels.length <= 64)
    const text = []
    room.layout = layout
    room.labels = room.labels.filter((l) => ['夜场  开映', '配电闸码', '舞台值班表'].includes(l.text))
    room.uniforms = {
      lampRGB: { value: layout.lights.map(() => new Vector4()) },
      posters: { value: { image: canvas(text) } },
      shade: { value: { image: canvas() } },
    }
    const scene = new Scene()
    const update = createPlayhouse(id, scene, { clock: { value: 0 } }, room)
    const p = { x: 0, z: 3, entered: 0 }
    const s = createGame({ seed: 21, mode: 'film' })
    update(s, p)
    cameraClearance(id, room.geometry)
    if (id === 'foyer') assert.ok(text.includes('夜场  ' + s.case.showtime))
    if (id === 'wings')
      assert.equal(
        text
          .filter((v) => props.includes(v))
          .reverse()
          .join(''),
        filmAnswer(s, 'trunk'),
      )
    text.length = 0
    for (const key of ['openBox', 'power', 'trunk', 'curtain', 'locker', 'loaded', 'projected']) {
      s.flags[key] = true
      s[key === 'projected' ? 'projectAt' : key + 'At'] = 1
    }
    s.notes.push('reflection')
    for (const time of [1.2, 1.4, 1.78, 3]) {
      s.time = time
      update(s, p)
      cameraClearance(id, room.geometry)
    }
    if (id === 'foyer') assert.equal(text.join(''), filmAnswer(s, 'breaker'))
    update(createGame({ seed: 42, mode: 'film' }), p, { motion: false }, true)
    cameraClearance(id, room.geometry)
    update.dispose()
    assert.equal(scene.children.length, 0)
  }
})
