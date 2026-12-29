import { dailyDate, dailyKey, serviceDay, issue, duration, rounds } from '../game/daily.js'
import { tossInterval } from '../game/distraction.js'
import { filmChapters, filmNoteOrder, stripCount } from '../game/film.js'
import { canExit } from '../game/film-route.js'
import { filmStill, ticketArt, finalFrame } from './reels.js'
import './cinema.css'
import { esc, icon, glyph, btn } from './icons.js'
import { chapters, locationName, doorNumber } from '../game/world.js'
import {
  note,
  noteOrder,
  names,
  objective,
  formatTime,
  chapter,
  endings,
  modes,
  difficulties,
  hasTrue,
  witnessed,
  tapeClips,
} from '../game/story.js'
import { threadsView, equipmentView, missingLead, broadcast, lastTape } from './investigation.js'
import { startingRounds } from '../game/equipment.js'
import { rules } from '../game/engine.js'
import { saved, recollections, photoReady } from '../game/save.js'
import { floorMap } from './floor-map.js'
import { sharedKit } from './share-kit.js'
export { refreshKit } from './share-kit.js'
export { refreshMap } from './floor-map.js'
import { renderSVG } from 'uqr'
import licenses from '../../THIRD_PARTY_NOTICES.txt?raw'

const title = document.querySelector('#loader img').src
const heading = (label, text) =>
  '<header class="paperhead"><small>' + label + '</small><h2>' + text + '</h2></header>'
const close = () => glyph('back', 'close', '关闭', 'exit')
const full = () =>
  document.fullscreenEnabled
    ? glyph(
        'full',
        document.fullscreenElement ? 'unfull' : 'full',
        document.fullscreenElement ? '退出全屏' : '全屏',
      )
    : ''
const tools = (opts) =>
  '<nav class="sys">' +
  glyph('sound', opts.muted ? 'quiet' : 'volume', opts.muted ? '开启声音' : '静音') +
  glyph('options', 'settings', '设置') +
  full() +
  '</nav>'
const frame = (head, body, actions = '', kind = '') =>
  '<div class="layer"><section class="dialog ' +
  kind +
  '">' +
  close() +
  head +
  '<div class="area">' +
  body +
  '</div>' +
  (actions ? '<footer class="foot">' + actions + '</footer>' : '') +
  '</section></div>'
const seal = (t) => '<span class="seal">' + t + '</span>'
const choice = (cmd, list, active) =>
  '<div class="choices">' +
  Object.entries(list)
    .map(
      ([id, n]) =>
        '<button type="button" data-cmd="' +
        cmd +
        '" data-value="' +
        id +
        '" aria-pressed="' +
        (active === id) +
        '">' +
        n +
        '</button>',
    )
    .join('') +
  '</div>'
const dangerCopy = {
  calm: '适合先看剧情。追击较慢，随身补给更充足。',
  normal: '脚步会惊动楼里的东西。记住柜子和出口的位置。',
  nightmare: '追击更快，伤害更高。每一发信号弹都很珍贵。',
}
const subText = (label, t) => '<div class="feature"><span>' + label + '</span><strong>' + t + '</strong></div>'
function difficulty(opts) {
  return (
    '<div class="select-block"><small>调查难度</small>' +
    choice('difficulty', difficulties, opts.difficulty) +
    '<p>' +
    dangerCopy[opts.difficulty] +
    '</p></div>'
  )
}
export function menu(opts, recent = '', encounters = null, scenes = 0) {
  const first = !encounters && saved(),
    second = !encounters && saved('film')
  const file = second && (!first || second.savedAt > first.savedAt) ? second : first
  const lines = encounters
    ? Object.entries(encounters).map(([key, item]) => [
        'encounter',
        item.title + '<small>' + item.location + '</small>',
        key,
      ])
    : [
        ...(file ? [['continue', '继续调查', file.mode]] : []),
        ['story', '雨夜筒子楼<small>第一章</small>'],
        ['film', '散场以后<small>第二章</small>'],
        ['challenge', '限时挑战'],
        ['online', '联机合作' + (recent ? '<small>重连 ' + esc(recent) + '</small>' : '')],
      ]
  return (
    '<div class="title-stage">' +
    tools(opts) +
    '<div class="front' +
    (lines.length > 4 ? ' more-stories' : '') +
    (!encounters ? ' double-bill' : '') +
    '">' +
    '<header class="mast"><h1><img src="' +
    title +
    '" alt="第零层"/></h1><div class="subname"><i></i>' +
    (encounters
      ? ['雨夜试胆', '旧事回声', '散场以后'][scenes] + seal(scenes ? '剧情' : '片段')
      : '南纺旧事' + seal('九七')) +
    '<i></i></div></header>' +
    '<nav class="main-actions" aria-label="主菜单">' +
    lines
      .map(
        ([cmd, text, value], i) =>
          '<button class="title-option' +
          (i === 0 ? ' chosen' : '') +
          '" data-cmd="' +
          cmd +
          (value ? '" data-value="' + value : '') +
          '"><span class="dot-diamond"></span>' +
          text +
          (cmd === 'continue' ? '<small>' + esc(locationName(file, file.players['1'].room)) + '</small>' : '') +
          '</button>',
      )
      .join('') +
    '</nav></div><footer class="title-bottom"><button data-cmd="controls">' +
    icon('help') +
    '操作说明</button><i></i>' +
    (encounters
      ? '<button data-cmd="moreScenes">' +
        icon('swap') +
        (scenes ? '返回试胆' : '旧事回声') +
        '</button><i></i><button data-cmd="filmScenes">' +
        icon('movie') +
        (scenes === 2 ? '旧事回声' : '礼堂试玩') +
        '</button><i></i><button data-cmd="credits">' +
        icon('book') +
        '制作与许可'
      : '<button data-cmd="records">' +
        icon('book') +
        '调查档案' +
        (photoReady() && !recollections().photo ? '<span class="new-roll">新</span>' : '')) +
    '</button></footer>' +
    '<div class="listen">' +
    icon('headphones') +
    (encounters ? '含突发音效，请先调低音量' : '建议佩戴耳机') +
    '</div><div class="portrait-hint">横屏游玩，视野更开阔</div></div>'
  )
}
export function encounter(opts, item) {
  return frame(
    heading(
      (item.state.mode === 'film' ? '第二章 · ' : item.story ? '剧情试玩 · ' : '试胆 · ') + item.location,
      item.title,
    ),
    '<div class="prose"><p>' +
      item.lead +
      '</p><p>' +
      item.action +
      '</p><blockquote>' +
      (opts.frights
        ? '含突然贴近的面孔和突发音效。请先调低音量。'
        : '近身惊吓已关闭。可在设置中开启。真实敌人仍会造成伤害。') +
      '</blockquote></div>',
    btn('options', '设置') + btn('enter', '进入现场' + icon('next'), 'primary'),
    'excerpt',
  )
}
function challengeTabs(choiceId, team = false) {
  return (
    '<div class="challenge-tabs">' +
    choice('challengeSet', { random: '随机楼层', daily: '每日同图' }, choiceId) +
    (choiceId === 'daily' ? dailyRule(serviceDay(), team) : '') +
    '</div>'
  )
}
function dailyRule(day, team = false) {
  const variant = issue(day)
  if (!variant) return ''
  return (
    '<div class="day-stamp"><b>' +
    dailyDate(day).replaceAll('-', '.') +
    '　' +
    variant.name +
    '</b><span>' +
    variant.rule +
    '</span>' +
    (team ? '<small>以建房时的日期为准</small>' : '') +
    '</div>'
  )
}
function startingKit(mode, difficulty, day) {
  const kit = rules[difficulty]
  const bullets = mode === 'challenge' ? rounds(kit.ammo, day) : startingRounds[difficulty]
  const tools = [
    ['gun', '信号枪 · ' + bullets + ' 发'],
    ['bar', '红柄撬棍'],
    ['washer', '金属垫圈'],
    ['med', '急救包 × ' + kit.meds],
  ]
  return (
    '<div class="departure" aria-label="出发装备">' +
    tools.map(([type, name]) => '<span>' + icon(type) + name + '</span>').join('') +
    '</div>'
  )
}
export function intro(opts, mode, challengeSet = 'random') {
  const current = mode !== 'challenge' && saved(mode)
  const resume = current ? btn('continue', '继续本章' + icon('next'), 'primary', mode) : ''
  if (mode === 'film')
    return frame(
      heading('第二章　·　陈雨　/　七月十六日', '散场以后'),
      '<div class="prose">' +
        ticketArt() +
        '<p>爸爸在泵房失踪前，答应陪我看电影。</p><p>二十年后，我攥着票回来。检票口的灯亮了。</p><blockquote>“小雨，散场了，坐在原地。爸爸来接你。”</blockquote></div><div>' +
        difficulty(opts) +
        startingKit(mode, opts.difficulty) +
        '</div>',
      '<small>' +
        (current ? '重开将替换本章进度' : '独立存档 · 可直接游玩') +
        '</small>' +
        btn('start', (current ? '重开本章' : '进入礼堂') + icon('next'), current ? '' : 'primary', 'film') +
        resume,
      'intro film',
    )
  const story = mode === 'story',
    day = !story && challengeSet === 'daily' ? serviceDay() : undefined,
    book = recollections(),
    best =
      day !== undefined
        ? book.dailies?.[dailyKey(day, opts.difficulty, false)]?.time
        : book.times['challenge-' + opts.difficulty]
  let text = story
    ? '<p>明早六点，南纺宿舍四号楼就要拆了。</p><p>姐姐林晚在自己的婚宴上失踪。二十年后，我接到她的电话，来电号码是早已停机的 404。</p><blockquote>“阿澈。是我。来四楼。照片还在老地方。”</blockquote>'
    : challengeTabs(challengeSet) +
      '<p>五盘磁带散落在四楼。所有房门已解锁。收齐后从 401 旁的电梯撤离。</p><div class="stats">' +
      subText('倒计时', formatTime(duration(rules[opts.difficulty].seconds, day))) +
      subText(issue(day) ? '今日最佳' : '最佳用时', best ? formatTime(best) : '—') +
      subText('目标', '5 盘磁带') +
      '</div>'
  return frame(
    heading(
      story ? '第一章　·　林澈　/　七月十五日' : '限时挑战 · 单人',
      '' + (story ? '雨夜归来' : '回收磁带'),
    ),
    '<div class="prose">' +
      text +
      '</div><div>' +
      difficulty(opts) +
      startingKit(mode, opts.difficulty, day) +
      '</div>',
    '<small>' +
      (story
        ? current
          ? '重开将替换本章进度'
          : '第一章 · 自动保存'
        : issue(day)
          ? '北京时间零点换图 · 本机计时'
          : '不影响剧情存档') +
      '</small>' +
      btn(
        'start',
        (story ? (current ? '重开本章' : '进入四楼') : '开始挑战') + icon('next'),
        current ? '' : 'primary',
        mode,
      ) +
      resume,
    'intro ' + mode,
  )
}
export function multiplayer(opts, form) {
  const join = form.tab === 'join',
    offline = location.protocol === 'file:'
  if (offline)
    return frame(
      heading('联机合作', '需要联机服务器'),
      '<div class="prose"><p>当前打开的是单文件离线版，可游玩两章单人剧情和限时挑战。</p><p>使用同一台联机服务器的网页地址进入，便能创建或加入 2–4 人房间。</p></div>',
      btn('back', '返回主菜单', 'primary'),
    )
  const name =
    '<label class="field">代号<input id="alias" inputmode="text" autocomplete="off" maxlength="10" placeholder="调查员" value="' +
    esc(form.name) +
    '"></label>'
  const joinBox =
    '<label class="field">房间码<input id="codeInput" inputmode="text" autocomplete="off" autocapitalize="characters" maxlength="5" placeholder="五位房间码" value="' +
    esc(form.code) +
    '"></label><div class="prose"><p>输入房主给你的房间码。意外断线后，座位保留 35 秒，可在原标签页用相同房间码重连。</p></div>'
  const hostBox =
    '<div class="select-block"><small>游戏模式</small>' +
    choice('teamMode', modes, form.mode) +
    '</div>' +
    (form.mode === 'challenge' ? challengeTabs(form.challengeSet, true) : '') +
    difficulty(opts)
  return frame(
    heading('二至四人 · 在线协作', '联机合作'),
    choice('tab', { create: '创建房间', join: '加入房间' }, form.tab) + name + (join ? joinBox : hostBox),
    '<small>共享线索 · 补给独立 · 可救援</small>' +
      btn(join ? 'joinRoom' : 'createRoom', (join ? '加入房间' : '创建房间') + icon('next'), 'primary'),
    'connect',
  )
}
export function connecting() {
  return frame(
    heading('联机合作', '正在连接'),
    '<div class="prose"><p>正在接通四号楼的值班室……</p></div>',
    btn('back', '取消连接'),
  )
}
export function lobby(info) {
  const { roster, host, code, id, mode, difficulty } = info
  const ready = roster.length >= 2 && roster.every((a) => !a.offline)
  let body =
    '<div class="roomcode"><span>房间码</span><b>' +
    esc(code) +
    '</b>' +
    glyph('copy', 'copy', '复制房间码') +
    glyph('invite', 'qr', '邀请同伴') +
    '</div><ul class="roster">'
  for (let i = 0; i < 4; i++) {
    const a = roster.find((p) => String(i + 1) === p.id)
    body +=
      '<li class="' +
      (!a ? 'absent' : '') +
      '"><span>0' +
      (i + 1) +
      '</span><strong>' +
      (!a ? '等待加入' : esc(a.name) + (a.id === id ? '（你）' : '')) +
      '</strong><small>' +
      (!a ? '' : a.offline ? '重连中' : a.id === host ? '房主' : '已就位') +
      '</small></li>'
  }
  body +=
    '</ul>' +
    dailyRule(info.daily) +
    '<p class="alliance">' +
    (mode === 'film'
      ? '前厅的售票窗下有一只生了锈的铁盒。'
      : mode === 'story'
        ? '旧居 404，茶几上有姐姐留下的照片。'
        : '收齐 5 盘磁带，从 401 旁的电梯撤离。') +
    '<br>靠近队友，在手册的「携带物」页能递交信号弹和急救包。倒下后可在身边救援。联机时查看笔记不会暂停追击。</p>'
  return frame(
    heading('联机合作 · ' + difficulties[difficulty], modes[mode]),
    body,
    btn('leave', '退出房间') +
      (host === id
        ? '<button class="action primary" data-cmd="hostStart" ' +
          (ready ? '' : 'disabled') +
          '>' +
          (ready ? '全队出发' : '等待同伴') +
          icon('next') +
          '</button>'
        : '<span>等待房主开始</span>'),
    'lobby',
  )
}
export function invite(info, url) {
  const headingText =
    '房间 ' + esc(info.code) + ' · ' + info.roster.filter((a) => !a.offline).length + ' 人在线'
  const copy = url ? btn('copyLink', '复制邀请链接', 'primary') : btn('copy', '复制房间码', 'primary')
  let body
  if (url) {
    const qr = renderSVG(url, { border: 4, ecc: 'M' })
    body =
      '<div class="invitation"><div class="invite-qr" role="img" aria-label="加入房间的二维码">' +
      qr +
      '</div>' +
      '<div><p>同伴可以用手机扫码，也可以打开邀请链接。确认代号后，点「加入房间」。</p>' +
      '<input id="inviteAddress" aria-label="邀请链接" value="' +
      esc(url) +
      '" readonly><p class="rule">对方的设备需要能访问这个网址。</p></div></div>'
  } else {
    body =
      '<div class="prose"><p>当前网址只能在本机打开。要用手机加入，请让两台设备连上同一个局域网，再用服务器启动窗口中的「同网访问」地址进入。</p><p>同伴选择「联机合作」里的「加入房间」，输入 <strong>' +
      esc(info.code) +
      '</strong> 即可。</p></div>'
  }
  return frame(heading(headingText, '邀请同伴'), body, btn('back', '返回房间') + copy, 'invite')
}
export function pause(s, p, info, excerpt = null) {
  const coop = !!info
  if (excerpt)
    return frame(
      heading('试胆 · ' + excerpt.title, '已暂停'),
      '<div class="prose"><p>' +
        excerpt.hint +
        '</p></div><div class="pause-actions">' +
        btn('resume', '继续' + icon('next'), 'primary') +
        btn('retry', '重玩本段') +
        btn('controls', '操作说明') +
        btn('options', '设置') +
        btn('return', '换一段') +
        '</div>',
      '<small>试胆不保存进度，不影响剧情存档</small>',
      'narrow',
    )
  return frame(
    heading(
      coop ? '房间 ' + esc(info.code) + ' · 仍在进行' : locationName(s, p.room),
      coop ? '联机菜单' : '已暂停',
    ),
    '<div class="prose"><p>' +
      esc(objective(s, p).label) +
      '</p>' +
      dailyRule(s.daily) +
      '</div><div class="pause-actions">' +
      btn('resume', '继续调查' + icon('next'), 'primary') +
      btn('journal', '调查手册') +
      btn('controls', '操作说明') +
      btn('options', '设置') +
      btn('leave', coop ? '离开房间' : '回主菜单') +
      '</div>',
    coop
      ? ''
      : s.mode !== 'challenge'
        ? '<small>单人剧情将在退出时自动保存</small>'
        : '<small>离开后需重新挑战</small>',
    'narrow',
  )
}
export function confirmLeave(s) {
  return frame(
    heading('中断调查', '确认离开？'),
    '<div class="prose"><p>' +
      (s.team
        ? '联机进度由房间内的同伴保留。主动离开后，本局无法重新加入。'
        : '离开后将结束本次计时，不影响剧情存档。') +
      '</p></div>',
    btn('back', '取消') + btn('quit', '确认离开', 'primary'),
  )
}
export function settingsView(prefs, touch) {
  const slider = (id, label, min, max, step, percent) =>
    '<label class="slider"><span>' +
    label +
    '</span><input type="range" data-set="' +
    id +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    prefs[id] +
    '"><output>' +
    Math.round(prefs[id] * 100) +
    '%</output></label>'
  let grid =
    slider('volume', '总音量', 0, 1, 0.02) +
    slider('sensitivity', '视角灵敏度', 0.4, 2.4, 0.05) +
    slider('brightness', '场景亮度', 0.8, 1.68, 0.01)
  const toggles = Object.entries({
    guide: '目标指引',
    labels: '物件标记',
    dialogue: '对白字幕',
    caption: '环境字幕',
    motion: '镜头晃动',
    flashes: '闪电与频闪',
    frights: '近身惊吓',
    ...(touch ? { swapStick: '摇杆移至右侧' } : {}),
  })
    .map(
      ([k, name]) =>
        '<button class="toggle" data-cmd="toggle" data-value="' +
        k +
        '" aria-pressed="' +
        prefs[k] +
        '">' +
        name +
        '<i></i></button>',
    )
    .join('')
  return frame(
    heading('画面与声音', '设置'),
    '<div class="pref-line"><span>画质</span>' +
      choice('quality', { low: '流畅', auto: '自动', high: '精细' }, prefs.quality) +
      '</div>' +
      grid +
      '<div class="toggle-set">' +
      toggles +
      '</div>',
    full() + btn('resetSettings', '恢复默认') + btn('back', '完成', 'primary'),
    'settings',
  )
}
export function controls(touch, swapStick) {
  const rows = [
    ['移动 / 疾走', 'W A S D · 按住 Shift', (swapStick ? '右' : '左') + '下拖动 · 推到边缘疾走'],
    ['环顾', '鼠标或方向键', swapStick ? '滑动画面左侧' : '滑动画面右侧'],
    ['调查 / 开门 / 救援', 'E 或鼠标右键', '点手掌或交互提示'],
    ['手电筒', 'F', '点手电图标'],
    ['切换武器', 'Q 或滚轮 · 1 枪 / 2 撬棍', '点' + (swapStick ? '右' : '左') + '下角武器图标'],
    ['射击 / 挥击', '鼠标左键或空格', '点准星或撬棍按钮'],
    ['扔垫圈引开追兵', 'C', '点圆环按钮'],
    ['急救包', 'H', '点药箱'],
    ['调查手册 / 地图', 'J 或 Tab', '点笔记本'],
    ['递交补给', 'J → 携带物', '笔记本 → 携带物'],
    ['联机集合', 'G', '点定位图标'],
    ['暂停 / 返回', 'P 或 Esc', '点暂停或关闭'],
  ]
  const keys = rows.map((a) => '<div><dt>' + a[0] + '</dt><dd>' + a[touch ? 2 : 1] + '</dd></div>').join('')
  return frame(
    heading(touch ? '手机 · 双指操作' : '键盘与鼠标', '操作说明'),
    '<dl class="control-list">' + keys + '</dl>',
    '<small>' +
      (touch ? '建议横屏，开启全屏可减少误触' : '若无法锁定鼠标，按住拖动即可环顾') +
      '</small>' +
      btn('tactics', icon('book') + '生存要点') +
      btn('back', '知道了', 'primary'),
    'input-guide',
  )
}
export function tactics(team) {
  const items = [
    ['gun', '湿脚步突然停下', '浸水者要扑了。瞄准打一枪，或用撬棍打断。通常两下，梦魇要三下。'],
    ['light', '听见衣料摩擦', '持续照住红衣，直到她散去。信号弹只能拖住她，撬棍会穿过去。'],
    ['movie', '检票钳响了两声', '照住引座员，趁他停步绕开。票纸一冒烟就移开光，别等他扑来。'],
    ['washer', '想从追兵身边溜走', '朝另一条过道扔垫圈。浸水者和引座员会循声过去。先拉开距离。'],
    ['map', '下一步去哪儿', '在手册的「案情」页选线索，跟着地图上的金色点线走。卡住就看机关提示。'],
    ['team', '同伴受伤或倒地', '走到两米内，打开「携带物」递药或子弹。同伴倒地时，先靠近调查扶起。'],
  ]
  return frame(
    heading('南纺厂保卫科', '生存要点'),
    '<dl class="field-tips">' +
      items
        .map(([symbol, title, text]) => '<div><dt>' + icon(symbol) + title + '</dt><dd>' + text + '</dd></div>')
        .join('') +
      '</dl>',
    '<small>' +
      (team ? '联机中追击与计时仍在继续' : '可在暂停菜单的「操作说明」重读') +
      '</small>' +
      btn('back', '返回操作', 'primary'),
    'input-guide',
  )
}
function dailyResults(records) {
  const day = serviceDay()
  const entries = [false, true]
    .flatMap((team) =>
      Object.keys(difficulties).map((d) => {
        const r = records.dailies?.[dailyKey(day, d, team)]
        return r ? subText((team ? '联机' : '单人') + ' · ' + difficulties[d], formatTime(r.time)) : ''
      }),
    )
    .filter(Boolean)
  return entries.length
    ? '<div class="section-label">每日同图 · ' +
        issue(day).name +
        ' · 今日最佳</div><div class="stats day-results">' +
        entries.join('') +
        '</div>'
    : ''
}
export function records() {
  const records = recollections()
  const a = saved(),
    b = saved('film')
  const current = b && (!a || b.savedAt > a.savedAt) ? b : a
  const progress =
    '<button class="record" data-cmd="saveFiles">' +
    seal('存档') +
    '<span><small>' +
    (current ? esc(locationName(current, current.players[1].room)) : '更换设备，继续调查') +
    '</small>剧情存档</span>' +
    icon('next') +
    '</button>'
  const darkroom =
    '<button class="record darkroom-file" data-cmd="darkroom" ' +
    (photoReady(records) ? '' : 'disabled') +
    '>' +
    seal(records.photo ? '留影' : photoReady(records) ? '待洗' : '未录') +
    '<span><small>' +
    (photoReady(records) ? '南纺照相室 · 第 36 格' : '第一章、第二章各完成一次后开放') +
    '</small>' +
    (records.photo ? '拍照的人' : '一卷没洗完的胶片') +
    '</span>' +
    icon(photoReady(records) ? 'next' : 'movie') +
    '</button>'
  const chapters = ['loop', 'dawn', 'witness', 'keepsake', 'floodlight', 'escape']
    .map((k, i) => {
      const unlocked = records.endings.includes(k)
      return (
        '<button class="record" data-cmd="memory" data-value="' +
        k +
        '" ' +
        (unlocked ? '' : 'disabled') +
        '>' +
        seal(unlocked ? endings[k].seal : '未录') +
        '<span><small>' +
        (i < 3 ? '第一章 · 0' + (i + 1) : i < 5 ? '第二章 · 0' + (i - 2) : '挑战结局') +
        '</small>' +
        (unlocked ? endings[k].headline : '尚未发现') +
        '</span>' +
        icon(unlocked ? 'next' : 'book') +
        '</button>'
      )
    })
    .join('')
  const times = ['', '-team']
    .map((suffix) => {
      const rows = Object.keys(difficulties).map((d) => {
        const t = records.times['challenge-' + d + suffix]
        return subText(difficulties[d], t ? formatTime(t) : '—')
      })
      return (
        '<div class="section-label">' +
        (suffix ? '联机' : '单人') +
        '挑战 · 最佳用时</div><div class="stats">' +
        rows.join('') +
        '</div>'
      )
    })
    .join('')
  return frame(
    heading('已完成 ' + records.victories + ' 次调查', '调查档案'),
    progress + darkroom + chapters + times + dailyResults(records),
    btn('credits', '制作与许可') + btn('back', '返回', 'primary'),
  )
}
function saveSummary(s) {
  if (!s) return '<p class="rule">本机暂无进行中的单人剧情。</p>'
  return (
    '<div class="section-label">' +
    esc(locationName(s, s.players[1].room)) +
    ' · ' +
    esc((s.mode === 'film' ? filmChapters : chapters)[chapter(s)]) +
    '</div><div class="stats">' +
    subText('调查难度', difficulties[s.difficulty]) +
    subText('取得线索', s.notes.length + ' / ' + (s.mode === 'film' ? filmNoteOrder : noteOrder).length) +
    subText('调查用时', formatTime(s.time)) +
    '</div>'
  )
}
export function saveFiles(mode) {
  const one = saved(),
    two = saved('film')
  const selected = mode || (two && (!one || two.savedAt > one.savedAt) ? 'film' : 'story')
  const current = saved(selected)
  return frame(
    heading('单人剧情 · 进度转移', '剧情存档'),
    choice('fileChapter', { story: '第一章 · 雨夜筒子楼', film: '第二章 · 散场以后' }, selected) +
      saveSummary(current) +
      '<p class="rule">「导出存档」只带走所选章节的进度与物品。要换设备或更新离线版，建议备份全部调查档案。</p>' +
      (one || two || recollections().endings.length
        ? '<button class="record bundle-link" data-cmd="exportCollection">' +
          icon('book') +
          '<span>备份全部档案<small>两章进度、已收录结局与挑战成绩</small></span>' +
          icon('next') +
          '</button>'
        : '') +
      '<input type="file" id="importFile" accept=".json,application/json" hidden>',
    btn('back', '返回') +
      (current ? btn('exportSave', '导出存档', '', selected) : '') +
      btn('importSave', '导入存档', 'primary'),
    'file-dialog',
  )
}
export function confirmRestart(mode) {
  return frame(
    heading(mode === 'film' ? '第二章 · 散场以后' : '第一章 · 雨夜筒子楼', '重新调查？'),
    saveSummary(saved(mode)) +
      '<p class="rule">重新开始会覆盖上面的进度。另一章的存档、结局和成绩都会保留。需要留底时，可以先导出这份存档。</p>',
    btn('back', '取消') +
      btn('saveFiles', '导出存档', '', mode) +
      btn('replaceRun', '确认重开', 'primary', mode),
    'file-dialog',
  )
}

export function confirmCollection({ chapters, records }) {
  const files = chapters
    .map((s) => {
      const current = saved(s.mode)
      const location = (state) =>
        esc(locationName(state, state.players[1].room)) +
        '　' +
        state.notes.length +
        ' 份线索　' +
        formatTime(state.time)
      return (
        '<label class="bundle-item"><input type="checkbox" name="copyCase" value="' +
        s.mode +
        '" ' +
        (current ? '' : 'checked') +
        '/><span><b>' +
        modes[s.mode] +
        '</b>　' +
        location(s) +
        '<small>' +
        (current ? '勾选将替换本机进度　' + location(current) : '当前设备暂无本章进度') +
        '</small></span></label>'
      )
    })
    .join('')
  return frame(
    heading('全部档案 · 来自备份', '合并调查档案'),
    '<div class="stats">' +
      subText('已收录结局', records.endings.length + ' / ' + Object.keys(endings).length) +
      subText('已完成调查', records.victories + ' 次') +
      subText('单人进度', chapters.length + ' 章') +
      '</div>' +
      '<p class="rule">结局会合并。成绩取最快用时，通关次数保留较大值。' +
      (chapters.length ? '只载入下方勾选的进度。已有的本机存档默认保留。' : '这份备份不含进行中的章节。') +
      '</p>' +
      files +
      '<p class="rule">不会更改个人设置、代号或联机房间。</p>',
    btn('back', '取消') + btn('applyCollection', '确认合并', 'primary'),
    'file-dialog',
  )
}
export function confirmImport(file) {
  const prior = saved(file.mode)
  return frame(
    heading('即将载入 · ' + modes[file.mode], '确认导入'),
    saveSummary(file) +
      '<p class="rule">' +
      (prior
        ? '本机「' +
          esc(locationName(prior, prior.players[1].room)) +
          '」的单人剧情进度将被替换。需要保留它时，请先返回导出。'
        : '确认后会从这份存档继续调查。') +
      '</p>',
    btn('back', '取消') + btn('applySave', prior ? '替换并继续' : '继续调查', 'primary'),
    'file-dialog',
  )
}
export function credits() {
  return frame(
    heading('制作与许可', '第零层'),
    '<div class="prose"><p>《第零层》包含《雨夜筒子楼》和《散场以后》两章原创互动悬疑故事。人物、地点与事件均属虚构。</p><p>场景与角色采用 Three.js 实时绘制。部分角色纹理、纸张、手部、故事照片和结局插画由图像模型生成。环境声、脚步与机关声由 Web Audio 合成。普通话对白采用 Kokoro 82M v1.1-zh 离线合成。</p><p>剧情进度、代号、设置与通关记录保存在本机浏览器。联机房间数据只在服务器内存中短暂保留。邀请二维码在本机生成。</p></div><details class="license"><summary>第三方许可与配音说明</summary><pre>' +
      esc(licenses) +
      '</pre></details>',
    btn('back', '返回', 'primary'),
  )
}
export function reading(s, id, still) {
  const item = note(s, id),
    photo = id === 'home',
    media = photo || id === 'home-omen'
  const picture = media
    ? '<div class="evidence-photo ' +
      (photo ? 'family' : 'cctv') +
      '">' +
      (!photo && still ? '<img alt="监控里的客厅" src="' + esc(still) + '"/>' : '<i></i>') +
      '</div>'
    : ''
  const insert = s.mode === 'film' ? filmStill(id, s) : ''
  const lines = item.body.map((t) => '<p>' + esc(t) + '</p>').join('')
  return (
    '<div class="layer"><article class="evidence ' +
    (media ? 'has-photo ' : '') +
    (id === 'wedding' ? 'red ' : '') +
    'paper-' +
    id +
    '">' +
    close() +
    picture +
    '<div class="written"><div class="stamp-row">' +
    seal(id === 'hatch' ? '留存' : id === 'callback' ? '回拨' : '存档') +
    '<span>' +
    esc(item.sub) +
    '</span></div><h2>' +
    esc(item.title) +
    '</h2><section>' +
    insert +
    lines +
    '</section><footer>' +
    btn('back', '收起' + icon('next')) +
    (s.mode === 'film' && ['stubs', 'trunkFilm'].includes(id) && !s.flags.locker
      ? btn('track', icon('pin') + '追查原声', 'lead', 'sound')
      : ['board', 'office-omen', 'callback', 'hatch'].includes(id) && !witnessed(s)
        ? btn('track', icon('pin') + '追查敲门声', 'lead', 'witness')
        : ['archive-seal', 'laundry-seal'].includes(id) && !hasTrue(s)
          ? btn('track', icon('pin') + '追查名单', 'lead', 'truth')
          : ['blueSlip', 'redSlip'].includes(id) && !s.notes.includes('supper')
            ? btn('track', icon('pin') + '追查喜酒', 'lead', 'banquet')
            : id === 'parcel' || id === 'reply'
              ? btn(
                  'recorder',
                  icon('cassette') + (id === 'parcel' ? '播放答录带' : '听答录带背面'),
                  'lead listen-btn',
                  id === 'parcel' ? 'A' : 'B',
                )
              : '<small>已记入调查手册</small>') +
    '</footer></div></article></div>'
  )
}
export function choiceView(s) {
  if (s.mode === 'film')
    return frame(
      heading('南纺工人礼堂　·　大门', '最后一场'),
      '<div class="prose">' +
        ticketArt(s, true) +
        '<p>门外是父亲走过的那条街。门边有个开关，能把电影投到对面的白墙上。</p><blockquote>' +
        (canExit(s)
          ? '该让在场的人听见二十年前的对话了。'
          : '原声还在放映间的铁柜里。' + btn('track', '回去找原声' + icon('next'), 'trail-link', 'sound')) +
        '</blockquote></div>',
      btn('back', '再看看') +
        btn('ending', '带走底片', canExit(s) ? '' : 'primary', 'keepsake') +
        (canExit(s) ? btn('ending', '向街坊放映', 'primary', 'floodlight') : ''),
      'final-choice cinema-choice',
    )
  const good = hasTrue(s)
  const testify = witnessed(s)
  return frame(
    heading('第零层 · 23:47', '最后的广播'),
    '<div class="prose"><p>电梯的指示灯亮了。广播里传出姐姐的声音。</p><blockquote>“阿澈，你还记得我们的名字吗？”</blockquote><p>' +
      (testify
        ? '我可以只念出他们的名字，也可以把派工单读给楼外的人听。轮到我说当晚发生了什么。'
        : (good ? '名册与录音都在手里，足以恢复那一晚的广播。' : '电梯只能带我离开。') + missingLead(s)) +
      '</p></div>',
    btn('back', '再想想') +
      btn('ending', '呼叫电梯', '', 'loop') +
      (good ? btn('ending', '广播名单', testify ? '' : 'primary', 'dawn') : '') +
      (testify ? btn('ending', '向楼外作证', 'primary', 'witness') : ''),
    'final-choice',
  )
}
export function finished(s, info, memory, excerpt = null, revisit = false) {
  const won = memory || s.status === 'won'
  const key = memory || s.ending
  const data = endings[key]
  const cinema = key === 'keepsake' || key === 'floodlight'
  const timeout = s?.reason === 'timeout'
  const title = won ? data.headline : timeout ? '零点已过' : s?.mode === 'film' ? '空座上的人' : '留在了楼里'
  const message = won
    ? data.lines
    : [
        timeout
          ? '最后一班电梯已经离开。'
          : info
            ? '队伍中已经没有人能回应呼救。'
            : s?.mode === 'film'
              ? '检票钳响了一下。七排四座，多出一个和我一模一样的人。'
              : '电筒滚到了角落里。水声很近，近得像是在耳朵里。',
        s?.mode === 'film'
          ? '用手电短暂照住引座员，再把垫圈扔向远处。撬棍打不中他。'
          : s?.mode === 'story'
            ? '用撬棍打断浸水者的扑击，或用信号弹击倒它。红衣怕手电光。'
            : '注意调查手册中的目标房间，优先带走红色磁带。',
      ]
  let options = btn('return', '回主菜单')
  if (excerpt) options = btn('return', '换一段') + btn('retry', '重玩本段', 'primary')
  else if (info)
    options += info.host === info.id ? btn('backRoom', '回到房间', 'primary') : '<small>等待房主</small>'
  else if (!memory) {
    if (won && revisit && s.mode !== 'challenge')
      options += btn('revisit', s.mode === 'film' ? '回到大门前' : '回到广播前', 'primary')
    else if (!won && s.mode !== 'challenge' && saved(s.mode))
      options += btn('continue', '从存档继续', 'primary', s.mode)
    else options += btn('retry', s.mode !== 'challenge' ? '重新调查' : '再挑战一次', 'primary')
    if (won && s.mode === 'story') options += btn('nextFilm', '第二章' + icon('next'), 'next-film')
  } else options = btn('back', '回到档案', 'primary')
  if (won && !info && !excerpt && key !== 'escape' && photoReady() && !recollections().photo)
    options += btn('darkroom', icon('movie') + '去暗房', 'listen-btn')
  if (key === 'witness' && won)
    options =
      btn('dispatch', icon('book') + '查存根', 'listen-btn') +
      btn('recorder', icon('cassette') + '听背面', 'listen-btn', 'B') +
      options
  return (
    '<section class="epilogue ' +
    (won ? key : 'failure') +
    '"><div class="last-photo"><i></i></div>' +
    (cinema ? finalFrame(key === 'floodlight') : '') +
    (won && ['dawn', 'witness'].includes(key) ? broadcast() : '') +
    (key === 'witness' ? lastTape() : '') +
    '<div class="last-write">' +
    seal(won ? data.seal : '失联') +
    '<h2>' +
    title +
    '</h2><div class="prose">' +
    message.map((l) => '<p>' + l + '</p>').join('') +
    '</div>' +
    (!memory && issue(s?.daily) ? dailyRule(s.daily) : '') +
    (memory
      ? ''
      : '<div class="stats">' +
        subText('调查用时', formatTime(s.time)) +
        subText(
          s.mode === 'challenge' ? '回收磁带' : '取得线索',
          s.mode === 'challenge' ? s.tapes + '/5' : s.notes.length,
        ) +
        subText(won ? '得分' : '击倒', won ? s.score : s.kills) +
        '</div>') +
    '<footer class="foot">' +
    options +
    '</footer></div></section>'
  )
}

export function journal(s, p, tab, guide = true) {
  let page = ''
  const tabs = {
    map: '地图',
    ...(s.mode !== 'challenge' ? { trails: '案情' } : {}),
    evidence: s.mode === 'challenge' ? '留言' : '线索',
    kit: '携带物',
  }
  if (tab === 'map') {
    page = floorMap(s, p, guide)
  } else if (tab === 'trails' && s.mode !== 'challenge') {
    page = threadsView(s, p)
  } else if (tab === 'evidence' && s.mode === 'challenge') {
    page =
      '<section class="tape-log">' +
      tapeClips
        .map(
          (text, i) =>
            '<p>' +
            icon('cassette') +
            '<b>0' +
            (i + 1) +
            '</b>　' +
            (i < s.tapes
              ? text + btn('recorder', icon('volume') + '重听', 'tape-play', String(i))
              : '尚未回收') +
            '</p>',
        )
        .join('') +
      '</section>'
  } else if (tab === 'evidence') {
    const notes = (s.mode === 'film' ? filmNoteOrder : noteOrder).filter((k) => s.notes.includes(k))
    page =
      '<div class="note-index">' +
      notes
        .map((k, i) =>
          btn('review', '<span>' + String(i + 1).padStart(2, '0') + '</span>' + names[k] + icon('next'), '', k),
        )
        .join('') +
      '</div>' +
      (notes.length
        ? ''
        : '<p class="rule">限时挑战不记录剧情线索。收齐五盘红色磁带，从 401 旁的电梯撤离。</p>')
  } else {
    const list = [
      ['light', '手电筒', s.mode === 'film' ? '定住引座员，快挣脱时移开。' : '持续照射红衣可以驱散她。'],
      ['washer', '金属垫圈', '朝远处抛出，用落地声引走追兵。每隔 ' + tossInterval(s) + ' 秒可再扔一次。'],
      ['med', '急救包 × ' + p.meds, '一次能恢复 58 点生命。'],
    ]
    if (s.mode === 'story') {
      if (s.flags.fuse && !s.flags.office) list.push(['light', '备用保险芯', '修复值班室的配电箱。'])
      if (s.notes.includes('blueSlip') && !s.flags.blueCup)
        list.push(['book', '青色代班签', '替陈师傅放在喜堂左杯旁。'])
      if (s.notes.includes('redSlip') && !s.flags.redCup)
        list.push(['book', '红纸席签', '替林晚放在喜堂右杯旁。'])
      if (s.flags.hatch) list.push(['book', '派工单第三联', '调度室下令封闸的凭证。'])
      if (s.flags.fuse) list.push(['key', '值班室钥匙', '刻着 ' + doorNumber(s, 'office') + ' 的字样。'])
      if (s.flags.ward || s.flags.wedding)
        list.push([
          'still',
          s.flags.ward && s.flags.wedding ? '完整工牌' : '半张工牌',
          '两半工牌能启动尽头的旧电梯。',
        ])
      if (s.flags.archive) list.push(['cassette', '现场录音', '值班员偷偷保留下来的录音。'])
      if (s.flags.laundry) list.push(['book', '病员名册', '五个被人划掉的名字。'])
    } else if (s.mode === 'film') {
      list.push(['still', '夜场票 · 七排四座', '南纺工人礼堂，七月十五日。'])
      list.push([
        'movie',
        '胶片　' + stripCount(s) + ' / 3',
        s.flags.projected
          ? '胶片已在放映机上循环播放。'
          : s.flags.loaded
            ? '三截已接好，等待放映。'
            : '留意黄围巾、戏箱和修片簿。',
      ])
      if (s.flags.curtain) list.push(['still', '两张连座票', '叠在一起，能看见三处透光的票孔。'])
      if (s.flags.locker) list.push(['cassette', '原始声带', '录有当晚的对话。'])
      if (s.flags.returned) list.push(['still', '一条小纸鱼', '剪自电影票的一角。'])
    } else list.push(['cassette', '红色磁带　' + s.tapes + ' / 5', '队伍共享回收进度。'])
    page =
      '<div class="inventory">' +
      sharedKit(s, p) +
      equipmentView(s, p) +
      (s.mode === 'story' && p.room !== 'refuge'
        ? btn(
            'recorder',
            icon('cassette') +
              '工具袋里的答录带<em>' +
              (s.flags.answered ? '背面有新的留言' : '听听家里的声音') +
              '</em>' +
              icon('next'),
            'listen-row',
            s.flags.answered ? 'B' : 'A',
          )
        : '') +
      '<div class="bag">' +
      (p.room === 'refuge' ? [] : list)
        .map(
          ([ic, n, t]) =>
            '<div data-stock="' +
            ic +
            '">' +
            icon(ic) +
            '<section><strong>' +
            n +
            '</strong><p>' +
            t +
            '</p></section></div>',
        )
        .join('') +
      '</div></div>'
  }
  return frame(
    heading(
      locationName(s, p.room),
      s.mode === 'film'
        ? filmChapters[chapter(s)]
        : s.mode === 'challenge'
          ? '回收记录'
          : p.room === 'refuge'
            ? '八岁的我'
            : chapters[chapter(s)],
    ),
    choice('journalTab', tabs, tab) + page,
    '<small>' +
      (s.team ? '联机中 · 调查仍在继续' : '调查已暂停') +
      '</small>' +
      btn('resume', '返回现场', 'primary'),
    'journal',
  )
}
