// Run after building both formats. Browser-only controls are exercised against
// the actual output. The only fixtures are real saves produced by a playthrough.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createGameServer } from '../server.js'
import { createGame, act } from '../src/game/engine.js'
import { checkpoint, saved } from '../src/game/save.js'
import { answer, minSwitchMoves } from '../src/game/story.js'
import { layouts } from '../src/game/world.js'
import { testingPlayer } from './journey.js'

const names = process.argv.slice(2)
const test = (name) => !names.length || names.includes(name)
const qaDir = process.env.GAME_SHOTS
if (qaDir) await mkdir(qaDir, { recursive: true })
const gameServer = createGameServer()
gameServer.server.listen(0, '127.0.0.1')
await once(gameServer.server, 'listening')
const url = 'http://127.0.0.1:' + gameServer.server.address().port + '/'
const file = new URL('../offline/index.html', import.meta.url).href
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const errors = []
const waitPage = (page, name) => page.locator('#game[data-page="' + name + '"]').waitFor({ state: 'attached' })
const button = (page, key, value) =>
  page
    .locator('button[data-cmd="' + key + '"]' + (value ? '[data-value="' + value + '"]' : '') + ':visible')
    .first()
const click = (page, key, value) => button(page, key, value).click()
const shot = async (page, name) => {
  if (!qaDir) return
  await page.waitForTimeout(680)
  await page.screenshot({ path: qaDir + '/' + name + '.jpg', type: 'jpeg', quality: 91 })
}
const store = 'floor-zero/v1/'

async function openPage({ touch = false, offline = false, quality = 'low', width, height } = {}) {
  const page = await browser.newPage({
    hasTouch: touch,
    isMobile: touch,
    offline,
    viewport: { width: width || (touch ? 844 : 1024), height: height || (touch ? 390 : 576) },
  })
  page.setDefaultTimeout(45000)
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 200))
      console.error(m.text().slice(0, 200))
    }
  })
  page.on('request', (req) => {
    // The single-file build starts its worker from a local Blob. It remains
    // disconnected from the network, including on first load and reload.
    if (offline && /^blob:null\/[a-f0-9-]+$/i.test(req.url())) return
    if (!req.url().startsWith(offline ? file : url) && !req.url().startsWith('data:'))
      errors.push('Unexpected request: ' + req.url().slice(0, 100))
  })
  await page.addInitScript(
    ({ store, quality }) => {
      if (!localStorage.getItem(store + 'preferences')) {
        localStorage.setItem(store + 'preferences', JSON.stringify({ quality, difficulty: 'calm' }))
      }
    },
    { store, quality },
  )
  await page.goto(offline ? file : url)
  await waitPage(page, 'menu')
  return page
}

async function throughEntry(touch) {
  const page = await openPage({ touch, offline: !touch })
  const key = (op) => page.keyboard.press(op)
  const hit = (cmd, v) => (touch ? button(page, cmd, v).tap() : click(page, cmd, v))
  const prefix = touch ? 'phone-' : 'file-'
  await shot(page, prefix + 'menu')
  if (!touch) {
    await hit('online')
    await page.getByText('需要联机服务器').waitFor()
    await hit('back')
  }
  await hit('story')
  await hit('start')
  await waitPage(page, 'play')
  await page.getByText('四楼外廊', { exact: true }).waitFor()
  await shot(page, prefix + 'hall')
  if (touch) {
    const cdp = await page.context().newCDPSession(page)
    const stick = await page.locator('#walk').boundingBox()
    assert.ok(stick)
    const left = { id: 0, x: stick.x + stick.width / 2, y: stick.y + stick.height * 0.21 }
    const right = { id: 1, x: 581, y: 172 }
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    // Schedule the input independently of how long a software GPU takes to
    // acknowledge the previous frame. The player uses both thumbs at once.
    await Promise.all([
      send('touchStart', [left]),
      page.waitForTimeout(150).then(() => send('touchStart', [left, right])),
      page.waitForTimeout(325).then(() => send('touchMove', [left, { ...right, x: 602 }])),
      page.waitForTimeout(1360).then(() => send('touchEnd', [])),
    ])
  } else {
    await Promise.all([page.keyboard.down('w'), page.waitForTimeout(1010).then(() => page.keyboard.up('w'))])
  }
  await shot(page, prefix + 'door')
  await page.locator('#interact:visible').filter({ hasText: '404' }).waitFor({ timeout: 3500 })
  if (touch) await page.locator('.use-btn').tap()
  else await key('e')
  await page.getByText('404 · 林家旧居', { exact: true }).waitFor()
  await page.waitForTimeout(750)
  await shot(page, prefix + 'home')
  if (touch) await page.locator('#interact').tap()
  else await key('e')
  await waitPage(page, 'read')
  await shot(page, prefix + 'photo')
  if (touch) await page.locator('.evidence footer button').tap()
  else await key('e')
  await waitPage(page, 'play')
  if (touch) await hit('journal')
  else await key('j')
  await waitPage(page, 'journal')
  await shot(page, prefix + 'map')
  await hit('journalTab', 'evidence')
  await hit('review', 'home')
  await waitPage(page, 'read')
  await hit('back')
  await hit('journalTab', 'kit')
  await page.getByText('手电筒', { exact: true }).waitFor()
  await hit('resume')
  if (touch) await hit('pause')
  else await key('p')
  await hit('options')
  await hit('toggle', 'flashes')
  await shot(page, prefix + 'settings')
  await hit('back')
  await hit('leave')
  await waitPage(page, 'menu')
  const inspectSave = () => page.evaluate((store) => JSON.parse(localStorage.getItem(store + 'journey')), store)
  const prior = await inspectSave()
  assert.equal(prior?.players?.[1]?.room, 'home', 'exiting the room should checkpoint the current position')
  assert.ok(prior.notes.includes('home'), 'missing photo in checkpoint')
  if (!touch) {
    // No mouse movement was requested during play. Clicking the journal's
    // resume button must not rotate the viewpoint as the browser re-locks.
    const [, , yaw, pitch] = layouts.home.spawn
    assert.ok(Math.abs(prior.players[1].yaw - yaw) < 1e-5, 'relocking changed horizontal view')
    assert.ok(Math.abs(prior.players[1].pitch - pitch) < 1e-5, 'relocking changed vertical view')
  }
  assert.equal(await button(page, 'continue').count(), 1)
  if (!touch) {
    // Reproduce Chromium's occasional fresh storage area for a reloaded
    // file URL. Only this isolated Playwright context is touched.
    await page.evaluate((store) => {
      localStorage.removeItem(store + 'journey')
      sessionStorage.clear()
    }, store)
  }
  await page.reload()
  await waitPage(page, 'menu')
  assert.deepEqual(await inspectSave(), prior, 'browser should retain the whole save across a reload')
  await click(page, 'continue')
  await page.getByText('404 · 林家旧居', { exact: true }).waitFor()
  assert.match(await page.locator('#purpose').innerText(), /挂钟/)
  console.log('PASS', prefix, 'menu, movement, interaction, notes, journal, settings, autosave, reload')
  await page.close()
}

async function mechanisms() {
  const page = await openPage({ touch: true, offline: true, width: 740, height: 360 })
  const g = createGame({ seed: 17, difficulty: 'calm' })
  const bot = testingPlayer(g)
  const cmd = (op, value) => click(page, op, value)
  await cmd('story')
  await cmd('start')
  await page.locator('.use-btn').waitFor()
  await cmd('pause')
  await cmd('leave')
  async function restore() {
    await waitPage(page, 'menu')
    checkpoint(g)
    await page.evaluate(({ store, s }) => localStorage.setItem(store + 'journey', JSON.stringify(s)), {
      store,
      s: saved(),
    })
    await cmd('continue')
    await page.locator('#interact:visible').waitFor()
    await page.waitForTimeout(450)
  }
  const use = () => page.locator('.use-btn').tap()
  for (const room of ['home', 'office', 'ward', 'wedding', 'archive', 'laundry']) {
    bot.go(room)
    bot.use('clue')
    bot.approach('puzzle')
    await restore()
    await use()
    await waitPage(page, 'puzzle')
    await shot(page, 'device-' + room)
    const role = (k, v) =>
      page.locator('[data-role="' + k + '"]' + (v != null ? '[data-value="' + v + '"]' : ''))
    const tap = (k, v) => role(k, v).tap()
    const value = answer(g, room)
    if (room === 'home') {
      await tap('check')
      await page.locator('[data-feedback="wrong"]').waitFor()
      for (let i = g.case.fast; i >= 5; i -= 5) await tap('minute', -5)
      for (let i = 0; i < g.case.fast % 5; i++) await tap('minute', -1)
      await tap('check')
    } else if (room === 'office') {
      for (const n of minSwitchMoves(g.case.board)) await tap('switch', n)
    } else if (room === 'archive') {
      await role('tune').evaluate((el, value) => {
        el.value = value
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }, value)
      await tap('check')
    } else {
      const k = { ward: 'digit', wedding: 'candle', laundry: 'turn' }[room]
      for (const c of value) await tap(k, c)
      if (room === 'ward') await tap('check')
    }
    act(g, '1', { type: 'solve', target: 'puzzle', value })
    if (room === 'home' || room === 'office') bot.use('cache')
    else {
      await waitPage(page, 'read')
      await shot(page, 'seal-' + room)
      await cmd('back')
    }
    await waitPage(page, 'play')
    await cmd('journal')
    await cmd('journalTab', 'kit')
    if (g.flags.gun && room !== 'office') await page.getByText(/信号枪 ·/).waitFor()
    await cmd('resume')
    await cmd('pause')
    await cmd('leave')
    const flag = await page.evaluate(
      ({ store, room }) => JSON.parse(localStorage.getItem(store + 'journey')).flags[room],
      { store, room },
    )
    assert.ok(flag, 'solved mechanism not saved: ' + room)
    console.log('PASS integrated mechanism', room)
  }
  bot.go('zero')
  bot.use('valveA')
  bot.use('valveB')
  bot.approach('puzzle')
  await restore()
  await use()
  await waitPage(page, 'choice')
  await shot(page, 'choice')
  await cmd('ending', 'dawn')
  await waitPage(page, 'ending')
  await page.waitForTimeout(2200)
  await shot(page, 'dawn')
  await cmd('return')
  await waitPage(page, 'menu')
  assert.equal(await button(page, 'continue').count(), 0)
  await cmd('records')
  await cmd('memory', 'dawn')
  await page.getByText('天亮之前', { exact: true }).waitFor()
  await cmd('back')
  await cmd('back')
  await waitPage(page, 'menu')
  await cmd('challenge')
  await cmd('start')
  await page.locator('.fire-btn').tap()
  await page.locator('#bullets').filter({ hasText: '04' }).waitFor()
  await shot(page, 'challenge')
  await cmd('pause')
  await cmd('leave')
  await cmd('quit')
  await waitPage(page, 'menu')
  await page.close()
  console.log('PASS offline ending, unlocked archive, challenge, fire, quit')
}

async function transfer() {
  const a = await openPage({ offline: true })
  const g = createGame({ seed: 183, difficulty: 'calm' })
  const bot = testingPlayer(g)
  bot.go('home')
  bot.use('clue')
  bot.approach('omen')
  checkpoint(g)
  await a.evaluate(({ store, s }) => localStorage.setItem(store + 'journey', JSON.stringify(s)), {
    store,
    s: saved(),
  })
  await click(a, 'records')
  await click(a, 'saveFiles')
  await shot(a, 'export')
  const item = a.waitForEvent('download')
  await click(a, 'exportSave')
  const download = await item
  assert.match(download.suggestedFilename(), /^FloorZero-.*\.json$/)
  const bytes = await readFile(await download.path())
  await a.close()
  const b = await openPage({ touch: true, width: 667, height: 320 })
  await click(b, 'records')
  await click(b, 'saveFiles')
  const importAs = (buffer) =>
    b.locator('#importFile').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer })
  await importAs(Buffer.from('{}'))
  await b.locator('#notice').filter({ hasText: '存档无效' }).waitFor()
  await importAs(bytes)
  await waitPage(b, 'confirmImport')
  await click(b, 'back')
  assert.equal(await b.evaluate((store) => localStorage.getItem(store + 'journey'), store), null)
  await importAs(bytes)
  await waitPage(b, 'confirmImport')
  await shot(b, 'import')
  await click(b, 'applySave')
  await waitPage(b, 'play')
  await b.locator('#interact:visible').filter({ hasText: '录像' }).waitFor()
  await b.locator('.use-btn').tap()
  await waitPage(b, 'read')
  await b.locator('.cctv img').waitFor()
  await shot(b, 'evidence-cctv')
  const savedFrame = await b.locator('.cctv img').getAttribute('src')
  assert.match(savedFrame, /^data:image\/jpeg;base64,/)
  const restored = await b.evaluate((store) => JSON.parse(localStorage.getItem(store + 'journey')), store)
  assert.equal(restored.seed, g.seed)
  assert.equal(restored.videoFrame, savedFrame)
  await b.reload()
  await waitPage(b, 'menu')
  await click(b, 'continue')
  await waitPage(b, 'play')
  await click(b, 'journal')
  await click(b, 'journalTab', 'evidence')
  await click(b, 'review', 'home-omen')
  assert.equal(await b.locator('.cctv img').getAttribute('src'), savedFrame)
  await b.close()
  console.log('PASS portable offline save, validation, confirmation, mobile import and saved TV evidence')
}
async function coop() {
  const a = await openPage({ touch: true })
  const b = await openPage({ touch: true, width: 667, height: 320 })
  await click(a, 'online')
  await a.locator('#alias').fill('木棉')
  await click(a, 'createRoom')
  await waitPage(a, 'lobby')
  const code = await a.locator('.roomcode b').innerText()
  await click(a, 'invite')
  await waitPage(a, 'invite')
  await a.getByText(/同网访问/).waitFor()
  await shot(a, 'team-local-invite')
  await click(a, 'back')
  await waitPage(a, 'lobby')
  await click(b, 'online')
  await click(b, 'tab', 'join')
  await b.locator('#alias').fill('晚风')
  await b.locator('#codeInput').fill(code.toLowerCase())
  await click(b, 'joinRoom')
  await waitPage(b, 'lobby')
  await a.locator('.roster').getByText('晚风').waitFor()
  await shot(a, 'team-lobby')
  await click(a, 'hostStart')
  await Promise.all([a, b].map((p) => waitPage(p, 'play')))
  await a.locator('#teamList').getByText('晚风').waitFor()
  await b.locator('#teamList').getByText('木棉').waitFor()
  await shot(b, 'team-game')
  await click(a, 'ping')
  await b.locator('#notice').filter({ hasText: '木棉 示意集合' }).waitFor()
  await b.reload()
  await waitPage(b, 'menu')
  await b.locator('button[data-cmd="online"]').filter({ hasText: code }).waitFor()
  await click(b, 'online')
  assert.equal(await b.locator('#codeInput').inputValue(), code)
  await click(b, 'joinRoom')
  await waitPage(b, 'play')
  await b.locator('#teamList').getByText('木棉').waitFor()
  await click(a, 'pause')
  await click(a, 'leave')
  await click(a, 'quit')
  await waitPage(a, 'menu')
  await b.locator('#teamList:empty').waitFor({ state: 'attached' })
  await click(b, 'pause')
  await click(b, 'leave')
  await click(b, 'quit')
  await waitPage(b, 'menu')
  await Promise.all([a, b].map((p) => p.close()))
  console.log('PASS two independent browser clients, create, join, start, ping, refresh and rejoin, quit')
}
try {
  if (test('desktop')) await throughEntry(false)
  if (test('touch')) await throughEntry(true)
  if (test('puzzles')) await mechanisms()
  if (test('transfer')) await transfer()
  if (test('coop')) await coop()
  assert.deepEqual(errors, [])
} catch (e) {
  for (const c of browser.contexts()) {
    for (const p of c.pages()) {
      console.error(
        (
          await p
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(-480),
      )
      await shot(p, 'failure')
    }
  }
  throw e
} finally {
  await browser.close()
  gameServer.close()
}
