import assert from 'node:assert/strict'
import { test } from 'node:test'
import { invitationURL, joinedRoomCode } from '../src/invite.js'
import { reconnectCode } from '../src/net.js'

test('invitations share the room code and the playable address only', () => {
  const address =
    'https://player:private@play.test:3333/web/index.html?temporary=abc&quality=low&join=OLD#capture'
  const link = invitationURL('A4BC9', address)
  assert.equal(link, 'https://play.test:3333/web/?join=A4BC9')
  assert.equal(joinedRoomCode(new URL(link).search), 'A4BC9')
  assert.equal(joinedRoomCode('?join=abc12'), 'ABC12')
  assert.equal(joinedRoomCode('?join=abc12file'), '')
  assert.equal(joinedRoomCode('?bad=abc12'), '')
  assert.equal(invitationURL('bad>', address), '')
  assert.equal(
    invitationURL('KLL32', 'https://play.test//test.invalid/index.html'),
    'https://play.test//test.invalid/?join=KLL32',
  )
  for (const host of ['localhost', '127.0.0.1', '127.0.0.2', '[::1]', '0.0.0.0']) {
    assert.equal(invitationURL('KLL32', 'http://' + host + ':3000/'), '')
  }
  assert.equal(invitationURL('KLL32', 'file:///offline/index.html'), '')
})

test('a room is only suggested while the tab has an unexpired matching ticket', () => {
  const data = new Map()
  const recent = 'floor-zero:last-room'
  const key = 'floor-zero:room:MCZ64'
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage')
  try {
    Object.defineProperty(globalThis, 'sessionStorage', {
      configurable: true,
      value: { getItem: (key) => data.get(key) || null },
    })
    data.set(recent, JSON.stringify({ code: 'MCZ64', until: Date.now() + 500 }))
    assert.equal(reconnectCode(), '')
    data.set(key, 'mine')
    assert.equal(reconnectCode(), 'MCZ64')
    data.set(recent, JSON.stringify({ code: 'MCZ64', until: Date.now() - 1 }))
    assert.equal(reconnectCode(), '')
    data.set(recent, '{')
    assert.equal(reconnectCode(), '')
  } finally {
    if (prior) Object.defineProperty(globalThis, 'sessionStorage', prior)
    else delete globalThis.sessionStorage
  }
})
