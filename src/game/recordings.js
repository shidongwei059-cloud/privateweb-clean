// Times are in seconds from the start of each rendered voice track.
// The paper transcript stays readable even if sound is disabled.
import { tapeClips } from './story.js'

const family = {
  A: {
    title: '留在冰箱里的汽水',
    label: '家里的电话',
    date: '1997.07.14',
    notes: '这段我听过很多次。每一次，都舍不得把它洗掉。',
    clips: [
      [
        'supper',
        '林晚',
        6.452,
        [
          [0.174, '爸，'],
          [0.565, '我今天下夜班。'],
          [2.135, '别等我吃饭。'],
          [3.535, '阿澈那瓶汽水，'],
          [4.923, '放冰箱门上了。'],
        ],
      ],
      [
        'snail',
        '小时候的我',
        5.509,
        [
          [0.19, '姐，'],
          [0.682, '我在瓶盖上画了只蜗牛。'],
          [3.273, '你慢点走，'],
          [4.325, '等我一下。'],
        ],
      ],
    ],
  },
  B: {
    title: '九岁生日那场雨',
    label: '给阿澈',
    date: '1998',
    notes: '最后那一段，父亲从旧电话里接了过来。录音里还听得见水声。',
    clips: [
      [
        'birthday',
        '父亲',
        6.746,
        [
          [0.212, '阿澈，'],
          [1.006, '今天你九岁了。'],
          [2.809, '又下雨了。'],
          [4.15, '你睡着了，'],
          [5.296, '还在敲床头。'],
        ],
      ],
      [
        'lie',
        '父亲',
        7.584,
        [
          [0.244, '我骗了你。'],
          [1.75, '我说，'],
          [2.554, '那晚你一直在家。'],
          [4.689, '你要是记得，'],
          [6.004, '就该怪自己了。'],
        ],
      ],
      [
        'absolve',
        '父亲',
        5.625,
        [
          [0.241, '你姐临走前，'],
          [1.785, '给家里留了句话。'],
          [3.706, '我把它接在后头了。'],
        ],
      ],
      [
        'towel',
        '林晚 · 1997',
        7.767,
        [
          [0.219, '爸，'],
          [0.748, '孩子出来了。'],
          [2.112, '别问他敲没敲门。'],
          [4.241, '他还那么小。'],
          [6.007, '给他擦擦头发。'],
        ],
      ],
    ],
  },
}
const tapeTimes = [4.024, 2.957, 4.4, 3.608, 4.139]

export function recording(side, count = 0) {
  if (side === 'red') {
    const clips = tapeClips.slice(0, Math.max(0, Math.min(5, count))).map((row, i) => {
      const [name, text] = row.split('　')
      return ['tape' + (i + 1), name, tapeTimes[i], [[0.22, text.slice(1, -1)]]]
    })
    return {
      title: '他们说过的话',
      label: '回收的留言',
      date: '1997.07.15',
      notes: '五盘磁带，五个名字。',
      clips,
    }
  }
  return family[side === 'B' ? 'B' : 'A']
}

// A single timeline drives seeking, on-screen counter and subtitles.
// Use decoded lengths when available to account for MP3 padding per browser.
export function reel(clips, buffers = []) {
  let duration = 0
  const tracks = clips.map(([id, speaker, seconds, words], i) => {
    const time = duration
    const buffer = buffers[i]
    const length = buffer?.duration || seconds
    duration += length + (i < clips.length - 1 ? 0.38 : 0)
    return { id, speaker, time, length, words, buffer }
  })
  return { tracks, duration }
}
export function position(tracks, t) {
  const index = Math.max(
    0,
    tracks.findLastIndex((row) => row.time <= t),
  )
  const track = tracks[index]
  const word = track.words.findLastIndex(([at]) => t >= at + track.time)
  return { index, word }
}
