// Real sockets and server clock. Only the received snapshots and public level
// geometry guide the players. All movement and actions go through /room.
import assert from 'node:assert/strict'
import { once, on } from 'node:events'
import { WebSocket } from 'ws'
import { createGameServer } from '../server.js'
import { available, targeting } from '../src/game/actions.js'
import { bearing, dist, doorNumber, navigation, waypoint } from '../src/game/world.js'
import { answer } from '../src/game/story.js'

async function peer(host, request) {
  const ws = new WebSocket('ws://' + host + '/room', { origin: 'http://' + host })
  const send = (packet) => ws.send(JSON.stringify(packet))
  let pending = 0
  ws.on('message', () => pending++)
  const packets = on(ws, 'message', { close: ['close'] })
  await once(ws, 'open')
  send(request)
  let lobby, state
  async function until(check) {
    while (!check()) {
      const { done, value } = await packets.next()
      assert.ok(!done, 'Disconnected before ' + check)
      pending--
      const packet = JSON.parse(value[0])
      if (packet.type === 'lobby') lobby = packet.lobby
      if (packet.type === 'state') state = packet.state
      if (packet.type === 'notice') assert.fail(packet.text)
    }
  }
  await until(() => lobby)
  const id = lobby.id
  const player = () => state.players[id]
  async function see(check, limit = 12) {
    const start = state?.time || 0
    await until(() => {
      if (!state) return false
      if (check(state, player())) return true
      assert.equal(state.status, 'playing', 'Unexpected end while waiting for ' + check)
      assert.ok(state.time - start < limit, 'Timed out in ' + player().room + ' waiting for ' + check)
    })
    return state
  }

  function action(type, target, value) {
    send({ type: 'action', action: { type, target, value } })
  }

  async function approach(key) {
    // Catch up to the latest tick if a teammate was playing alone.
    await until(() => !pending)
    const start = state.time
    const p = player()
    const { room } = p
    const objects = available(state, p)
    const target = objects.find((o) => o.key === key)
    assert.ok(target, room + ' missing ' + key)
    assert.ok(!target.locked, room + ' locked ' + key)
    const aim = (at) => ({
      yaw: bearing(at, target),
      pitch: Math.atan2(target.y - (room === 'refuge' ? 1.14 : 1.56), dist(at, target)),
    })
    const canAim = (at) => targeting(state, { ...p, x: at.x, z: at.z, ...aim(at) }, objects)?.key === key
    const goal = navigation(room)
      .pool.filter((n) => dist(n, target) < 1.65 && canAim(n))
      .sort((a, b) => dist(a, p) - dist(b, p))[0]
    assert.ok(goal, room + ' unreachable ' + key)
    for (;;) {
      const at = player()
      assert.ok(
        !at.down && state.time - start < 15,
        'Stuck approaching ' + room + '/' + key + ' from ' + at.x + ',' + at.z,
      )
      if (at.hp <= 50 && at.meds) action('heal')
      const ready = canAim(at)
      if (ready && !at.speed && at.interact <= state.time && targeting(state, at)?.key === key) return
      const to = ready ? null : waypoint(room, at, goal)
      const input = ready
        ? { z: 0, ...aim(at) }
        : { yaw: bearing(at, to), pitch: 0, z: -Math.min(1, dist(at, to) / 0.24), sprint: true }
      send({ type: 'input', input: { room, x: 0, ...input } })
      const tick = state.time
      await see((s) => s.time > tick)
    }
  }

  async function use(key, check) {
    await approach(key)
    action('use', key)
    return see(check)
  }
  async function go(room) {
    if (player().room !== 'hall') await use('exit', (_, p) => p.room === 'hall')
    if (room !== 'hall')
      await use(room === 'zero' ? 'lift' : String(doorNumber(state, room)), (_, p) => p.room === room)
  }
  async function solve(room) {
    await use('puzzle', (s) => s.events.some((e) => e.type === 'puzzle' && e.id === id && e.key === room))
    action('solve', 'puzzle', answer(state, room))
    await see((s) => s.flags[room])
  }
  return {
    id,
    code: lobby.code,
    send,
    action,
    see,
    use,
    go,
    solve,
    phase: (phase) => until(() => lobby.phase === phase),
    get state() {
      return state
    },
  }
}

export function pair(t, mode = 'story', difficulty = 'calm', daily = false) {
  return party(t, 2, mode, difficulty, daily)
}

export async function party(t, count, mode, difficulty, daily = false) {
  const { server, close } = createGameServer()
  t.after(close)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port
  const a = await peer(host, { type: 'create', name: '甲', mode, difficulty, daily })
  const team = [a]
  for (let slot = 1; slot < count; slot++)
    team.push(await peer(host, { type: 'join', name: '甲乙丙丁'[slot], code: a.code }))
  a.send({ type: 'start' })
  const [first, ...rest] = await Promise.all(team.map((p) => p.see((s) => s.status === 'playing')))
  for (const data of rest) assert.deepEqual(first, data)
  assert.equal(Object.keys(first.players).length, count)
  assert.equal(first.team, true)
  assert.equal(first.mode, mode)
  assert.equal(first.time, 0)
  t.diagnostic(mode + ' seed ' + first.seed)
  return team
}

export async function openCase(t, difficulty) {
  const [a, b] = await pair(t, 'story', difficulty)
  const initial = a.state.players[a.id].meds
  await a.use('loot1', (_, p) => p.meds === initial + 1)
  a.action('ping')
  const snapshot = await b.see((s) =>
    s.events.some((e) => e.type === 'ping' && e.id === a.id && e.room === 'hall'),
  )
  assert.equal(snapshot.players[a.id].meds, initial + 1)
  assert.equal(snapshot.players[b.id].meds, initial)
  await Promise.all([a.go('home'), b.use('loot1', (_, p) => p.meds === initial + 1).then(() => b.go('home'))])
  await a.use('clue', (s) => s.notes.includes('home'))
  await b.see(
    (s) =>
      s.notes.includes('home') && s.events.some((e) => e.type === 'read' && e.id === a.id && e.key === 'home'),
  )
  await b.solve('home')
  await a.see((s) => s.flags.home)
  await Promise.all([a.use('cache', (s) => s.flags.fuse), b.go('hall')])
  await b.see((s) => s.flags.fuse)
  assert.ok(b.state.notes.includes('home-cache'))
  return [a, b]
}
