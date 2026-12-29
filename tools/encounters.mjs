// Produce the optional short edition from a real playthrough. This runs only
// at build time. The player gets the ordinary controls, AI and renderer, with
// no playback script, fake ghosts, changed movement or unlocked encounters.
import assert from 'node:assert/strict'
import { act, createGame, step } from '../src/game/engine.js'
import { bearing, clear, locationName } from '../src/game/world.js'
import { targeting } from '../src/game/actions.js'
import { watching } from '../src/render/patient.js'
import { testingPlayer } from '../tests/journey.js'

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
    '它停步时，试试熄灯并站住。也可以等它现身后，瞄准并按空格或点准星开枪。',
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
    '两根喜烛亮起来了。红衣就在前方，信号弹只能暂时拦住她。',
    '进入时手电已经打开。保持光束对准红衣，等她消失后再移开。',
  )
  return { photo: entries.photo, curtain: entries.curtain, veil: entries.veil, chase: entries.chase }
}
