import { stage } from './render/stage.js'
import { createGame, act, step } from './game/engine.js'
import { available, targeting } from './game/actions.js'
import { bearing, dist, clamp, wrap } from './game/world.js'
import { checkpoint, read, record, preferences, write, saved } from './game/save.js'
import { serializeCase, deserializeCase, maxSaveSize } from './game/transfer.js'
import { connectGame, reconnectCode } from './net.js'
import { invitationURL, joinedRoomCode } from './invite.js'
import { createAudio } from './audio.js'
import { controls, isTouch } from './input.js'
import { mountPuzzle } from './ui/puzzle.js'
import * as pages from './ui/views.js'
import { createHUD } from './ui/hud.js'
import { voiceover } from './ui/voice.js'
import { movementSounds, spatialCue } from './ui/foley.js'
import { reconnectDialog } from './ui/reconnect.js'
import wall from './maps/wall.webp'
import fabric from './maps/fabric.webp'
import relics from './maps/relics.webp'

const $ = (id) => document.getElementById(id)
const root = $('game'),
  screen = $('screen'),
  hud = createHUD(isTouch)
// Share the renderer's assets even when the game is packaged as a single HTML file.
for (const [id, url] of Object.entries({ wall, fabric, relics })) {
  screen.style.setProperty('--paper-' + id, 'url("' + url + '")')
}
const audio = createAudio(spatialCue),
  prefs = preferences(),
  voice = voiceover(prefs, audio.context)
const footsteps = movementSounds(audio)
// Only the optional short edition contains these four playable snapshots.
// Starting or replaying a scene must leave the original snapshot untouched.
const encounters = __ENCOUNTERS__
const joinCode = encounters ? '' : joinedRoomCode(location.search)
const form = {
  name: String(read('name', '')),
  code: joinCode,
  mode: 'story',
  tab: joinCode ? 'join' : 'create',
}
let scene,
  game,
  client,
  info,
  myId = '1',
  clean = null,
  seq = 0,
  notifying,
  previous = 0,
  storageWarning = false
let began = false,
  interactions = [],
  aimed = null,
  lastSave = 0,
  precision = 0,
  lastPhysics = 0
const history = []
const page = () => history.at(-1)?.name
const player = () => game?.players[myId]
const recovery = reconnectDialog(quit)
let excerpt = null
const playing = () => game?.status === 'playing' && page() === 'play' && !recovery.open
const settingsChanged = () => {
  audio.volume(prefs.volume)
  audio.mute(prefs.muted || document.hidden)
  voice.sync()
  root.classList.toggle('swap-stick', isTouch && prefs.swapStick)
  root.classList.toggle('reduced', !prefs.motion)
  root.classList.toggle('no-flash', !prefs.flashes)
  scene?.refresh()
}
root.classList.toggle('touch', isTouch)
settingsChanged()
function sound() {
  if (!began) {
    began = true
    try {
      audio.enable()
    } catch {
      began = false
    }
  }
}
function notify(text, duration = 2750) {
  clearTimeout(notifying)
  const n = $('notice')
  n.textContent = text
  n.classList.toggle('show', !!text)
  if (text) notifying = setTimeout(() => n.classList.remove('show'), duration)
}
const input = controls({
  canvas: $('view'),
  stick: hud.stick,
  knob: hud.knob,
  settings: prefs,
  playing,
  command,
  sync,
  changed() {
    if (client && playing() && player()) client.sendInput(input.input(0, player()))
  },
  assist: () => {
    if (playing()) hud.tip('按住拖动环顾 · 方向键转头 · 空格发射', 4200)
  },
})

function safeSave() {
  if (encounters) return
  if (game && game.mode === 'story' && !game.team && game.status === 'playing' && !player().down) {
    if (!checkpoint(game) && !storageWarning) {
      storageWarning = true
      notify('浏览器未允许本地存储 · 进度仅在本页保留')
    }
    lastSave = game.time
  }
}
function render() {
  clean?.()
  clean = null
  const { name, arg } = history.at(-1)
  const play = name === 'play'
  root.classList.toggle('menu', !game)
  root.classList.toggle('engaged', play)
  root.dataset.page = name
  screen.hidden = play
  $('hud').hidden = !play
  screen.className = 'panel-' + name
  if (!game) scene.prepareParty(name === 'lobby' || name === 'invite' ? info : null)
  if (play || name === 'menu') scene?.refresh()
  if (!play) {
    root.classList.remove('startled')
    if (began)
      audio.environment({
        room: player()?.room || 'hall',
        danger: 0,
        health: 100,
        running: false,
        hidden: false,
        paused: !!game,
      })
    if (client && player())
      client.sendInput({
        room: player().room,
        x: 0,
        z: 0,
        yaw: player().yaw,
        pitch: player().pitch,
        sprint: false,
      })
    input.stop()
    hud.tip('')
  }
  if (!['story', 'read', 'ending', 'memory'].includes(name)) voice.stop()
  if (play) {
    screen.replaceChildren()
    previous = lastPhysics = performance.now()
    if (navigator.userActivation?.isActive) input.lock()
    return
  }
  let html = ''
  switch (name) {
    case 'menu':
      html = pages.menu(prefs, encounters ? '' : reconnectCode(), encounters)
      break
    case 'encounter':
      html = pages.encounter(prefs, arg)
      break
    case 'story':
    case 'challenge':
      html = pages.intro(prefs, name)
      break
    case 'online':
      html = pages.multiplayer(prefs, form)
      break
    case 'connecting':
      html = pages.connecting()
      break
    case 'lobby':
      html = pages.lobby(info)
      break
    case 'invite':
      html = pages.invite(info, invitationURL(info.code, location.href))
      break
    case 'pause':
      html = pages.pause(game, player(), info, excerpt)
      break
    case 'leave':
      html = pages.confirmLeave(game)
      break
    case 'controls':
      html = pages.controls(isTouch, prefs.swapStick)
      break
    case 'records':
      html = pages.records()
      break
    case 'saveFiles':
      html = pages.saveFiles()
      break
    case 'confirmImport':
      html = pages.confirmImport(arg)
      break
    case 'credits':
      html = pages.credits()
      break
    case 'options':
      html = pages.settingsView(prefs, isTouch)
      break
    case 'journal':
      html = pages.journal(game, player(), arg || 'map', prefs.guide)
      break
    case 'read':
      html = pages.reading(game, arg, game.videoFrame || scene.still)
      break
    case 'choice':
      html = pages.choiceView(game)
      break
    case 'memory':
      html = pages.finished(null, null, arg)
      break
    case 'ending':
      html = pages.finished(game, info, null, excerpt)
      break
    case 'puzzle':
      screen.replaceChildren()
      clean = mountPuzzle(screen, game, arg, {
        close: () => back(),
        cue: audio.cue,
        submit: (value) => send('solve', 'puzzle', value),
      })
      return
  }
  screen.innerHTML = html
  screen.scrollTop = 0
  if (name === 'online' && form.tab === 'join' && !isTouch) $('codeInput')?.focus()
}
function open(name, arg) {
  history.push({ name, arg })
  render()
}
function single(name, arg) {
  history.length = 0
  open(name, arg)
}
function back() {
  const n = page()
  if (n === 'connecting') {
    client?.leave()
    client = null
    return single('online')
  }
  if (n === 'lobby') return quit()
  if (n === 'ending') return
  if (n === 'online') return single('menu')
  if (history.length <= 1) return
  history.pop()
  render()
}
function quit() {
  safeSave()
  client?.leave()
  client = null
  info = null
  game = null
  excerpt = null
  myId = '1'
  interactions = []
  aimed = null
  notify('')
  hud.caption('')
  voice.stop()
  single('menu')
}
function resetAim() {
  const p = player()
  if (p.room === 'ward' && prefs.frights) voice.prepare('flower')
  input.view(p)
  interactions = available(game, p)
  aimed = targeting(game, p, interactions)
  precision = 0
}
function start(s, id = '1') {
  scene.resetFrights()
  game = s
  myId = id
  seq = game.seq
  lastSave = s.time
  resetAim()
  single('play')
  hud.init(game, player(), prefs.swapStick, excerpt)
  hud.feedback('door')
  if (s.team && !isTouch && !input.locked()) hud.tip('点击画面锁定视角　G 集合　J 地图')
  if (!s.team && s.time === 0) safeSave()
  audio.cue('start')
}
function fresh(mode) {
  const seed = new Uint32Array(1)
  crypto.getRandomValues(seed)
  start(createGame({ mode, seed: seed[0], difficulty: prefs.difficulty }))
}
function screenChanged() {
  const p = player()
  if (!game || !p) return
  if (game.status !== 'playing') {
    if (page() !== 'ending') {
      const win = game.status === 'won'
      if (!encounters) record(game)
      notify('')
      voice.stop()
      single('ending')
      audio.cue(win ? 'ending' : 'lost')
      if (game.ending === 'dawn') voice.perform('here', null, 1670)
    }
    return
  }
  if (page() === 'puzzle' && (game.flags[p.room] || p.down)) single('play')
  if (p.down && page() === 'choice') single('play')
}

function react() {
  const p = player()
  const playHere = (name, source) => spatialCue(audio, name, p, source)
  for (const e of game.events) {
    if (e.seq <= seq) continue
    seq = e.seq
    const mine = e.id === myId
    const here = !e.room || e.room === p.room
    const msg = (text) => {
      if (prefs.caption) hud.caption(text)
    }
    switch (e.type) {
      case 'door':
        if (mine) {
          if (e.from === 'ward') voice.stop()
          resetAim()
          hud.feedback('door')
          scene.load(p.room)
          audio.cue(p.room === 'zero' || e.from === 'zero' ? 'lift' : 'door')
          if (!game.team) safeSave()
        } else if (e.from === p.room || here) audio.cue('door', 0.45, 0.45)
        break
      case 'read':
        if (mine) {
          if (e.key === 'home' && e.first) scene.photo()
          // A newly found seal replaces the completed mechanism in the back stack.
          if (page() === 'puzzle' && game.flags[p.room]) history.pop()
          if (e.key === 'home-omen') {
            scene.capture(game, p)
            if (!game.team && scene.still) {
              game.videoFrame = scene.still
              safeSave()
            }
          }
          open('read', e.key)
          audio.cue('paper')
          narrate(e.key)
        }
        break
      case 'puzzle':
        if (mine) open('puzzle', e.key)
        break
      case 'choice':
        if (mine) open('choice')
        break
      case 'share':
        if (!mine) notify(e.text)
        break
      case 'notice':
        if (mine) notify(e.text)
        break
      case 'pickup':
      case 'success':
      case 'valve':
      case 'heal':
        if (mine || e.type === 'success' || e.type === 'valve' || e.shared) {
          notify(e.text)
          audio.cue(e.type)
        }
        break
      case 'wrong':
        if (mine) {
          audio.cue('wrong')
          notify('机关没有松开')
        }
        break
      case 'hit':
        if (mine) {
          audio.cue('hit')
          hud.feedback('hit')
          if (game.team && !playing()) notify('正在受到攻击 · 生命 ' + p.hp, 1800)
        }
        break
      case 'shot':
        if (here) {
          if (mine) audio.cue('shot', -0.17)
          else playHere('shot', game.players[e.id])
        }
        if (mine) {
          hud.feedback('shot')
          if (e.target) {
            hud.feedback('attack')
            msg(e.key === 'bride' ? '红衣只是停住了' : '浸水者倒下了')
          }
        }
        break
      case 'charge':
        if (here) {
          playHere(
            'breath',
            game.enemies.find((a) => a.id === e.who),
          )
          if (mine) msg('湿脚步突然停了')
        }
        break
      case 'lunge':
        if (here)
          playHere(
            'lunge',
            game.enemies.find((a) => a.room === p.room && a.strike && a.prey === e.id),
          )
        break
      case 'repel':
        if (here) {
          if (playing()) scene.repel(game, p, e.who)
          audio.cue('repel')
          msg('手电光驱散了红衣')
        }
        break
      case 'down':
      case 'revive':
        if (mine && e.type === 'down' && ['read', 'choice', 'puzzle'].includes(page())) single('play')
        notify(e.text)
        audio.cue(e.type)
        break
      case 'hide':
      case 'unhide':
      case 'torch':
        if (mine) {
          if (e.type === 'torch') audio.click()
          else audio.cue(e.type)
        }
        break
      case 'ping':
        audio.cue('ping')
        notify(e.text)
        break
      case 'monster':
        if (here) {
          const ghost = game.enemies.find((m) => m.id === e.who)
          const angle = ghost ? wrap(bearing(p, ghost) - p.yaw) : 0
          playHere(e.key === 'bride' ? 'bride' : 'monster', ghost)
          msg(
            e.key === 'bride'
              ? '布料摩擦声越来越近'
              : Math.cos(angle) < 0
                ? '身后有湿漉漉的脚步声'
                : '前面有湿漉漉的脚步声',
          )
        }
        break
      case 'omen':
        if (mine && ['ward', 'wedding'].includes(e.key)) audio.cue('omen')
        break
      case 'echo':
        if (here) {
          const text = {
            hush: '有人在叫你的名字',
            knock: '墙里响了三声',
            step: '另一双鞋，走在你后面',
            visitor: '电梯前，传来两声湿脚步',
            procession: '天井里，五盏红灯正穿过雨幕',
            surge: '电线发出噼啪声',
            lights: '灯管忽然暗了下来',
            radio: '喇叭里传来嘶声',
            siren: '泄压完成，广播台来电',
            breath: '有呼吸声贴着耳边',
            curtain: '帘子后面有什么东西',
            television: '电视里的画面变了',
            numbers: '所有的门牌都变成了 404',
            prints: '地上多了一串湿脚印',
            veil: '门缝里挤进了一角红布',
            ring: '值班室的电话响了',
          }[e.key]
          playHere(e.key.endsWith('-omen') ? 'omen' : e.key)
          if (text) msg(text)
        }
    }
  }
  screenChanged()
}
function narrate(key) {
  if (key === 'office-omen') voice.perform('line', 'reply')
  if (key === 'archive-seal') voice.perform('tape')
  if (key === 'intro') voice.perform('call')
}
function send(type, target, value) {
  if (!game || game.status !== 'playing') return
  if (type === 'fire') {
    const p = player(),
      aim = input.input(0, p)
    p.yaw = aim.yaw
    p.pitch = aim.pitch
    if (client) return client.action({ type, yaw: aim.yaw, pitch: aim.pitch, room: p.room })
  }
  if (client) {
    client.action({ type, target, value })
    return
  }
  const progress = game.progress
  act(game, myId, { type, target, value })
  react()
  if (progress !== game.progress) safeSave()
}
function connect(join) {
  if (join && !/^[a-zA-Z0-9]{5}$/.test(form.code.trim())) return notify('请输入五位房间码')
  form.name = form.name.trim().slice(0, 10)
  write('name', form.name)
  const name = form.name || '调查员' + String(Math.floor(Math.random() * 90) + 10)
  client?.leave()
  client = connectGame({
    onMessage(text) {
      if (!recovery.open) notify(text)
    },
    onRetry(deadline) {
      recovery.update(deadline, form.code, game?.status === 'playing')
      if (deadline) {
        input.stop()
        voice.stop()
        notify('')
      } else {
        previous = lastPhysics = performance.now()
        scene.refresh()
      }
    },
    onClose(text) {
      client = null
      game = null
      info = null
      single('online')
      notify(text, 4000)
    },
    onLobby(room) {
      const previousPhase = info?.phase
      info = room
      form.code = room.code
      if (joinCode && location.search.includes('join=')) {
        const clean = new URL(location.href)
        clean.searchParams.delete('join')
        window.history.replaceState(null, '', clean)
      }
      if (room.phase === 'lobby') {
        game = null
        if (page() === 'invite') render()
        else single('lobby')
      } else if (room.phase === 'ended' && page() === 'ending' && previousPhase === 'ended') render()
    },
    onState(s) {
      if (!s?.players?.[info?.id]) return
      if (!game) {
        start(s, info.id)
      } else {
        const lastRoom = player().room
        game = s
        if (lastRoom !== player().room) resetAim()
      }
      react()
      if (page() === 'journal') pages.refreshMap?.(screen, game, player(), prefs.guide)
    },
  })
  open('connecting')
  if (join) client.join({ code: form.code, name })
  else client.create({ name, mode: form.mode, difficulty: prefs.difficulty })
}

async function fullScreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else {
      await root.requestFullscreen()
      if (isTouch) await window.screen.orientation?.lock?.('landscape').catch(() => {})
    }
  } catch {
    notify('此浏览器未提供全屏模式')
  }
}
function changePrefs() {
  settingsChanged()
  write('preferences', prefs)
  if (!playing()) render()
}
function command(cmd, value) {
  if (!scene || recovery.open) return
  sound()
  if (cmd === 'full') return fullScreen()
  if (cmd === 'sound') {
    prefs.muted = !prefs.muted
    changePrefs()
    return
  }
  if (cmd === 'back') return back()
  if (encounters) {
    if (cmd === 'encounter' && page() === 'menu' && Object.hasOwn(encounters, value)) {
      return open('encounter', encounters[value])
    }
    if (cmd === 'enter' && page() === 'encounter') {
      excerpt = history.at(-1).arg
      return start(structuredClone(excerpt.state))
    }
    if (cmd === 'retry' && excerpt) return start(structuredClone(excerpt.state))
  }
  if (cmd === 'noteBack') {
    if (page() === 'read') back()
    return
  }
  if (cmd === 'journalBack') {
    if (page() === 'journal') back()
    return
  }
  if (cmd === 'return' || cmd === 'quit') return quit()
  if (cmd === 'leave') {
    if (!game || (!game.team && game.mode === 'story')) return quit()
    return open('leave')
  }
  if (cmd === 'resume') {
    if (game) single('play')
    return
  }
  if (cmd === 'pause') {
    if (playing()) open('pause')
    return
  }
  if (cmd === 'continue') {
    const file = saved()
    if (file) return start(file)
    notify('没有可读取的进度')
    return
  }
  if (cmd === 'start') return fresh(value)
  if (cmd === 'retry') return fresh(game.mode)
  if (cmd === 'story') {
    open('story')
    voice.perform('call')
    return
  }
  if (cmd === 'ending') return send('choose', 'puzzle', value)
  if (cmd === 'use' && playing()) {
    const p = player()
    if (p.down) return
    if (p.hidden) return send('escape')
    const look = input.input(0, p)
    p.yaw = look.yaw
    p.pitch = look.pitch
    const target = targeting(game, p)
    if (!target) {
      hud.tip('再靠近一点，对准门或标记', 1900)
      return
    }
    return send('use', target.key)
  }
  if (cmd === 'fire' && playing()) {
    if (!game.flags.gun) {
      if (aimed) command('use')
      return
    }
    return send('fire')
  }
  if (['torch', 'heal', 'ping'].includes(cmd) && playing()) return send(cmd)
  if (cmd === 'journalTab') {
    history.at(-1).arg = value
    render()
    return
  }
  if (cmd === 'review') {
    open('read', value)
    audio.cue('paper')
    narrate(value)
    return
  }
  if (cmd === 'memory') return open('memory', value)
  if (cmd === 'saveFiles' && page() === 'records') return open('saveFiles')
  if (cmd === 'exportSave' && page() === 'saveFiles') {
    const current = saved()
    if (!current) return notify('找不到可导出的剧情存档')
    try {
      const blob = new Blob([serializeCase(current)], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = 'FloorZero-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.json'
      root.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    } catch {
      notify('无法准备存档文件，请检查浏览器的下载设置')
    }
    return
  }
  if (cmd === 'importSave' && page() === 'saveFiles') return $('importFile').click()
  if (cmd === 'applySave' && page() === 'confirmImport') {
    const file = history.at(-1).arg
    start(file)
    safeSave()
    return
  }
  if (['challenge', 'online', 'options', 'controls', 'records', 'journal', 'credits'].includes(cmd)) {
    if (cmd === 'online' && reconnectCode()) {
      form.code = reconnectCode()
      form.tab = 'join'
    }
    if (cmd === 'journal') audio.cue('read')
    return open(cmd)
  }
  if (cmd === 'toggle') {
    prefs[value] = !prefs[value]
    return changePrefs()
  }
  if (cmd === 'difficulty' || cmd === 'quality') {
    prefs[cmd] = value
    return changePrefs()
  }
  if (cmd === 'resetSettings') {
    const mode = prefs.difficulty
    write('preferences', null)
    Object.assign(prefs, preferences(), { difficulty: mode })
    return changePrefs()
  }
  if (cmd === 'tab' || cmd === 'teamMode') {
    if (cmd === 'tab') form.tab = value
    else form.mode = value
    return render()
  }
  if (cmd === 'createRoom') return connect(false)
  if (cmd === 'joinRoom') return connect(true)
  if (cmd === 'hostStart') return client?.start()
  if (cmd === 'backRoom') return client?.back()
  if (cmd === 'invite' && info?.phase === 'lobby') return open('invite')
  if ((cmd === 'copy' || cmd === 'copyLink') && info) {
    const link = cmd === 'copyLink'
    const payload = link ? invitationURL(info.code, location.href) : info.code
    if (!payload) return
    function manual() {
      const field = $('inviteAddress')
      if (!link || !field) return notify('房间码　' + payload)
      field.focus()
      field.select()
      field.setSelectionRange(0, payload.length)
      notify('已选中邀请链接，长按或按 Ctrl+C 复制')
    }
    if (!navigator.clipboard?.writeText) return manual()
    navigator.clipboard
      .writeText(payload)
      .then(() => notify(link ? '邀请链接已复制' : '房间码已复制'))
      .catch(manual)
  }
}

root.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-cmd]')
  if (!b || b.disabled) return
  const cmd = b.dataset.cmd
  if (!playing() && cmd !== 'sound') audio.cue('button', 0, 0.53)
  command(cmd, b.dataset.value)
})
root.addEventListener('input', (e) => {
  const el = e.target,
    k = el.dataset.set
  if (el.id === 'alias') form.name = el.value
  if (el.id === 'codeInput') form.code = el.value.trim().toUpperCase()
  if (!k) return
  prefs[k] = Number(el.value)
  el.nextElementSibling.textContent = Math.round(prefs[k] * 100) + '%'
  if (k === 'volume') prefs.muted = false
  sound()
  settingsChanged()
  write('preferences', prefs)
})
root.addEventListener('change', async (e) => {
  const field = e.target
  if (field.id !== 'importFile' || page() !== 'saveFiles') return
  const file = field.files?.[0]
  field.value = ''
  if (!file) return
  if (file.size > maxSaveSize) return notify('文件过大，请选择导出的剧情存档')
  try {
    const loaded = deserializeCase(await file.text())
    if (field.isConnected && page() === 'saveFiles') {
      notify('')
      open('confirmImport', loaded)
    }
  } catch {
    if (field.isConnected) notify('存档无效或版本不符，原进度保持不变')
  }
})
root.addEventListener('keydown', (e) => {
  if (page() === 'online' && e.key === 'Enter' && e.target.tagName === 'INPUT') {
    e.preventDefault()
    command(form.tab === 'join' ? 'joinRoom' : 'createRoom')
  }
})
root.addEventListener('pointerover', (e) => {
  const item = e.target.closest('.title-option')
  if (!item || item.classList.contains('chosen')) return
  screen.querySelector('.chosen')?.classList.remove('chosen')
  item.classList.add('chosen')
  if (!isTouch) audio.cue('tick', 0, 0.25)
})
document.addEventListener('fullscreenchange', () => {
  if (page() === 'menu' || page() === 'options') render()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    safeSave()
    voice.stop()
  } else if (began) audio.enable()
  settingsChanged()
  previous = lastPhysics = performance.now()
})
window.addEventListener('pagehide', safeSave)
let lost = false
$('view').addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  lost = true
  if (playing()) command('pause')
  notify('图形设备中断，正在恢复画面…', 60000)
})
$('view').addEventListener('webglcontextrestored', () => {
  lost = false
  scene?.refresh()
  notify('画面已恢复')
})

// Input transitions also advance the simulation. A slow frame must not charge
// an entire frame of movement to a key that was pressed just before rendering.
function sync(timestamp) {
  const p = player()
  if (!playing() || !p) return
  const now = Math.min(performance.now(), timestamp)
  const dt = Math.max(0, (now - lastPhysics) / 1000)
  lastPhysics = Math.max(now, lastPhysics)
  const packet = input.input(Math.min(dt, 0.174), p)
  if (game.team) {
    client?.sendInput(packet)
    p.yaw = packet.yaw
    p.pitch = packet.pitch
  } else {
    const budget = scene.software ? 0.32 : 0.25
    // Loading geometry or a long shader compilation must not teleport a
    // player past a door. The timed escape still counts real seconds.
    if (game.mode === 'challenge' && dt > budget) game.time += dt - budget
    precision += Math.min(dt, budget)
    while (precision >= 1 / 60 && playing()) {
      step(game, 1 / 60, { [myId]: packet })
      precision -= 1 / 60
    }
    if (game.seq > seq || game.status !== 'playing') react()
    if (!encounters && game.time - lastSave >= 16 && game.mode === 'story') safeSave()
  }
}
function animate(ms) {
  requestAnimationFrame(animate)
  if (lost || document.hidden) return
  const dt = Math.max(0, (ms - previous) / 1000)
  previous = ms
  sync(ms)
  const p = player(),
    play = playing()
  let danger = 0
  if (play) {
    interactions = available(game, p)
    aimed = targeting(game, p, interactions)
  }
  const frozen = !play && page() !== 'menu' && (!game?.team || game.status !== 'playing')
  const out = scene.frame(game, p, dt, interactions, play, !game, frozen)
  if (out && play) {
    if (out.whisper) {
      voice.perform('flower')
      if (prefs.caption) hud.caption('耳边的低语　「好看吗？」', 1740)
    }
    root.classList.toggle('startled', out.fear > 0.52)
    danger = hud.draw(game, p, interactions, aimed, scene.project, prefs)
    $('hands').style.transform = 'translate3d(' + -out.sway * 9 + 'px,' + out.bob * 5 + 'px,0)'
    if (began) {
      audio.update(p.room === 'hall' ? clamp(0.765 - 0.31 * p.x, 0.36, 1) : 0.035, -Math.cos(p.yaw))
      audio.environment({
        room: p.room,
        danger,
        health: p.hp,
        hidden: p.hidden,
        running: p.speed > 2.5,
        listener: p,
        paused: false,
      })
      footsteps(game, p)
    }
  } else if (!play && out && began) {
    audio.environment({
      room: p?.room || 'hall',
      danger: 0,
      health: 100,
      running: false,
      hidden: false,
      paused: !!game,
    })
  }
}

async function boot() {
  try {
    scene = await stage($('view'), prefs, audio)
    single('menu')
    previous = performance.now()
    scene.frame(null, null, 0.04, [], false, true)
    $('loader').remove()
    if (joinCode) open('online')
    requestAnimationFrame(animate)
  } catch (err) {
    console.error(err)
    $('loader').innerHTML =
      '<h2>无法启动三维场景</h2><p>请使用支持 WebGL 2 的浏览器，并开启硬件加速。</p><button class="action" type="button">重新加载</button>'
    $('loader').querySelector('button').onclick = () => location.reload()
  }
}
boot()
