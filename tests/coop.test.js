import test from 'node:test'
import { openCase } from './coop-driver.js'

test('real co-op shares pings, clues and puzzle unlocks but not supplies', { timeout: 18000 }, async (t) => {
  await openCase(t)
})
