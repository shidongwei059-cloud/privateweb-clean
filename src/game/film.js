// A separate set of locations and clues keeps a lobby or checkpoint from
// opening the same-named exit or reading the wrong board in the other case.
export const venues = ['foyer', 'cinema', 'booth', 'wings']
export const routes = {
  foyer: { cinema: 'cinema' },
  cinema: { exit: 'foyer', booth: 'booth', wings: 'wings' },
  booth: { exit: 'cinema' },
  wings: { exit: 'cinema' },
}
export const filmTracks = ['main', 'sound']
export const filmChapters = ['末场招待票', '七排四座', '三截胶片', '亮起来的银幕', '有人没走', '散场以后']
export const filmDevices = {
  mirror: ['reflection', '起雾的化妆镜', 'wings'],
  breaker: ['power', '配电闸的数字锁', 'foyer'],
  trunk: ['trunk', '旧戏箱', 'wings'],
  splicer: ['loaded', '接片台', 'booth'],
  locker: ['locker', '双票打孔锁', 'booth'],
}
export const props = ['伞', '鼓', '灯', '扇']
export const reelNames = ['雨伞', '开门', '伸手']
export const filmNames = {
  raincoat: '一张没撕开的票',
  punch: '检票员交班簿',
  playbill: '最后一版排片表',
  passageway: '夜场须知',
  scarf: '系在椅背上的黄围巾',
  order: '道具上场单',
  reflection: '镜子上的口红字',
  trunkFilm: '生锈的电影盒',
  stubs: '两张连座票',
  edit: '放映员的修片簿',
  dialogue: '剪下来的声带',
  joined: '被调换的片尾',
  openMic: '银幕下的话筒',
  smallFish: '我爸画的小鱼',
}
export const filmFlags = [
  'openBox',
  'power',
  'seat',
  'reflection',
  'trunk',
  'curtain',
  'loaded',
  'locker',
  'projected',
  'mic',
  'returned',
]
export const filmNoteOrder = Object.keys(filmNames)
export const filmClips = {
  raincoat: 'yuTicket',
  punch: 'punch',
  passageway: 'nightRules',
  scarf: 'scarf',
  reflection: 'reverse',
  trunkFilm: 'crank',
  stubs: 'sitTogether',
  edit: 'repair',
  dialogue: 'westDoor',
  joined: 'frame',
  openMic: 'microphone',
  smallFish: 'fish',
}
export const stripCount = (s) => +!!s.flags.seat + +!!s.flags.trunk + +s.notes.includes('edit')
export function filmChapter(s) {
  const f = s.flags
  return f.returned ? 5 : f.mic ? 4 : f.loaded ? 3 : f.seat ? 2 : f.power ? 1 : 0
}

const sorted = (list) => list.sort((a, b) => a - b)
export function buildFilm(s, shuffle, pick) {
  // Consecutive room seeds have correlated first samples. Shuffle the
  // printed timetable before drawing so nearby seeds vary just as much.
  const minutes = shuffle(s, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55])[0]
  const showtime = pick(s, ['19', '20', '21']) + ':' + String(minutes).padStart(2, '0')
  const cues = shuffle(s, props)
  const mask = shuffle(
    s,
    Array.from({ length: 15 }, (_, i) => i),
  )
  const tickets = [sorted(mask.slice(0, 7)), sorted(mask.slice(0, 3).concat(mask.slice(7, 11)))]
  // Physical strips can be clipped in back to front. Never present a puzzle
  // that starts solved, including seeds where the order is already correct.
  const reels = shuffle(s, [0, 1, 2]).map((number) => number + pick(s, [0, 3]))
  if (reels.every((n) => n < 3)) reels[pick(s, [0, 1, 2])] += 3
  s.case = { showtime, cues, tickets, reels }
  s.notes = ['raincoat']
  s.seen = { foyer: true }
  s.loot = {}
  s.doors = {}
  for (const r of venues) {
    const [first, second] = shuffle(s, ['loot1', 'loot2'])
    s.loot[r] = { [first]: 'ammo', [second]: 'med' }
  }
}
export function filmAnswer(s, id) {
  const c = s.case
  if (id === 'mirror') return 'wipe'
  if (id === 'breaker') return c.showtime.replace(':', '')
  if (id === 'trunk') return [...c.cues].reverse().join('')
  if (id === 'splicer') return '012'
  if (id === 'locker') return c.tickets[0].filter((x) => c.tickets[1].includes(x)).join(',')
  return ''
}
export function filmNote(s, id) {
  const c = s.case
  const entries = {
    raincoat: [
      '陈雨　·　二〇一七年七月十六日',
      '我爸陈有生是泵房的钳工。看电影总迟到，散场前才到门口，弯着腰，一个人一个人地说着“借过”。',
      '爸爸失踪二十年了。今天我从他那件旧雨衣的夹层里摸出一张票，入场的半联还好好连着。',
      '票背面是他写的小字。“散场了，坐在原地。爸爸来接你。”',
      '我提着红柄撬棍和信号枪，走进厂礼堂。售票窗下面，有人在用检票钳打孔。',
    ],
    punch: [
      '南纺工人礼堂　·　七月十五日',
      '夜场《渡口来信》。大雨，厂里临时借礼堂安置职工。检票的老方去搬长凳了。引座员的蓝制服挂在第三个钩子上。',
      '配电闸钥匙又丢了。四位锁码还是当晚夜场的开映时间。对面墙上有排片表。',
      '最后一行墨迹洇开了。“我回来时，第三个钩子空了。谁还在剪票？”',
    ],
    playbill: [
      '南纺电影队　·　1997 年 7 月 15 日',
      '13:00　午场　《河岸人家》',
      '17:30　晚场　《归雁》',
      c.showtime + '　夜场　《渡口来信》',
      '新钉上的白纸写着“今夜不停电，等人齐了再散场”。',
    ],
    passageway: [
      '配电箱内侧　·　粉笔字',
      '里面那个引座员蒙着眼睛。他只跟着声音走。',
      '手电照到票纸，他就不动了。别一直照，票纸一冒烟，他会扑过来。枪也只能拖住他一会儿。',
      '把工具袋里的垫圈扔远一点。等他过去，再从另一头走。',
      '检票口的锁弹开了。我的票是七排四座，就在进门右边。',
    ],
    scarf: [
      '七排四座　·　第一截胶片',
      '椅背上系着我小时候的黄围巾。一个角上，林晚姐姐帮我补的那颗星星还在。',
      '那晚我在这儿睡着了。醒来时围巾不见了。我一直以为，是爸爸把我抱出礼堂的。',
      '围巾里卷着一截胶片。画面上，一把黑伞在雨里慢慢打开。片边用针尖划了两个字。“后台”。',
    ],
    order: [
      '后台　·　七月十五日彩排',
      '上场顺序　' + c.cues.join('　→　'),
      '雨停前不再排戏。道具收进戏箱，箱盖上四个铜扣照原来的规矩按。',
      '新来的要是记不住，去问镜子里的自己。',
    ],
    reflection: [
      '化妆镜　·　红色唇膏',
      '我擦掉一块雾气，又有一行字慢慢浮上来，像是有人在玻璃背面一笔一笔地写。',
      '“散场收箱，最后上场的，最先进箱。”',
      '身后响起了开锁的声音。我回头时，戏箱还是关着的。',
    ],
    trunkFilm: [
      '道具箱底　·　第二截胶片',
      '铁盒盖上写着《渡口来信》。摇一摇，连半卷都没有。',
      '这一截拍的是我们礼堂的侧门。有个男人扛着一把撬棍，正在撬那根顶死的门闩。',
      '他右脚的鞋后跟缺了一块。我爸的鞋总是先磨坏那一边。',
      '铁盒底下有张字条。“原声分开存。留给七排那对父女。”',
    ],
    stubs: [
      '侧幕后　·　两张连座票',
      '拉绳一松，侧幕里掉出一个信封。我和爸爸的电影票，二座，四座。两张都打了孔。',
      '“陈师傅，放映间那个铁柜我给你留着。两张票叠起来，透光的三个眼儿，照样在锁上打一遍。”',
      '明明我手上那张票，还从来没有检过。',
    ],
    edit: [
      '放映间　·　第三截胶片',
      '宣传科来收片，只要《渡口来信》，不要昨夜的新闻短片。我拿废片给他们了。小陈要来找她爸，给她看真的。',
      '接片顺序　雨里撑伞，撬开侧门，伸手接人。把每截白色的声轨都翻到下面，再压接。',
      '第三截在笔记里。一个女人伸出手，手腕上缠着我那条黄围巾。',
    ],
    dialogue: [
      '原始声带　·　23:36',
      '“西闸还有六个人，陈有生报的。许主任，你签个字。”',
      '“知道了。那六个先别登记。礼堂的门，谁让你们开的？”',
      '检票钳响了三下。接着有人说，“我开的。记我名字，方顺德。”',
      '我记得老方。他剪电影票时，总给我剪一条小鱼。带着原声，门外的人就能听见这段话。',
    ],
    joined: [
      '接片台　·　片尾多出一秒',
      '三截胶片在灯下合成了一条。尾端多出一格没见过的画面。',
      '爸爸一只手撑着门，一只手举着我的黄围巾。画面外伸来一双手，接了过去。',
      '底片上倒着一行字。“放完这一场，让她自己走出去。”',
    ],
    openMic: [
      '银幕前　·　有人点名',
      '银幕上，爸爸撑着伞让人进门，最后把我交给了检票的方师傅。接住围巾的，是他身后的方婶。',
      '接着，爸爸一个人逆着人群，跑回了四号楼。',
      '话筒里传来爸爸的声音。“陈雨！”',
      '我说了声“到”。七排四座的椅子，轻轻翻了下来。',
    ],
    smallFish: [
      '七排四座　·　迟到的检票',
      '座垫上有一条票纸剪成的小鱼，尾巴剪得一边长，一边短。',
      '原来我那晚没有睡着。我记起自己趴在方婶肩上，看着爸爸隔着雨幕，举起手，跟我约好下次坐在一起。',
      '我手里的票，终于缺了个角。',
      '“小雨，散场了。路上慢点。”',
    ],
  }
  const [sub, ...body] = entries[id]
  return { title: filmNames[id], sub, body }
}
export const filmEndings = {
  keepsake: {
    headline: '七排二座',
    seal: '留座',
    lines: [
      '我把底片装回铁盒，推开礼堂的门。检票钳落进了接票的小木匣里。咔哒。',
      '后来我在县城找到一家还肯洗胶片的小店。我只洗了一张。照片上，爸爸伸着胳膊，给身后的人撑住门。',
      '相框背后放着那两张票。我给他留了靠过道的座位。这回他要是迟到，就不用挨个儿说借过了。',
      '每年七月，照片里那扇门，都会比去年再开一点。',
    ],
  },
  floodlight: {
    headline: '等最后一个人',
    seal: '公映',
    lines: [
      '我把声带推入读音头。雨停了，礼堂对面的白墙上，开始放那场迟了二十年的电影。',
      '听到“先别登记”，人群里一个老人站了起来。“再放一遍。我那天也在，前头那句话是我说的。”',
      '他是方顺德。老人的右手还保持着捏检票钳的样子。那天他带走了我，却让一个穿蓝制服的纸人，替他在空礼堂里又等了二十年。',
      '放完最后一格，白墙上的爸爸回过头，指了指我身旁的空位。这次，我坐了过去。',
      '“借过。”一个湿淋淋的人侧着身子，挨着我坐下了。',
    ],
  },
}
