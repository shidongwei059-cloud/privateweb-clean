import { filmAnswer, filmNames, filmNote, filmEndings, filmChapter, buildFilm } from './film.js'
import { filmObjective } from './film-route.js'
import { doorNumber, titles, floorRooms, entrance } from './world.js'
import { feastActions, feastNames, feastNote, seating, emptyCup, invitations, atTable } from './banquet.js'
import { memories, memoryNames, memoryGoal } from './memory.js'

export const two = (n) => String(n).padStart(2, '0')
export function formatTime(t) {
  const seconds = Math.max(0, Math.floor(t))
  return two(Math.floor(seconds / 60)) + ':' + two(seconds % 60)
}
export const difficulties = { calm: '寻迹', normal: '惊魂', nightmare: '梦魇' }
export const modes = { story: '雨夜筒子楼', film: '散场以后', challenge: '限时挑战' }
export const tracks = ['main', 'truth', 'witness', 'banquet']

// Derive the number without consuming the room generator. Existing seeds
// retain all six puzzles and every supply location after a save transfer.
export const extension = (s) => String(200 + ((Math.imul(s.seed, 7919) >>> 0) % 700))
export const tapeClips = [
  '赵桂芬　“我那把伞，你不用还了。”',
  '王兴发　“走廊的水到床沿了。”',
  '何素云　“林护士，花别给我，给你自己留一朵。”',
  '顾平　“天亮了，外头怎么还这么黑？”',
  '林晚　“阿澈，最后一个走，记得关灯。”',
]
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
  if (s.mode === 'film') return buildFilm(s, shuffle, pick)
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
  s.loot.refuge = {}
  if (s.mode === 'challenge') {
    for (const r of challengeRooms) s.loot[r][pick(s, ['loot1', 'loot2', 'clue'])] = 'tape'
  }
}
export function answer(s, id) {
  if (s.mode === 'film') return filmAnswer(s, id)
  const c = s.case
  switch (id) {
    case 'callback':
      return '0' + extension(s)
    case 'reply':
      return '1101'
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
  'parcel',
  'home',
  'home-omen',
  'home-cache',
  'office',
  'office-omen',
  'office-cache',
  'board',
  'callback',
  'ward',
  'ward-omen',
  'ward-seal',
  'wedding',
  'wedding-omen',
  'wedding-seal',
  ...Object.keys(feastNames),
  'archive',
  'archive-omen',
  'archive-seal',
  'laundry',
  'laundry-omen',
  'laundry-seal',
  'zero',
  'hatch',
  ...Object.keys(memoryNames),
  'reply',
]
export const names = {
  ...filmNames,
  intro: '拆迁通知',
  parcel: '寄给我的工具袋',
  home: '全家福',
  'home-omen': '最后的录像',
  'home-cache': '铁盒里的便笺',
  office: '夜班日志',
  'office-omen': '值班电话',
  'office-cache': '器材领用单',
  board: '寻人启事',
  callback: '零线回拨',
  ward: '入院登记',
  'ward-omen': '隔帘遗书',
  'ward-seal': '半张工牌',
  wedding: '喜帖',
  'wedding-omen': '红盖头',
  'wedding-seal': '另半张工牌',
  ...feastNames,
  archive: '电台频表',
  'archive-omen': '事故简报',
  'archive-seal': '封存的录音',
  laundry: '洗涤记录',
  'laundry-omen': '缝在里面的字',
  'laundry-seal': '病员名册',
  zero: '防汛操作规程',
  hatch: '派工单第三联',
  ...memoryNames,
  reply: '门外的应答',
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
  if (Object.hasOwn(filmNames, id)) return filmNote(s, id)
  if (Object.hasOwn(feastNames, id)) return feastNote(id, s)
  if (Object.hasOwn(memories, id)) {
    const [title, sub, ...body] = memories[id]
    return { title, sub, body }
  }
  const c = s.case
  const data = {
    intro: [
      '2017 年 7 月 15 日  ·  南纺宿舍',
      '明早六点，四号楼拆除。',
      '离开这栋楼二十年后，家里那台早已停机的电话，又拨通了我的号码。',
      '“阿澈。是我。来四楼。照片还在老地方。”',
      '姐姐穿着嫁衣出门那年，我八岁。后来每次问起那个雨夜，父亲都说，我整晚都在家睡觉。',
    ],
    parcel: [
      '四楼楼梯口  ·  未署名',
      '写着我小名的帆布袋，挂在刚焊死的铁门上。我摸到一把信号枪、一根红柄撬棍，还有一盘缠着胶布的答录带。',
      '“阿澈，枪里还有信号弹。红把的撬棍，也带上。”',
      '撬棍上刻着一个歪歪扭扭的“陈”字。红漆上有两道挨着的凹痕。隔了一指，还有一道。',
      '答录带的标签是爸爸写的。录音机就在工具袋的夹层里。',
    ],
    home: [
      '合影背面  ·  林晚的字',
      '每回上夜班，我都怕迟到，把家里的钟调快了 ' + c.fast + ' 分钟。',
      '阿澈，哪天钟停了，记得把它拨回真正的时间。夹层的锁就会松开。',
      '卧室床尾的铁盒有点锈。锁松了，就用撬棍撬开。',
      '照片里只有三个人。我想起来了，那天是我站在镜头后面。',
    ],
    'home-omen': [
      '监控带 04  ·  23:47',
      '我往左挪了一步，录像里的人也往左挪了一步。画面却标着一九九七年。',
      '他身后的女人在敲屏幕。两下，等一等，再一下。小时候姐姐下夜班怕吵醒爸妈，就这样叫我开门。',
      '录像里的挂钟停在 11 点 47 分。画面角落，有双小雨靴。',
    ],
    'home-cache': [
      '肆零肆  ·  床尾铁盒',
      '阿澈，钥匙和保险芯放一起了。去 ' + doorNumber(s, 'office') + ' 值班室，把电送到地下去。',
      '病房和喜堂各有半张我的工牌。拼好它，走廊尽头那部电梯才认你。',
      '纸边还有半句。雨水已经泡掉了后半截。',
      '“你要是又听见我敲门……”',
    ],
    office: [
      '后勤科  ·  七月十五日',
      '23:32　泵房倒灌。林护士从喜宴赶了回来，要把临时病房的四张床搬出来。',
      '23:39　隔离闸从上面落了锁。手轮转不动。有人在里面敲。',
      '23:41　墙上五路联动，按一个开关，两边相邻的灯也会翻转。装好保险芯，五个灯要一起亮。',
      '23:47　断电。快冷信号枪和备用弹都在里面的器材箱上。',
      '最后一行换成了铅笔。送电后，接听桌上的红电话。值班分机回拨要先拨零。',
    ],
    'office-omen': [
      '值班分机  ·  线路 0',
      '“陈师傅，你听见吗？把名单念一遍。他们得听到自己的名字才肯跟我走。”',
      '长长的忙音后，一个男人小声说，“可上面已经写了。地下，没有人。”电话的日期跳回了二十年前。',
      '电话底下贴着张纸。要找陈有生，翻外廊公告栏上的寻人启事。送电后再拿起听筒，先拨 0，再拨家属分机。',
    ],
    'office-cache': [
      '后勤科  ·  应急器材',
      '快冷信号枪　领用人陈有生。枪身上的漆已磨掉了，螺丝却才上过油。两发之间只需等一秒。',
      '信号弹能击倒浸水的人。挨近了也可以用撬棍打断扑击，趁它站不稳再补一下。',
      '浸水的人会跟着灯光和脚步走。熄灯，绕开他们，别跑。',
      '红衣可能跟你穿过房门。信号弹只会让她停一会儿，把手电持续照在她身上。',
    ],
    board: [
      '张贴日期  ·  七月十六日',
      '后勤职工陈有生于今晨失联，身穿蓝灰工作服，随身携带红柄撬棍一根。',
      '家属分机　' + extension(s) + '　请用值班室红电话回拨，号码前加 0。',
      '一层层揭开，每张都是七月十六日，年份却一年比一年早。最上面那张写着明天的日期。背后洇出一行湿字。',
      '“别回头！湿了鞋的，已经不是我了。”',
    ],
    callback: [
      '回拨记录  ·  0 ' + extension(s) + '　1997 年 7 月 16 日',
      '“阿澈，认得我吗？那晚，是我把你抱上来的。”',
      '“拿我的撬棍，撬开零层的检修板。里面藏着一张派工单。”',
      '他压低了嗓子。手电照着电梯正对的风机，找东阀红箭头下方的铁盖。千万别让那张纸再沾水。',
      '我想问他姐姐去了哪。电话那头传来我小时候的哭声。',
    ],
    ward: [
      '南纺卫生所  ·  夜间收治',
      '药柜密码按入院先后，将四位病员的床号依次写下。',
      ...c.patients.map((n) => n.time + '　　 ' + n.name + '　　 ' + n.bed + ' 号床'),
      '末班签名　林晚。值班备注，临时转入泵房西侧。水退了，全员转回楼上。',
    ],
    'ward-omen': [
      '帘子里面  ·  一行铅笔字',
      '“今晚有人结婚。林护士把头上的红花拆开，一人发了一朵。她说，戴上花，就算娘家人了。”',
    ],
    'ward-seal': [
      '南纺卫生所  ·  工号 017',
      '照片右半边被硬生生撕去。最下面是姐姐的签名，后面跟着几个字。',
      '“四张病床，谁也不能少。”',
      '值班台上放着四朵红花。有人隔着帘子说，“她把红花分给我们，自己一朵也没留。”',
    ],
    wedding: [
      '一九九七年七月十五日  ·  喜宴',
      '喜烛要按新娘留下的三句谜语，依次点亮。',
      ...c.incense.map((i) => pulseWords[i]),
      '小字写着，阿澈坐姐姐旁边，给他留一瓶橘子汽水。',
    ],
    'wedding-omen': [
      '绣字  ·  内衬',
      '凑近才看清，红盖头下面没有脸，只有一摞吸饱了水的纸。',
      '最上面那张写着林晚的名字，入席一栏始终空着。',
    ],
    'wedding-seal': [
      '南纺卫生所  ·  工号 017',
      '这半张工牌藏在喜烛下面，上面还系着红线。',
      '姐姐离开婚宴，换下了喜服。坐在这儿等了一整夜的，是大家给她折的纸替身。',
      '“替我坐一会儿吧。我去接他们。”',
      '这句话是对着那张空椅子说的。我后退一步，椅子也往前挪了一步。',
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
      '背面的复写纸却有五个凹进去的签名。这份简报的签发时间是 23:40，比断电还早七分钟。',
    ],
    'archive-seal': [
      '现场录音  ·  23:46',
      '“陈师傅，闸门卡住了！四张床都在我这儿。先把名单送上去，别让他们把我们划掉！”',
      '录音结束前传来一阵敲门声。铁门两边各有一个人，一遍一遍重复同样的节奏。',
      '剪掉的带头上标了一行字。名册在洗衣房，留作广播核对。',
    ],
    laundry: [
      '被服组  ·  送洗单',
      '滚筒老卡住。按布条上的箭头，从左往右依次按下左转或右转。',
      '棉带记号　 ' + c.rotation.map((n) => (n ? '→' : '←')).join('   '),
      '取出蓝条床单，名单缝在被角里。',
    ],
    'laundry-omen': [
      '袖口  ·  黑线',
      '白衣袖子短得只够套到我的肘弯。这是姐姐给我改的小褂子。',
      '我翻开袖口，里头有三个字。',
      '“别关门。”',
    ],
    'laundry-seal': [
      '南纺卫生所  ·  七月十五日',
      '赵桂芬　王兴发　何素云　顾平',
      '陪护护士　林晚',
      '五个名字用蓝线绣在床单一角。下面有一截拆过线的针脚，勉强认得出一个“澈”字。',
      '配上档案室的录音，就能在零层恢复当晚的广播。',
    ],
    zero: [
      '防汛处  ·  非值班人员止步',
      '侧廊两台泄压阀手动开启后，尽头的应急广播会接通。',
      '东侧红阀，西侧蓝阀。',
      '查到录音和名册时可广播完整名单，也可以直接呼叫电梯撤离。',
      s.flags.callback
        ? '陈师傅说的检修板就在正对电梯的风机旁，东阀红箭头下。'
        : '检修板封条上留有陈有生的指印。外廊的寻人启事或许能帮我找到他。',
    ],
    hatch: [
      '防汛调度  ·  留存联　编号 0715',
      '23:38　临时病房已清空。立即封闭隔离闸，切断求救分机。签发人的名字洇成了一团。',
      '执行栏里，陈有生写下“拒绝”两个字。其下是用力划破了纸的签名。',
      '23:44　我把林澈从送药小窗抱出来了。大人过不来。里头还有五个活人。',
      '“我在外头敲了整整一夜。上面的人，都听得见。”',
      '纸后有一截传声管。我听见里面有个孩子在问姐姐要汽水。再凑近一点，就能听清了。',
    ],
    reply: [
      '传声管  ·  四楼与零层之间',
      '管子里有人学我敲门。两下，停一拍，再一下。最后那一声，听上去像两个人一起敲的。',
      '“阿澈，门外有人。你替我应一声。”',
      '那一夜替我敲门的是陈师傅。这一次，姐姐听见我了。',
      '传声管通到了楼外的喇叭。有了录音和名册，连这张派工单也能一起读给所有人听了。',
      '我把答录带翻了个面。现在，我敢听了。',
    ],
  }
  const [sub, ...body] = data[id] ?? data.intro
  return { title: names[id] ?? names.intro, sub, body }
}
export const endings = {
  ...filmEndings,
  witness: {
    headline: '门外的人',
    seal: '作证',
    lines: [
      '拆迁车停在铁门前。楼外的喇叭先念了五个名字，接着念出了那张派工单。最后，轮到我说话。',
      '“我是林澈。那天，我是第六个。陈师傅把我救了出来。”',
      '陈师傅的女儿在人群里举起了派工单的存根。她说，父亲在闸外敲了一夜。天快亮时，他又下去撬门，再没回来。',
      '我把撬棍交还给她。家里那盘答录带背面，是爸爸的字。“别让他觉得，没敲那三下是他的错。”',
      '答录带停了。姐姐的声音却从楼外的喇叭里追了上来。“听见了，阿澈。回家吧。”',
    ],
  },
  dawn: {
    headline: '天亮之前',
    seal: '归名',
    lines: [
      '我在喇叭前念出了五个名字。每念一个，水面上就灭掉一盏灯。',
      '念到林晚时，一个熟悉的声音接上了最后一个字。',
      '“到。”',
      '第二天，拆迁队在闸门背后发现五道刻痕。新的事故碑上，姐姐的名字排在最后。',
      '还有一件事没人说得清。那道闸，到底是谁下令关的？',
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
    lines: [
      '电梯门合上时，最后一卷磁带还在发热。',
      '第五盘走到尽头，林晚叫我关灯。我按下开关，黑暗中却又响起第六声。',
      '那是我自己的脚步声。',
    ],
  },
}
export function chapter(s) {
  if (s.mode === 'film') return filmChapter(s)
  const f = s.flags
  if (f.valveA && f.valveB) return 5
  if (f.down) return 4
  if (f.office) return 3
  if (f.fuse) return 2
  if (s.notes.includes('home') || f.enterHome) return 1
  return 0
}
export const hasTrue = (s) => s.flags.archive && s.flags.laundry
export const witnessed = (s) =>
  hasTrue(s) && s.flags.callback && s.flags.hatch && s.flags.remembered && s.flags.answered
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
  if (s.mode === 'film') return filmObjective(s, p)
  const { flags: f, notes } = s,
    here = p.room
  if (here === 'refuge') return memoryGoal(s, p)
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
  if (p.track === 'witness' && here === 'hall' && !notes.includes('board'))
    return { spot: 'board', label: '查找陈有生 · 看外廊的寻人启事' }
  if (!f.home) {
    return notes.includes('home')
      ? stepRoom(s, p, 'home', 'puzzle', '校准墙上的挂钟')
      : stepRoom(s, p, 'home', 'clue', '查看茶几上的全家福')
  }
  if (!f.fuse) return stepRoom(s, p, 'home', 'cache', '撬开卧室床尾的铁盒 · 取保险芯')
  if (!f.office)
    return !notes.includes('office')
      ? stepRoom(s, p, 'office', 'clue', '阅读桌上的夜班日志')
      : stepRoom(s, p, 'office', 'puzzle', '让五路指示灯全亮')
  const banquet = seating(s)
  if (p.track === 'banquet' && !notes.includes('supper')) {
    if (!f.wedding)
      return stepRoom(
        s,
        p,
        'wedding',
        notes.includes('wedding') ? 'puzzle' : 'clue',
        notes.includes('wedding') ? '点亮三支喜烛' : '在空椅上找喜帖',
      )
    if (banquet) return stepRoom(s, p, 'wedding', banquet, feastActions[banquet])
  }
  const empty = emptyCup(s)
  if (empty && (p.track === 'banquet' || (here === 'wedding' && p.track === 'main'))) {
    const foe = here === 'wedding' && atTable(s)
    if (foe)
      return {
        room: 'wedding',
        label: foe.type === 'bride' ? '用手电照住红衣 · 等她散去' : '用信号弹或撬棍击倒浸水者',
      }
    return stepRoom(s, p, 'wedding', empty, invitations[empty].label)
  }
  if (
    here === 'wedding' &&
    banquet &&
    (banquet === 'supper' || (notes.includes('blueSlip') && notes.includes('redSlip') && p.track === 'main'))
  )
    return { spot: banquet, label: feastActions[banquet] }
  if (here === 'office' && !f.gun && p.track === 'main')
    return { spot: 'cache', label: '换上快冷信号枪 · 领取备用弹' }
  if (p.track === 'witness' && !f.callback) {
    if (!notes.includes('board'))
      return here === 'hall'
        ? { spot: 'board', label: '查找陈有生 · 看外廊的寻人启事' }
        : { spot: 'exit', label: '回四楼外廊 · 找寻人启事' }
    return stepRoom(
      s,
      p,
      'office',
      'omen',
      notes.includes('office-omen') ? '拨零线 · 回电给陈有生' : '接听红电话',
    )
  }
  if (here === 'office' && !notes.includes('office-omen') && p.track !== 'truth')
    return { spot: 'omen', label: '接听桌上的红电话' }
  if ((p.track === 'truth' || p.track === 'witness') && !hasTrue(s)) {
    const rooms = ['archive', 'laundry'].filter((r) => !f[r])
    if (here === 'hall')
      rooms.sort(
        (a, b) => Math.abs(p.z - entrance(doorNumber(s, a))) - Math.abs(p.z - entrance(doorNumber(s, b))),
      )
    const r = rooms.includes(here) ? here : rooms[0]
    return stepRoom(
      s,
      p,
      r,
      notes.includes(r) ? 'puzzle' : 'clue',
      notes.includes(r) ? (r === 'archive' ? '调频取证 · 找到录音' : '取出床单里的名册') : '调查' + names[r],
    )
  }
  if (here === 'zero') {
    if (f.callback && !f.answered && p.track !== 'truth')
      return {
        spot: 'panel',
        label: !f.hatch
          ? '撬开东阀箭头下的检修板'
          : f.remembered
            ? '敲击传声管 · 回应姐姐'
            : '贴近传声管 · 听清孩子的声音',
      }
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
