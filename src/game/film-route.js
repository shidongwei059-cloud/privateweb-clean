import { titles, layouts, free, navigation } from './world.js'
import { filmDevices, filmAnswer, routes, stripCount } from './film.js'

export const fittings = {
  foyer: { exit: '大门', counter: '售票处', board: '排片表', breaker: '电闸', cinema: '检票口' },
  cinema: { exit: '前厅', booth: '放映间', wings: '后台', seat: '七排四座', screen: '话筒' },
  wings: { exit: '观众厅', list: '场记单', mirror: '化妆镜', trunk: '戏箱', rope: '拉绳' },
  booth: { exit: '观众厅', desk: '修片簿', projector: '放映机', splicer: '接片台', locker: '铁柜' },
}

function visit(p, room, key, text) {
  if (p.room === room) return { room, spot: key, label: text }
  const through = p.room === 'cinema' ? room : 'cinema'
  const spot = Object.keys(routes[p.room]).find((k) => routes[p.room][k] === through)
  return { room, spot, label: (through !== room ? '经观众厅去' : '去') + titles[room] + ' · ' + text }
}
export function filmObjective(s, p) {
  const f = s.flags,
    has = (k) => s.notes.includes(k)
  if (!f.openBox) return visit(p, 'foyer', 'counter', '撬开左侧售票窗的铁盒')
  if (!has('playbill')) return visit(p, 'foyer', 'board', '查看墙上的排片表')
  if (!f.power) return visit(p, 'foyer', 'breaker', '用夜场时间打开电闸')
  if (p.track === 'sound' && !f.locker) {
    if (!f.curtain) return visit(p, 'wings', 'rope', '拉开侧幕寻找两张票')
    return visit(p, 'booth', 'locker', '对齐票孔打开铁柜')
  }
  if (!f.seat) return visit(p, 'cinema', 'seat', '找到黄围巾 · 七排四座')
  if (p.room === 'booth' && !has('edit')) return visit(p, 'booth', 'desk', '查看放映员的修片簿')
  if (!f.trunk) {
    if (!has('order')) return visit(p, 'wings', 'list', '查看道具上场单')
    if (!has('reflection')) return visit(p, 'wings', 'mirror', '擦去化妆镜上的水雾')
    return visit(p, 'wings', 'trunk', '按收场顺序打开戏箱')
  }
  if (!has('edit')) return visit(p, 'booth', 'desk', '查看放映员的修片簿')
  if (!f.loaded) return visit(p, 'booth', 'splicer', '接好三截胶片')
  if (!f.projected) return visit(p, 'booth', 'projector', '按下放映机的启动钮')
  if (!f.mic) return visit(p, 'cinema', 'screen', '到银幕前回应点名')
  if (!f.returned) return visit(p, 'cinema', 'seat', '回七排四座领取纸鱼')
  return visit(p, 'foyer', 'exit', '推开通向街道的大门')
}
export function filmPrompt(s, p, o) {
  const key = o.key,
    r = p.room,
    f = s.flags
  const dest = routes[r][key]
  if (dest) {
    o.door = true
    o.dest = dest
    o.locked = !f.power
    return !f.power ? '检票口 · 需要通电' : (key === 'exit' ? '返回' : '进入') + titles[dest]
  }
  switch (key) {
    case 'exit':
      return f.returned ? '散场 · 推开大门' : '查看大门的插销'
    case 'board':
      return '查看夜场排片表'
    case 'counter':
      return f.openBox ? '重读交班簿' : '撬开售票窗的铁盒'
    case 'breaker':
      return f.power ? '重读夜场须知' : '开启配电闸'
    case 'seat':
      return f.mic
        ? f.returned
          ? '看看纸鱼'
          : '拿起座垫上的纸鱼'
        : f.seat
          ? '查看黄围巾'
          : '调查椅背上的黄围巾'
    case 'screen':
      return f.mic ? '听听话筒' : '握住银幕前的话筒'
    case 'list':
      return '查看道具上场单'
    case 'mirror':
      return s.notes.includes('reflection') ? '查看口红字' : '擦拭化妆镜'
    case 'trunk':
      return f.trunk ? '检查电影盒' : '打开戏箱上的铜扣'
    case 'rope':
      return f.curtain ? '对照两张连座票' : '拉开侧幕'
    case 'desk':
      return '翻开放映员的修片簿'
    case 'splicer':
      return f.loaded ? '检查片尾' : '接片台 · 已找到 ' + stripCount(s) + ' / 3'
    case 'projector':
      return f.projected ? '查看运转中的放映机' : '启动放映机'
    case 'locker':
      return f.locker ? '重听原始声带' : '检查打孔锁'
  }
}
export function filmArrival(from, room) {
  if (room !== 'foyer' && !(room === 'cinema' && from !== 'foyer')) return layouts[room].spawn
  // Leave through the same door one used to enter. Never respawn at the
  // opposite end of the auditorium, or among the seats.
  const [x, , z, yaw] = layouts[room].spots[room === 'foyer' ? 'cinema' : from]
  const a = x + Math.sin(yaw),
    b = z + Math.cos(yaw)
  const pos = free(room, a, b) ? { x: a, z: b } : navigation(room).near({ x: a, z: b })
  return [pos.x, pos.z, Math.atan2(-Math.sin(yaw), -Math.cos(yaw)), -0.075]
}
const noteBySpot = {
  board: 'playbill',
  counter: 'punch',
  breaker: 'passageway',
  seat: 'scarf',
  screen: 'openMic',
  list: 'order',
  mirror: 'reflection',
  trunk: 'trunkFilm',
  rope: 'stubs',
  desk: 'edit',
  splicer: 'joined',
  locker: 'dialogue',
}
export function prerequisite(s, key) {
  const has = (k) => s.notes.includes(k)
  if (key === 'breaker' && !(s.flags.openBox && has('playbill')))
    return s.flags.openBox ? '先查看排片表 · 在售票窗对面' : '先撬开售票窗的铁盒'
  if (key === 'trunk' && !(has('order') && has('reflection')))
    return has('order') ? '收场顺序藏在化妆镜上' : '先找到后台墙上的道具上场单'
  if (key === 'splicer' && stripCount(s) !== 3)
    return !has('edit') ? '缺少修片簿里的胶片' : s.flags.seat ? '还差后台戏箱里的胶片' : '还差七排四座上的胶片'
  if (key === 'locker' && !s.flags.curtain) return '少了两张连座票 · 去后台拉开侧幕'
}
export function canExit(s) {
  return !!(s.flags.returned && s.flags.locker)
}

// 'use' and 'solve' both validate the current, local 3-D interaction.
// The server never trusts a client-submitted flag or a solved dialog.
export function filmInteraction(s, p, o, action, api) {
  const { event, notice, mark, jump, startPry, complete } = api
  const f = s.flags,
    k = o.key,
    r = p.room
  const tell = (text) => notice(s, p, text)
  const read = (key) => mark(s, p, key)
  const perform = (flag, key) => {
    if (!f[flag]) {
      f[flag] = true
      s[flag === 'projected' ? 'projectAt' : flag + 'At'] = s.time
      s.progress++
      event(s, 'film', { id: p.id, key: flag, room: r })
    }
    if (key) read(key)
  }
  if (action.type === 'choose') {
    if (r === 'foyer' && k === 'exit' && f.returned) {
      if (action.value === 'keepsake' || (action.value === 'floodlight' && canExit(s)))
        complete(s, action.value)
    }
    return
  }
  if (action.type === 'solve') {
    if (!Object.hasOwn(filmDevices, k)) return
    const [flag, , room] = filmDevices[k]
    if (r !== room || f[flag] || prerequisite(s, k)) return
    if (action.value !== filmAnswer(s, k)) return event(s, 'wrong', { id: p.id, key: k })
    return perform(flag, noteBySpot[k])
  }
  if (action.type !== 'use') return
  if (o.dest) {
    if (!f.power) return tell('先打开前厅电闸')
    return jump(s, p, o.dest)
  }
  if (k === 'exit') {
    if (!f.returned) return tell('门外拴了根红线 · 散场后放行')
    return event(s, 'choice', { id: p.id })
  }
  if (k === 'counter' && !f.openBox) return startPry(s, p, k)
  if (k === 'seat') {
    if (f.mic) return perform('returned', 'smallFish')
    return perform('seat', 'scarf')
  }
  if (k === 'rope') return perform('curtain', 'stubs')
  if (k === 'projector') {
    if (!f.loaded) return tell('请先在接片台接好三截胶片')
    if (f.projected) return tell('正在放映 · 去银幕前看看')
    return perform('projected')
  }
  if (k === 'screen') {
    if (!f.projected) return tell('话筒没有声音 · 等待放映')
    return perform('mic', 'openMic')
  }
  if (Object.hasOwn(filmDevices, k) && !f[filmDevices[k][0]]) {
    const missing = prerequisite(s, k)
    if (missing) return tell(missing)
    return event(s, 'mechanism', { id: p.id, key: k })
  }
  if (Object.hasOwn(noteBySpot, k)) return read(noteBySpot[k])
}
export function openCounter(s, p, { event, mark }) {
  if (p.room !== 'foyer' || s.flags.openBox || p.down || p.offline || p.hidden) return
  s.flags.openBox = true
  s.openBoxAt = s.time
  event(s, 'film', { id: p.id, key: 'openBox', room: p.room })
  mark(s, p, 'punch')
}
