// A shared, walkable recollection. Its clock runs on game time so a solo
// pause also pauses the water, the rescue and the player's view of the hatch.
export const climbDuration = 3.45
export const childHeight = 1.14
export const chamberExit = [2.03, -2.08, -0.04, -0.31]
export const memorySteps = ['bottle', 'flower', 'petal', 'window']
export const memoryLabels = {
  exit: '离开回忆 · 返回零层',
  bottle: '拿起橘子汽水',
  flower: '捡起水边的红绢花',
  petal: '把绢花还给顾叔叔',
  window: '踩上木箱 · 钻出送药窗',
}
const route = {
  bottle: '床头那瓶汽水 · 姐姐给我留的',
  flower: '在矮架上找一朵掉落的红花',
  petal: '去找顾平 · 把花系回他的床头',
  window: '走到暖光下 · 从送药窗出去',
}
export function memoryGoal(s, p) {
  const spot = memorySteps.find((key) => !s.flags[key])
  return { spot, label: p.climbing !== undefined ? '抓住陈师傅的手' : route[spot] }
}
export function waterline(s, p) {
  // This isn't a timed escape. Slow readers never drown here.
  const age = Math.max(0, s.time - (s.floodAt ?? p.entered))
  return (
    0.28 +
    0.16 * (1 - Math.exp(-age / 44)) +
    ['bottle', 'flower', 'petal'].reduce((h, key) => {
      const started = s[key + 'At']
      return (
        h +
        (s.flags[key]
          ? 0.032 * Math.min(1, Math.max(0, (started === undefined ? 4 : s.time - started) / 3.8))
          : 0)
      )
    }, 0)
  )
}
export const memories = {
  bottle: [
    '留给我的汽水',
    '1997 年 7 月 15 日　23:42　临时病房',
    '我一眼就看见了这瓶汽水。瓶盖上画着小蜗牛。姐姐用这样的记号告诉我，别的孩子不能拿。',
    '婚宴上我等不到她，就抱着汽水溜下楼。闸门落下来时，顾叔叔把我拉到了床上。他的红花掉了。',
  ],
  flower: [
    '一根断掉的线',
    '1997 年 7 月 15 日　23:43　泵房西侧',
    '门缝里的水一波一波往上冲。花勾在了架子边。绢布吸饱了水，抓在手里像只小拳头。',
    '隔壁床的婆婆说，红花要别在高一点的地方。抬担架的人看见了，才知道这儿有人。',
  ],
  petal: [
    '第四朵红花',
    '1997 年 7 月 15 日　23:44　顾平床头',
    '我替顾叔叔把花别高了一点。他笑，说等开了门，就背我上去喝喜酒。',
    '姐姐把窗下的木箱拉到我面前。隔着窗，陈师傅朝我伸出手。',
  ],
  passage: [
    '小窗外面',
    '1997 年 7 月 15 日　23:44　铁闸另一侧',
    '“孩子，手给我！别往下看。”',
    '我踩着箱子趴上窗台，裙角滑过手心。隔着那道小窗，姐姐的脸被灯光照得很白。',
    '“别害怕。出去以后，照老样子，给姐姐敲个门。”',
    '我捂住耳朵，没敢敲。后来每一次下雨，我都会听见那三声。',
    '灯亮了。铁盖还翻在面前。隔着二十年，传声管里有人在等我。',
  ],
}
export const memoryNames = Object.fromEntries(Object.entries(memories).map(([key, value]) => [key, value[0]]))
