import { esc, icon, glyph, btn } from './icons.js'
import { titles, chapters, layouts, locationName, doorNumber } from '../game/world.js'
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
  unlocked,
  hasTrue,
} from '../game/story.js'
import { rules } from '../game/engine.js'
import { saved, recollections } from '../game/save.js'
import { available } from '../game/actions.js'
import { signalRoute } from '../game/signals.js'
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
export function menu(opts, recent = '') {
  const file = saved()
  const lines = [
    ...(file ? [['continue', '继续调查']] : []),
    ['story', file ? '重新调查' : '单人剧情'],
    ['challenge', '限时挑战'],
    ['online', '联机合作' + (recent ? '<small>重连 ' + esc(recent) + '</small>' : '')],
  ]
  return (
    '<div class="title-stage">' +
    tools(opts) +
    '<div class="front">' +
    '<header class="mast"><h1><img src="' +
    title +
    '" alt="第零层"/></h1><div class="subname"><i></i>雨夜筒子楼' +
    seal('肆零肆') +
    '<i></i></div></header>' +
    '<nav class="main-actions" aria-label="主菜单">' +
    lines
      .map(
        ([cmd, text], i) =>
          '<button class="title-option' +
          (i === 0 ? ' chosen' : '') +
          '" data-cmd="' +
          cmd +
          '"><span class="dot-diamond"></span>' +
          text +
          (cmd === 'continue' ? '<small>' + esc(locationName(file, file.players['1'].room)) + '</small>' : '') +
          '</button>',
      )
      .join('') +
    '</nav></div><footer class="title-bottom"><button data-cmd="controls">' +
    icon('help') +
    '操作说明</button><i></i><button data-cmd="records">' +
    icon('book') +
    '调查档案</button></footer>' +
    '<div class="listen">' +
    icon('headphones') +
    '建议佩戴耳机</div><div class="portrait-hint">横屏游玩，视野更开阔</div></div>'
  )
}
export function intro(opts, mode) {
  const story = mode === 'story',
    book = recollections(),
    best = book.times[mode + '-' + opts.difficulty]
  let text = story
    ? '<p>明早六点，南纺宿舍四号楼就要拆了。</p><p>姐姐林晚在自己的婚宴上失踪。二十年后，我接到她的电话，来电号码是早已停机的 404。</p><blockquote>“阿澈。是我。来四楼。照片还在老地方。”</blockquote>'
    : '<p>零层的磁带散落在四楼。所有房门已解锁，带上信号枪，收齐五盘磁带，赶到 401 室旁的电梯撤离。</p><div class="stats">' +
      subText('倒计时', formatTime(rules[opts.difficulty].seconds)) +
      subText('最佳用时', best ? formatTime(best) : '—') +
      subText('目标', '5 盘磁带') +
      '</div>'
  return frame(
    heading(story ? '二〇一七年 · 七月十五日' : '限时挑战 · 单人', '' + (story ? '雨夜归来' : '回收磁带')),
    '<div class="prose">' + text + '</div>' + difficulty(opts),
    '<small>' +
      (story ? (saved() ? '进入后将替换本机剧情存档' : '自动保存至本机') : '不影响剧情存档') +
      '</small>' +
      btn('start', (story ? '进入四楼' : '开始挑战') + icon('next'), 'primary', mode),
    'intro ' + mode,
  )
}
export function multiplayer(opts, form) {
  const join = form.tab === 'join',
    offline = location.protocol === 'file:'
  if (offline)
    return frame(
      heading('联机合作', '需要联机服务器'),
      '<div class="prose"><p>当前打开的是单文件离线版，可游玩单人剧情和限时挑战。</p><p>使用同一台联机服务器的网页地址进入，便能创建或加入 2–4 人房间。</p></div>',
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
    '</ul><p class="alliance">' +
    (mode === 'story' ? '旧居 404，茶几上有姐姐留下的照片。' : '收齐 5 盘磁带，从 401 旁的电梯撤离。') +
    '<br>同伴倒下后可在身边救援。联机时查看笔记不会暂停追击。</p>'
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
export function pause(s, p, info) {
  const coop = !!info
  return frame(
    heading(
      coop ? '房间 ' + esc(info.code) + ' · 仍在进行' : locationName(s, p.room),
      coop ? '联机菜单' : '已暂停',
    ),
    '<div class="prose"><p>' +
      esc(objective(s, p).label) +
      '</p></div><div class="pause-actions">' +
      btn('resume', '继续调查' + icon('next'), 'primary') +
      btn('journal', '调查手册') +
      btn('controls', '操作说明') +
      btn('options', '设置') +
      btn('leave', coop ? '离开房间' : '回主菜单') +
      '</div>',
    coop
      ? ''
      : s.mode === 'story'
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
export function settingsView(prefs) {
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
    caption: '环境字幕',
    motion: '镜头晃动',
    flashes: '闪电与频闪',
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
export function controls(touch) {
  const rows = [
    ['移动 / 疾走', 'W A S D · 按住 Shift', '左摇杆 · 推到边缘疾走'],
    ['环顾', '鼠标或方向键', '滑动画面右侧'],
    ['调查 / 开门 / 救援', 'E 或鼠标右键', '点手掌或交互提示'],
    ['手电筒', 'F', '点手电图标'],
    ['信号枪', '鼠标左键或空格', '点准星按钮'],
    ['急救包', 'H', '点药箱'],
    ['调查手册 / 地图', 'J 或 Tab', '点笔记本'],
    ['联机集合', 'G', '点定位图标'],
    ['暂停 / 返回', 'Esc', '点暂停或关闭'],
  ]
  const keys = rows.map((a) => '<div><dt>' + a[0] + '</dt><dd>' + a[touch ? 2 : 1] + '</dd></div>').join('')
  return frame(
    heading(touch ? '手机 · 双指操作' : '键盘与鼠标', '操作说明'),
    '<dl class="control-list">' +
      keys +
      '</dl><p class="rule">熄灯慢行，绕开浸水者，或用信号弹击倒它。红衣靠近时，持续用手电对准她。藏进柜子后等脚步远去，再按调查键离开。</p>',
    '<small>' +
      (touch ? '建议横屏，开启全屏可减少误触' : '若无法锁定鼠标，按住拖动即可环顾') +
      '</small>' +
      btn('back', '知道了', 'primary'),
  )
}
export function records() {
  const records = recollections()
  const current = saved()
  const progress =
    '<button class="record" data-cmd="saveFiles">' +
    seal('存档') +
    '<span><small>' +
    (current ? esc(locationName(current, current.players[1].room)) : '更换设备，继续调查') +
    '</small>剧情存档</span>' +
    icon('next') +
    '</button>'
  const chapters = ['loop', 'dawn', 'escape']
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
        (i < 2 ? '剧情结局 · 0' + (i + 1) : '挑战结局') +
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
    progress + chapters + times,
    btn('credits', '制作与许可') + btn('back', '返回', 'primary'),
  )
}
function saveSummary(s) {
  if (!s) return '<p class="rule">本机暂无进行中的单人剧情。</p>'
  return (
    '<div class="section-label">' +
    esc(locationName(s, s.players[1].room)) +
    ' · ' +
    esc(chapters[chapter(s)]) +
    '</div><div class="stats">' +
    subText('调查难度', difficulties[s.difficulty]) +
    subText('取得线索', s.notes.length + ' / ' + noteOrder.length) +
    subText('调查用时', formatTime(s.time)) +
    '</div>'
  )
}
export function saveFiles() {
  const current = saved()
  return frame(
    heading('单人剧情 · 进度转移', '剧情存档'),
    saveSummary(current) +
      '<p class="rule">换设备前先导出存档。在新设备上打开「调查档案 → 剧情存档」，再导入这个文件。存档包含本次调查的进度与物品。通关记录和设置仍保留在原设备。</p>' +
      '<input type="file" id="importFile" accept=".json,application/json" hidden>',
    btn('back', '返回') +
      (current ? btn('exportSave', '导出存档') : '') +
      btn('importSave', '导入存档', 'primary'),
    'file-dialog',
  )
}
export function confirmImport(file) {
  const prior = saved()
  return frame(
    heading('即将载入的调查', '确认导入'),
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
    '<div class="prose"><p>《雨夜筒子楼》是一部原创互动悬疑故事。人物、地点与事件均属虚构。</p><p>场景与角色采用 Three.js 实时绘制。部分角色纹理、纸张、手部和结局插画由图像模型生成。环境声、脚步与机关声由 Web Audio 合成。普通话对白采用 Kokoro 82M v1.1-zh 离线合成。</p><p>剧情进度、代号、设置与通关记录保存在本机浏览器。联机房间数据只在服务器内存中短暂保留。邀请二维码在本机生成。</p></div><details class="license"><summary>第三方许可与配音说明</summary><pre>' +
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
  const lines = item.body.map((t) => '<p>' + esc(t) + '</p>').join('')
  return (
    '<div class="layer"><article class="evidence ' +
    (media ? 'has-photo ' : '') +
    (id === 'wedding' ? 'red' : '') +
    '">' +
    close() +
    picture +
    '<div class="written"><div class="stamp-row">' +
    seal('存档') +
    '<span>' +
    esc(item.sub) +
    '</span></div><h2>' +
    esc(item.title) +
    '</h2><section>' +
    lines +
    '</section><footer><small>已记入调查手册</small>' +
    btn('back', '收起' + icon('next')) +
    '</footer></div></article></div>'
  )
}
export function choiceView(s) {
  const good = hasTrue(s)
  return frame(
    heading('第零层 · 23:47', '最后的广播'),
    '<div class="prose"><p>电梯的指示灯亮了。广播里传出姐姐的声音。</p><blockquote>“阿澈，你还记得我们的名字吗？”</blockquote><p>' +
      (good
        ? '名册和录音都在手里。现在，你可以念出那些从记录里消失的名字。'
        : '录音和名册能还原那一晚。还可以返回四楼，前往' +
          (!s.flags.archive ? '档案室' : '') +
          (!s.flags.laundry && !s.flags.archive ? '和' : '') +
          (!s.flags.laundry ? '洗衣房' : '') +
          '寻找缺失的证物。') +
      '</p></div>',
    btn('back', '再想想') +
      btn('ending', '呼叫电梯', '', 'loop') +
      (good ? btn('ending', '广播名单', 'primary', 'dawn') : ''),
    'final-choice',
  )
}
export function finished(s, info, memory) {
  const won = memory || s.status === 'won'
  const key = memory || s.ending
  const data = endings[key]
  const timeout = s?.reason === 'timeout'
  const title = won ? data.headline : timeout ? '零点已过' : '留在了楼里'
  const message = won
    ? data.lines
    : [
        timeout
          ? '最后一班电梯已经离开。'
          : info
            ? '队伍中已经没有人能回应呼救。'
            : '电筒滚到了角落里。水声很近，近得像是在耳朵里。',
        s?.mode === 'story'
          ? '信号弹可以击倒浸水者。用手电照住红衣，或退进柜子等待。'
          : '注意调查手册中的目标房间，优先带走红色磁带。',
      ]
  let options = btn('return', '回主菜单')
  if (info)
    options += info.host === info.id ? btn('backRoom', '回到房间', 'primary') : '<small>等待房主</small>'
  else if (!memory) {
    if (!won && s.mode === 'story' && saved()) options += btn('continue', '从存档继续', 'primary')
    else options += btn('retry', s.mode === 'story' ? '重新调查' : '再挑战一次', 'primary')
  } else options = btn('back', '回到档案', 'primary')
  return (
    '<section class="epilogue ' +
    (won ? key : 'failure') +
    '"><div class="last-photo"><i></i></div><div class="last-write">' +
    seal(won ? data.seal : '失联') +
    '<h2>' +
    title +
    '</h2><div class="prose">' +
    message.map((l) => '<p>' + l + '</p>').join('') +
    '</div>' +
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

function sketch(s, p) {
  const {
    bounds: [a, b, c, d],
    blocks,
    spots,
  } = layouts[p.room]
  const hall = p.room === 'hall'
  const px = (v) => Number(v).toFixed(2)
  const units = hall ? 22 : Math.max(c - a, d - b)
  const w = units / 56
  let nodes = ''
  const rect = (x, z, ww, hh, tag) =>
    '<rect class="' +
    tag +
    '" x="' +
    px(x) +
    '" y="' +
    px(z) +
    '" width="' +
    px(ww) +
    '" height="' +
    px(hh) +
    '"/>'
  const dot = (x, z, r, tag) =>
    '<circle class="' + tag + '" cx="' + px(x) + '" cy="' + px(z) + '" r="' + px(r) + '"/>'
  const label = (x, z, text, tag = '') =>
    '<text class="' + tag + '" x="' + px(x) + '" y="' + px(z) + '">' + esc(text) + '</text>'
  const step = objective(s, p)
  const goal = spots[step.spot]
  nodes += rect(a, b, c - a, d - b, 'walk')
  if (!hall) {
    for (const [x, z, n, m] of blocks) nodes += rect(x - n / 2, z - m / 2, n, m, 'object')
    for (const item of available(s, p)) {
      if (item.key === step.spot) continue
      if (item.item || item.key === 'hide')
        nodes += dot(item.x, item.z, w * 0.55, item.key === 'hide' ? 'locker' : 'find')
    }
    nodes += label(
      spots.exit[0],
      Math.min(d - 0.15, spots.exit[2] - 0.18),
      p.room === 'zero' ? '电梯' : '出口',
      'exit-text',
    )
  } else {
    nodes += label(-4.3, b + 0.47, '电梯', 'roomtext')
    for (const [number, r] of Object.entries(s.doors)) {
      const z = spots[number][2],
        active = step.spot === number
      const tag = 'roomtext ' + (active ? 'current ' : !unlocked(s, r) ? 'closed ' : '')
      nodes += rect(1.18, z - 1.61, 10.65, 3.22, 'flat ' + (active ? 'current' : ''))
      nodes += label(1.82, z + 0.39, number + ' ' + titles[r], tag)
    }
  }
  for (const a of Object.values(s.players)) {
    if (a.id === p.id || a.room !== p.room || a.offline) continue
    nodes += dot(a.x, a.z, w * 0.82, a.down ? 'target' : 'mate')
  }
  if (goal) nodes += dot(goal[0], goal[2], w * 0.96, 'target')
  const signal = signalRoute(s, p)
  if (signal) nodes += dot(signal.x, signal.z, w * 1.7, signal.help ? 'sos' : 'rally')
  const bounds = hall ? '-5 -20 18 28' : [a - 0.36, b - 0.36, c - a + 0.72, d - b + 0.72].join(' ')
  nodes +=
    '<path transform="translate(' +
    px(p.x) +
    ' ' +
    px(p.z) +
    ') rotate(' +
    px((-p.yaw * 180) / Math.PI) +
    ') scale(' +
    w +
    ')" d="M0 -1.9 1.2 1.3 0 .8 -1.2 1.3Z" class="me"/>'
  return (
    '<div class="sketch"><svg aria-label="当前区域平面图" viewBox="' +
    bounds +
    '" style="font-size:' +
    w * 2.7 +
    'px;stroke-width:' +
    w * 0.16 +
    '">' +
    nodes +
    '</svg><div class="mapkey"><i></i>自己<i></i>目标' +
    (!hall ? '<i></i>藏身处' : '') +
    (signal
      ? '<i class="' + (signal.help ? 'red-ring' : 'green-ring') + '"></i>' + (signal.help ? '救援' : '集合')
      : '') +
    '</div></div>'
  )
}
export function journal(s, p, tab) {
  let page = ''
  const tabs = { map: '地图', evidence: '线索', kit: '携带物' }
  if (tab === 'map') {
    const goal = objective(s, p)
    const rooms = Object.entries(s.doors)
      .map(([n, r]) => {
        const found =
          s.mode === 'story'
            ? r === 'home'
              ? s.flags.fuse
              : s.flags[r]
            : s.case.challengeRooms.includes(r) && !Object.values(s.loot[r]).includes('tape')
        return (
          '<div class="row ' +
          (r === p.room ? 'here' : '') +
          '"><b>' +
          n +
          '</b><span>' +
          titles[r] +
          '</span><small>' +
          (found
            ? '已完成'
            : r === p.room
              ? '所在位置'
              : !unlocked(s, r)
                ? '未解锁'
                : s.mode === 'challenge' && s.case.challengeRooms.includes(r)
                  ? '待回收'
                  : s.seen[r]
                    ? '已进入'
                    : '未调查') +
          '</small></div>'
        )
      })
      .join('')
    const mates = Object.values(s.players)
      .filter((a) => a.id !== p.id)
      .map(
        (a) =>
          '<div class="row"><span>' +
          esc(a.name) +
          '</span><small>' +
          (a.offline ? '离线' : (a.down ? '待救援 · ' : '') + locationName(s, a.room)) +
          '</small></div>',
      )
      .join('')
    page =
      '<div class="map-spread">' +
      sketch(s, p) +
      '<div class="map-index"><h3>' +
      esc(goal.label) +
      '</h3>' +
      rooms +
      mates +
      '</div></div>'
  } else if (tab === 'evidence') {
    const notes = noteOrder.filter((k) => s.notes.includes(k))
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
      ['light', '手电筒', '持续照射红衣可以驱散她。'],
      ['med', '急救包 × ' + p.meds, '一次能恢复 58 点生命。'],
    ]
    if (s.flags.gun) list.push(['ammo', '信号枪 · ' + p.ammo + ' 发', '击倒浸水者，也能短暂阻止红衣。'])
    if (s.mode === 'story') {
      if (s.flags.fuse) list.push(['key', '值班室钥匙', '刻着 ' + doorNumber(s, 'office') + ' 的字样。'])
      if (s.flags.ward || s.flags.wedding)
        list.push([
          'still',
          s.flags.ward && s.flags.wedding ? '完整工牌' : '半张工牌',
          '两半工牌能启动尽头的旧电梯。',
        ])
      if (s.flags.archive) list.push(['cassette', '现场录音', '值班员偷偷保留下来的录音。'])
      if (s.flags.laundry) list.push(['book', '病员名册', '五个被人划掉的名字。'])
    } else list.push(['cassette', '红色磁带　' + s.tapes + ' / 5', '队伍共享回收进度。'])
    page =
      '<div class="bag">' +
      list
        .map(
          ([ic, n, t]) =>
            '<div>' + icon(ic) + '<section><strong>' + n + '</strong><p>' + t + '</p></section></div>',
        )
        .join('') +
      '</div>'
  }
  return frame(
    heading(locationName(s, p.room), s.mode === 'challenge' ? '回收记录' : chapters[chapter(s)]),
    choice('journalTab', tabs, tab) + page,
    '<small>' +
      (s.team ? '联机中 · 调查仍在继续' : '调查已暂停') +
      '</small>' +
      btn('resume', '返回现场', 'primary'),
    'journal',
  )
}
