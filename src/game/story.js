import { doorNumber, titles, floorRooms, entrance } from './world.js'

export const two = (n) => String(n).padStart(2, '0')
export function formatTime(t) {
  const seconds = Math.max(0, Math.floor(t))
  return two(Math.floor(seconds / 60)) + ':' + two(seconds % 60)
}
export const difficulties = { calm: '寻迹', normal: '惊魂', nightmare: '梦魇' }
export const modes = { story: '剧情战役', challenge: '限时挑战' }
export function random(s) {
  let n = (s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0)
  return n / 4294967296
}
export const pick = (s, list) => list[Math.floor(random(s) * list.length)]
export function shuffle(s, list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random(s) * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function circuit(pattern, index) {
  return [...pattern].map((n, i) => (Math.abs(i - index) <= 1 ? (n === '1' ? '0' : '1') : n)).join('')
}
export const candles = ['雨', '月', '灯']
export const pulseWords = ['屋檐在哭，黑瓦盛不住水。', '银盘在云后，缺了一角。', '值夜人走了，火还守着窗。']
export const machineButtons = ['左', '右']
export function buildCase(s) {
  const doors = shuffle(s, [401, 402, 403, 405, 406])
  // Keep the first trip to the duty office near the home, but vary both directions.
  const near = pick(s, [403, 405])
  s.doors = { 404: 'home', [near]: 'office' }
  const rest = shuffle(s, ['ward', 'wedding', 'laundry', 'archive'])
  for (const n of doors) if (n !== near) s.doors[n] = rest.pop()
  const fast = pick(s, [6, 10, 12, 15, 17, 20, 25, 27, 30, 35])
  const stamp = shuffle(s, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4)
  const patients = shuffle(
    s,
    stamp.map((bed, i) => ({
      bed,
      time: ['22:18', '22:39', '23:03', '23:34'][i],
      name: ['赵桂芬', '王兴发', '何素云', '顾平'][i],
    })),
  )
  const incense = shuffle(s, [0, 1, 2])
  const dial = pick(s, [821, 847, 891, 929, 947, 963, 987, 1026, 1043, 1066])
  const rotation = shuffle(s, [0, 0, 1, 1, pick(s, [0, 1])])
  const frequency = dial / 10
  let board = '11111'
  do {
    board = '11111'
    for (const i of shuffle(s, [0, 1, 2, 3, 4]).slice(0, pick(s, [2, 3, 4]))) board = circuit(board, i)
  } while (minSwitchMoves(board).length < 2)
  const challengeRooms = shuffle(s, floorRooms).slice(0, 5)
  s.case = { fast, patients, incense, dial, frequency, rotation, board, challengeRooms }
  s.loot = {}
  for (const r of ['hall', ...floorRooms, 'zero']) {
    const spots = shuffle(s, ['loot1', 'loot2'])
    s.loot[r] = {
      [spots[0]]: pick(s, ['ammo', 'med']),
      [spots[1]]: r === 'office' || r === 'zero' ? 'ammo' : pick(s, ['ammo', 'med', 'med']),
    }
  }
  s.loot.hall = { loot1: 'med', loot2: 'ammo' }
  if (s.mode === 'challenge') {
    for (const r of challengeRooms) s.loot[r][pick(s, ['loot1', 'loot2', 'clue'])] = 'tape'
  }
}
export function answer(s, id) {
  const c = s.case
  switch (id) {
    case 'home':
      return '11' + two(47 - c.fast)
    case 'ward':
      return [...c.patients]
        .sort((a, b) => a.time.localeCompare(b.time))
        .map((n) => n.bed)
        .join('')
    case 'office':
      return '11111'
    case 'archive':
      return String(c.dial)
    case 'wedding':
      return c.incense.join('')
    case 'laundry':
      return c.rotation.join('')
    default:
      return ''
  }
}
export const noteOrder = [
  'intro',
  'home',
  'home-omen',
  'home-cache',
  'office',
  'office-omen',
  'office-cache',
  'board',
  'ward',
  'ward-omen',
  'ward-seal',
  'wedding',
  'wedding-omen',
  'wedding-seal',
  'archive',
  'archive-omen',
  'archive-seal',
  'laundry',
  'laundry-omen',
  'laundry-seal',
  'zero',
]
export const names = {
  intro: '拆迁通知',
  home: '全家福',
  'home-omen': '最后的录像',
  'home-cache': '铁盒里的便笺',
  office: '夜班日志',
  'office-omen': '值班电话',
  'office-cache': '信号枪说明',
  board: '寻人启事',
  ward: '入院登记',
  'ward-omen': '隔帘遗书',
  'ward-seal': '半张工牌',
  wedding: '喜帖',
  'wedding-omen': '红盖头',
  'wedding-seal': '另半张工牌',
  archive: '电台频表',
  'archive-omen': '事故简报',
  'archive-seal': '封存的录音',
  laundry: '洗涤记录',
  'laundry-omen': '缝在里面的字',
  'laundry-seal': '病员名册',
  zero: '防汛操作规程',
}
export const locations = {
  home: '挂钟',
  office: '配电箱',
  ward: '药柜密码锁',
  wedding: '香案',
  archive: '收音机',
  laundry: '烘干机',
  zero: '应急广播台',
}
export function note(s, id) {
  const c = s.case
  const data = {
    intro: [
      '2017 年 7 月 15 日  ·  南纺宿舍',
      '明早六点，四号楼拆除。',
      '离开这栋楼二十年后，家里那台早已停机的电话，又拨通了我的号码。',
      '“阿澈。是我。来四楼。照片还在老地方。”',
      '姐姐在自己的婚礼上失踪，至今没有人找到她。',
    ],
    home: [
      '合影背面  ·  林晚的字',
      '每回上夜班，我都怕迟到，把家里的钟调快了 ' + c.fast + ' 分钟。',
      '阿澈，哪天钟停了，记得把它拨回真正的时间。夹层的锁就会松开。',
      '卧室床尾的铁盒里，放着我最怕弄丢的东西。',
    ],
    'home-omen': [
      '监控带 04  ·  23:47',
      '客厅里站着一个举着手电的人。',
      '我往左挪了一步，他也往左挪了一步。但我身后没有那个披着盖头的女人。',
      '录像里的挂钟停在 11 点 47 分。',
    ],
    'home-cache': [
      '肆零肆  ·  床尾铁盒',
      '阿澈，拿上备用保险芯，去 ' + doorNumber(s, 'office') + ' 值班室，把电送到地下去。',
      '病房和喜堂各有半张我的工牌。拼好它，走廊尽头那部电梯才认你。',
      '别怕哭声。怕那些没有呼吸却还在走的人。',
    ],
    office: [
      '后勤科  ·  七月十五日',
      '23:32　地下泵房倒灌。隔离闸落下，病床还在里面。',
      '23:41　墙上五路联动，按一个开关，两边相邻的灯也会翻转。装好保险芯，五个灯要一起亮。',
      '23:47　断电。林护士留了一支信号枪，在里面的器材箱上。',
    ],
    'office-omen': [
      '值班分机  ·  线路 0',
      '“陈师傅，你听见吗？把名单念一遍。他们得听到自己的名字才肯跟我走。”',
      '长长的忙音后，一个男人小声说，“可上面已经写了。地下，没有人。”',
    ],
    'office-cache': [
      '后勤科  ·  应急器材',
      '信号弹能击倒浸水的人。打完一发后，等枪管冷却。',
      '浸水的人会跟着灯光和脚步走。熄灯，绕开他们，别跑。',
      '红衣可能跟你穿过房门。信号弹只会让她停一会儿，把手电持续照在她身上。',
    ],
    board: [
      '张贴日期  ·  七月十六日',
      '后勤职工陈有生于昨夜失联，身穿蓝灰工作服，随身携带钥匙一串。',
      '发现他时，请先看看他的鞋底。',
      '如果鞋底没沾水，他就还活着。',
    ],
    ward: [
      '南纺卫生所  ·  夜间收治',
      '药柜密码按入院先后，将四位病员的床号依次写下。',
      ...c.patients.map((n) => n.time + '　　 ' + n.name + '　　 ' + n.bed + ' 号床'),
      '末班签名　林晚',
    ],
    'ward-omen': [
      '帘子里面  ·  一行铅笔字',
      '“今晚有人结婚。林护士把头上的红花拆开，一人发了一朵。她说，戴上花，就算娘家人了。”',
    ],
    'ward-seal': [
      '南纺卫生所  ·  工号 017',
      '照片右半边被硬生生撕去。最下面是姐姐的签名，后面跟着几个字。',
      '“四张病床，谁也不能少。”',
    ],
    wedding: [
      '一九九七年七月十五日  ·  喜宴',
      '喜烛要按新娘留下的三句谜语，依次点亮。',
      ...c.incense.map((i) => pulseWords[i]),
      '落款处只有一个潮湿的指印。',
    ],
    'wedding-omen': [
      '绣字  ·  内衬',
      '凑近才看清，红盖头下面没有脸，只有一摞吸饱了水的纸。',
      '最上面那张写着林晚的名字，入席一栏始终空着。',
    ],
    'wedding-seal': [
      '南纺卫生所  ·  工号 017',
      '这半张工牌藏在喜烛下面，上面还系着红线。',
      '姐姐离开婚宴，换下了喜服。坐在这儿等了一整夜的，是大家给她折的替身。',
    ],
    archive: [
      '机要卷宗  ·  调频广播',
      '值班员陈有生私接了地下广播线。发射点就在这一层。',
      '监听频率　FM ' + c.frequency.toFixed(1) + ' MHz',
      '以下录音未经登记。请勿在公开场合播放。',
    ],
    'archive-omen': [
      '事故简报  ·  存根',
      '“空置防空洞进水，无人员伤亡。”',
      '背面的复写纸却有五个凹进去的签名。',
    ],
    'archive-seal': [
      '现场录音  ·  23:46',
      '“陈师傅，闸门卡住了！四张床都在我这儿。先把名单送上去，别让他们把我们划掉！”',
      '录音结束前传来一阵急促的敲门声。听起来，像是从这头敲的。',
    ],
    laundry: [
      '被服组  ·  送洗单',
      '滚筒老卡住。按布条上的箭头，从左往右依次按下左转或右转。',
      '棉带记号　 ' + c.rotation.map((n) => (n ? '→' : '←')).join('   '),
      '取出蓝条床单，名单缝在被角里。',
    ],
    'laundry-omen': ['袖口  ·  黑线', '这件白衣的袖口里缝了三个字。', '“别关门。”'],
    'laundry-seal': [
      '南纺卫生所  ·  七月十五日',
      '赵桂芬　王兴发　何素云　顾平',
      '陪护护士　林晚',
      '五个名字用蓝线绣在床单一角。只要找到那卷录音，就能在零层恢复当晚的广播。',
    ],
    zero: [
      '防汛处  ·  非值班人员止步',
      '侧廊两台泄压阀手动开启后，尽头的应急广播会接通。',
      '东侧红阀，西侧蓝阀。',
      '查到录音和名册时可广播完整名单，也可以直接呼叫电梯撤离。',
    ],
  }
  const [sub, ...body] = data[id] ?? data.intro
  return { title: names[id] ?? names.intro, sub, body }
}
export const endings = {
  dawn: {
    headline: '天亮之前',
    seal: '归名',
    lines: [
      '我在喇叭前念出了五个名字。每念一个，水面上就灭掉一盏灯。',
      '念到林晚时，一个熟悉的声音接上了最后一个字。',
      '“到。”',
      '第二天，拆迁队从泵房里找到了五枚工牌。新的事故碑上，姐姐的名字排在最后。',
    ],
  },
  loop: {
    headline: '无人接听',
    seal: '回声',
    lines: [
      '我按下了撤离键。电梯升到一楼，雨停了。',
      '四号楼按时拆除。那份写着“无人员伤亡”的简报，依旧挂在厂史馆。',
      '第二年的七月十五，电话又响了。',
      '来电显示，四〇四。',
    ],
  },
  escape: {
    headline: '带出证物',
    seal: '脱出',
    lines: ['电梯门合上时，最后一卷磁带还在发热。', '从第五盘里传出来的，是你刚才的脚步声。'],
  },
}
export function chapter(s) {
  const f = s.flags
  if (f.valveA && f.valveB) return 5
  if (f.down) return 4
  if (f.office) return 3
  if (f.fuse) return 2
  if (s.notes.includes('home') || f.enterHome) return 1
  return 0
}
export const hasTrue = (s) => s.flags.archive && s.flags.laundry
export function unlocked(s, r) {
  return r === 'home' || (r === 'office' && s.flags.fuse) || s.flags.office || s.mode === 'challenge'
}
function stepRoom(s, p, r, spot, label) {
  if (p.room === r) return { room: r, spot, label }
  if (p.room === 'hall') {
    const no = doorNumber(s, r)
    return { room: r, spot: String(no), label: '去 ' + no + ' ' + titles[r] + ' · ' + label }
  }
  return { room: r, spot: 'exit', label: '回外廊 · 前往 ' + doorNumber(s, r) + ' ' + titles[r] }
}
export function objective(s, p) {
  const { flags: f, notes } = s,
    here = p.room
  if (s.mode === 'challenge') {
    if (s.tapes === 5)
      return { spot: here === 'hall' ? 'lift' : 'exit', label: '已收齐磁带 · 从 401 旁的电梯撤离' }
    const left = s.case.challengeRooms.filter((r) => Object.values(s.loot[r]).includes('tape'))
    if (left.includes(here))
      return {
        spot: Object.keys(s.loot[here]).find((k) => s.loot[here][k] === 'tape'),
        label: '搜查本房 · 找到红色磁带',
      }
    if (here !== 'hall') return { spot: 'exit', label: '返回走廊 · 继续搜查' }
    left.sort((a, b) => Math.abs(p.z - entrance(doorNumber(s, a))) - Math.abs(p.z - entrance(doorNumber(s, b))))
    return {
      spot: String(doorNumber(s, left[0])),
      label: '搜查 ' + left.map((r) => doorNumber(s, r)).join(' / '),
    }
  }
  if (!f.home) {
    return notes.includes('home')
      ? stepRoom(s, p, 'home', 'puzzle', '校准墙上的挂钟')
      : stepRoom(s, p, 'home', 'clue', '查看茶几上的全家福')
  }
  if (!f.fuse) return stepRoom(s, p, 'home', 'cache', '取出卧室床尾的保险芯')
  if (!f.office)
    return !notes.includes('office')
      ? stepRoom(s, p, 'office', 'clue', '阅读桌上的夜班日志')
      : stepRoom(s, p, 'office', 'puzzle', '让五路指示灯全亮')
  if (here === 'office' && !f.gun) return { spot: 'cache', label: '取得器材箱上的信号枪' }
  if (here === 'zero') {
    if (f.valveA && f.valveB) return { spot: 'puzzle', label: '去尽头接通应急广播' }
    return {
      spot: f.valveA ? 'valveB' : 'valveA',
      label: f.valveA ? '打开西侧蓝阀' : f.valveB ? '打开东侧红阀' : '打开东西两侧的泄压阀',
    }
  }
  if (['ward', 'wedding', 'archive', 'laundry'].includes(here) && !f[here]) {
    return !notes.includes(here)
      ? { spot: 'clue', label: '调查' + names[here] }
      : { spot: 'puzzle', label: '解开' + locations[here] + '的机关' }
  }
  if (!f.ward || !f.wedding) {
    const candidates = ['ward', 'wedding'].filter((r) => !f[r])
    if (here !== 'hall') return { spot: 'exit', label: '回外廊 · 找齐两半工牌' }
    candidates.sort(
      (a, b) => Math.abs(p.z - entrance(doorNumber(s, a))) - Math.abs(p.z - entrance(doorNumber(s, b))),
    )
    return {
      spot: String(doorNumber(s, candidates[0])),
      label: '找工牌 · ' + candidates.map((r) => doorNumber(s, r) + ' ' + titles[r]).join(' / '),
    }
  }
  return here === 'hall'
    ? { spot: 'lift', label: '到 401 尽头 · 搭电梯下到零层' }
    : { spot: 'exit', label: '返回外廊 · 工牌已拼合' }
}
export function hints(s, r) {
  switch (r) {
    case 'home':
      return [
        '表盘上的时间是快的。试着往回拨。',
        '从 11 点 47 分减去 ' + s.case.fast + ' 分钟。',
        '应当是 11 点 ' + two(47 - s.case.fast) + ' 分。',
      ]
    case 'ward':
      return [
        '第一位送来的病人是赵桂芬。',
        '王兴发之后才是何素云，顾平排在最后。',
        '按键顺序　' + answer(s, r).split('').join(' '),
      ]
    case 'wedding':
      return [
        '银盘是月亮，屋檐下落的是雨。',
        '伴着值夜人的那点火光，是灯。',
        '点烛顺序　' + s.case.incense.map((i) => candles[i]).join(' · '),
      ]
    case 'archive':
      return ['频表夹在桌上的卷宗里。', '请调到 ' + s.case.frequency.toFixed(1) + ' MHz。']
    case 'laundry':
      return ['从布带左边第一个箭头读起。', s.case.rotation.map((n) => machineButtons[n]).join('　')]
    case 'office':
      return ['拨动一盏会影响它左右两盏，走两次等于没动。', '按下提示可显示当前局面的最短操作。']
    default:
      return []
  }
}
export function minSwitchMoves(board) {
  const q = [[board, []]],
    seen = new Set([board])
  for (let j = 0; j < q.length; j++) {
    const [value, path] = q[j]
    if (value === '11111') return path
    for (let i = 0; i < 5; i++) {
      const v = circuit(value, i)
      if (!seen.has(v)) {
        seen.add(v)
        q.push([v, [...path, i]])
      }
    }
  }
  return []
}
