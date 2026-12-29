import { test } from 'node:test'
import assert from 'node:assert/strict'
import { graphiteCoverage } from '../src/ui/rubbing.js'
import { record, recollections, signDispatch, saved, write, checkpoint } from '../src/game/save.js'
import { createGame } from '../src/game/engine.js'

test('rubbing depends on the path across the stub, not the device event rate', () => {
  const fast = graphiteCoverage(),
    slow = graphiteCoverage()
  assert.equal(fast({ x: 0, y: 800 }, { x: 999, y: 800 }), 0)
  const left = { x: 16, y: 69 },
    right = { x: 945, y: 69 }
  const first = fast(left, right)
  assert.ok(first > 0 && first < 1)
  assert.equal(fast(right, left), first)
  for (let i = 0; i < 100; i++) assert.equal(fast(left, left), first)
  let amount = 0
  for (let x = 16; x < 945; x++) {
    const next = slow({ x, y: 69 }, { x: x + 1, y: 69 })
    assert.ok(next >= amount)
    amount = next
  }
  assert.equal(amount, first)
  assert.equal(fast({ x: 945, y: 209 }, { x: 16, y: 209 }), 1)
})

test('filing a statement is an archive extra and never replaces another active save or counts as a win', () => {
  write('records', null)
  assert.equal(signDispatch(), false)
  const campaign = createGame({ seed: 846 })
  campaign.status = 'won'
  campaign.ending = 'dawn'
  record(campaign)
  assert.equal(signDispatch(), false)
  record({ ...campaign, ending: 'witness', revisited: true })
  assert.equal(!!recollections().meal, false)
  assert.equal(recollections().victories, 1)
  const fresh = createGame({ seed: 119 })
  checkpoint(fresh)
  const before = saved()
  signDispatch()
  signDispatch()
  assert.deepEqual(saved(), before)
  assert.equal(recollections().dispatch, true)
  assert.equal(recollections().victories, 1)
  record({ ...campaign, team: true, ending: 'witness', flags: { redCup: true, blueCup: true } })
  assert.equal(recollections().meal, true)
  assert.equal(recollections().dispatch, true)
  assert.equal(recollections().victories, 2)
  assert.deepEqual(saved(), before)
})
