import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layouts } from '../src/game/world.js'
import { spatialCue } from '../src/ui/foley.js'

function listen(name, listener, source) {
  let event
  spatialCue(
    {
      cue: (key, pan, amount, point) => {
        event = { key, pan, amount, ...point }
      },
    },
    name,
    listener,
    source,
  )
  return event
}

test('a ringing phone stays on the desk when the listener turns', () => {
  const p = { room: 'office', x: 0, z: 2.2, yaw: 0 }
  const phone = listen('ring', p)
  const [x, , z] = layouts.office.spots.omen
  assert.equal(phone.source.x, x)
  assert.equal(phone.source.z, z)
  assert.ok(phone.pan > 0)
  const behind = phone.locate({ ...p, yaw: Math.PI })
  assert.ok(behind.pan < 0)
  assert.ok(behind.cutoff < phone.cutoff)
  assert.equal(phone.amount, behind.amount)
})

test('a blocked route attenuates and muffles footsteps, with distance and hiding applied separately', () => {
  const p = { room: 'home', yaw: 0, x: 1.46, z: 0.6 }
  const open = listen('step', p, { x: p.x, z: -2.2 })
  const blocked = listen('step', { ...p, x: -0.3 }, { x: -0.3, z: -2.2 })
  assert.ok(blocked.amount < open.amount)
  assert.ok(blocked.cutoff < open.cutoff)
  assert.ok(listen('step', p, { x: p.x, z: 0 }).amount > open.amount)
  const hidden = open.locate({ ...p, hidden: true })
  assert.ok(hidden.amount < open.amount)
  assert.ok(hidden.cutoff < open.cutoff)
  assert.equal(listen('step', p, { room: 'hall', x: 0, z: 0 }), undefined)
})

test('the courtyard apparition stays outside the railing and attacks follow their source', () => {
  const p = { room: 'hall', x: 0, z: 0, yaw: 0 }
  const procession = listen('procession', p, { x: -6.2, z: -4 })
  assert.ok(procession.pan < 0)
  assert.ok(procession.locate({ ...p, yaw: Math.PI }).pan > 0)
  const threat = { x: 0.71, z: -0.14 }
  const attack = listen('lunge', p, threat)
  assert.ok(attack.pan > 0)
  threat.x *= -1
  assert.ok(attack.locate(p).pan < 0)
})
