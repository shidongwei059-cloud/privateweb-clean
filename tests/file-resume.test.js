import test from 'node:test'
import assert from 'node:assert/strict'

test('a file reload right after changing options keeps both subtitle switches, even without web storage', async (t) => {
  const listeners = new EventTarget()
  const history = {
    state: { unrelated: true },
    replaceState(state) {
      this.state = structuredClone(state)
    },
  }
  const storage = {
    getItem() {
      throw new Error('Storage disabled')
    },
    setItem() {
      throw new Error('Storage disabled')
    },
  }
  const globals = {
    history,
    location: { protocol: 'file:' },
    localStorage: storage,
    document: listeners,
    addEventListener: listeners.addEventListener.bind(listeners),
    matchMedia: () => ({ matches: false }),
  }
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key)
    Object.defineProperty(globalThis, key, { configurable: true, value })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, key, previous)
      else delete globalThis[key]
    })
  }
  const first = await import('../src/game/save.js?first')
  first.write('preferences', { caption: false, volume: 0.3 })
  assert.equal(first.preferences().dialogue, false, 'the old shared switch still mutes both channels')
  for (const volume of [0.25, 0.28, 0.32]) {
    first.write('preferences', { caption: false, dialogue: true, volume })
  }
  listeners.dispatchEvent(new Event('pagehide'))
  assert.equal(history.state.unrelated, true)
  const next = await import('../src/game/save.js?reloaded')
  assert.equal(next.preferences().volume, 0.32)
  assert.equal(next.preferences().dialogue, true)
  assert.equal(next.preferences().caption, false)
  next.write('preferences', { caption: true, dialogue: false, volume: 0.61 })
  listeners.hidden = true
  listeners.dispatchEvent(new Event('visibilitychange'))
  const last = await import('../src/game/save.js?restored')
  assert.equal(last.preferences().volume, 0.61)
  assert.equal(last.preferences().dialogue, false)
  assert.equal(last.preferences().caption, true)
  listeners.dispatchEvent(new Event('pagehide'))
})
