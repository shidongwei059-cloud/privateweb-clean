import test from 'node:test'
import assert from 'node:assert/strict'
import { asPoint, bearing, dist, free, layouts } from '../src/game/world.js'
import { inReach, targeting } from '../src/game/actions.js'
import { mapRoute } from '../src/game/map-route.js'

// A player sliding around the furniture can fit where grid cells cannot.
const recesses = {
  home: { x: 2.474, z: 4.588 },
  office: { x: 1.456, z: -3.794 },
  ward: { x: 1.82, z: -3.509 },
  laundry: { x: -2.0735, z: -4.2 },
}

for (const [room, { spots, spawn }] of Object.entries(layouts)) {
  test('map route reaches every interaction from spawn and each other approach in ' + room, () => {
    const [x, z] = spawn
    const starts = [{ x, z, room }]
    if (recesses[room]) starts.push({ room, ...recesses[room] })
    for (const key in spots) {
      const end = mapRoute(starts[0], key).at(-1)
      starts.push({ room, x: end.x, z: end.z })
    }
    for (const from of starts) {
      for (const [key, pos] of Object.entries(spots)) {
        const route = mapRoute(from, key)
        assert.equal(route[0], from, key)
        for (let i = 1; i < route.length; i++) {
          const a = route[i - 1],
            b = route[i]
          const n = Math.ceil(dist(a, b) * 100)
          for (let j = 0; j <= n; j++) {
            const t = n ? j / n : 0
            assert.ok(free(room, a.x + t * (b.x - a.x), a.z + t * (b.z - a.z)), key)
          }
        }
        const item = { ...asPoint(pos), key, door: /^4\d\d$/.test(key) }
        const end = route.at(-1)
        const player = { room, x: end.x, z: end.z, yaw: bearing(end, item), pitch: 0 }
        assert.ok(inReach(player, item), key)
        assert.equal(targeting(null, player, [item]), item)
      }
    }
  })
}

test('a hidden or downed investigator gets no walking directions', () => {
  const p = { room: 'hall', x: 0, z: 0 }
  assert.deepEqual(mapRoute({ ...p, hidden: true }, '404'), [])
  assert.deepEqual(mapRoute({ ...p, down: true }, '404'), [])
})
