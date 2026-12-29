// A local issue number changes at midnight in mainland China. LAN rooms
// use the host server's clock once, when the room is created. A running
// game never changes its layout or rules at midnight.
const span = 86400000
export const serviceDay = (now = Date.now()) => Math.floor((now + 8 * 3600000) / span)
export const dailyDate = (day) => new Date(day * span).toISOString().slice(0, 10)
export const dailySeed = (day) => Math.imul(day, 2654435761) >>> 0
const patterns = [
  { kind: 'relay', name: '倒带', rule: '开局少 75 秒，每回收一盘磁带加 15 秒。' },
  { kind: 'rush', name: '追光', rule: '多带两发信号弹，装填更快。浸水者加速两成。' },
  { kind: 'echo', name: '空响', rule: '每 3.5 秒可扔一次垫圈，开枪会引来追兵。' },
]
export const issue = (day) =>
  Number.isSafeInteger(day) && day >= 0 && day <= 1000000 ? patterns[day % patterns.length] : null
export const duration = (seconds, day, tapes = 0) =>
  seconds - (issue(day)?.kind === 'relay' ? 15 * (5 - tapes) : 0)
export const rounds = (base, day) => base + (issue(day)?.kind === 'rush' ? 2 : 0)
export const dailyKey = (day, difficulty, team) => day + '/' + difficulty + (team ? '/team' : '/solo')

export function recordDaily(book, s) {
  const key = dailyKey(s.daily, s.difficulty, s.team)
  const item = book.dailies?.[key]
  if (!book.dailies || typeof book.dailies !== 'object') book.dailies = {}
  if (!item || s.time < item.time) book.dailies[key] = { time: s.time, score: s.score }
  // Keep a rolling fortnight of results, separately from random maps.
  const latest = Math.max(s.daily, ...Object.keys(book.dailies).map((k) => Number(k.split('/')[0]) || 0))
  for (const k of Object.keys(book.dailies)) if (+k.split('/')[0] < latest - 13) delete book.dailies[k]
}
