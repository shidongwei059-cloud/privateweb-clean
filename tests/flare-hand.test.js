import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { attack, loadout, pryDuration, restoreGear } from '../src/game/equipment.js'
import { flareHand } from '../src/render/flare-hand.js'
import { hinge, breech, muzzle } from '../src/render/flare-model.js'

const ready = { ...loadout(2), torch: true, lastFire: -5, nextShot: 0 }

function fire(mode, upgraded = false, daily) {
  const p = { ...ready }
  const state = { time: 0, mode, flags: { gun: upgraded }, enemies: [], daily }
  assert.equal(attack(state, p).type, 'shot')
  return p
}

// Capture the transforms sent to the GPU, including the single indexed
// arm draw. No WebGL context is necessary for the game logic suite.
function fixture() {
  const pistol = flareHand()
  let frame, cleared
  const renderer = {
    domElement: { width: 1280, height: 720 },
    autoClear: true,
    clearDepth() {
      cleared = true
    },
    render(scene, camera) {
      assert.ok(cleared)
      assert.equal(this.autoClear, false)
      scene.updateMatrixWorld()
      const [arm, smoke] = scene.children
      const u = arm.material.uniforms
      frame = {
        arm,
        smoke,
        u,
        camera,
        g: arm.geometry,
        tip: muzzle.clone().applyMatrix4(u.barrel.value).applyMatrix4(arm.matrixWorld).project(camera),
      }
    },
  }
  function pose(time, props = {}, settings, motion) {
    frame = null
    cleared = false
    const shown = pistol.draw(renderer, { time }, { ...ready, ...props }, settings, motion)
    assert.equal(!!shown, !!frame)
    assert.equal(!!frame, cleared)
    assert.ok(renderer.autoClear)
    return frame
  }
  return { pistol, renderer, pose }
}

test('flare hand batches the grip, garment and moving hardware and preserves the room color', () => {
  const { pose, renderer, pistol } = fixture()
  assert.ok(!pistol.draw(renderer, null, ready))
  assert.ok(!pistol.draw(renderer, { time: 0 }, null))
  for (const props of [
    { weapon: 'bar' },
    { down: true },
    { offline: true },
    { hidden: true },
    { room: 'refuge' },
    { pryTarget: 'counter' },
    { lastPry: 0 },
  ])
    assert.equal(pose(0.5, props), null)
  const { arm, g, smoke } = pose(0)
  assert.ok(!smoke.visible)
  assert.equal(g.groups.length, 0)
  const { detailed, simple } = g.userData
  assert.ok(detailed.total < 3 * 12000 && detailed.total > g.drawRange.count)
  assert.ok(simple.total < detailed.total * 0.6)
  pose(0, {}, {}, { lo: true })
  assert.equal(g.drawRange.start, simple.start)
  assert.equal(g.drawRange.count, simple.arm)
  assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
  for (const attr of Object.values(g.attributes)) assert.ok(attr.array.every(Number.isFinite))
  const old = { ammo: 0, lastFire: -5 }
  restoreGear({ flags: {}, difficulty: 'normal' }, old)
  assert.equal(pose(1, old).arm, arm)
  renderer.render = () => {
    throw Error('context lost')
  }
  assert.throws(() => pose(0), /context lost/)
  assert.ok(renderer.autoClear)
})

test('the hinge stays pinned and the spent case tumbles free for each issued cooldown', () => {
  const { pose } = fixture()
  const identity = new Matrix4()
  for (const p of [fire('story'), fire('film', true), fire('challenge'), fire('challenge', false, 1)]) {
    const at = (fraction) => pose(p.nextShot * fraction, p)
    const { u, g } = at(0.34)
    assert.ok(hinge.clone().applyMatrix4(u.barrel.value).distanceTo(hinge) < 1e-6)
    assert.ok(breech.clone().applyMatrix4(u.barrel.value).y > breech.y + 2)
    assert.ok(u.barrel.value.equals(u.shell.value))
    assert.equal(g.drawRange.count, g.userData.detailed.total)
    const { smoke } = at(0.43)
    assert.ok(smoke.visible)
    const caseBase = breech.clone().applyMatrix4(u.shell.value)
    assert.ok(caseBase.distanceTo(breech.clone().applyMatrix4(u.barrel.value)) > 4)
    at(0.768)
    assert.ok(u.shell.value.equals(u.barrel.value))
    assert.equal(g.drawRange.count, g.userData.detailed.total)
    at(1)
    assert.ok(u.barrel.value.equals(identity))
    assert.equal(g.drawRange.count, g.userData.detailed.arm)
    // The last shot still ejects but never shows a fresh round.
    pose(0.34 * p.nextShot, { ...p, ammo: 0 })
    assert.equal(g.drawRange.count, g.userData.detailed.total)
    pose(0.768 * p.nextShot, { ...p, ammo: 0 })
    assert.equal(g.drawRange.count, g.userData.detailed.arm)
    pose(p.nextShot, { ...p, ammo: 0 })
    assert.ok(u.hammer.value.elements[6] < 0)
  }
})

test('fast reload hides the case exchange on phones, desktop and ultrawide during a turn', () => {
  const { pose, renderer } = fixture()
  const shot = fire('challenge', false, 1)
  const v = new Vector3()
  for (const [width, height, isTouch] of [
    [1280, 720, false],
    [2304, 720, false],
    [844, 390, true],
    [568, 320, true],
    [390, 844, true],
  ]) {
    renderer.domElement = { width, height }
    const { tip } = pose(0, {}, {}, { isTouch })
    assert.ok(tip.x > -0.72 && tip.x < -0.13 && tip.y > -0.88 && tip.y < -0.16)
    for (const turn of [-1, 1])
      for (const progress of [0.71999, 0.72001]) {
        const t = shot.nextShot * progress
        pose(t - 0.016, shot)
        const { arm, g, camera, u } = pose(
          t,
          { ...shot, yaw: 0.12 * turn, pitch: 0.12 * turn },
          {},
          { isTouch, sway: 1.25, bob: -1.25 },
        )
        const range = g.drawRange.start ? g.userData.simple : g.userData.detailed
        assert.equal(g.drawRange.count, range.total)
        for (let i = range.start + range.arm; i < range.start + range.total; i++) {
          v.fromBufferAttribute(g.attributes.position, g.index.getX(i))
          v.applyMatrix4(u.shell.value).applyMatrix4(arm.matrixWorld).project(camera)
          assert.ok(v.y < -1 || v.x < -1)
        }
      }
  }
})

test('motion and flash limits, stowing, prying and a shot during the draw do not revive stale effects', () => {
  const { pose } = fixture()
  const shot = fire('film')
  const base = pose(0).arm.position.clone()
  const { u, smoke } = pose(0.09, shot)
  assert.ok(smoke.visible && u.light.value.w > 0.25)
  const particles = smoke.geometry
  assert.ok(particles.attributes.position.array.every(Number.isFinite))
  const full = particles.drawRange.count
  assert.ok(full > 0 && full <= particles.index.count)
  pose(0.09, shot, {}, { lo: true })
  assert.ok(particles.drawRange.count < full)
  pose(0.05, shot, { flashes: false }, { flash: 0.84 })
  assert.equal(u.light.value.w, 0)
  assert.ok(u.light.value.z <= 0.09)
  for (let i = 0; i < particles.drawRange.count; i++)
    assert.equal(particles.attributes.info.getX(particles.index.getX(i)), 0)
  const reduced = pose(0.58, shot, { motion: false }, { sway: 1, bob: 1 })
  assert.ok(reduced.arm.position.distanceTo(base) < 0.01)
  assert.ok(!smoke.visible && u.barrel.value.equals(new Matrix4()))
  assert.ok(pose(0.48, { ...shot, lastSwap: 0.48 }).arm.position.y < base.y - 10)
  assert.ok(!smoke.visible && u.barrel.value.equals(new Matrix4()))
  assert.ok(pose(pryDuration, { lastPry: 0 }).arm.position.y < base.y - 10)
  assert.ok(pose(0.05, { ...shot, lastSwap: 0 }).arm.position.y >= base.y)
  pose(1, { torch: false }, {}, { haunt: 1 })
  assert.ok(u.light.value.x < 0.5 && u.opacity.value < 0.12)
})

test('a skipped frame resolves the same ejection pose and the grip settles after turning', () => {
  const { pose } = fixture()
  const shot = fire('challenge')
  const t = shot.nextShot * 0.436
  const skipped = pose(t, shot)
  const airborne = skipped.u.shell.value.clone()
  const smoke = skipped.smoke.geometry.attributes.position.array.slice(0, 12)
  assert.ok(skipped.smoke.visible)
  for (let i = 0; i < 30; i++) pose((t * i) / 30, shot)
  const playing = pose(t, shot)
  assert.ok(airborne.equals(playing.u.shell.value))
  assert.deepEqual(playing.smoke.geometry.attributes.position.array.slice(0, 12), smoke)
  const base = pose(3).arm.position.x
  const turn = { yaw: Math.PI * 0.5 }
  assert.ok(pose(3.016, turn).arm.position.x > base + 0.1)
  for (let i = 2; i < 40; i++) pose(3 + i * 0.016, turn)
  assert.ok(Math.abs(pose(3.64, turn).arm.position.x - base) < 0.01)
  assert.equal(pose(4).arm.position.x, base)
})
