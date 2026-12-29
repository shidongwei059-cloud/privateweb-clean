import { btn, esc, icon } from './icons.js'
import { served, invited, emptyCup, invitations } from '../game/banquet.js'
import { objective, hasTrue, witnessed } from '../game/story.js'
import { doorNumber } from '../game/world.js'
import './investigation.css'

export const filmThreads = { main: '散场以后', sound: '遗失的原声' }
export const threads = {
  main: '姐姐的来电',
  truth: '消失的名字',
  witness: '门外的敲击声',
  banquet: '迟到的喜酒',
}

// The board only shows conclusions earned from this case. A partner can pick
// another trail without changing your compass or the team's evidence.
export function threadsView(s, p) {
  const f = s.flags
  const read = (id) => s.notes.includes(id)
  const room = (id) => doorNumber(s, id)
  const power = !f.office
  const path = (key, clues, description, locked = false) => {
    const active = p.track === key
    const done = clues.every(Boolean)
    const ticks = clues.map((on) => '<i class="' + (on ? 'found' : '') + '"></i>').join('')
    const count = clues.filter(Boolean).length + ' / ' + clues.length
    const label = done && key !== 'main' ? '已查清' : active ? '跟踪中' : locked ? '先送电' : '跟踪'
    return (
      '<li class="' +
      (active ? 'active' : '') +
      '"><div class="trail-title"><strong>' +
      (s.mode === 'film' ? filmThreads : threads)[key] +
      '</strong><small>' +
      count +
      '</small><span>' +
      ticks +
      '</span></div><p>' +
      description +
      '</p>' +
      '<button type="button" data-cmd="track" data-value="' +
      key +
      '" aria-pressed="' +
      active +
      '" ' +
      (locked || active || (done && key !== 'main') ? 'disabled' : '') +
      '>' +
      icon(done ? 'check' : active ? 'aim' : 'pin') +
      label +
      '</button></li>'
    )
  }
  if (s.mode === 'film')
    return (
      '<section class="casebook"><ol>' +
      path(
        'main',
        [f.openBox, f.power, f.seat, f.trunk, read('edit'), f.loaded, f.projected, f.mic, f.returned],
        f.returned
          ? '七排四座的小鱼，我一直留到了今天。'
          : f.mic
            ? '座椅刚才响了一声。'
            : f.projected
              ? '银幕上放的，分明是二十年前我们厂的事。'
              : f.loaded
                ? '能看见爸离开之前的画面了。'
                : f.seat
                  ? '把三截胶片找齐，接回真正的片尾。'
                  : '爸爸答应来接我。那张票上是七排四座。',
      ) +
      path(
        'sound',
        [f.curtain, f.locker],
        f.locker
          ? '原声记下了被剪掉的那句话。大门边有个开关，能放给街坊听。'
          : f.curtain
            ? '找出两张连座票上对齐的孔，能打开放映间铁柜。'
            : '放映员把原声分开藏了。去后台看看侧幕后面。',
        !f.power,
      ) +
      '</ol><div class="next-lead">' +
      icon('aim') +
      '<span>' +
      esc(objective(s, p).label) +
      '</span></div></section>'
    )
  const first = f.down
    ? '我见过这里。电梯停下时，我知道门外会有多深的水。'
    : f.ward && f.wedding
      ? '工牌拼好了。我得下去看看她回来的那一夜。'
      : f.office
        ? '林晚既是那晚的护士，也是新娘。病房和喜堂各有半张工牌。'
        : f.fuse
          ? '找到 ' + room('office') + ' 的配电箱，给地下送电。'
          : f.home
            ? '铁盒就在卧室床尾。撬棍能帮上忙。'
            : '最后一次听见姐姐的声音，她让我回 404 找照片。'
  const proof = power
    ? '四号楼明早就拆了。那些没能搬走的人去了哪儿？'
    : hasTrue(s)
      ? '五个人，一个也没走。把录音和名册带到零层的广播台。'
      : f.archive
        ? '磁带带头提到一条蓝床单，去 ' + room('laundry') + ' 洗衣房找。'
        : f.laundry
          ? '五个名字缝在被角里。去 ' + room('archive') + ' 档案室找录音。'
          : room('archive') + ' 档案室与 ' + room('laundry') + ' 洗衣房，藏着同一批人的行踪。'
  const who = f.answered
    ? hasTrue(s)
      ? '我记得那只抱我出窗的手。终于轮到我来作证了。'
      : '还有人能作证。找齐录音和名册。'
    : f.remembered
      ? '我记得小窗那头的手。该给姐姐敲门了。'
      : f.hatch
        ? '派工单后有一根传声管，里面传来一个孩子的声音。'
        : f.callback
          ? '陈师傅指给我一个地方。零层电梯正对面，东阀红箭头下。'
          : read('board')
            ? '寻人启事上的分机，要在 ' + room('office') + ' 值班室送电后才能拨通。'
            : read('office-omen')
              ? '红电话那头的人姓陈。去外廊查看寻人启事。'
              : '撬棍上刻着一个“陈”字。外廊的公告栏也许有他的消息。'
  const drink = read('supper')
    ? '喜堂安静了，可以回去歇歇脚。'
    : served(s)
      ? '两张签都放好了。回头看看那两把椅子。'
      : emptyCup(s)
        ? invitations[emptyCup(s)].label + '。当心，杯子一响，它就会来。'
        : !read('blueSlip')
          ? '浸水者的袖口里有张青签。用撬棍或信号弹让它现形。'
          : !read('redSlip')
            ? '喜堂的红衣藏着另一张签。用手电照住她，等她散开。'
            : '点齐喜烛，替陈师傅和林晚把签摆在香案的两只酒杯旁。'
  return (
    '<section class="casebook"><ol>' +
    path('main', [f.home, f.fuse, f.office, f.ward, f.wedding, f.down, f.valveA && f.valveB], first) +
    path('truth', [f.archive, f.laundry], proof, power) +
    path(
      'witness',
      [read('board'), read('office-omen'), f.callback, f.hatch, f.remembered, f.answered, hasTrue(s)],
      who,
    ) +
    (invited(s)
      ? path('banquet', [read('blueSlip'), read('redSlip'), f.blueCup, f.redCup, read('supper')], drink)
      : '') +
    '</ol><div class="next-lead">' +
    icon('aim') +
    '<span>' +
    esc(objective(s, p).label) +
    '</span></div></section>'
  )
}

export function missingLead(s) {
  if (witnessed(s)) return ''
  const f = s.flags
  if (!hasTrue(s)) {
    const missing = [
      !f.archive && doorNumber(s, 'archive') + ' 档案室的录音',
      !f.laundry && doorNumber(s, 'laundry') + ' 洗衣房的名册',
    ].filter(Boolean)
    return '还缺' + missing.join('、') + '。' + btn('track', '回去找证物' + icon('next'), 'trail-link', 'truth')
  }
  const hint = f.callback
    ? f.hatch
      ? '检修板后，还有人等我应门。'
      : '陈师傅说过，这里有一块检修板。'
    : '还有个声音来自门外，值班室的电话能找到他。'
  return hint + btn('track', '追查敲门声' + icon('next'), 'trail-link', 'witness')
}

export function equipmentView(s, p) {
  if (p.room === 'refuge')
    return (
      '<p class="rule">我才八岁，手里' +
      (s.flags.flower && !s.flags.petal
        ? '攥着一朵湿透的红绢花。'
        : s.flags.bottle
          ? '握着橘子汽水的瓶盖。'
          : '什么也没有。') +
      '回到零层后可以继续使用装备。</p>'
    )
  const touchText = s.flags.gun ? '约一秒就能再次开火。' : '值班室有快冷型号和备用弹。'
  const disabled = p.down || p.hidden || !!p.pryTarget
  const slot = (key, name, help) => {
    const active = p.weapon === key
    return (
      '<button type="button" data-cmd="equip" data-value="' +
      key +
      '"' +
      (active || disabled ? ' disabled' : '') +
      ' aria-pressed="' +
      active +
      '">' +
      icon(key) +
      '<span><strong>' +
      name +
      '</strong><small>' +
      help +
      '</small></span><em>' +
      (active ? '手持' : disabled ? '随身' : '换用') +
      '</em></button>'
    )
  }
  return (
    '<div class="loadout">' +
    slot(
      'gun',
      (s.flags.gun ? '快冷' : '') + '信号枪 · ' + p.ammo + ' 发',
      (s.mode === 'film' ? '击倒浸水者，能拖住引座员约四秒。' : '击倒浸水者，暂时逼停红衣。') +
        (s.mode === 'story' ? touchText : ''),
    ) +
    slot(
      'bar',
      '红柄撬棍',
      (s.mode === 'film'
        ? '消耗 22 点体力。能击退浸水者，打不中引座员。'
        : '耗 22 点体力。近身打断扑击，对红衣无效。') + (s.mode === 'story' ? '调查时自动撬锁。' : ''),
    ) +
    '</div>'
  )
}

export function broadcast() {
  return (
    '<ol class="roll-call" aria-label="广播点名">' +
    ['赵桂芬', '王兴发', '何素云', '顾平', '林晚']
      .map((name, i) => '<li style="--cue:' + (1 + i * 1.58) + 's"><i></i>' + name + '</li>')
      .join('') +
    '</ol>'
  )
}

// The dispatch slip and the B-side of the cassette replace the roll call
// after the names have been read. The reverse label ties back to the parcel.
export function lastTape() {
  const hub = '<span class="hub"><i></i></span>'
  const screws = '<b></b>'.repeat(4)
  return (
    '<aside class="last-evidence"><div class="receipt"><small>南纺后勤科　/　存根联</small>' +
    '<strong>防汛派工单</strong><em>0715</em><p>执行人　陈有生</p><p>证　人　林　澈</p>' +
    '<p>赵桂芬　王兴发　何素云　顾平　林晚</p><i>留存</i></div>' +
    '<div class="last-tape">' +
    screws +
    '<div class="tape-label"><span>Ｂ</span> 给阿澈　<time>1998</time>' +
    '<div class="reels">' +
    hub +
    '<i></i>' +
    hub +
    '</div><small>NAN FANG　·　C60</small></div>' +
    '<div class="tape-edge"><i></i><i></i><i></i><i></i></div></div></aside>'
  )
}
