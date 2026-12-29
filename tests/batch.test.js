import { lightGrid } from '../src/render/grid.js'
import { prepareBake } from '../src/render/baked.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, PlaneGeometry, BufferGeometry, BufferAttribute, Matrix4, Color } from 'three'
import { part, batch, shapePool } from '../src/render/batch.js'

test('one assembly preserves placement, normals, index offsets and paint without mutating templates', () => {
  const shape = shapePool()
  const box = shape('box', [3, 2, 1])
  assert.equal(shape('box', [3, 2, 1]), box)
  assert.notEqual(shape('box', [1, 2, 3]), box)
  const plane = new PlaneGeometry(1, 1).toNonIndexed()
  const base = new BoxGeometry(3, 2, 1)
  const matrix = new Matrix4().makeRotationY(0.636).scale({ x: 3, y: 2, z: 0.21 }).setPosition(5.2, 2, 5)
  const expected = base.clone().applyMatrix4(matrix)
  const first = part(box, matrix, new Color(0xd85208), 3, 0.125)
  const second = part(plane, matrix.identity(), 0xd8660b, 8, 2)
  const output = batch([first, second])
  const n = box.attributes.position.count
  assert.deepEqual(box.attributes.position.array, base.attributes.position.array)
  for (const key of ['position', 'normal', 'uv']) {
    const a = output.attributes[key].array,
      b = expected.attributes[key].array
    assert.deepEqual(a.slice(0, b.length), b)
    assert.deepEqual(a.slice(b.length), plane.attributes[key].array)
  }
  const { tint, info } = output.attributes
  assert.deepEqual(Array.from(tint.array.slice(0, 3)), [0xd8, 0x52, 0x08])
  assert.equal(tint.getY(n), 0x66 / 255)
  assert.equal(info.getX(n), 8)
  assert.equal(info.getY(n - 1), 0.125)
  assert.deepEqual(Array.from(output.index.array), [...box.index.array, n, n + 1, n + 2, n + 3, n + 4, n + 5])
  assert.ok(output.index.array instanceof Uint16Array)
  assert.ok(output.boundingSphere.radius > 3)
})
test('large assembled scenes cannot wrap indices or use the reserved restart value', () => {
  const source = new BufferGeometry()
  const points = new Float32Array(32769 * 3)
  source.setAttribute('position', new BufferAttribute(points, 3))
  source.setAttribute('normal', new BufferAttribute(new Float32Array(points.length), 3))
  const p = part(source, new Matrix4(), 0, 0, 0)
  const output = batch([p, p])
  assert.ok(output.index.array instanceof Uint32Array)
  assert.equal(output.index.array.at(-1), 65537)
})

test('lamp sampling preserves the lightmap border, winding and articulated faces', () => {
  const panel = new PlaneGeometry(3.6, 2)
  const other = new PlaneGeometry(2.1, 3.3)
  const g = batch([
    part(panel, new Matrix4(), 0x256dab, 1, 0.375),
    part(other, new Matrix4().makeTranslation(5, 0, 0), 0xab4211, 4, 0.18),
  ])
  const room = { surface: g }
  const { charts } = prepareBake('home', room)
  const joints = { door: { ranges: [{ group: 'surface', start: 4, count: 4 }] } }
  const border = g.attributes.bakeUV.array.slice(0, 16)
  const original = g.attributes.position.array.slice()
  const door = Array.from(g.index.array.slice(6))
  lightGrid(room, joints, charts)
  const { position, normal, uv, bakeUV, info, tint } = g.attributes
  assert.deepEqual(position.array.slice(0, 24), original)
  assert.deepEqual(bakeUV.array.slice(0, 16), border)
  assert.deepEqual(Array.from(g.index.array.slice(-6)), door)
  assert.ok(position.count > 10)
  for (let i = 8; i < position.count; i++) {
    const x = uv.getX(i),
      y = 1 - uv.getY(i)
    assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1)
    assert.ok(Math.abs(position.getX(i) - 3.6 * (x - 0.5)) < 1e-5)
    assert.ok(Math.abs(position.getY(i) - 2 * (0.5 - y)) < 1e-5)
    assert.equal(normal.getZ(i), 1)
    assert.equal(info.getX(i), 1)
    assert.equal(info.getY(i), 0.375)
    assert.equal(tint.getX(i), 0x25 / 255)
    for (let k = 0; k < 2; k++) {
      const expected = border[k] + (border[k + 2] - border[k]) * x + (border[k + 4] - border[k]) * y
      assert.ok(Math.abs(bakeUV.array[i * 2 + k] - expected) < 0.51)
    }
  }
  let twiceArea = 0
  for (let i = 0; i < g.index.count - 6; i += 3) {
    const [a, b, c] = Array.from(g.index.array.slice(i, i + 3))
    const winding =
      (position.getX(b) - position.getX(a)) * (position.getY(c) - position.getY(a)) -
      (position.getX(c) - position.getX(a)) * (position.getY(b) - position.getY(a))
    assert.ok(winding > 0)
    twiceArea += winding
  }
  assert.ok(Math.abs(twiceArea - 14.4) < 1e-5)
})
