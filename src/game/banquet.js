// Both keepsakes are shared, but choosing to follow this investigation is
// personal. The two cups can be filled in either order, by different players.
export const cups = { blueCup: 'blueSlip', redCup: 'redSlip' }
export const served = (s) => !!(s.flags.blueCup && s.flags.redCup)
export const quiet = (s, room) => room === 'wedding' && served(s)
export const invited = (s) => s.notes.includes('blueSlip') || s.notes.includes('redSlip')
export const feastNames = { blueSlip: '袖口里的代班签', redSlip: '红纸席签', supper: '迟到的喜酒' }
export function feastNote(id, s) {
  const title = feastNames[id]
  if (id === 'blueSlip')
    return {
      title,
      sub: '南纺后勤科　·　代班',
      body: [
        '浸水者倒下的时候，水花溅了我一脸。等我再睁眼，手里多了一张蓝纸。两行字还没洇透。',
        '“代陈有生守夜。天一亮，主人回来，替身就能走了。”',
        '外廊上那些湿透的工作服，里头塞满了这样的纸签。它们一直在等人来换班。',
        '背后有一行圆珠笔写的小字。喜烛点齐后，替陈师傅把青签放在香案的左杯旁。',
      ],
    }
  if (id === 'redSlip')
    return {
      title,
      sub: '七月十五　·　代席',
      body: [
        '红衣从光里散开，一张薄得透亮的红纸贴在了手电的玻璃上。',
        '“林晚，先请纸人代坐。等她从卫生所回来，再开席。”',
        '背面的字迹我认得。阿澈，喜烛点齐了，记得把姐姐的红签放在香案的右杯旁。',
        s.notes.includes('blueSlip')
          ? '两张纸签拼起来，正好是一张请柬。'
          : '纸边还缺了一半。湿工作服的袖口里，似乎也露出了一角纸。',
      ],
    }
  return {
    title,
    sub: '喜堂　·　补席',
    body: [
      '烛火突然直了。刚才还坐在椅子上的纸新娘不见了。两张椅子上，各搁着一碗热腾腾的面。',
      '“林护士，你的面都坨了。”',
      '“陈师傅，坐下吧。今天我请客。”',
      '“哎。这碗，还是热的。”',
      '走廊里响起了交接班的铃声。后半夜，我每回到这间屋，都只听见两双筷子轻轻碰着碗沿。',
    ],
  }
}
export function seating(s) {
  if (!s.flags.wedding) return
  if (served(s)) return s.notes.includes('supper') ? undefined : 'supper'
  return Object.keys(cups).find((key) => !s.flags[key] && s.notes.includes(cups[key]))
}
export const feastActions = {
  blueCup: '左杯 · 放下陈师傅的青签',
  redCup: '右杯 · 放下姐姐的红签',
  supper: '绕到椅子前 · 看看两碗热面',
}

// After one guest has taken a seat, the player can deliberately call for
// the missing half. This also lets a returning player retry an escaped foe.
export const invitations = {
  blueCup: { type: 'drowned', label: '敲左边空杯 · 唤来浸水者' },
  redCup: { type: 'bride', label: '敲右边空杯 · 唤来红衣' },
}
export function emptyCup(s) {
  if (!s.flags.wedding || served(s)) return
  const key = s.flags.blueCup ? 'redCup' : s.flags.redCup ? 'blueCup' : null
  if (key && !s.notes.includes(cups[key])) return key
}
export const atTable = (s) => s.enemies?.find((e) => e.room === 'wedding' && !e.dead)
