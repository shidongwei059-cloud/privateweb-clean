// Produce the optional short edition from a real playthrough. This runs only
// at build time. The player gets the ordinary controls, AI and renderer, with
// no playback script, fake ghosts, changed movement or unlocked encounters.
import assert from 'node:assert/strict'
import { act, createGame, step } from '../src/game/engine.js'
import { bearing, clear, locationName } from '../src/game/world.js'
import { targeting } from '../src/game/actions.js'
import { watching } from '../src/render/patient.js'
import { testingPlayer } from '../tests/journey.js'
import { witnessRoute } from '../tests/witness-route.js'
import { serializeCase, deserializeCase } from '../src/game/transfer.js'

export function encounters() {
  const game = createGame({ seed: 1, difficulty: 'normal' })
  const p = game.players[1]
  const walk = testingPlayer(game)
  const entries = {}
  function capture(id, title, hint, lead, action) {
    const state = structuredClone(game)
    assert.equal(state.status, 'playing')
    assert.equal(state.players[1].hp, 100)
    assert.ok(state.players[1].torch)
    // Already presented dialogue and notifications shouldn't repeat.
    state.events = []
    entries[id] = { title, hint, lead, action, location: locationName(game, p.room), state }
  }
  function lookAt(type) {
    const enemy = game.enemies.find((e) => e.type === type && e.room === p.room && !e.dead)
    assert.ok(enemy && clear(p.room, p, enemy))
    step(game, 0.04, { 1: { yaw: bearing(p, enemy), pitch: -0.09 } })
  }
  walk.go('home')
  assert.equal(targeting(game, p)?.key, 'clue')
  capture(
    'photo',
    '全家福',
    '查看茶几上的全家福，再把它放回去',
    '桌上放着一张旧照片。看完之后，留意对面的沙发。',
    '按 E 或点手掌查看照片。读完后按 E 或点下方的按钮收起。',
  )

  walk.solve('home')
  walk.use('cache')
  walk.solve('office')
  walk.use('cache')
  walk.go('hall')
  lookAt('drowned')
  capture(
    'chase',
    '脚步声',
    '留意它停步的瞬间。可以躲避，也可以开枪',
    '走廊里传来踩水声。这次来的是会伤人的浸水者。',
    '按空格或点准星开枪。想近身试试，按 Q 或点武器图标换撬棍，趁它扑来时挥击。',
  )
  // Deal with the ambush on the landing. Enter the ward after the next
  // patrol has spawned outside, so even a slow renderer can finish the
  // curtain animation before another hunt starts. Keep the normal AI.
  walk.wait(2.4)
  act(game, '1', { type: 'fire' })
  assert.equal(game.kills, 1)
  assert.ok(game.nextThreat - game.time < 15)
  walk.wait(Math.max(0, game.nextThreat - game.time) + 0.25)
  walk.go('ward')
  for (let i = 0; i < 35; i++) step(game, 0.04, { 1: { z: -0.58, yaw: 0, pitch: -0.12 } })
  walk.approach('omen')
  assert.ok(game.flags.ecurtain && watching(p))
  assert.ok(game.nextThreat - game.time > 20)
  assert.ok(!game.enemies.some((e) => e.room === p.room && !e.dead))
  capture(
    'curtain',
    '床帘',
    '在床边站一会儿，看向布帘的缝隙',
    '病床早已空了，帘子后面却有人在呼吸。',
    '进入后先站住，保持视线对着帘缝。帘子落下时，留意耳边的声音。',
  )

  walk.solve('ward')
  walk.solve('wedding')
  if (p.hp < 100) act(game, '1', { type: 'heal' })
  lookAt('bride')
  assert.ok(game.nextThreat - game.time > 10)
  capture(
    'veil',
    '红盖头',
    '等红衣现身，用手电持续照住她',
    '三支喜烛都亮了。红衣就在前方，信号弹只能暂时拦住她。',
    '进入时手电已经打开。保持光束对准红衣，等她消失后再移开。',
  )
  return { photo: entries.photo, curtain: entries.curtain, veil: entries.veil, chase: entries.chase }
}

// The extra set is deliberately behind a spoiler warning. Checkpoints come
// from the same case, so the number and the evidence agree across excerpts.
export function previewChapters() {
  const snippets = {
    chest: [
      '床尾铁盒',
      '挂钟里的锁扣已经松开。林晚把通往地下的第一件东西留在了床尾。',
      '按 E 或点手掌撬开铁盒。按 Q 或点左下武器图标，可在枪和撬棍之间切换。',
    ],
    phone: [
      '回拨零线',
      '外廊的寻人启事贴了整整二十层。红电话底下压着一张回拨说明。',
      '拿起话筒。先拨零，再拨启事上的三位数。可以逐个点按，也能用手转动拨号盘。',
    ],
    refuge: [
      '那一夜',
      '这一段会揭开部分身世。隔着一根传声管，你又回到了八岁那年。',
      '向前走，拿起橘子汽水。手册里能看到病床的位置。水位会上涨，留心高处的小窗。',
    ],
    reply: [
      '最后一敲',
      '这一段含后期剧情。姐姐下夜班时，怕把爸妈吵醒，会用熟悉的暗号叫你开门。',
      '调查传声管，敲两下，停一拍，再敲一下。随后可以去开阀，决定广播的内容。',
    ],
  }
  const scenes = {}
  witnessRoute(1, (id, s) => {
    if (!Object.hasOwn(snippets, id)) return
    const state = deserializeCase(serializeCase(s))
    const [title, lead, action] = snippets[id]
    if (id === 'chest') {
      act(state, '1', { type: 'swap', value: 'bar' })
      state.events = []
    }
    scenes[id] = { title, lead, action, story: true, location: locationName(s, s.players[1].room), state }
  })
  // For the wedding use a real shooting + flashlight run. No flags or
  // reward notes are seeded by the menu itself.
  const scares = encounters()
  const g = structuredClone(scares.veil.state)
  const guest = testingPlayer(g)
  guest.wait(4.2)
  assert.ok(g.notes.includes('blueSlip') && g.notes.includes('redSlip'))
  act(g, '1', { type: 'track', value: 'banquet' })
  guest.approach('blueCup')
  step(g, 0.04, { 1: { yaw: 0, pitch: -0.13 } })
  assert.equal(targeting(g, g.players[1])?.key, 'blueCup')
  const banquet = {
    title: '迟到的喜酒',
    lead: '浸水者袖口掉出一张青签，红衣消失时又留下了一张红签。两个人都没赶上那晚的婚宴。',
    action: '对着面前的左杯和右杯分别按 E 或点手掌放下纸签。听到碗筷响，转身绕到椅子前看看。',
    location: locationName(g, 'wedding'),
    story: true,
    state: deserializeCase(serializeCase(g)),
  }
  const { chest, phone, refuge, reply } = scenes
  return [scares, { chest, phone, banquet, refuge, reply }]
}
