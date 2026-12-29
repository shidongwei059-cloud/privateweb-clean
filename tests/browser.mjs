// Run after building all formats. Browser-only controls are exercised against
// the actual output. The only fixtures are real saves produced by a playthrough.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { createGameServer } from '../server.js'
import { createGame, act, step } from '../src/game/engine.js'
import { checkpoint, saved } from '../src/game/save.js'
import { answer, minSwitchMoves } from '../src/game/story.js'
import { screeningRoute } from './film-route.js'
import { filmAnswer, props } from '../src/game/film.js'
import { layouts, locationName } from '../src/game/world.js'
import { testingPlayer } from './journey.js'
import { witnessRoute } from './witness-route.js'

const names = process.argv.slice(2)
const test = (name) => !names.length || names.includes(name)
const qaDir = process.env.GAME_SHOTS
if (qaDir) await mkdir(qaDir, { recursive: true })
const gameServer = createGameServer()
gameServer.server.listen(0, '127.0.0.1')
await once(gameServer.server, 'listening')
const url = 'http://127.0.0.1:' + gameServer.server.address().port + '/'
const file = new URL('../offline/index.html', import.meta.url).href
const sampler = new URL('../dist/try/index.html', import.meta.url).href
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

async function openPage({
  touch = false,
  offline = false,
  quality = 'low',
  width,
  height,
  transport,
  trial = false,
} = {}) {
  const source = trial ? sampler : offline ? file : url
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
    if (!req.url().startsWith(source) && !req.url().startsWith('data:'))
      errors.push('Unexpected request: ' + req.url().slice(0, 100))
  })
  await page.addInitScript(
    ({ store, quality, trial }) => {
      if (trial) {
        localStorage.setItem(store + 'journey', 'untouched')
        localStorage.setItem(store + 'preferences', 'untouched')
        store = 'floor-zero/encounters/'
      }
      if (!localStorage.getItem(store + 'preferences')) {
        localStorage.setItem(store + 'preferences', JSON.stringify({ quality, difficulty: 'calm' }))
      }
    },
    { store, quality, trial },
  )
  if (transport) await page.routeWebSocket(/\/room$/, transport)
  await page.goto(source)
  await waitPage(page, 'menu')
  await validFrame(page)
  return page
}

async function validFrame(page) {
  const status = await page.locator('#view').evaluate((canvas) => {
    const gl = canvas.getContext('webgl2')
    return gl && !gl.isContextLost() ? gl.getError() : -1
  })
  assert.equal(status, 0, 'the WebGL renderer must not leave failed draws in the queue')
}

async function subtitles() {
  const page = await openPage({ touch: true, width: 568, height: 320, offline: true })
  const tap = (k, v) => button(page, k, v).tap()
  // Use a real 404 approach with an early ambient cue, while the opening
  // message is still playing. Observe the layout at the moment of overlap.
  const near = createGame({ seed: 18, difficulty: 'calm' })
  testingPlayer(near).approach('404')
  const g = createGame({ seed: 18, difficulty: 'calm' })
  for (const k of ['x', 'z', 'yaw', 'pitch']) g.players[1][k] = near.players[1][k]
  g.nextEcho = 0.04
  checkpoint(g)
  await page.addInitScript(({ key, state }) => localStorage.setItem(key, JSON.stringify(state)), {
    key: store + 'journey',
    state: saved(),
  })
  await page.reload()
  await waitPage(page, 'menu')
  await page.evaluate(() => {
    const node = (name) => document.getElementById(name)
    const check = () => {
      const speech = node('voice-line')
      const ambient = node('ambient-line')
      if (!speech.textContent || !ambient.textContent || node('interact').hidden) return
      const a = speech.getBoundingClientRect()
      const b = ambient.getBoundingClientRect()
      const controls = [...document.querySelectorAll('#status, #walk, #action-pad button, #tip')]
      const blocked = controls.filter((el) => {
        const rect = el.getBoundingClientRect()
        return [a, b].some(
          (r) => r.left < rect.right && r.right > rect.left && r.top < rect.bottom && r.bottom > rect.top,
        )
      })
      window.overlap = {
        message: speech.textContent,
        promptGap: a.top - node('interact').getBoundingClientRect().bottom,
        lineGap: b.top - a.bottom,
        blocked: blocked.map((el) => el.id || el.className),
      }
    }
    new MutationObserver(check).observe(node('focus-stack'), {
      subtree: true,
      childList: true,
      attributes: true,
    })
  })
  await tap('continue')
  await page.waitForFunction(() => !!window.overlap)
  const check = await page.evaluate(() => window.overlap)
  assert.match(check.message, /信号弹/)
  assert.ok(check.promptGap >= 4 && check.lineGap >= 0, JSON.stringify(check))
  assert.deepEqual(check.blocked, [])
  await shot(page, 'voices-and-steps')
  await tap('pause')
  await tap('options')
  await tap('toggle', 'caption')
  const state = (v) => button(page, 'toggle', v).getAttribute('aria-pressed')
  assert.equal(await state('dialogue'), 'true')
  assert.equal(await state('caption'), 'false')
  await tap('toggle', 'dialogue')
  await tap('toggle', 'caption')
  assert.equal(await state('dialogue'), 'false')
  assert.equal(await state('caption'), 'true')
  await page.reload()
  await waitPage(page, 'menu')
  await tap('options')
  assert.equal(await state('dialogue'), 'false')
  assert.equal(await state('caption'), 'true')
  await page.close()
  console.log(
    'PASS simultaneous speech, environment and 404 prompt at 568x320, two persisted subtitle settings',
  )
}

async function firstLoadout(touch) {
  const page = await openPage({ touch, offline: true })
  const key = (k) => page.keyboard.press(k)
  const hit = (k, v) =>
    touch ? button(page, k, v).tap() : k === 'journal' ? key('j') : k === 'pause' ? key('p') : click(page, k, v)
  const wait = (v) => page.locator('#bullets').filter({ hasText: v }).waitFor()
  await hit('story')
  await hit('start')
  await waitPage(page, 'play')
  await wait('03')
  await page.locator('#view[data-weapon="gun"]').waitFor()
  assert.ok(await page.locator('#ammo').isVisible())
  const attack = () => (touch ? page.locator('.fire-btn').tap() : key('Space'))
  await attack()
  await wait('02')
  if (touch) await page.locator('#ammo').tap()
  else await key('q')
  await wait('撬棍')
  await page.locator('#view[data-weapon="bar"]').waitFor()
  await page.waitForTimeout(740)
  await shot(page, touch ? 'gear-phone' : 'gear-desktop')
  await page.evaluate(() => {
    const energy = document.querySelector('#energy i')
    window.spentStamina = false
    new MutationObserver(() => {
      if (energy.style.transform !== 'scaleX(1)') window.spentStamina = true
    }).observe(energy, { attributes: true, attributeFilter: ['style'] })
  })
  await attack()
  await page.waitForFunction(() => window.spentStamina)
  await hit('journal')
  await hit('journalTab', 'kit')
  await page.locator('.loadout').filter({ hasText: '信号枪 · 2 发' }).waitFor()
  await shot(page, touch ? 'kit-phone' : 'kit-desktop')
  if (touch) {
    await hit('recorder')
    await page.locator('dialog[data-side=A][data-ready=true][data-play=true]').waitFor()
    assert.equal(await page.locator('dialog [data-key=flip]').count(), 0)
    assert.equal(await page.locator('dialog [data-track]').count(), 2)
    await page.locator('dialog [data-key=next]').tap()
    await page.locator('dialog [data-track="1"][aria-pressed=true]').waitFor()
    await page.locator('dialog [data-key=play]').tap()
    await page.locator('dialog[data-play=false]').waitFor()
    await shot(page, 'recorder-phone')
    await page.locator('dialog [data-key=close]').tap()
  }
  await hit('equip', 'gun')
  await waitPage(page, 'play')
  await wait('02')
  if (!touch) {
    await page.waitForTimeout(380)
    await key('2')
    await wait('撬棍')
    await page.waitForTimeout(380)
    await key('1')
    await wait('02')
  }
  await hit('journal')
  await hit('journalTab', 'trails')
  await shot(page, touch ? 'trails-phone' : 'trails-desktop')
  await hit('track', 'witness')
  await waitPage(page, 'play')
  await hit('pause')
  await hit('leave')
  await waitPage(page, 'menu')
  const save = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), store + 'journey')
  const p = save.players[1]
  assert.equal(p.weapon, 'gun')
  assert.equal(p.track, 'witness')
  assert.equal(p.ammo, 2)
  await validFrame(page)
  await page.close()
  console.log('PASS opening loadout and casebook', touch ? 'touch' : 'keys')
}

async function scenes() {
  const page = await openPage({ touch: true, trial: true, offline: true })
  const tap = (key, value) => button(page, key, value).tap()
  const role = (key, value) =>
    page
      .locator('[data-role="' + key + '"]' + (value != null ? '[data-value="' + value + '"]' : ''))
      .first()
      .tap()
  await tap('moreScenes')
  await shot(page, 'trial-scenes')
  assert.equal(await page.locator('button[data-cmd=encounter]').count(), 5)
  await tap('encounter', 'banquet')
  await tap('enter')
  await waitPage(page, 'play')
  await page.locator('#interact:visible').filter({ hasText: '左杯' }).tap()
  await page.locator('#interact:visible').filter({ hasText: '右杯' }).tap()
  await page.locator('#purpose').filter({ hasText: '椅子' }).waitFor()
  await shot(page, 'banquet-phone')
  await validFrame(page)
  await tap('pause')
  await tap('return')
  await waitPage(page, 'menu')
  console.log('PASS playable chapter banquet')
  for (const [name, title] of [
    ['chest', '铁盒里的便笺'],
    ['phone', '零线回拨'],
    ['refuge', ''],
    ['reply', '门外的应答'],
  ]) {
    await tap('encounter', name)
    await waitPage(page, 'encounter')
    await tap('enter')
    await waitPage(page, 'play')
    if (name === 'refuge') {
      await page.locator('#game.child').waitFor({ state: 'attached' })
      assert.equal(await page.locator('#ammo').isVisible(), false)
      await shot(page, 'trial-child')
      await tap('journal')
      await tap('journalTab', 'kit')
      await page.getByText('我才八岁', { exact: false }).waitFor()
      await tap('resume')
    } else {
      await page.locator('#interact:visible').tap()
      if (name === 'phone') {
        await waitPage(page, 'callback')
        await shot(page, 'dial-phone')
        for (const code of ['0000', answer({ seed: 1 }, 'callback')]) {
          for (const digit of code) await role('digit', digit)
          await role('check')
          if (code === '0000') await page.locator('[data-feedback="wrong"]').waitFor()
        }
      }
      if (name === 'reply') {
        await waitPage(page, 'reply')
        await shot(page, 'reply-phone')
        await role('demo')
        for (const pattern of ['1111', '1101']) {
          for (const beat of pattern) await role(beat === '1' ? 'knock' : 'rest')
          if (pattern === '1111') await page.locator('[data-feedback="wrong"]').waitFor()
        }
      }
      await waitPage(page, 'read')
      await page.locator('.written h2').filter({ hasText: title }).waitFor()
      await shot(page, 'trial-' + name)
      await page.locator('.evidence footer [data-cmd=back]').tap()
    }
    await waitPage(page, 'play')
    await validFrame(page)
    await tap('pause')
    await tap('return')
    await waitPage(page, 'menu')
    console.log('PASS playable chapter', name)
  }
  await tap('moreScenes')
  await button(page, 'encounter', 'photo').waitFor()
  await tap('filmScenes')
  for (const name of ['breaker', 'mirror', 'splicer', 'matinee', 'usher']) {
    await tap('encounter', name)
    await tap('enter')
    await waitPage(page, 'play')
    if (name === 'usher') await tap('toss')
    await shot(page, 'trial-' + name)
    await validFrame(page)
    await tap('pause')
    await tap('return')
    await waitPage(page, 'menu')
  }
  await tap('filmScenes')
  await button(page, 'encounter', 'refuge').waitFor()
  await tap('moreScenes')
  await button(page, 'encounter', 'photo').waitFor()
  const read = (k) => page.evaluate((key) => localStorage.getItem(key), k)
  assert.equal(await read(store + 'journey'), 'untouched')
  assert.equal(await read(store + 'preferences'), 'untouched')
  assert.equal(await read('floor-zero/encounters/journey'), null)
  assert.equal(await read('floor-zero/encounters/records'), null)
  await page.close()
}

async function testimony() {
  const page = await openPage({ touch: true, offline: true })
  const tap = (key, value) => button(page, key, value).tap()
  const states = {}
  witnessRoute(1, (key, s) => {
    if (!['window', 'broadcast'].includes(key)) return
    checkpoint(s)
    states[key] = saved()
  })
  await tap('story')
  await tap('start')
  await waitPage(page, 'play')
  await tap('pause')
  await tap('leave')
  for (const k of ['window', 'broadcast']) {
    await waitPage(page, 'menu')
    await page.evaluate(({ k, s }) => localStorage.setItem(k, JSON.stringify(s)), {
      k: store + 'journey',
      s: states[k],
    })
    await tap('continue')
    await waitPage(page, 'play')
    await page.locator('#interact:visible').tap()
    if (k === 'window') {
      await waitPage(page, 'read')
      await page.locator('.written h2').filter({ hasText: '小窗外面' }).waitFor()
      await page.locator('.evidence footer [data-cmd=back]').tap()
      await page.locator('#game:not(.child).armed').waitFor({ state: 'attached' })
      await validFrame(page)
      await tap('pause')
      await tap('leave')
    }
  }
  await waitPage(page, 'choice')
  await shot(page, 'broadcast-phone')
  for (const ending of ['witness', 'dawn', 'loop']) {
    await tap('ending', ending)
    await waitPage(page, 'ending')
    if (ending === 'witness') {
      await page.locator('.last-evidence').waitFor()
      await page.waitForTimeout(11400)
      await shot(page, 'testimony-phone')
      await tap('recorder')
      await page.locator('dialog[data-side=B][data-ready=true][data-play=true]').waitFor()
      assert.equal(await page.locator('dialog [data-track]').count(), 4)
      await shot(page, 'tape-b')
      await page.locator('[data-key=flip]').tap()
      await page.locator('dialog[data-side=A][data-ready=true]').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('dialog.recorder').waitFor({ state: 'detached' })
      await waitPage(page, 'ending')
      await tap('dispatch')
      const form = page.locator('dialog.dispatch')
      const choose = (key) =>
        form
          .locator('[data-tool="' + key + '"]')
          .last()
          .tap()
      await form.locator('canvas').waitFor()
      assert.equal(await form.locator('[data-tool=sign]').count(), 0)
      await choose('auto')
      await form.locator('[data-tool=sign]').waitFor()
      await shot(page, 'dispatch-phone')
      await choose('sign')
      await form.getByText('门开了').waitFor()
      await page.waitForTimeout(910)
      await shot(page, 'letter-phone')
      await choose('close')
      await form.waitFor({ state: 'detached' })
    }
    if (ending !== 'loop') {
      await tap('revisit')
      await waitPage(page, 'choice')
      if (ending === 'witness') {
        await tap('back')
        await waitPage(page, 'play')
        await page.locator('#interact:visible').tap()
        await waitPage(page, 'choice')
      }
    }
  }
  await tap('return')
  await waitPage(page, 'menu')
  const read = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), store + k)
  const log = await read('records')
  assert.deepEqual(log.endings, ['witness', 'dawn', 'loop'])
  assert.equal(log.dispatch, true)
  await tap('records')
  await tap('memory', 'witness')
  await tap('dispatch')
  await page.locator('dialog.dispatch[data-phase=filed]').waitFor()
  await page.locator('[data-tool=again]').tap()
  await page.locator('dialog.dispatch[data-phase=trace]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('dialog.dispatch').waitFor({ state: 'detached' })
  await tap('back')
  await tap('back')
  await waitPage(page, 'menu')
  assert.equal(log.victories, 1)
  assert.equal(await read('journey'), null)
  await validFrame(page)
  await page.close()
  console.log('PASS returning to the console, three endings / one campaign')
}

async function cinema() {
  const page = await openPage({ touch: true, offline: true })
  const tap = (key, value) => button(page, key, value).tap()
  const part = (key, value) =>
    page
      .locator('button[data-part="' + key + '"]' + (value != null ? '[data-index="' + value + '"]' : ''))
      .first()
      .tap()
  const reel = {}
  screeningRoute(523, {
    inspect: (id, g) => {
      if (g.status !== 'playing') return
      checkpoint(g)
      reel[id] = saved('film')
    },
  })
  await tap('film')
  await shot(page, 'second-intro')
  await tap('start')
  await waitPage(page, 'play')
  await page.locator('#bullets').filter({ hasText: '03' }).waitFor()
  await tap('toss')
  await page.locator('.toss-btn.waiting').waitFor()
  await tap('pause')
  await tap('leave')
  await waitPage(page, 'menu')
  await tap('film')
  await tap('start')
  await waitPage(page, 'confirmRestart')
  await tap('saveFiles')
  assert.ok(await button(page, 'exportSave', 'film').isEnabled())
  await tap('back')
  await tap('back')
  await tap('back')
  await waitPage(page, 'menu')
  for (const id of ['breaker', 'mirror', 'trunk', 'locker', 'splicer', 'exit']) {
    const s = reel['at-' + id]
    await page.evaluate(({ key, s }) => localStorage.setItem(key, JSON.stringify(s)), {
      key: store + 'print',
      s,
    })
    await tap('continue')
    await waitPage(page, 'play')
    await page
      .locator('#room')
      .filter({ hasText: locationName(s, s.players[1].room) })
      .waitFor()
    await page.locator('#interact:visible').tap()
    if (id === 'exit') {
      await waitPage(page, 'choice')
      await tap('ending', 'floodlight')
      await waitPage(page, 'ending')
      await shot(page, 'second-ending')
      await tap('revisit')
      await waitPage(page, 'choice')
      await tap('ending', 'keepsake')
      await waitPage(page, 'ending')
      await tap('return')
      await waitPage(page, 'menu')
      break
    }
    await waitPage(page, 'mechanism')
    await shot(page, 'bench-' + id)
    const answer = filmAnswer(s, id)
    switch (id) {
      case 'breaker':
        await part('submit')
        for (const [slot, n] of [...answer].entries())
          for (let i = 0; i < Math.min(+n, 10 - n); i++) await part(+n < 6 ? 'up' : 'down', slot)
        break
      case 'trunk':
        for (const n of answer) await part('stud', props.indexOf(n))
        break
      case 'locker':
        for (const n of answer.split(',')) await part('hole', n)
        break
      case 'splicer': {
        const cells = [...s.case.reels]
        for (let i = 0; i < 3; i++) {
          const j = cells.findIndex((k) => k % 3 === i)
          if (i !== j) {
            await part('cell', i)
            await part('cell', j)
            ;[cells[i], cells[j]] = [cells[j], cells[i]]
          }
          if (cells[i] > 2) await part('turn', i)
        }
        break
      }
      case 'mirror':
        await part('reset')
        await page.waitForTimeout(2010)
        break
    }
    await part('submit')
    await waitPage(page, 'read')
    await page.locator('.evidence footer [data-cmd=back]').tap()
    await waitPage(page, 'play')
    await validFrame(page)
    await tap('pause')
    await tap('leave')
    await waitPage(page, 'menu')
    console.log('PASS second chapter', id)
  }
  const records = await page.evaluate((k) => JSON.parse(localStorage.getItem(k + 'records')), store)
  assert.equal(records.victories, 1)
  assert.deepEqual(records.endings, ['floodlight', 'keepsake'])
  await tap('records')
  await tap('memory', 'keepsake')
  await waitPage(page, 'memory')
  await tap('back')
  await tap('back')
  await waitPage(page, 'menu')
  await validFrame(page)
  await page.close()
  console.log('PASS second chapter touch, save confirmation, five puzzles, both endings, revisit, memory shelf')
}

async function dailyChallenge() {
  const page = await openPage({ touch: true, offline: true, width: 568, height: 320 })
  const tap = (key, value) => button(page, key, value).tap()
  await tap('challenge')
  await tap('challengeSet', 'daily')
  const headline = await page.locator('.day-stamp b').innerText()
  await shot(page, 'daily-intro')
  await tap('start')
  await waitPage(page, 'play')
  await page.locator('#counter').filter({ hasText: '0 / 5' }).waitFor()
  await tap('toss')
  await page.locator('.toss-btn.waiting').waitFor()
  await shot(page, 'daily-play')
  await tap('pause')
  await waitPage(page, 'pause')
  assert.equal(await page.locator('.day-stamp b').innerText(), headline)
  await tap('leave')
  await tap('quit')
  await waitPage(page, 'menu')
  assert.equal(await button(page, 'continue').count(), 0)
  await validFrame(page)
  await page.close()
  console.log('PASS daily challenge at 568x320, gesture, HUD and date continuity')
}

async function darkroom() {
  const page = await openPage({ touch: true, offline: true, width: 667, height: 375 })
  const tap = (k, v) => button(page, k, v).tap()
  const book = { endings: ['loop', 'escape'], victories: 2, times: { 'challenge-calm': 127 } }
  const setBook = () =>
    page.evaluate(({ key, b }) => localStorage.setItem(key, JSON.stringify(b)), {
      key: store + 'records',
      b: book,
    })
  await setBook()
  await tap('records')
  assert.equal(await button(page, 'darkroom').isEnabled(), false)
  await tap('back')
  book.endings.push('keepsake')
  book.victories++
  await setBook()
  await tap('records')
  const tool = (key) => page.locator('dialog [data-print="' + key + '"]:visible').first()
  const press = (key) => tool(key).tap()
  const phase = (name) => page.locator('dialog[open][data-stage="' + name + '"]').waitFor()
  await tap('darkroom')
  await phase('focus')
  await shot(page, 'lab-focus')
  assert.equal(await tool('expose').isDisabled(), true)
  await press('focus')
  await press('expose')
  await phase('wet')
  for (let i = 0; i < 3; i++) await press('rock')
  await shot(page, 'lab-wet')
  await press('auto')
  await phase('front')
  await shot(page, 'lab-photo')
  for (const id of ['soda', 'nurse', 'worker', 'star']) {
    await press(id)
    assert.equal(await tool(id).getAttribute('aria-pressed'), 'true')
  }
  await press('flip')
  await phase('back')
  await shot(page, 'lab-message')
  await press('hear')
  await page.locator('.print-work [data-print=close]').tap()
  await waitPage(page, 'records')
  assert.deepEqual(JSON.parse(await page.evaluate((k) => localStorage.getItem(k), store + 'records')), {
    ...book,
    photo: true,
  })
  await tap('darkroom')
  await phase('front')
  await press('again')
  await phase('focus')
  await page.locator('.focus-dial input').evaluate((e) => {
    e.value = '66'
    e.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await press('expose')
  await phase('wet')
  const r = await page.locator('.print-tray').boundingBox()
  await page.mouse.move(r.x + r.width * 0.18, r.y + r.height * 0.56)
  await page.mouse.down()
  for (let i = 0; i < 6; i++)
    await page.mouse.move(r.x + r.width * (i % 2 ? 0.17 : 0.83), r.y + r.height * 0.56, { steps: 5 })
  await page.mouse.up()
  await phase('front')
  await page.keyboard.press('Escape')
  await page.locator('dialog.darkroom').waitFor({ state: 'detached' })
  await validFrame(page)
  await page.close()
  console.log(
    'PASS two-chapter photo, darkroom tray gestures and accessible controls, reverse side and persistent archive',
  )
}

async function encounters() {
  const page = await openPage({ touch: true, offline: true, trial: true })
  const tap = (key, value) => button(page, key, value).tap()
  const original = page.viewportSize()
  for (const [width, height] of [
    [568, 320],
    [812, 282],
    [320, 568],
    [375, 667],
  ]) {
    await page.setViewportSize({ width, height })
    const [gap, inside, clear] = await page.evaluate(() => {
      const rect = (q) => document.querySelector(q).getBoundingClientRect()
      const last = rect('.main-actions button:last-child')
      const title = rect('.mast img'),
        tools = rect('.sys')
      const footer = rect('.title-bottom')
      return [
        footer.top - last.bottom,
        footer.left >= 0 && footer.right <= innerWidth && footer.bottom <= innerHeight,
        title.right <= tools.left || title.top >= tools.bottom,
      ]
    })
    assert.ok(gap > 1 && inside && clear, JSON.stringify({ width, height, gap, inside, clear }))
  }
  await page.setViewportSize(original)
  await shot(page, 'trial-menu')
  assert.equal(await page.locator('button[data-cmd=encounter]').count(), 5)
  for (const name of ['photo', 'curtain', 'linen', 'veil', 'chase']) {
    await tap('encounter', name)
    await waitPage(page, 'encounter')
    if (name === 'photo') {
      await tap('options')
      await tap('toggle', 'flashes')
      await tap('back')
      await waitPage(page, 'encounter')
      await shot(page, 'trial-info')
    }
    await tap('enter')
    await waitPage(page, 'play')
    if (name === 'photo') {
      await page.locator('#interact:visible').filter({ hasText: '全家福' }).tap()
      await waitPage(page, 'read')
      await page.locator('.evidence footer button').tap()
    }
    if (name === 'linen') {
      await page.locator('#interact:visible').filter({ hasText: '缝在里面' }).tap()
      await waitPage(page, 'read')
      await page.locator('.evidence footer button').tap()
      await waitPage(page, 'play')
      await page.waitForTimeout(2050)
      await shot(page, 'trial-linen')
      assert.equal(await page.locator('#hp').innerText(), '100')
    } else if (name === 'chase') {
      await page.waitForFunction(() => Number(document.getElementById('hp').textContent) < 100)
    } else {
      const reveal = page.locator('#game.startled')
      await reveal.waitFor({ state: 'attached' })
      if (qaDir) await page.screenshot({ path: qaDir + '/trial-' + name + '.jpg', quality: 93 })
      await reveal.waitFor({ state: 'detached' })
      assert.equal(await page.locator('#hp').innerText(), '100')
    }
    await validFrame(page)
    await tap('pause')
    await waitPage(page, 'pause')
    if (name === 'chase') {
      await shot(page, 'trial-pause')
      await tap('retry')
      await waitPage(page, 'play')
      await page.locator('#hp').filter({ hasText: '100' }).waitFor()
      await tap('pause')
    }
    await tap('return')
    await waitPage(page, 'menu')
    console.log('PASS interactive sample', name)
  }
  const read = (k) => page.evaluate((key) => localStorage.getItem(key), k)
  assert.equal(await read(store + 'journey'), 'untouched')
  assert.equal(await read(store + 'preferences'), 'untouched')
  assert.equal(await read('floor-zero/encounters/journey'), null)
  assert.equal(JSON.parse(await read('floor-zero/encounters/preferences')).flashes, false)
  await page.close()
}

async function graphicsRecovery() {
  const page = await openPage({ touch: true, width: 736, height: 344, quality: 'high' })
  await button(page, 'story').tap()
  await button(page, 'start').tap()
  await page.getByText('四楼外廊', { exact: true }).waitFor()
  const canvas = page.locator('#view')
  // Exercise the same browser events produced when a suspended mobile tab
  // loses its graphics resources, without faking a pause or a reload.
  await canvas.evaluate((view) => {
    view.loss = view.getContext('webgl2').getExtension('WEBGL_lose_context')
    view.loss.loseContext()
  })
  await waitPage(page, 'pause')
  await canvas.evaluate((view) => view.loss.restoreContext())
  await page.waitForFunction(() => {
    const gl = document.getElementById('view').getContext('webgl2')
    return !gl.isContextLost() && !!gl.getParameter(gl.CURRENT_PROGRAM)
  })
  await validFrame(page)
  await button(page, 'resume').tap()
  await waitPage(page, 'play')
  await page.locator('.torch-btn').tap()
  await page.locator('#game.lights-out').waitFor()
  await shot(page, 'recovered')
  await validFrame(page)
  await page.close()
  console.log('PASS graphics context loss, pause, restored high quality scene and touch controls')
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
  // The press duration above is fixed. Wait for the correct rendered
  // prompt before capturing it, even on a queued software GPU.
  await page.locator('#interact:visible').filter({ hasText: '404' }).waitFor({ timeout: 12000 })
  await shot(page, prefix + 'door')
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
  const startled = page.locator('#game.startled')
  await startled.waitFor({ state: 'attached' })
  if (qaDir) await page.screenshot({ path: qaDir + '/' + prefix + 'fright.jpg', type: 'jpeg', quality: 91 })
  await startled.waitFor({ state: 'detached' })
  await validFrame(page)
  assert.equal(await page.locator('#hp').textContent(), '100', 'an apparition cannot damage the witness')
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
  assert.equal(await button(page, 'toggle', 'frights').getAttribute('aria-pressed'), 'true')
  await hit('toggle', 'frights')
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
  assert.equal(
    await page.evaluate((store) => JSON.parse(localStorage.getItem(store + 'preferences')).frights, store),
    false,
  )
  assert.deepEqual(await inspectSave(), prior, 'browser should retain the whole save across a reload')
  await click(page, 'continue')
  await page.getByText('404 · 林家旧居', { exact: true }).waitFor()
  assert.match(await page.locator('#purpose').innerText(), /挂钟/)
  console.log('PASS', prefix, 'menu, movement, interaction, notes, journal, settings, autosave, reload')
  await page.close()
}

async function curtain() {
  const page = await openPage({ touch: true, width: 704, height: 352, quality: 'high' })
  const g = createGame({ seed: 129, difficulty: 'calm' })
  const bot = testingPlayer(g)
  bot.go('home')
  bot.solve('home')
  bot.use('cache')
  bot.go('office')
  bot.solve('office')
  bot.use('cache')
  bot.go('ward')
  for (let i = 0; i < 35; i++) step(g, 0.04, { 1: { z: -0.58, yaw: 0, pitch: -0.12 } })
  bot.approach('omen')
  assert.ok(g.flags.ecurtain)
  checkpoint(g)
  await page.evaluate(({ store, s }) => localStorage.setItem(store + 'journey', JSON.stringify(s)), {
    store,
    s: saved(),
  })
  await page.reload()
  await waitPage(page, 'menu')
  // Capture the short subtitle from the start, even on a software driver
  // where saving the previous frame can outlast the spoken line.
  await page.evaluate(() => {
    window.captions = []
    const line = document.getElementById('subtitles')
    const observer = new MutationObserver(() => {
      if (line.textContent && line.getClientRects().length) window.captions.push(line.textContent)
    })
    observer.observe(line, { childList: true, characterData: true, subtree: true })
  })
  await button(page, 'continue').tap()
  const effect = page.locator('#game.startled')
  await effect.waitFor({ state: 'attached' })
  if (qaDir) await page.screenshot({ path: qaDir + '/ward.jpg', type: 'jpeg', quality: 92 })
  await effect.waitFor({ state: 'detached' })
  await page.waitForFunction(() => window.captions.some((t) => t.includes('好看吗')))
  await validFrame(page)
  assert.equal(await page.locator('#hp').textContent(), String(g.players[1].hp))
  await button(page, 'pause').tap()
  await button(page, 'leave').tap()
  await waitPage(page, 'menu')
  await page.close()
  console.log('PASS high quality ward, patient and fabric, saved camera and non-damaging scare')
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
  const movie = createGame({ seed: 317, mode: 'film', difficulty: 'calm' })
  checkpoint(movie)
  await a.evaluate(
    ({ store, s }) => {
      localStorage.setItem(store + 'print', JSON.stringify(s))
      localStorage.setItem(
        store + 'records',
        JSON.stringify({
          victories: 4,
          endings: ['dawn', 'floodlight'],
          times: { 'film-calm': 82 },
          photo: true,
        }),
      )
    },
    { store, s: saved('film') },
  )
  const all = a.waitForEvent('download')
  await click(a, 'exportCollection')
  const pack = await all
  const collection = await readFile(await pack.path())
  assert.match(pack.suggestedFilename(), /^FloorZero-All-/)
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
  await click(b, 'back')
  await click(b, 'resume')
  await click(b, 'pause')
  await click(b, 'leave')
  await waitPage(b, 'menu')
  await click(b, 'records')
  await click(b, 'saveFiles')
  await importAs(collection)
  await waitPage(b, 'confirmCollection')
  assert.equal(await b.locator('[name=copyCase][value=story]').isChecked(), false)
  assert.equal(await b.locator('[name=copyCase][value=film]').isChecked(), true)
  await shot(b, 'import-bundle')
  await click(b, 'applyCollection')
  await waitPage(b, 'records')
  assert.equal(await button(b, 'darkroom').isDisabled(), false)
  const restoredBoth = await b.evaluate(
    (store) => ['journey', 'print', 'records'].map((k) => JSON.parse(localStorage.getItem(store + k))),
    store,
  )
  assert.equal(restoredBoth[0].videoFrame, savedFrame)
  assert.equal(restoredBoth[1].seed, 317)
  assert.equal(restoredBoth[2].victories, 4)
  await b.close()
  console.log('PASS portable offline save, validation, confirmation, mobile import and saved TV evidence')
}
async function thumbControl() {
  const page = await openPage({ touch: true, width: 568, height: 320 })
  const cdp = await page.context().newCDPSession(page)
  const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const tap = (op, value) => button(page, op, value).tap()
  await tap('film')
  await waitPage(page, 'film')
  const intro = await page.locator('.intro.film .area').evaluate((el) => ({
    overflow: Math.max(el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth),
    quote: el.querySelector('blockquote').getBoundingClientRect().bottom,
    bottom: el.getBoundingClientRect().bottom,
  }))
  assert.ok(intro.overflow <= 1 && intro.quote <= intro.bottom + 1, JSON.stringify(intro))
  await shot(page, 'phone-film-intro')
  await tap('back')
  await tap('options')
  await tap('toggle', 'frights')
  await tap('toggle', 'swapStick')
  const options = await page.locator('.settings .area').evaluate((el) => ({
    overflow: Math.max(el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth),
    switches: [...el.querySelectorAll('.toggle')].map((b) => [b.clientHeight, b.scrollWidth - b.clientWidth]),
  }))
  assert.equal(options.switches.length, 8)
  assert.ok(
    options.overflow <= 1 && options.switches.every(([h, w]) => h >= 34 && w <= 1),
    JSON.stringify(options),
  )
  await shot(page, 'phone-compact-options')
  await tap('back')
  await tap('controls')
  await page.locator('.control-list').filter({ hasText: '递交补给' }).waitFor()
  await shot(page, 'phone-controls')
  await tap('tactics')
  await page.locator('.field-tips').filter({ hasText: '引座员' }).waitFor()
  await shot(page, 'phone-tactics')
  await tap('back')
  await waitPage(page, 'controls')
  await tap('back')
  await tap('story')
  await tap('start')
  await waitPage(page, 'play')
  const base = await page.locator('#walk').boundingBox()
  const action = await page.locator('.use-btn').boundingBox()
  assert.ok(base.x > 365 && action.x < 110)
  const move = { id: 1, x: 379, y: 155 }
  const turn = { id: 2, x: 144, y: 128 }
  await send('touchStart', [move])
  await page.locator('#walk.held').waitFor()
  const shifted = await page.locator('#walk').boundingBox()
  assert.ok(Math.abs(shifted.x + shifted.width * 0.5 - move.x) < 1)
  await send('touchStart', [move, turn])
  await send('touchMove', [
    { ...move, y: 100 },
    { ...turn, x: 191 },
  ])
  await page.locator('#walk.running').waitFor()
  await shot(page, 'phone-right-stick')
  await send('touchCancel', [])
  await page.locator('#walk.held').waitFor({ state: 'detached' })
  assert.deepEqual(await page.locator('#walk').boundingBox(), base)
  await tap('pause')
  await tap('leave')
  await waitPage(page, 'menu')
  const saved = await page.evaluate(
    (store) => ({
      prefs: JSON.parse(localStorage.getItem(store + 'preferences')),
      me: JSON.parse(localStorage.getItem(store + 'journey')).players[1],
    }),
    store,
  )
  assert.equal(saved.prefs.swapStick, true)
  assert.equal(saved.prefs.frights, false)
  assert.ok(saved.me.yaw < -0.22 && saved.me.z < 0)
  await page.close()
  console.log(
    'PASS small landscape, switch hands, floating stick, simultaneous turn, sprint and touch cancellation',
  )
}

async function sharedPhoto(a, b, position) {
  // Both players stand at the very same table. Let the observer watch
  // throughout the event, including while the first player is reading.
  const before = new Map()
  for (const [id, page] of [
    ['1', a],
    ['2', b],
  ]) {
    await page.bringToFront()
    // Walk toward the near side of the open gate. A busy renderer can
    // acknowledge the press after the player has already passed the door.
    // Use only the shared positions and real input, including to back up.
    const door = page.locator('#interact:visible').filter({ hasText: '进入 404' })
    const near = layouts.hall.spots[404][2] + 0.85
    for (let k = 0; k < 8 && !(await door.isVisible()); k++) {
      const p = position(id)
      assert.equal(p?.room, 'hall')
      const delta = p.z - near
      if (Math.abs(delta) > 0.48) {
        const key = delta > 0 ? 'w' : 's'
        const hold = Math.min(940, Math.round(Math.abs(delta) * 500))
        await Promise.all([
          page.keyboard.down(key),
          page.waitForTimeout(hold).then(() => page.keyboard.up(key)),
        ])
      }
      await door.waitFor({ timeout: 1800 }).catch(() => {})
    }
    await door.tap({ timeout: 10000 })
    await page.locator('#interact:visible').filter({ hasText: '全家福' }).waitFor()
    // The corridor is live even while the second client is reconnecting.
    // Only health lost during the apparition would be a regression.
    const hp = Number(await page.locator('#hp').innerText())
    assert.ok(hp > 0 && hp <= 100)
    before.set(page, hp)
  }
  await b.evaluate(() => {
    const root = document.querySelector('#game')
    window.witnessed = false
    const observer = new MutationObserver(() => {
      if (root.classList.contains('startled') || root.dataset.page === 'read') window.witnessed = true
    })
    observer.observe(root, { attributes: true })
  })
  await a.bringToFront()
  await a.locator('#interact').tap()
  await waitPage(a, 'read')
  await a.locator('.evidence footer button').tap()
  const effect = a.locator('#game.startled')
  await effect.waitFor({ state: 'attached' })
  await effect.waitFor({ state: 'detached' })
  await b.getByText('校准墙上的挂钟', { exact: true }).first().waitFor()
  assert.equal(await b.evaluate(() => window.witnessed), false, 'the apparition is private')
  for (const page of [a, b]) {
    assert.equal(Number(await page.locator('#hp').textContent()), before.get(page))
    await validFrame(page)
  }
}

async function coop() {
  const a = await openPage({ touch: true })
  let players
  a.on('websocket', (socket) => {
    socket.on('framereceived', ({ payload }) => {
      const packet = JSON.parse(payload)
      if (packet.type === 'state') players = packet.state.players
    })
  })
  // Interrupt the real second transport, including the first few retries.
  // Never synthesize a ticket, a server response or an in-game snapshot.
  let drop,
    hold = false,
    retries = 0
  const b = await openPage({
    touch: true,
    width: 667,
    height: 320,
    transport(route) {
      if (hold) {
        retries++
        return route.close({ code: 3340, reason: 'test' })
      }
      const server = route.connectToServer()
      drop = () => Promise.all([route.close({ code: 3340 }), server.close({ code: 3340 })])
    },
  })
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
  await click(b, 'journal')
  await click(b, 'journalTab', 'kit')
  await shot(b, 'team-supply')
  await click(b, 'give', '1/ammo')
  await a.locator('#bullets').filter({ hasText: '04' }).waitFor()
  await b.locator('.loadout strong').filter({ hasText: '2 发' }).waitFor()
  await b.locator('.kit-peer .kit-reserve i').first().filter({ hasText: '4' }).waitFor()
  await click(b, 'resume')
  await waitPage(b, 'play')
  await click(a, 'ping')
  await b.locator('#notice').filter({ hasText: '木棉 示意集合' }).waitFor()
  await click(b, 'journal')
  await waitPage(b, 'journal')
  hold = true
  await drop()
  const retry = b.locator('#reconnect[open]')
  await retry.waitFor()
  assert.equal(await b.locator('#retry-code').innerText(), code)
  await shot(b, 'team-reconnect')
  await b.locator('#retry-leave').tap()
  await b.locator('#retry-stay').tap()
  await b.waitForTimeout(820)
  assert.ok(retries >= 1)
  hold = false
  await retry.waitFor({ state: 'detached', timeout: 10000 })
  await waitPage(b, 'journal')
  await b.locator('[data-map-player="1"]').waitFor()
  await click(b, 'resume')
  await waitPage(b, 'play')
  await click(b, 'ping')
  await a.locator('#notice').filter({ hasText: '晚风 示意集合' }).waitFor()
  await b.reload()
  await waitPage(b, 'menu')
  await b.locator('button[data-cmd="online"]').filter({ hasText: code }).waitFor()
  await click(b, 'online')
  assert.equal(await b.locator('#codeInput').inputValue(), code)
  await click(b, 'joinRoom')
  await waitPage(b, 'play')
  await b.locator('#teamList').getByText('木棉').waitFor()
  await sharedPhoto(a, b, (id) => players?.[id])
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
  console.log(
    'PASS two clients, create, join, ping, reconnect with journal open, rejoin, shared clue and private scare, quit',
  )
}
try {
  if (test('cinema')) await cinema()
  if (test('daily')) await dailyChallenge()
  if (test('darkroom')) await darkroom()
  if (test('subtitles')) await subtitles()
  if (test('gear')) {
    await firstLoadout(false)
    await firstLoadout(true)
  }
  if (test('scenes')) await scenes()
  if (test('testimony')) await testimony()
  if (test('desktop')) await throughEntry(false)
  if (test('touch')) await throughEntry(true)
  if (test('thumb')) await thumbControl()
  if (test('recovery')) await graphicsRecovery()
  if (test('ward')) await curtain()
  if (test('puzzles')) await mechanisms()
  if (test('transfer')) await transfer()
  if (test('coop')) await coop()
  if (test('encounters')) await encounters()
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
