import test from 'node:test'
import assert from 'node:assert/strict'
import { Figure, PI, sides, vec } from '../src/actors/rig.js'
import { arm, coat, legs, step, weddingDress } from '../src/actors/wardrobe.js'

test('clothing and hands share an indexed skin with valid joint weights and atlas coordinates', () => {
  for (const type of ['drowned', 'bride', 'ally']) {
    const g = new Figure()
    const hip = g.bone(null, 0, 0.91, 0)
    const spine = g.bone(hip, 0, 0.23, 0)
    const skull = g.bone(spine, 0, 0.393, -0.032)
    const dead = type === 'drowned'
    const bride = type === 'bride'
    for (const side of sides) {
      arm(g, spine, side, dead, bride, 1)
      if (!bride) legs(g, hip, side, dead)
    }
    if (bride) weddingDress(g, hip, spine)
    else coat(g, hip, spine, dead, 1, skull)
    const body = g.bind()
    const { position, normal, uv, skinWeight, skinIndex } = body.geometry.attributes
    assert.equal(body.geometry.groups.length, 0)
    assert.ok(body.geometry.index.array.every((i) => i < position.count))
    assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
    assert.ok(g.uv.every((n) => n >= 0 && n <= 1))
    assert.ok(skinIndex.array.every((i) => i < g.bones.length))
    assert.equal(position.count, uv.count)
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(1 - skinWeight.getX(i) - skinWeight.getY(i)) < 1e-6)
    }
  }
})

test('each apparition spreads its fingers before closing on the target, then relaxes on death', () => {
  for (const dead of [true, false])
    for (const side of sides) {
      const g = new Figure()
      const spine = g.bone(null, 0, 0, 0)
      const { hand, flex } = arm(g, spine, side, dead, !dead, 0)
      assert.equal(hand.children.length, 5)
      const span = (attack, dying = 0) => {
        flex({ time: 2, attack, dying, fear: 1, speed: 0, hit: 0 })
        spine.updateMatrixWorld(true)
        const joints = hand.children.map((finger) => finger.children[0].getWorldPosition(vec()))
        return joints[0].distanceTo(joints[3])
      }
      assert.ok(span(0.4) > span(0.77) + 0.018)
      assert.equal(span(0.4, 1), span(0.77, 1))
    }
})

test('the weight-bearing sole, toe and heel stay grounded through a stride, a kneel and a fall', () => {
  for (const side of sides) {
    const g = new Figure()
    const hip = g.bone(null, 0, 0.91, 0)
    const pose = legs(g, hip, side, false)
    const body = g.bind()
    const p = vec()
    const ground = (amount, phase, fall, low) => {
      const height = 0.903 - (0.031 + 0.029 * Math.cos(2 * phase)) * amount
      hip.position.y = height * (1 - low - fall) + 0.42 * low + 0.134 * fall
      hip.rotation.x = 1.58 * fall
      pose.amount = amount
      step(side, pose, height, phase, false, fall, low)
      body.updateMatrixWorld(true)
      body.skeleton.update()
      let bottom = Infinity
      for (let i = 0; i < body.geometry.attributes.position.count; i++) {
        bottom = Math.min(bottom, body.getVertexPosition(i, p).y)
      }
      return bottom
    }
    for (let i = 0; i <= 12; i++) {
      const f = i / 12
      assert.ok(Math.abs(ground(1, PI + f * PI, 0, 0)) < 0.002)
      assert.ok(Math.abs(ground(0, 0, 0, f)) < 0.002)
      assert.ok(Math.abs(ground(0, 0, f, 0)) < 0.002)
    }
    assert.ok(ground(1, PI / 2, 0, 0) > 0.04)
  }
})
